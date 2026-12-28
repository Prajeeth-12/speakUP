import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel

from backend.api.auth_api import get_current_user
from backend.config import get_logger
from backend.config.file_processing_config import ERROR_MESSAGES
from backend.services.resume_intelligence import extract_candidate_intelligence
from backend.utils.file_utils import extract_text_from_docx, extract_text_from_pdf
from backend.utils.file_validator import create_file_validator

# V2: structured resume intelligence
try:
    from backend.rag import ResumeParser, ResumePreValidator
    from backend.rag.pre_validator import PreValidationError
    _RAG_AVAILABLE = True
except ImportError:
    _RAG_AVAILABLE = False
    PreValidationError = ValueError

logger = get_logger(__name__)

class ResumeUploadResponse(BaseModel):
    filename: str
    resume_text: str
    message: str
    # V2 structured fields
    skills: list | None = None
    projects: list | None = None
    claims: list | None = None
    seniority: str | None = None
    sections: dict | None = None
    cache_key: str | None = None

def create_file_processing_api(app):
    router = APIRouter(prefix="/files", tags=["File Processing"])
    file_validator = create_file_validator(logger)

    @router.post("/upload-resume", response_model=ResumeUploadResponse)
    async def upload_resume(
        file: UploadFile = File(...),
        current_user: dict = Depends(get_current_user),
    ):
        """
        Uploads a resume file (PDF or DOCX) and extracts text content.
        Includes security validations for file size, type, and content.
        Requires authenticated user.
        """
        logger.info(f"Received resume upload request for file: {file.filename}, type: {file.content_type}")    
        
        try:
            # Security validations
            file_validator.validate_upload(file)
            file_content_bytes = await file_validator.validate_file_size(file)
            
            # Extract text based on file type
            extracted_text = await _extract_text_by_type(file, file_content_bytes)
            
            # Validate extracted text
            validated_text = file_validator.validate_extracted_text(extracted_text, file.filename)
            
            # V2: run structured validation + Candidate Intelligence Layer
            skills, projects, claims, seniority, sections, cache_key = None, None, None, None, None, None
            cleaned_text = validated_text
            if _RAG_AVAILABLE:
                try:
                    _, cleaned_text = ResumePreValidator.sanitize_and_validate_text(validated_text)
                    profile = ResumeParser.parse_profile(cleaned_text)
                    seniority = profile.seniority_detected
                    sections = profile.sections
                except PreValidationError as pve:
                    raise HTTPException(status_code=400, detail=str(pve))
                except Exception as e:
                    logger.warning(f"RAG pre-validation skipped (non-fatal): {type(e).__name__}: {e}")

            intel = extract_candidate_intelligence(cleaned_text)
            skills = intel.skill_names()
            projects = [p.model_dump() for p in intel.projects]
            claims = [c.model_dump() for c in intel.claims]
            cache_key = intel.cache_key

            logger.info("Successfully processed resume file")  # no filename in logs (PII)
            try:
                from backend.database import AsyncSessionLocal
                from backend.repositories import ResumeRepository
                legacy_claims = intel.legacy_claim_dicts()
                if legacy_claims or skills:
                    async with AsyncSessionLocal() as db:
                        await ResumeRepository(db).save_parsed_resume(
                            user_id=str(current_user["id"]),
                            raw_text=cleaned_text,
                            skills=skills or [],
                            projects=[p.name for p in intel.projects],
                            claims=legacy_claims,
                        )
                        await db.commit()
            except Exception as db_err:
                logger.debug(f"Resume claim persistence skipped: {db_err}")

            return ResumeUploadResponse(
                filename=file.filename or "unknown_file",
                resume_text=cleaned_text,
                message="File processed successfully.",
                skills=skills,
                projects=projects,
                claims=claims,
                seniority=seniority,
                sections=sections,
                cache_key=cache_key,
            )

        except HTTPException:
            # Re-raise HTTP exceptions (from validators)
            raise
        except ValueError as ve:
            logger.error(f"ValueError during text extraction for {file.filename}: {ve}")
            raise HTTPException(status_code=400, detail=str(ve))
        except Exception as e:
            logger.exception(f"Unexpected error processing file {file.filename}: {e}")
            raise HTTPException(
                status_code=500, 
                detail=ERROR_MESSAGES["processing_failed"]
            )

    async def _extract_text_by_type(file: UploadFile, file_content_bytes: bytes) -> str:
        """Extract text based on file content type."""
        file_stream = io.BytesIO(file_content_bytes)
        
        try:
            if file.content_type == "application/pdf":
                extracted_text = extract_text_from_pdf(file_stream)
                logger.debug(f"Successfully extracted text from PDF: {file.filename}")
            elif file.content_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
                extracted_text = extract_text_from_docx(file_stream)
                logger.debug(f"Successfully extracted text from DOCX: {file.filename}")
            elif file.content_type == "text/plain":
                extracted_text = file_content_bytes.decode('utf-8')
                logger.debug(f"Successfully read text from TXT: {file.filename}")
            else:
                # This should not happen due to validation, but added for safety
                logger.error(f"Unsupported file type reached processing: {file.content_type}")
                raise HTTPException(
                    status_code=400,
                    detail=ERROR_MESSAGES["unsupported_type"]
                )
            
            return extracted_text
            
        finally:
            file_stream.close()

    app.include_router(router)
    logger.info("File Processing API router registered with prefix /files") 