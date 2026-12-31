"""
Provides a centralized service for accessing the Large Language Model.
Supports Gemini (default) and Groq (OpenAI-compatible) as coach LLM providers.
"""

import json
import os
from collections.abc import Iterator
from typing import Any

from dotenv import load_dotenv
from langchain_core.callbacks import CallbackManagerForLLMRun
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult
from langchain_google_genai import ChatGoogleGenerativeAI

from backend.config import get_logger

load_dotenv()


class ChatOpenAICompatible(BaseChatModel):
    """
    Minimal LangChain BaseChatModel that calls any OpenAI-compatible API with
    ordered multi-provider / multi-key failover for low-latency reliability.
    Works with Google AI Studio (OpenAI-compat), Groq, OpenAI, Together, OpenRouter, etc.
    """
    model_name: str = ""
    api_key: str = ""
    base_url: str = ""
    temperature: float = 0.7
    # Optional ordered list of (base_url, api_key, model_name) fallback routes
    fallback_routes: list[tuple[str, str, str]] = []

    @property
    def _llm_type(self) -> str:
        return "openai-compatible"

    def _to_oai_messages(self, messages: list[BaseMessage]) -> list[dict[str, str]]:
        oai_messages: list[dict[str, str]] = []
        for m in messages:
            if m.type == "system":
                oai_messages.append({"role": "system", "content": str(m.content)})
            elif m.type == "human":
                oai_messages.append({"role": "user", "content": str(m.content)})
            elif m.type == "ai":
                oai_messages.append({"role": "assistant", "content": str(m.content)})
            else:
                oai_messages.append({"role": "user", "content": str(m.content)})
        return oai_messages

    def _build_routes(self) -> list[tuple[str, str, str]]:
        routes: list[tuple[str, str, str]] = []
        if self.api_key and self.base_url and self.model_name:
            routes.append((self.base_url, self.api_key, self.model_name))
            # If primary is Groq, automatically include GROQ_API_KEY_2 as immediate backup
            if "groq.com" in self.base_url:
                backup = os.environ.get("GROQ_API_KEY_2", "").strip()
                if backup and backup != self.api_key:
                    routes.append((self.base_url, backup, self.model_name))

        for fb_url, fb_key, fb_model in self.fallback_routes:
            if fb_url and fb_key and fb_model and (fb_url, fb_key, fb_model) not in routes:
                routes.append((fb_url, fb_key, fb_model))
        return routes

    def _build_gemini_payload(self, oai_messages: list[dict[str, str]]) -> dict[str, Any]:
        sys_parts = [m["content"] for m in oai_messages if m["role"] == "system" and m.get("content")]
        contents: list[dict[str, Any]] = []
        for m in oai_messages:
            if m["role"] == "system":
                continue
            g_role = "model" if m["role"] == "assistant" else "user"
            contents.append({"role": g_role, "parts": [{"text": str(m.get("content", ""))}]})
        if not contents:
            contents = [{"role": "user", "parts": [{"text": "Continue."}]}]
        payload: dict[str, Any] = {
            "contents": contents,
            "generationConfig": {"temperature": self.temperature, "maxOutputTokens": 1024},
        }
        if sys_parts:
            payload["systemInstruction"] = {"parts": [{"text": "\n\n".join(sys_parts)}]}
        return payload

    def _generate(
        self,
        messages: list[BaseMessage],
        stop: list[str] | None = None,
        run_manager: CallbackManagerForLLMRun | None = None,
        **kwargs: Any,
    ) -> ChatResult:
        import httpx
        import openai

        oai_messages = self._to_oai_messages(messages)
        routes = self._build_routes()

        last_err: Exception = RuntimeError("No API keys configured")
        for raw_url, key, model in routes:
            try:
                if "generativelanguage.googleapis.com" in raw_url:
                    # Use native Gemini generateContent REST API (works with both AQ.* and AIza* keys)
                    payload = self._build_gemini_payload(oai_messages)
                    g_url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
                    r = httpx.post(g_url, params={"key": key}, json=payload, timeout=25.0)
                    r.raise_for_status()
                    data = r.json()
                    cands = data.get("candidates") or []
                    parts = (cands[0].get("content") or {}).get("parts") or [] if cands else []
                    content = "".join(str(p.get("text", "")) for p in parts if not p.get("thought")).strip()
                    if content:
                        return ChatResult(generations=[ChatGeneration(
                            message=AIMessage(content=content), text=content
                        )])
                    continue

                url = raw_url.rstrip("/")
                if not url.endswith("/v1"):
                    url = url + "/v1"
                client = openai.OpenAI(api_key=key, base_url=url, timeout=25.0, max_retries=0)
                response = client.chat.completions.create(
                    model=model,
                    messages=oai_messages,
                    temperature=self.temperature,
                    stop=stop or None,
                )
                content = response.choices[0].message.content or ""
                if content.strip():
                    return ChatResult(generations=[ChatGeneration(
                        message=AIMessage(content=content), text=content
                    )])
            except Exception as e:
                last_err = e
                continue  # fail over immediately to next route/provider
        raise last_err

    def _stream(
        self,
        messages: list[BaseMessage],
        stop: list[str] | None = None,
        run_manager: CallbackManagerForLLMRun | None = None,
        **kwargs: Any,
    ) -> Iterator[ChatGenerationChunk]:
        """True token-level streaming with automatic failover before the first emitted token."""
        import httpx
        import openai

        oai_messages = self._to_oai_messages(messages)
        routes = self._build_routes()

        last_err: Exception = RuntimeError("No API keys configured")
        for raw_url, key, model in routes:
            emitted_any = False
            try:
                if "generativelanguage.googleapis.com" in raw_url:
                    payload = self._build_gemini_payload(oai_messages)
                    g_url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent"
                    with httpx.stream(
                        "POST",
                        g_url,
                        params={"key": key, "alt": "sse"},
                        json=payload,
                        timeout=25.0,
                    ) as resp:
                        resp.raise_for_status()
                        for line in resp.iter_lines():
                            if not line or not line.startswith("data:"):
                                continue
                            raw_json = line[5:].strip()
                            if not raw_json or raw_json == "[DONE]":
                                continue
                            try:
                                data = json.loads(raw_json)
                            except json.JSONDecodeError:
                                continue
                            cands = data.get("candidates") or []
                            if not cands:
                                continue
                            parts = (cands[0].get("content") or {}).get("parts") or []
                            for p in parts:
                                if p.get("thought"):
                                    continue
                                text = str(p.get("text") or "")
                                if text:
                                    emitted_any = True
                                    chunk = ChatGenerationChunk(message=AIMessageChunk(content=text))
                                    if run_manager:
                                        run_manager.on_llm_new_token(text, chunk=chunk)
                                    yield chunk
                    if emitted_any:
                        return
                    continue

                url = raw_url.rstrip("/")
                if not url.endswith("/v1"):
                    url = url + "/v1"
                client = openai.OpenAI(api_key=key, base_url=url, timeout=25.0, max_retries=0)
                stream = client.chat.completions.create(
                    model=model,
                    messages=oai_messages,
                    temperature=self.temperature,
                    stop=stop or None,
                    stream=True,
                )
                for event in stream:
                    choices = getattr(event, "choices", None) or []
                    if not choices:
                        continue
                    delta = getattr(choices[0], "delta", None)
                    text = str(getattr(delta, "content", None) or "") if delta else ""
                    if text:
                        emitted_any = True
                        chunk = ChatGenerationChunk(message=AIMessageChunk(content=text))
                        if run_manager:
                            run_manager.on_llm_new_token(text, chunk=chunk)
                        yield chunk
                if emitted_any:
                    return
            except Exception as e:
                last_err = e
                if emitted_any:
                    # Partial response already sent to TTS; stop cleanly instead of duplicating on fallback
                    return
                continue
        raise last_err


