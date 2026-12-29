"""Real Google Gemini REST adapter.

NO demo or sample-data fallback: raises AIServiceUnavailableError if GEMINI_API_KEY
is missing or if the live API call fails.
"""

import base64
import json
import re
from typing import Any, Dict, List, Optional
import httpx

from app.adapters.base import (
    AIServiceUnavailableError,
    ChatAdvisorAdapter,
    VisionDiseaseAdapter,
)
from app.config import GEMINI_API_KEY, GEMINI_MODEL

GEMINI_ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"


def _extract_response_text(body: Dict[str, Any]) -> str:
    parts = body["candidates"][0]["content"].get("parts", [])
    for part in parts:
        if not part.get("thought") and isinstance(part.get("text"), str):
            return part["text"]
    return parts[0]["text"]


async def _post_gemini_with_retry(payload: Dict[str, Any], timeout: float) -> tuple[Dict[str, Any], str]:
    """Post to configured Gemini model with header auth, brief retry, and verified fallbacks."""
    import asyncio

    models_to_try = [GEMINI_MODEL]
    for fallback_model in ("gemini-flash-lite-latest", "gemini-3-flash-preview"):
        if fallback_model not in models_to_try:
            models_to_try.append(fallback_model)

    last_resp = None
    async with httpx.AsyncClient(timeout=timeout) as client:
        for model in models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            for attempt in range(2):
                try:
                    resp = await client.post(
                        url,
                        headers={"x-goog-api-key": GEMINI_API_KEY},
                        json=payload,
                    )
                except httpx.TimeoutException:
                    if attempt == 0:
                        await asyncio.sleep(0.5)
                        continue
                    break

                if resp.status_code == 200:
                    return resp.json(), model
                last_resp = resp
                if resp.status_code in (429, 500, 502, 503, 504) and attempt == 0:
                    await asyncio.sleep(0.8)
                    continue
                if resp.status_code in (404, 429, 500, 502, 503, 504):
                    break  # try next verified fallback model
                resp.raise_for_status()

    if last_resp is not None:
        raise httpx.HTTPStatusError(
            f"Gemini returned HTTP {last_resp.status_code}",
            request=last_resp.request,
            response=last_resp,
        )
    raise TimeoutError("Gemini request timed out")


def _extract_json_block(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if m:
        cleaned = m.group(1).strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


class GeminiVisionAdapter(VisionDiseaseAdapter):
    provider_name = "gemini"

    async def analyze_image(
        self,
        image_bytes: bytes,
        mime_type: str,
        plant_part: str = "",
        crop_hint: str = "",
        crop_age: str = "",
        symptoms: str = "",
        previous_treatment: str = "",
        farmer_notes: str = "",
        district: str = "",
        weather_context: Optional[Dict[str, Any]] = None,
        language: str = "te",
    ) -> Dict[str, Any]:
        if not GEMINI_API_KEY:
            raise AIServiceUnavailableError(
                "AI విశ్లేషణ సేవ ప్రస్తుతం కాన్ఫిగర్ చేయబడలేదు. దయచేసి backend/.env లో GEMINI_API_KEY జోడించండి."
            )

        b64 = base64.b64encode(image_bytes).decode("utf-8")
        weather_summary = ""
        if weather_context and weather_context.get("current"):
            c = weather_context["current"]
            weather_summary = (
                f"Temp: {c.get('temp_c')}C, Humidity: {c.get('humidity')}%, "
                f"Rain prob: {c.get('rain_prob')}%, Wind: {c.get('wind_kmh')} km/h"
            )

        prompt = f"""You are CROP DOCTOR, an expert, honest, safety-first agricultural advisor for farmers in Andhra Pradesh, India.
Analyze the ENTIRE uploaded photograph carefully.
Context provided by the farmer:
- Plant part: {plant_part or "not specified"}
- Crop name: {crop_hint or "not specified"}
- Crop age: {crop_age or "not specified"}
- Farmer-reported symptoms: {symptoms or "not specified"}
- Previous treatments applied: {previous_treatment or "not specified"}
- Additional notes: {farmer_notes or "none"}
- District: {district or "not specified"}
- Live weather: {weather_summary or "not available"}

STRICT SAFETY & HONESTY RULES:
1. NEVER claim a disease is 100% confirmed from a photograph alone.
2. NEVER invent pesticide dosages. Recommend verifying CIB&RC product labels and consulting the local RSK/RBK Agricultural Officer.
3. Include cultural, biological, and chemical categories responsibly in E_treatment_methods.
4. Keep Telugu simple, clear, and farmer-friendly.
5. Return ONLY valid JSON with these exact keys:
{{
  "crop_id": "string",
  "crop_name_te": "string",
  "crop_name_en": "string",
  "disease_name_te": "string",
  "disease_name_en": "string",
  "scientific_name": "string",
  "confidence": 0.0,
  "uncertainty_note_te": "string",
  "uncertainty_note_en": "string",
  "severity": "low|moderate|high",
  "severity_explanation_te": "string",
  "severity_explanation_en": "string",
  "visual_findings_te": ["string"],
  "visual_findings_en": ["string"],
  "sections_te": {{
    "A_disease_name": "string", "B_symptoms": "string", "C_causes": "string", "D_immediate_actions": "string",
    "E_treatment_methods": "string", "F_medicines": "string", "G_usage_instructions": "string",
    "H_precautions": "string", "I_prevent_spread": "string", "J_future_prevention": "string"
  }},
  "sections_en": {{
    "A_disease_name": "string", "B_symptoms": "string", "C_causes": "string", "D_immediate_actions": "string",
    "E_treatment_methods": "string", "F_medicines": "string", "G_usage_instructions": "string",
    "H_precautions": "string", "I_prevent_spread": "string", "J_future_prevention": "string"
  }},
  "similar_diseases_te": ["string"],
  "similar_diseases_en": ["string"],
  "farmer_friendly_te": ["string"],
  "farmer_friendly_en": ["string"],
  "followup_questions_te": ["string"],
  "followup_questions_en": ["string"]
}}"""

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": mime_type or "image/jpeg", "data": b64}},
                    ]
                }
            ],
            "generationConfig": {"temperature": 0.25, "responseMimeType": "application/json"},
        }

        try:
            body, used_model = await _post_gemini_with_retry(payload, timeout=35.0)
            text_out = _extract_response_text(body)
            parsed = _extract_json_block(text_out)
        except httpx.HTTPStatusError as exc:
            raise AIServiceUnavailableError(
                f"AI విశ్లేషణ సేవ ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు (HTTP {exc.response.status_code})."
            ) from exc
        except Exception as exc:
            raise AIServiceUnavailableError(
                f"AI విశ్లేషణ సేవ ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు ({type(exc).__name__})."
            ) from exc

        parsed["is_demo"] = False
        parsed["provider"] = f"gemini:{used_model}"
        parsed["disease_id"] = (parsed.get("disease_name_en") or "analysis").lower().replace(" ", "_")[:48]
        parsed["plant_part"] = plant_part
        parsed["affected_regions"] = parsed.get("affected_regions") or []
        return parsed


