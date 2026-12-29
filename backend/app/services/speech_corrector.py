"""Smart Telugu / English / Tenglish Agriculture Speech-to-Text Auto-Correction Engine.

Preserves original transcription, highlights every high-confidence correction,
flags ambiguous words to confirm with the farmer instead of silently altering meaning,
and extracts structured crop, symptom, plant-part, duration, and intent metadata.
"""

import re
from difflib import SequenceMatcher
from typing import Any, Dict, List

from app.data.agri_dictionary import (
    AMBIGUOUS_HINTS,
    CROPS,
    PHRASE_CORRECTIONS,
    PLANT_PARTS,
    SYMPTOMS,
)


def detect_script_mix(text: str) -> str:
    has_telugu = bool(re.search(r"[\u0C00-\u0C7F]", text))
    has_latin = bool(re.search(r"[A-Za-z]", text))
    if has_telugu and has_latin:
        return "tenglish"
    if has_telugu:
        return "telugu"
    if has_latin:
        return "english_or_romanized"
    return "unknown"


def _fuzzy_match_crop(tokens: List[str]) -> tuple[str | None, List[Dict[str, Any]]]:
    suggestions: List[Dict[str, Any]] = []
    # Check exact first
    joined_lower = " ".join(tokens).lower()
    for crop_id, info in CROPS.items():
        for variant in info["variants"]:
            v_low = variant.lower()
            if v_low in joined_lower:
                return crop_id, suggestions

    # Fuzzy fallback only for confirmation (don't silently overwrite ambiguous words!)
    for tok in tokens:
        t_clean = tok.strip(",.?!।").lower()
        if len(t_clean) < 3:
            continue
        for crop_id, info in CROPS.items():
            for variant in info["variants"]:
                ratio = SequenceMatcher(None, t_clean, variant.lower()).ratio()
                if 0.72 <= ratio < 1.0 and t_clean != variant.lower():
                    suggestions.append(
                        {
                            "original": tok,
                            "suggested": info["name_te"],
                            "suggested_en": info["name_en"],
                            "crop_id": crop_id,
                            "score": round(ratio, 2),
                            "question_te": f"మీరు '{tok}' అన్నారు — ఇది '{info['name_te']}' ({info['name_en']}) పంటనా?",
                            "question_en": f"Did you mean '{info['name_en']}' ({info['name_te']}) when you said '{tok}'?",
                            "options_te": [info["name_te"], "కాదు, వేరే పంట"],
                        }
                    )
                    break
            if suggestions:
                break
        if suggestions:
            break
    return None, suggestions


def _extract_duration(text: str) -> str | None:
    low = text.lower()
    patterns = [
        (r"(\d+)\s*(రోజుల|రోజులు|days?|rojulu)", "days"),
        (r"(\d+)\s*(వారాల|వారాలు|weeks?|varalu)", "weeks"),
        (r"(\d+)\s*(నెలల|నెలలు|months?|nelalu)", "months"),
        (r"(నిన్న|yesterday|ninna)", "1 day"),
        (r"(ఈ రోజు|ఇవాళ|today|ee roju)", "today"),
    ]
    for pat, label in patterns:
        m = re.search(pat, low)
        if m:
            if label in ("1 day", "today"):
                return label
            return f"{m.group(1)} {label}"
    return None


def _extract_intent(text: str, crop_id: str | None, symptom_ids: List[str]) -> str:
    low = text.lower()
    if any(w in low for w in ["నమస్కారం", "హలో", "hello", "hi", "namaskaram", "హాయ్"]):
        if not crop_id and not symptom_ids:
            return "greeting"
    if any(w in low for w in ["వాతావరణం", "వర్షం", "ఎండ", "weather", "rain", "humidity"]):
        return "weather_question"
    if any(w in low for w in ["మందు", "చికిత్స", "medicine", "spray", "treatment", "mandu", "pesticide"]):
        return "treatment_question"
    if any(w in low for w in ["నివారణ", "రాకుండా", "prevention", "prevent", "avoid"]):
        return "prevention_question"
    if crop_id and symptom_ids:
        return "disease_check"
    if symptom_ids:
        return "symptom_report"
    if any(w in low for w in ["రోజు", "వార", "నెల", "సగం", "ఎకరం", "days", "weeks", "month", "acre"]):
        return "followup_answer"
    return "general_agri_query"