class LLMService:
    """
    Manages the initialization and access to the LLM instance.
    Supports two providers via COACH_LLM_PROVIDER env var:
      - "openai" / "groq" : ChatOpenAICompatible (any OpenAI-compatible endpoint — Groq, OpenAI, Together, etc.)
      - "gemini" (default): ChatGoogleGenerativeAI
    """
    def __init__(self,
                 api_key: str | None = None,
                 model_name: str | None = None,
                 temperature: float = 0.7):
        self.logger = get_logger(__name__)
        self.temperature = temperature
        self._llm: BaseChatModel | None = None

        self.provider = os.environ.get("COACH_LLM_PROVIDER", "gemini").lower().strip()

        if self.provider in ("groq", "openai"):
            self.api_key = api_key or os.environ.get("LLM_API_KEY") or os.environ.get("GROQ_API_KEY")
            if not self.api_key:
                self.logger.error("LLM API key not found. Set LLM_API_KEY or GROQ_API_KEY.")
                raise ValueError("LLM API key is required when COACH_LLM_PROVIDER=groq/openai.")
            self.base_url = os.environ.get("LLM_BASE_URL") or os.environ.get("GROQ_BASE_URL", "https://api.groq.com/openai")
            self.model_name = model_name or os.environ.get("LLM_MODEL") or os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")
            self.logger.info(f"LLMService initialized with OpenAI-compatible provider, model: {self.model_name}")
        else:
            self.api_key = api_key or os.environ.get("GOOGLE_API_KEY")
            if not self.api_key:
                self.logger.error("Google API key not found. Set GOOGLE_API_KEY environment variable.")
                raise ValueError("Google API key is required.")
            self.model_name = model_name or os.environ.get("GOOGLE_MODEL_NAME", "gemini-2.5-flash")
            self.base_url = ""
            self.logger.info(f"LLMService initialized with Gemini provider, model: {self.model_name}")

    def get_llm(self) -> BaseChatModel:
        """Returns the default LLM instance."""
        return self.get_evaluator_llm() if self.provider in ("groq", "openai") else self.get_interviewer_llm()

    def get_interviewer_llm(self) -> BaseChatModel:
        """
        Returns a low-latency LLM for the real-time Interviewer Agent.
        When GOOGLE_API_KEY / GEMINI_API_KEY is configured, routes primary turns to
        Google AI Studio Flash-Lite (fast, separate quota from coach) with automatic
        failover to Groq llama-3.3-70b-versatile.
        """
        gemini_url = "https://generativelanguage.googleapis.com/v1beta/openai"
        google_key = (os.environ.get("GOOGLE_API_KEY") or os.environ.get("GEMINI_API_KEY") or "").strip()
        groq_key = (os.environ.get("LLM_API_KEY") or os.environ.get("GROQ_API_KEY") or "").strip()
        groq_key_2 = os.environ.get("GROQ_API_KEY_2", "").strip()
        groq_url = os.environ.get("LLM_BASE_URL") or os.environ.get("GROQ_BASE_URL", "https://api.groq.com/openai/v1")

        primary_gemini_model = os.environ.get("GOOGLE_MODEL_NAME", "gemini-3.1-flash-lite")
        fallback_gemini_model = os.environ.get("GOOGLE_FALLBACK_MODEL", "gemini-flash-lite-latest")
        fast_groq_model = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")

        interviewer_pref = os.environ.get("INTERVIEWER_LLM_PROVIDER", "gemini").lower().strip()

        if interviewer_pref == "gemini" and google_key and not google_key.startswith("your_"):
            fallbacks: list[tuple[str, str, str]] = [
                (gemini_url, google_key, fallback_gemini_model),
            ]
            if groq_key and not groq_key.startswith("your_"):
                fallbacks.append((groq_url, groq_key, fast_groq_model))
            if groq_key_2 and not groq_key_2.startswith("your_"):
                fallbacks.append((groq_url, groq_key_2, fast_groq_model))

            self.logger.info(
                f"Initializing Interviewer LLM (Gemini primary={primary_gemini_model}, "
                f"fallbacks={len(fallbacks)})"
            )
            return ChatOpenAICompatible(
                model_name=primary_gemini_model,
                api_key=google_key,
                base_url=gemini_url,
                temperature=self.temperature,
                fallback_routes=fallbacks,
            )

        if groq_key and not groq_key.startswith("your_"):
            fallbacks = []
            if google_key and not google_key.startswith("your_"):
                fallbacks.append((gemini_url, google_key, primary_gemini_model))
            self.logger.info(f"Initializing Interviewer LLM (Groq fast={fast_groq_model})")
            return ChatOpenAICompatible(
                model_name=fast_groq_model,
                api_key=groq_key,
                base_url=groq_url,
                temperature=self.temperature,
                fallback_routes=fallbacks,
            )

        raise ValueError("No LLM API key configured. Set GOOGLE_API_KEY/GEMINI_API_KEY or GROQ_API_KEY.")

    def get_evaluator_llm(self) -> BaseChatModel:
        """
        Returns the Evaluator / Coach LLM.
        Uses Groq (openai/gpt-oss-120b) primary with automatic failover to Gemini Flash-Lite
        if Groq keys hit rate limits.
        """
        gemini_url = "https://generativelanguage.googleapis.com/v1beta/openai"
        google_key = (os.environ.get("GOOGLE_API_KEY") or os.environ.get("GEMINI_API_KEY") or "").strip()
        primary_gemini_model = os.environ.get("GOOGLE_MODEL_NAME", "gemini-flash-lite-latest")
        fallback_gemini_model = os.environ.get("GOOGLE_FALLBACK_MODEL", "gemini-3.1-flash-lite")

        api_key = (os.environ.get("LLM_API_KEY") or os.environ.get("GROQ_API_KEY") or "").strip()
        if api_key and not api_key.startswith("your_"):
            base_url = os.environ.get("LLM_BASE_URL") or os.environ.get("GROQ_BASE_URL", "https://api.groq.com/openai/v1")
            model_name = os.environ.get("LLM_MODEL") or os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")
            fallbacks: list[tuple[str, str, str]] = []
            if google_key and not google_key.startswith("your_"):
                fallbacks.append((gemini_url, google_key, primary_gemini_model))
                fallbacks.append((gemini_url, google_key, fallback_gemini_model))
            self.logger.info(f"Initializing Evaluator Agent LLM (OpenAI-compatible): {model_name}")
            return ChatOpenAICompatible(
                model_name=model_name,
                api_key=api_key,
                base_url=base_url,
                temperature=self.temperature,
                fallback_routes=fallbacks,
            )

        self.logger.info("No OpenAI-compatible API key set — falling back to Gemini.")
        return self.get_interviewer_llm()


if __name__ == '__main__':
    try:
        llm_service = LLMService()
        llm_instance = llm_service.get_llm()
        logger = llm_service.logger
        logger.info(f"Provider: {llm_service.provider}")
        logger.info(f"Successfully obtained LLM instance: {type(llm_instance)}")

        response = llm_instance.invoke("Hello, how are you?")
        logger.info(f"LLM Response: {response.content}")

    except ValueError as ve:
        print(f"Configuration Error: {ve}")
    except Exception as e:
        print(f"An error occurred: {e}")
