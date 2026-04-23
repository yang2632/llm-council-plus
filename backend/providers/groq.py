"""Grok/xAI provider implementation via an OpenAI-compatible endpoint."""

import httpx
from typing import List, Dict, Any
from .base import LLMProvider
from .endpoint_utils import (
    get_openai_compatible_base_url,
    is_custom_endpoint,
)
from .message_parts import to_openai_compatible_messages
from ..settings import get_settings


class GroqProvider(LLMProvider):
    """Grok/xAI-compatible provider."""
    
    BASE_URL = "https://api.groq.com/openai/v1"
    
    def _get_config(self) -> tuple[str, str]:
        settings = get_settings()
        return (
            settings.groq_api_key or "",
            settings.groq_base_url or "",
        )

    async def query(self, model_id: str, messages: List[Dict[str, Any]], timeout: float = 120.0, temperature: float = 0.7) -> Dict[str, Any]:
        api_key, configured_base_url = self._get_config()
        base_url = get_openai_compatible_base_url(configured_base_url, self.BASE_URL)
        custom_endpoint = is_custom_endpoint(configured_base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return {"error": True, "error_message": "Grok API key not configured"}
            
        # Strip prefix if present
        model = model_id.removeprefix("groq:")
        
        try:
            headers = {"Content-Type": "application/json"}
            if api_key:
                headers["Authorization"] = f"Bearer {api_key}"

            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(
                    f"{base_url}/chat/completions",
                    headers=headers,
                    json={
                        "model": model,
                        "messages": to_openai_compatible_messages(messages),
                        "temperature": temperature,
                        "stream": False,
                    }
                )
                
                if response.status_code != 200:
                    return {
                        "error": True, 
                        "error_message": f"Grok API error: {response.status_code} - {response.text}"
                    }
                    
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                return {"content": content, "error": False}
                
        except Exception as e:
            return {"error": True, "error_message": str(e)}

    async def get_models(self) -> List[Dict[str, Any]]:
        api_key, configured_base_url = self._get_config()
        base_url = get_openai_compatible_base_url(configured_base_url, self.BASE_URL)
        custom_endpoint = is_custom_endpoint(configured_base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return []
            
        try:
            headers = {}
            if api_key:
                headers["Authorization"] = f"Bearer {api_key}"

            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{base_url}/models",
                    headers=headers
                )
                
                if response.status_code != 200:
                    return []
                    
                data = response.json()
                models = []
                for model in data.get("data", []):
                    model_id = model["id"]
                    mid = model_id.lower()
                    # Filter out non-chat models (audio, image, etc.)
                    if any(x in mid for x in ["whisper", "tts", "image", "imagine", "vision", "embed"]):
                        continue
                        
                    models.append({
                        "id": f"groq:{model['id']}",
                        "name": f"{model['id']} [Grok]",
                        "provider": "Groq",
                        "context_length": model.get("context_window", 8192) # Fallback if missing
                    })
                return sorted(models, key=lambda x: x["name"])
                
        except Exception:
            return []

    async def validate_key(self, api_key: str = "", base_url: str | None = None) -> Dict[str, Any]:
        resolved_base_url = get_openai_compatible_base_url(base_url, self.BASE_URL)
        custom_endpoint = is_custom_endpoint(base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return {"success": False, "message": "No API key provided or configured"}

        try:
            headers = {}
            if api_key:
                headers["Authorization"] = f"Bearer {api_key}"

            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    f"{resolved_base_url}/models",
                    headers=headers
                )
                
                if response.status_code == 200:
                    return {"success": True, "message": "连接成功"}
                elif response.status_code == 401:
                    return {"success": False, "message": "API key 无效"}
                else:
                    return {"success": False, "message": f"Grok API error: {response.status_code}"}
        except Exception as e:
            return {"success": False, "message": str(e)}