def correct_speech_text(raw_text: str, language_hint: str = "auto") -> Dict[str, Any]:
    original = (raw_text or "").strip()
    if not original:
        return {
            "original_text": "",
            "corrected_text": "",
            "script_mix": "unknown",
            "corrections": [],
            "ambiguous_items": [],
            "needs_confirmation": False,
            "detected_crop": None,
            "detected_symptoms": [],
            "detected_plant_part": None,
            "detected_duration": None,
            "intent": "unknown",
        }

    script_mix = detect_script_mix(original)
    corrected = original
    corrections: List[Dict[str, Any]] = []
    ambiguous_items: List[Dict[str, Any]] = []

    # 1. Apply phrase-level agriculture dictionary corrections
    for wrong, right, category, confidence in PHRASE_CORRECTIONS:
        # Case-insensitive for ASCII phrases, exact for Telugu
        is_ascii = bool(re.match(r"^[A-Za-z0-9\s]+$", wrong))
        pattern = re.compile(re.escape(wrong), re.IGNORECASE) if is_ascii else re.compile(re.escape(wrong))
        if pattern.search(corrected):
            if confidence == "ambiguous":
                ambiguous_items.append(
                    {
                        "original": wrong,
                        "suggested": right,
                        "question_te": f"మీరు '{wrong}' అన్నారు — మీరు '{right}' గురించి చెబుతున్నారా?",
                        "question_en": f"You said '{wrong}' — did you mean '{right}'?",
                        "options_te": [right, "కాదు, అలాగే ఉంచండి"],
                    }
                )
            else:
                corrected = pattern.sub(right, corrected)
                corrections.append(
                    {
                        "from": wrong,
                        "to": right,
                        "category": category,
                        "confidence": confidence,
                    }
                )

    # Clean duplicate spaces
    corrected = re.sub(r"\s+", " ", corrected).strip()

    # 2. Check ambiguous standalone keywords — ASK farmer rather than silently rewriting
    low_orig = original.lower()
    for amb_word, meta in AMBIGUOUS_HINTS.items():
        if amb_word.lower() in low_orig:
            # Avoid adding duplicate if already flagged
            if not any(a["original"] == amb_word for a in ambiguous_items):
                ambiguous_items.append(
                    {
                        "original": amb_word,
                        "suggested": meta["options_te"][0],
                        "question_te": meta["question_te"],
                        "question_en": f"Please clarify what you meant by '{amb_word}'.",
                        "options_te": meta["options_te"],
                    }
                )

    # 3. Extract crop (checking corrected text first, then original)
    detected_crop = None
    low_corr = corrected.lower()
    for crop_id, info in CROPS.items():
        for variant in info["variants"]:
            if variant.lower() in low_corr:
                # Skip ambiguous bare "బరి"/"పతి" auto-selection if flagged
                if variant in ("బరి", "పతి", "wari") and any(a["original"].lower() == variant.lower() for a in ambiguous_items):
                    continue
                detected_crop = {
                    "id": crop_id,
                    "name_te": info["name_te"],
                    "name_en": info["name_en"],
                }
                break
        if detected_crop:
            break

    # Fuzzy crop suggestion if none matched exactly
    if not detected_crop:
        _, fuzzy_suggestions = _fuzzy_match_crop(corrected.split())
        ambiguous_items.extend(fuzzy_suggestions)

    # 4. Extract symptoms
    detected_symptoms: List[Dict[str, str]] = []
    combined_low = f"{low_orig} {low_corr}"
    for sym in SYMPTOMS:
        if any(kw.lower() in combined_low for kw in sym["keywords"]):
            detected_symptoms.append({"id": sym["id"], "te": sym["te"], "en": sym["en"]})

    # De-duplicate overly generic "spots" if more specific spot symptom is present
    sym_ids = [s["id"] for s in detected_symptoms]
    if ("brown_spots" in sym_ids or "black_spots" in sym_ids) and "spots" in sym_ids:
        detected_symptoms = [s for s in detected_symptoms if s["id"] != "spots"]
        sym_ids = [s["id"] for s in detected_symptoms]

    # 5. Extract plant part
    detected_plant_part = None
    for pp in PLANT_PARTS:
        if any(kw.lower() in combined_low for kw in pp["keywords"]):
            detected_plant_part = {"id": pp["id"], "te": pp["te"], "en": pp["en"]}
            break

    # 6. Extract duration & intent
    duration = _extract_duration(corrected)
    intent = _extract_intent(corrected, detected_crop["id"] if detected_crop else None, sym_ids)

    return {
        "original_text": original,
        "corrected_text": corrected,
        "was_modified": corrected != original,
        "script_mix": script_mix,
        "corrections": corrections,
        "ambiguous_items": ambiguous_items,
        "needs_confirmation": len(ambiguous_items) > 0,
        "detected_crop": detected_crop,
        "detected_symptoms": detected_symptoms,
        "detected_plant_part": detected_plant_part,
        "detected_duration": duration,
        "intent": intent,
    }