class GeminiChatAdvisorAdapter(ChatAdvisorAdapter):
    provider_name = "gemini"

    async def respond(
        self,
        message: str,
        corrected_info: Dict[str, Any],
        context: Dict[str, Any],
        history: List[Dict[str, str]],
        weather_context: Optional[Dict[str, Any]] = None,
        language: str = "te",
    ) -> Dict[str, Any]:
        if not GEMINI_API_KEY:
            raise AIServiceUnavailableError(
                "AI సలహాదారు సేవ ప్రస్తుతం కాన్ఫిగర్ చేయబడలేదు."
            )

        updated_ctx = dict(context or {})
        if corrected_info.get("detected_crop"):
            updated_ctx["crop"] = corrected_info["detected_crop"]["id"]
            updated_ctx["crop_te"] = corrected_info["detected_crop"]["name_te"]
            updated_ctx["crop_en"] = corrected_info["detected_crop"]["name_en"]
        if corrected_info.get("detected_symptoms"):
            existing = {s["id"]: s for s in updated_ctx.get("symptoms", [])}
            for s in corrected_info["detected_symptoms"]:
                existing[s["id"]] = s
            updated_ctx["symptoms"] = list(existing.values())
        if corrected_info.get("detected_duration"):
            updated_ctx["duration"] = corrected_info["detected_duration"]
        if corrected_info.get("detected_plant_part"):
            updated_ctx["plant_part"] = corrected_info["detected_plant_part"]["id"]

        hist_text = "\n".join(f"{h['role']}: {h['content']}" for h in history[-8:])
        prompt = f"""You are CROP DOCTOR, a helpful Telugu agricultural advisor for Andhra Pradesh farmers.
Known conversation context:
{json.dumps(updated_ctx, ensure_ascii=False)}

Conversation history:
{hist_text}

Latest farmer message: {message}
Live weather context: {json.dumps(weather_context.get('current') if weather_context else {}, ensure_ascii=False)}

Rules:
- Never invent chemical dosages. Recommend verifying CIB&RC product labels and consulting local RSK/RBK Agricultural Officer.
- Never claim certainty without confirmation.
- Ask 1 helpful follow-up question in simple Telugu if needed.
- Return ONLY JSON:
{{
  "reply_te": "string",
  "reply_en": "string",
  "followup_question_te": "string",
  "followup_question_en": "string",
  "quick_replies_te": ["string"],
  "quick_replies_en": ["string"]
}}"""

        try:
            body, used_model = await _post_gemini_with_retry(
                {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
                },
                timeout=25.0,
            )
            text_out = _extract_response_text(body)
            parsed = _extract_json_block(text_out)
        except httpx.HTTPStatusError as exc:
            raise AIServiceUnavailableError(
                f"AI సలహాదారు సేవ ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు (HTTP {exc.response.status_code})."
            ) from exc
        except Exception as exc:
            raise AIServiceUnavailableError(
                f"AI సలహాదారు సేవ ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు ({type(exc).__name__})."
            ) from exc

        reply_te = (parsed.get("reply_te") or "").strip()
        reply_en = (parsed.get("reply_en") or "").strip()
        fq_te = (parsed.get("followup_question_te") or "").strip()
        fq_en = (parsed.get("followup_question_en") or "").strip()
        if fq_te and fq_te not in reply_te:
            reply_te = f"{reply_te}\n\n{fq_te}".strip()
        if fq_en and fq_en not in reply_en:
            reply_en = f"{reply_en}\n\n{fq_en}".strip()

        return {
            "is_demo": False,
            "provider": f"gemini:{used_model}",
            "reply_te": reply_te,
            "reply_en": reply_en,
            "followup_question_te": fq_te,
            "followup_question_en": fq_en,
            "quick_replies_te": parsed.get("quick_replies_te") or [],
            "quick_replies_en": parsed.get("quick_replies_en") or [],
            "updated_context": updated_ctx,
        }
