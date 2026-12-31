"""
Coach Agent using fallback template-based approach with intelligent resource recommendations.
This agent provides coaching feedback and intelligently searches for learning resources.
"""

import logging
from typing import Any

from langchain.chains import LLMChain
from langchain.prompts import PromptTemplate

from backend.agents.base import AgentContext, BaseAgent
from backend.agents.constants import DEFAULT_VALUE_NOT_PROVIDED
from backend.agents.templates.coach_templates import (
    EVALUATE_ANSWER_TEMPLATE,
    FINAL_SUMMARY_TEMPLATE,
)
from backend.agents.tools.search_tool import LearningResourceSearchTool
from backend.services.llm_service import LLMService
from backend.services.search_service import SearchService
from backend.utils.common import safe_get_or_default
from backend.utils.event_bus import EventBus
from backend.utils.llm_utils import (
    format_conversation_history,
    invoke_chain_with_error_handling,
    parse_json_with_fallback,
)

create_react_agent = None  # Compatibility reference for legacy test suites


class AgenticCoachAgent(BaseAgent):
    """
    Coach agent that provides intelligent coaching feedback and resource discovery.
    Uses template-based approach with integrated search functionality.
    """
    
    def __init__(
        self,
        llm_service: LLMService,
        search_service: SearchService | None = None,
        event_bus: EventBus | None = None,
        logger: logging.Logger | None = None,
        resume_content: str | None = None,
        job_description: str | None = None,
    ):
        super().__init__(llm_service=llm_service, event_bus=event_bus, logger=logger)
        
        self.search_service = search_service or SearchService()
        self.resume_content = resume_content or ""
        self.job_description = job_description or ""
        
        # Create the search tool for resource discovery
        self.search_tool = LearningResourceSearchTool(
            search_service=self.search_service,
            logger=self.logger.getChild("SearchTool")
        )
        self.agent_executor = None
        
        self.logger.info("AgenticCoachAgent initialized with search functionality")
    
    def evaluate_answer(
        self, 
        question: str, 
        answer: str, 
        justification: str | None, 
        conversation_history: list[dict[str, Any]]
    ) -> str:
        """
        Evaluates a single question-answer pair using template-based approach.
        
        Returns:
            A string containing conversational coaching feedback.
        """
        try:
            chain = LLMChain(
                llm=self.llm,
                prompt=PromptTemplate.from_template(EVALUATE_ANSWER_TEMPLATE),
                output_key="evaluation_text"
            )
            
            inputs = {
                "resume_content": safe_get_or_default(self.resume_content, DEFAULT_VALUE_NOT_PROVIDED),
                "job_description": safe_get_or_default(self.job_description, DEFAULT_VALUE_NOT_PROVIDED),
                "conversation_history": format_conversation_history(conversation_history, max_messages=10, max_content_length=200),
                "question": question or "No question provided.",
                "answer": answer or "No answer provided.",
                "justification": justification or "No justification provided."
            }
            
            response = invoke_chain_with_error_handling(
                chain, inputs, self.logger, "EvaluateAnswerChain", output_key="evaluation_text"
            )
            
            if isinstance(response, str) and response.strip():
                return response
            elif isinstance(response, dict) and 'evaluation_text' in response:
                return response['evaluation_text']

            raise RuntimeError("LLM returned empty or unparseable evaluation response")

        except Exception as e:
            self.logger.exception(f"Error in per-turn evaluation: {e}")
            raise
    
    def generate_final_summary_with_resources(self, conversation_history: list[dict[str, Any]]) -> dict[str, Any]:
        """
        Generates a final coaching summary with intelligent resource discovery.
        Enhanced with detailed error logging for debugging.
        
        Returns:
            A dictionary containing the final summary with recommended resources.
        """
        try:
            self.logger.info("🚀 Starting final summary generation with resources")
            
            # Step 1: Validate input
            if not conversation_history:
                raise ValueError("No conversation history provided for final summary")
            
            self.logger.info(f"📝 Processing conversation with {len(conversation_history)} messages")
            
            # Step 2: Prepare LLM chain
            try:
                chain = LLMChain(
                    llm=self.llm,
                    prompt=PromptTemplate.from_template(FINAL_SUMMARY_TEMPLATE),
                    output_key="summary_json"
                )
                self.logger.info("✅ LLM chain created successfully")
            except Exception as e:
                self.logger.exception(f"❌ Failed to create LLM chain: {e}")
                raise
            
            # Step 3: Prepare inputs
            try:
                inputs = {
                    "resume_content": safe_get_or_default(self.resume_content, DEFAULT_VALUE_NOT_PROVIDED),
                    "job_description": safe_get_or_default(self.job_description, DEFAULT_VALUE_NOT_PROVIDED),
                    "conversation_history": format_conversation_history(conversation_history)
                }
                
                self.logger.info(f"📊 Input prepared - Resume: {len(inputs['resume_content'])} chars, "
                               f"Job desc: {len(inputs['job_description'])} chars, "
                               f"History: {len(inputs['conversation_history'])} chars")
                
            except Exception as e:
                self.logger.exception(f"❌ Failed to prepare LLM inputs: {e}")
                raise
            
            # Step 4: Invoke LLM chain
            try:
                self.logger.info("🤖 Invoking LLM chain for final summary...")
                response = invoke_chain_with_error_handling(
                    chain, inputs, self.logger, "FinalSummaryChain", output_key="summary_json"
                )
                
                if response is None:
                    raise RuntimeError("LLM chain returned None response for final summary")
                
                self.logger.info(f"✅ LLM chain response received: {type(response)}")
                
            except Exception as e:
                self.logger.exception(f"❌ LLM chain invocation failed: {e}")
                raise
            
            # Step 5: Process LLM response (with compact retry + deterministic fallback so scorecards are never lost)
            summary = None
            try:
                if isinstance(response, dict):
                    summary = response
                    self.logger.info("✅ Response is already a dictionary")
                elif isinstance(response, str):
                    self.logger.info("📄 Response is string, parsing JSON...")
                    summary = parse_json_with_fallback(response, None, self.logger)
                else:
                    self.logger.warning(f"Unexpected LLM response type: {type(response)}")
            except Exception as e:
                self.logger.warning(f"Initial JSON parse failed: {e}")

            if summary is None:
                self.logger.warning("⚠️ Primary final summary JSON was unparseable/truncated; attempting compact retry...")
                try:
                    compact_prompt = (
                        "Summarize this interview as a SINGLE compact valid JSON object (under 2000 chars total) with keys: "
                        '"overall_score" (int 0-100), "dimension_scores" (dict of correctness, complexity, systemDesign, communication, veracity floats 0-10), '
                        '"qa_evaluations" (list of at most 5 objects with question, user_answer, category, verdict, score, explanation), '
                        '"patterns_tendencies" (3 short bullets), "strengths" (3 short bullets), "weaknesses" (3 short bullets), '
                        '"improvement_focus_areas" (3 short bullets), "resource_search_topics" (2 short strings).\n'
                        "Return ONLY valid JSON.\n\nTranscript:\n"
                        + inputs["conversation_history"][-6000:]
                    )
                    retry_msg = self.llm.invoke(compact_prompt)
                    retry_text = getattr(retry_msg, "content", str(retry_msg))
                    summary = parse_json_with_fallback(retry_text, None, self.logger)
                except Exception as retry_err:
                    self.logger.warning(f"Compact summary retry failed: {retry_err}")

            if summary is None:
                self.logger.warning("⚠️ Falling back to deterministic summary so scorecard is preserved.")
                user_msgs = [m for m in conversation_history if m.get("role") == "user" and str(m.get("content", "")).strip()]
                turn_count = len(user_msgs)
                base_score = 10.0 if turn_count == 0 else min(72.0, 48.0 + turn_count * 3.0)
                dim_val = round(base_score / 10.0, 1)
                summary = {
                    "overall_score": base_score,
                    "dimension_scores": {
                        "correctness": dim_val,
                        "complexity": dim_val,
                        "systemDesign": dim_val,
                        "communication": dim_val,
                        "veracity": dim_val,
                    },
                    "qa_evaluations": [],
                    "patterns_tendencies": f"- **Session Completed:** Completed {turn_count} candidate turn(s) during the interview.\n- **Structured Summary Fallback:** Generated from session telemetry after a verbose LLM formatting timeout.",
                    "strengths": "- **Engagement:** Participated through the technical interview flow and addressed follow-up probes.",
                    "weaknesses": "- **Depth & Precision:** Continue structuring answers with explicit trade-offs, failure modes, and measurable metrics.",
                    "improvement_focus_areas": "- **Structured Delivery:** Use a concise overview, architecture deep-dive, and quantified impact for each answer.",
                    "resource_search_topics": ["system design interview trade-offs guide", "backend engineering technical interview prep"],
                }
            
            # Step 6: Generate resources using search tool
            if summary.get("resource_search_topics"):
                try:
                    self.logger.info(f"🔍 Generating resources for {len(summary['resource_search_topics'])} topics: {summary['resource_search_topics']}")
                    
                    generated_resources = self._generate_resources_with_reasoning(
                        summary["resource_search_topics"], 
                        summary
                    )
                    
                    if generated_resources:
                        summary["recommended_resources"] = generated_resources
                        self.logger.info(f"✅ Generated {len(generated_resources)} resources successfully")
                    else:
                        self.logger.warning("⚠️ Resource generation returned empty results")
                    
                except Exception as e:
                    self.logger.exception(f"❌ Error generating resources: {e}")
            else:
                self.logger.info("ℹ️ No resource search topics found in summary")
            
            # Step 8: Final validation
            try:
                resource_count = len(summary.get("recommended_resources", []))
                summary_keys = list(summary.keys()) if isinstance(summary, dict) else []
                
                self.logger.info(f"✅ Final summary completed: {len(summary_keys)} sections, {resource_count} resources")

                # V2: augment with quantitative scores & rubric band
                try:
                    raw_dims = summary.get("dimension_scores") or summary.get("competency_scores") or {}
                    if not isinstance(raw_dims, dict):
                        raw_dims = {}
                    dims: dict[str, float] = {}
                    for k in ("correctness", "complexity", "systemDesign", "communication", "veracity"):
                        val = raw_dims.get(k)
                        if isinstance(val, (int, float)):
                            dims[k] = round(max(0.0, min(10.0, float(val))), 1)

                    raw_overall = summary.get("overall_score")
                    if isinstance(raw_overall, (int, float)) and raw_overall > 0:
                        overall = float(raw_overall)
                        if overall <= 10.0:
                            overall = overall * 10.0
                        overall = round(max(0.0, min(100.0, overall)), 1)
                    elif dims:
                        overall = round((sum(dims.values()) / len(dims)) * 10.0, 1)
                    else:
                        overall = 0.0

                    # Cap score for empty / 0-answer interviews so unanswered sessions never score ~40%
                    substantive_user_turns = [
                        m for m in conversation_history
                        if m.get("role") == "user" and len(str(m.get("content", "")).strip()) >= 10
                    ]
                    if len(substantive_user_turns) == 0:
                        overall = min(overall, 10.0)
                        for k in list(dims.keys()):
                            dims[k] = min(dims[k], 1.0)
                        rubric_band = "Incomplete"
                    elif overall >= 85:
                        rubric_band = "Strong Ready"
                    elif overall >= 75:
                        rubric_band = "Ready"
                    elif overall >= 60:
                        rubric_band = "Developing"
                    else:
                        rubric_band = "Needs Improvement"

                    summary["overall_score"] = overall
                    summary["dimension_scores"] = dims
                    summary["readiness_score"] = overall
                    summary["rubric_band"] = rubric_band

                    try:
                        from backend.eval_engine import generate_prep_list

                        class _FakeReport:
                            def __init__(self):
                                self.overall_score = overall / 10.0
                                self.strengths = summary.get("strengths", [])
                                self.weaknesses = summary.get("weaknesses") or summary.get("areas_for_improvement", [])
                                self.competency_scores = dims

                        prep_items = generate_prep_list(_FakeReport())
                        summary["prep_list"] = [p.dict() for p in prep_items]
                    except Exception:
                        pass

                    self.logger.info(f"✅ Eval engine augmented: score={overall}, rubric={rubric_band}, dims={dims}")
                except Exception as _eval_err:
                    self.logger.warning(f"Eval engine augmentation skipped: {type(_eval_err).__name__}")

                return summary
                
            except Exception as e:
                self.logger.exception(f"❌ Final validation failed: {e}")
                raise

        except Exception as e:
            self.logger.exception(f"❌ Unexpected error in final summary generation: {e}")
            raise
    
    def _generate_resources_with_reasoning(self, search_topics: list[str], summary: dict[str, Any]) -> list[dict[str, Any]]:
        """
        Generate resources with reasoning for each recommendation.
        Enhanced with detailed error logging.
        
        Args:
            search_topics: List of topics to search for
            summary: The coaching summary containing context for reasoning
            
        Returns:
            List of resources with reasoning
        """
        generated_resources = []
        
        if not search_topics:
            self.logger.warning("⚠️ No search topics provided for resource generation")
            return generated_resources
        
        try:
            # Extract key improvement areas for reasoning context
            weaknesses = summary.get("weaknesses", "")
            improvement_areas = summary.get("improvement_focus_areas", "")
            
            self.logger.info(f"🎯 Extracting context - Weaknesses: {len(weaknesses)} chars, Improvements: {len(improvement_areas)} chars")
            
            # Determine number of resources dynamically based on topics (3-6 resources)
            max_resources_per_topic = max(1, min(2, 6 // len(search_topics)))
            max_total_resources = min(6, len(search_topics) * 2)
            
            self.logger.info(f"📊 Resource limits: {max_resources_per_topic} per topic, {max_total_resources} total")
            
            for i, topic in enumerate(search_topics[:3]):  # Limit to 3 topics max
                try:
                    self.logger.info(f"🔍 Processing topic {i+1}/{min(3, len(search_topics))}: '{topic}'")
                    
                    # Determine proficiency level based on performance
                    proficiency_level = self._determine_proficiency_level(weaknesses, topic)
                    self.logger.info(f"📈 Determined proficiency level for '{topic}': {proficiency_level}")
                    
                    # Search for resources
                    try:
                        self.logger.info(f"🌐 Searching for resources: skill='{topic}', level='{proficiency_level}', count={max_resources_per_topic}")
                        search_results = self.search_tool._run(
                            skill=topic, 
                            proficiency_level=proficiency_level, 
                            num_results=max_resources_per_topic
                        )
                        
                        if search_results:
                            self.logger.info(f"✅ Search completed for '{topic}': {len(search_results)} chars of results")
                        else:
                            self.logger.warning(f"⚠️ Empty search results for topic '{topic}'")
                            continue
                            
                    except Exception as search_error:
                        self.logger.exception(f"❌ Search failed for topic '{topic}': {search_error}")
                        continue
                    
                    # Extract resources and add reasoning
                    try:
                        topic_resources = self._extract_resources_from_search_text(search_results)
                        self.logger.info(f"📚 Extracted {len(topic_resources)} resources for topic '{topic}'")
                        
                        for j, resource in enumerate(topic_resources):
                            if len(generated_resources) >= max_total_resources:
                                self.logger.info(f"🛑 Reached maximum resource limit ({max_total_resources})")
                                break
                                
                            try:
                                # Add reasoning based on the topic and user's performance
                                resource["reasoning"] = self._generate_resource_reasoning(
                                    resource, topic, weaknesses, improvement_areas
                                )
                                
                                generated_resources.append(resource)
                                self.logger.debug(f"✅ Added resource {j+1} for topic '{topic}': {resource.get('title', 'Unknown')}")
                                
                            except Exception as reasoning_error:
                                self.logger.error(f"❌ Failed to add reasoning for resource {j+1} in topic '{topic}': {reasoning_error}")
                                continue
                        
                    except Exception as extraction_error:
                        self.logger.exception(f"❌ Resource extraction failed for topic '{topic}': {extraction_error}")
                        continue
                    
                    if len(generated_resources) >= max_total_resources:
                        break
                        
                except Exception as topic_error:
                    self.logger.exception(f"❌ Error processing topic '{topic}': {topic_error}")
                    continue
            
            self.logger.info(f"🎉 Resource generation completed: {len(generated_resources)} total resources")
            return generated_resources
            
        except Exception as e:
            self.logger.exception(f"❌ Unexpected error in resource generation: {e}")
            return []
    
    def _determine_proficiency_level(self, weaknesses: str, topic: str) -> str:
        """
        Determine appropriate proficiency level based on identified weaknesses.
        
        Args:
            weaknesses: The weaknesses section from the summary
            topic: The topic being searched for
            
        Returns:
            Proficiency level string
        """
        if not weaknesses:
            return "intermediate"
        
        weaknesses_lower = weaknesses.lower()
        topic_lower = topic.lower()
        
        # Check for fundamental gaps
        if any(word in weaknesses_lower for word in ["basic", "fundamental", "foundation", "beginner"]):
            return "beginner"
        
        # Check for advanced needs
        if any(word in weaknesses_lower for word in ["advanced", "complex", "deep", "sophisticated"]):
            return "advanced"
        
        # Topic-specific adjustments
        if topic_lower in weaknesses_lower:
            # If the topic is specifically mentioned in weaknesses, start with beginner
            return "beginner"
        
        return "intermediate"
    
    def _generate_resource_reasoning(self, resource: dict[str, Any], topic: str, 
                                   weaknesses: str, improvement_areas: str) -> str:
        """
        Generate reasoning for why a specific resource was recommended.
        
        Args:
            resource: The resource dictionary
            topic: The topic this resource addresses
            weaknesses: User's weaknesses
            improvement_areas: Areas for improvement
            
        Returns:
            Reasoning string explaining why this resource was recommended
        """
        resource_type = resource.get("resource_type", "resource")
        
        # Create reasoning based on the resource type and topic
        reasoning_templates = {
            "course": f"This {resource_type} will help you build foundational knowledge in {topic}",
            "tutorial": f"This {resource_type} provides step-by-step guidance to improve your {topic} skills",
            "documentation": f"This official documentation will deepen your understanding of {topic}",
            "article": f"This {resource_type} covers key concepts that will strengthen your {topic} knowledge",
            "video": f"This {resource_type} offers visual learning to enhance your {topic} abilities",
            "interactive": f"This hands-on {resource_type} will let you practice {topic} skills directly",
            "community": f"This community resource provides ongoing support for learning {topic}"
        }
        
        base_reasoning = reasoning_templates.get(
            resource_type.lower(), 
            f"This resource will help you improve your {topic} skills"
        )
        
        # Add specific context based on weaknesses if available
        if weaknesses and topic.lower() in weaknesses.lower():
            base_reasoning += ", addressing the gaps identified in your interview performance"
        
        return base_reasoning
    
    def _extract_resources_from_search_text(self, search_text: str) -> list[dict[str, Any]]:
        """Extract resources from search tool output text."""
        resources = []
        
        if "No suitable free learning resources found" in search_text:
            return resources
        
        lines = search_text.split('\n')
        current_resource = {}
        
        for line in lines:
            line = line.strip()
            
            if line and line[0].isdigit() and "." in line:
                # Save previous resource
                if current_resource and all(key in current_resource for key in ["title", "url", "description"]):
                    resources.append(current_resource)
                
                # Start new resource
                title = line.split(".", 1)[1].strip()
                if title.startswith("**") and title.endswith("**"):
                    title = title[2:-2]
                current_resource = {"title": title}
            
            elif line.startswith("Type:"):
                current_resource["resource_type"] = line.replace("Type:", "").strip()
            elif line.startswith("URL:"):
                current_resource["url"] = line.replace("URL:", "").strip()
            elif line.startswith("Description:"):
                current_resource["description"] = line.replace("Description:", "").strip()
        
        # Add last resource
        if current_resource and all(key in current_resource for key in ["title", "url", "description"]):
            if "resource_type" not in current_resource:
                current_resource["resource_type"] = "article"
            resources.append(current_resource)
        
        return resources
    
    def process(self, context: AgentContext) -> Any:
        """
        Main processing function for the AgenticCoachAgent.
        Primary logic is in specific methods called by Orchestrator.
        """
        return {"status": "AgenticCoachAgent processed context, primary logic is in specific methods."} 