"""OpenAI provider implementation."""

import httpx
from typing import List, Dict, Any
from .base import LLMProvider
from .endpoint_utils import (
    get_openai_compatible_base_url,
    is_custom_endpoint,
)
from .message_parts import to_openai_compatible_messages
from ..settings import get_settings


class OpenAIProvider(LLMProvider):
    """OpenAI API provider."""
    
    BASE_URL = "https://api.openai.com/v1"
    
    def _get_config(self) -> tuple[str, str]:
        settings = get_settings()
        return (
            settings.openai_api_key or "",
            settings.openai_base_url or "",
        )

    async def query(self, model_id: str, messages: List[Dict[str, Any]], timeout: float = 120.0, temperature: float = 0.7) -> Dict[str, Any]:
        api_key, configured_base_url = self._get_config()
        base_url = get_openai_compatible_base_url(configured_base_url, self.BASE_URL)
        custom_endpoint = is_custom_endpoint(configured_base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return {"error": True, "error_message": "OpenAI API key not configured"}
            
        # Strip prefix if present
        model = model_id.removeprefix("openai:")
        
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
                        "temperature": 1.0 if any(x in model for x in ["gpt-5.1", "o1-", "o3-"]) else temperature,
                        "stream": False,
                    }
                )
                
                if response.status_code != 200:
                    return {
                        "error": True, 
                        "error_message": f"OpenAI API error: {response.status_code} - {response.text}"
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
                # Filter for chat models
                for model in data.get("data", []):
                    mid = model["id"].lower()
                    # Filter out non-chat models
                    if any(x in mid for x in ["audio", "realtime", "voice", "tts", "dall-e", "whisper", "embed", "transcribe", "sora"]):
                        continue
                        
                    if "gpt" in mid or "o1" in mid or "o3" in mid:
                        models.append({
                            "id": f"openai:{model['id']}",
                            "name": f"{model['id']} [OpenAI]",
                            "provider": "OpenAI"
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
                else:
                    return {"success": False, "message": f"API error: {response.status_code}"}
        except Exception as e:
            return {"success": False, "message": str(e)}
