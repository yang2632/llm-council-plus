"""Google Gemini provider implementation."""

import httpx
from typing import List, Dict, Any
from .base import LLMProvider
from .endpoint_utils import (
    get_openai_compatible_base_url,
    is_custom_endpoint,
)
from ..settings import get_settings


class GoogleProvider(LLMProvider):
    """Google Gemini API provider."""
    
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
    
    def _get_config(self) -> tuple[str, str]:
        settings = get_settings()
        return (
            settings.google_api_key or "",
            settings.google_base_url or "",
        )

    async def query(self, model_id: str, messages: List[Dict[str, str]], timeout: float = 120.0, temperature: float = 0.7) -> Dict[str, Any]:
        api_key, configured_base_url = self._get_config()
        custom_endpoint = is_custom_endpoint(configured_base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return {"error": True, "error_message": "Google API key not configured"}
            
        model = model_id.removeprefix("google:")

        try:
            if custom_endpoint:
                base_url = get_openai_compatible_base_url(configured_base_url)
                headers = {"Content-Type": "application/json"}
                if api_key:
                    headers["Authorization"] = f"Bearer {api_key}"

                async with httpx.AsyncClient(timeout=timeout) as client:
                    response = await client.post(
                        f"{base_url}/chat/completions",
                        headers=headers,
                        json={
                            "model": model,
                            "messages": messages,
                            "temperature": temperature,
                            "stream": False,
                        },
                    )

                    if response.status_code != 200:
                        return {
                            "error": True,
                            "error_message": f"Google API error: {response.status_code} - {response.text}",
                        }

                    data = response.json()
                    content = data["choices"][0]["message"]["content"]
                    return {"content": content, "error": False}

            # Convert messages to Gemini format for the official API
            contents = []
            system_instruction = None

            for msg in messages:
                if msg["role"] == "system":
                    system_instruction = {"parts": [{"text": msg["content"]}]}
                elif msg["role"] == "user":
                    contents.append({"role": "user", "parts": [{"text": msg["content"]}]})
                elif msg["role"] == "assistant":
                    contents.append({"role": "model", "parts": [{"text": msg["content"]}]})

            async with httpx.AsyncClient(timeout=timeout) as client:
                payload = {
                    "contents": contents,
                    "generationConfig": {
                        "temperature": temperature
                    }
                }
                if system_instruction:
                    payload["system_instruction"] = system_instruction
                    
                response = await client.post(
                    f"{self.BASE_URL}/{model}:generateContent",
                    params={"key": api_key},
                    headers={"Content-Type": "application/json"},
                    json=payload
                )
                
                if response.status_code != 200:
                    return {
                        "error": True, 
                        "error_message": f"Google API error: {response.status_code} - {response.text}"
                    }
                    
                data = response.json()
                try:
                    content = data["candidates"][0]["content"]["parts"][0]["text"]
                    return {"content": content, "error": False}
                except (KeyError, IndexError):
                    return {"error": True, "error_message": "Unexpected response format from Google API"}
                
        except Exception as e:
            return {"error": True, "error_message": str(e)}

    async def get_models(self) -> List[Dict[str, Any]]:
        api_key, configured_base_url = self._get_config()
        custom_endpoint = is_custom_endpoint(configured_base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return []
            
        try:
            if custom_endpoint:
                base_url = get_openai_compatible_base_url(configured_base_url)
                headers = {}
                if api_key:
                    headers["Authorization"] = f"Bearer {api_key}"

                async with httpx.AsyncClient(timeout=10.0) as client:
                    response = await client.get(
                        f"{base_url}/models",
                        headers=headers,
                    )

                    if response.status_code != 200:
                        return []

                    data = response.json()
                    models = []

                    for model in data.get("data", []):
                        model_id = model.get("id", "")
                        if not model_id:
                            continue

                        mid = model_id.lower()
                        if any(x in mid for x in ["embed", "audio", "tts", "whisper", "transcribe"]):
                            continue
                        if "/" in model_id:
                            continue

                        models.append({
                            "id": f"google:{model_id}",
                            "name": f"{model_id} [Gemini]",
                            "provider": "Google",
                        })

                    return sorted(models, key=lambda x: x["name"])

            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    self.BASE_URL,
                    params={"key": api_key, "pageSize": 100}
                )
                
                if response.status_code != 200:
                    return []
                    
                data = response.json()
                models = []
                
                for model in data.get("models", []):
                    # Filter for models that support content generation
                    if "generateContent" in model.get("supportedGenerationMethods", []):
                        # Clean up ID (remove models/ prefix)
                        model_id = model["name"].removeprefix("models/")
                        
                        # Extra safety check for embeddings/vision-only if they sneak in
                        if "embed" in model_id.lower() or "vision" in model_id.lower():
                            continue
                            
                        models.append({
                            "id": f"google:{model_id}",
                            "name": f"{model.get('displayName', model_id)} [Google]",
                            "provider": "Google"
                        })
                
                return sorted(models, key=lambda x: x["name"])
                
        except Exception:
            return []

    async def validate_key(self, api_key: str = "", base_url: str | None = None) -> Dict[str, Any]:
        custom_endpoint = is_custom_endpoint(base_url, self.BASE_URL)

        if not api_key and not custom_endpoint:
            return {"success": False, "message": "No API key provided or configured"}

        try:
            if custom_endpoint:
                resolved_base_url = get_openai_compatible_base_url(base_url)
                headers = {}
                if api_key:
                    headers["Authorization"] = f"Bearer {api_key}"

                async with httpx.AsyncClient(timeout=10.0) as client:
                    response = await client.get(
                        f"{resolved_base_url}/models",
                        headers=headers,
                    )

                    if response.status_code == 200:
                        return {"success": True, "message": "连接成功"}

                    try:
                        error_data = response.json()
                        return {"success": False, "message": error_data.get("detail", f"Error {response.status_code}")}
                    except Exception:
                        return {"success": False, "message": f"Error {response.status_code}: {response.text[:200]}"}

            # Test by listing models (more robust than generating content with a specific model)
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    self.BASE_URL,
                    params={"key": api_key, "pageSize": 1}
                )
                
                if response.status_code == 200:
                    return {"success": True, "message": "API key is valid"}
                else:
                    try:
                        error_data = response.json()
                        if "error" in error_data:
                            message = error_data['error'].get('message', 'Unknown error')
                            return {"success": False, "message": f"Error {response.status_code}: {message}"}
                        else:
                            return {"success": False, "message": f"Error {response.status_code}: {str(error_data)[:200]}"}
                    except:
                        return {"success": False, "message": f"Error {response.status_code}: {response.text[:200]}"}
        except Exception as e:
            return {"success": False, "message": str(e)}
