"""CROP DOCTOR FastAPI Backend — Production-clean, zero hardcoded demo/sample records."""

import base64
import io
import uuid
from datetime import datetime
from typing import Any, Dict, Optional

from pathlib import Path
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image
from pydantic import BaseModel, Field

from app.adapters.base import AIServiceUnavailableError
from app.adapters.gemini_adapter import GeminiChatAdvisorAdapter, GeminiVisionAdapter
from app.adapters.weather_adapter import OpenMeteoWeatherAdapter, WeatherUnavailableError
from app.config import CORS_ORIGINS, GEMINI_MODEL, get_active_provider
from app.data.agri_dictionary import CROPS
from app.data.ap_districts import AP_DISTRICTS, find_district
from app.data.knowledge_base import PREVENTION_TIPS
from app.db import (
    delete_report,
    get_conn,
    get_or_create_conversation,
    get_report,
    init_db,
    list_reports,
    save_chat_turn,
    save_report,
)
from app.services.speech_corrector import correct_speech_text

app = FastAPI(title="CROP DOCTOR API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

weather_adapter = OpenMeteoWeatherAdapter()
vision_adapter = GeminiVisionAdapter()
chat_adapter = GeminiChatAdvisorAdapter()


@app.on_event("startup")
def on_startup():
    init_db()


def _make_thumbnail_data_url(image_bytes: bytes, mime_type: str) -> str:
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img.thumbnail((640, 640))
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=78)
        encoded = base64.b64encode(buf.getvalue()).decode("utf-8")
        return f"data:image/jpeg;base64,{encoded}"
    except Exception:
        encoded = base64.b64encode(image_bytes).decode("utf-8")
        return f"data:{mime_type or 'image/jpeg'};base64,{encoded}"


# --- Pydantic Schemas ---
class SpeechCorrectRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    language_hint: str = "auto"


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2500)
    lang: str = "te"


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    conversation_id: Optional[str] = None
    language: str = "te"
    district: str = ""
    confirmed_text: Optional[str] = None


class ReminderCreate(BaseModel):
    report_id: Optional[str] = None
    title_te: str = Field(..., min_length=1, max_length=200)
    title_en: Optional[str] = ""
    due_date: str = ""
    notes_te: Optional[str] = ""


class ReminderPatch(BaseModel):
    completed: bool


class TimelineCreate(BaseModel):
    crop_name_te: str = ""
    crop_name_en: Optional[str] = ""
    title_te: str = Field(..., min_length=1, max_length=200)
    details_te: Optional[str] = ""
    severity: Optional[str] = ""
    report_id: Optional[str] = None


class ExpertRequestCreate(BaseModel):
    report_id: Optional[str] = None
    farmer_name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=6, max_length=20)
    district: str = ""
    crop_name: Optional[str] = ""
    urgency: str = ""
    question: str = Field(..., min_length=2, max_length=1000)


# --- Routes ---
@app.get("/api/health")
def health():
    provider = get_active_provider()
    configured = provider == "gemini"
    return {
        "status": "ok",
        "service": "CROP DOCTOR API",
        "provider": provider,
        "ai_configured": configured,
        "is_demo": False,
        "model": GEMINI_MODEL if configured else "",
        "version": "1.0.0",
    }


@app.get("/api/districts")
def get_districts():
    return {"districts": AP_DISTRICTS}


@app.get("/api/crops")
def get_crops():
    return {
        "crops": [
            {"id": cid, "name_te": meta["name_te"], "name_en": meta["name_en"]}
            for cid, meta in CROPS.items()
        ]
    }


@app.get("/api/tips")
def get_tips():
    return {"tips": PREVENTION_TIPS}


@app.get("/api/weather")
async def get_weather(
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    district: Optional[str] = None,
    crop: str = "",
):
    if (lat is None or lon is None) and not (district and district.strip()):
        raise HTTPException(
            status_code=400,
            detail="దయచేసి మీ లొకేషన్ అనుమతి ఇవ్వండి లేదా జిల్లాను ఎంచుకోండి.",
        )

    matched_district = None
    if district and district.strip():
        matched_district = find_district(district_id=district)
        if matched_district is None and (lat is None or lon is None):
            raise HTTPException(status_code=404, detail="ఎంచుకున్న జిల్లా కనుగొనబడలేదు.")

    if matched_district is None and lat is not None and lon is not None:
        matched_district = find_district(lat=lat, lon=lon)

    use_lat = lat if lat is not None else matched_district["lat"]
    use_lon = lon if lon is not None else matched_district["lon"]
    try:
        return await weather_adapter.get_weather_and_risks(
            lat=use_lat,
            lon=use_lon,
            district_name_te=matched_district["name_te"],
            district_name_en=matched_district["name_en"],
            crop=crop,
        )
    except WeatherUnavailableError:
        raise HTTPException(
            status_code=503,
            detail="వాతావరణ సమాచారం ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు.",
        )


@app.post("/api/speech/correct")
def speech_correct(req: SpeechCorrectRequest):
    return correct_speech_text(req.text, req.language_hint)


@app.post("/api/tts")
async def synthesize_speech(req: TtsRequest):
    """Generate natural Telugu (ShrutiNeural) or Indian English (NeerjaNeural) MP3 audio."""
    import re
    import edge_tts

    cleaned = re.sub(r"[#*_`•]+", " ", req.text)
    cleaned = re.sub(r"[❓✓⚠💧📅🌾🔍🌿🏛📞]+", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="ధ్వని కోసం టెక్స్ట్ ఖాళీగా ఉంది.")

    # Auto-detect Telugu script if lang=='te' but text is purely ASCII, or honor explicit toggle
    has_telugu = bool(re.search(r"[\u0C00-\u0C7F]", cleaned))
    if req.lang == "en" or not has_telugu:
        voice = "en-IN-NeerjaNeural"
    else:
        voice = "te-IN-ShrutiNeural"

    try:
        comm = edge_tts.Communicate(cleaned, voice)
        audio_bytes = bytearray()
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                audio_bytes.extend(chunk["data"])
        if not audio_bytes:
            raise RuntimeError("Empty audio stream")
        return Response(content=bytes(audio_bytes), media_type="audio/mpeg")
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"వాయిస్ ప్లేబ్యాక్ సేవ ప్రస్తుతం అందుబాటులో లేదు ({type(exc).__name__}).",
        )


@app.post("/api/analyze")
async def analyze_crop_image(
    image: UploadFile = File(...),
    plant_part: str = Form(""),
    crop_hint: str = Form(""),
    crop_age: str = Form(""),
    symptoms: str = Form(""),
    previous_treatment: str = Form(""),
    farmer_notes: str = Form(""),
    district: str = Form(""),
    language: str = Form("te"),
    conversation_id: Optional[str] = Form(None),
):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="దయచేసి చెల్లుబాటు అయ్యే ఫోటో ఫైల్ (JPG/PNG/WEBP) అప్‌లోడ్ చేయండి.",
        )

    image_bytes = await image.read()
    if len(image_bytes) == 0:
        raise HTTPException(status_code=400, detail="ఖాళీ ఫోటో ఫైల్ అప్‌లోడ్ చేయబడింది.")
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="ఫోటో పరిమాణం 10 MB కంటే తక్కువగా ఉండాలి.")

    try:
        Image.open(io.BytesIO(image_bytes)).verify()
    except Exception:
        raise HTTPException(status_code=400, detail="ఫోటోను చదవలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.")

    # Only fetch weather if farmer actually provided a district
    weather_ctx = None
    district_label = ""
    if district.strip():
        d = find_district(district_id=district)
        if d:
            district_label = d["name_te"]
            try:
                weather_ctx = await weather_adapter.get_weather_and_risks(
                    lat=d["lat"], lon=d["lon"], district_name_te=d["name_te"], district_name_en=d["name_en"], crop=crop_hint
                )
            except WeatherUnavailableError:
                weather_ctx = None

    corrected_notes = correct_speech_text(farmer_notes) if farmer_notes.strip() else None
    notes_for_ai = corrected_notes["corrected_text"] if corrected_notes else ""

    try:
        report = await vision_adapter.analyze_image(
            image_bytes=image_bytes,
            mime_type=image.content_type,
            plant_part=plant_part,
            crop_hint=crop_hint,
            crop_age=crop_age,
            symptoms=symptoms,
            previous_treatment=previous_treatment,
            farmer_notes=notes_for_ai,
            district=district_label,
            weather_context=weather_ctx,
            language=language,
        )
    except AIServiceUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    report["weather_snapshot"] = weather_ctx.get("current") if weather_ctx else None
    report["note_correction"] = corrected_notes

    data_url = _make_thumbnail_data_url(image_bytes, image.content_type)
    saved = save_report(
        report=report,
        image_data_url=data_url,
        farmer_notes=notes_for_ai or farmer_notes,
        district=district_label,
        conversation_id=conversation_id,
    )
    return saved


@app.post("/api/chat")
async def chat_with_advisor(req: ChatRequest):
    conv = get_or_create_conversation(req.conversation_id)
    raw_msg = req.message.strip()
    corrected_info = correct_speech_text(req.confirmed_text or raw_msg, req.language)

    if req.confirmed_text:
        corrected_info["original_text"] = raw_msg
        corrected_info["corrected_text"] = req.confirmed_text

    weather_ctx = None
    if req.district.strip():
        d = find_district(district_id=req.district)
        if d:
            try:
                weather_ctx = await weather_adapter.get_weather_and_risks(
                    lat=d["lat"], lon=d["lon"], district_name_te=d["name_te"], district_name_en=d["name_en"], crop=conv["context"].get("crop", "")
                )
            except WeatherUnavailableError:
                weather_ctx = None

    history = [
        {"role": m["role"], "content": (m["corrected_text"] or m["content_te"] or "").strip()}
        for m in conv["messages"]
        if (m["corrected_text"] or m["content_te"] or "").strip()
    ]

    ai_configured = get_active_provider() == "gemini"
    ai_error = ""
    reply: Dict[str, Any] = {
        "is_demo": False,
        "provider": "gemini" if ai_configured else "unconfigured",
        "ai_configured": ai_configured,
        "reply_te": "",
        "reply_en": "",
        "followup_question_te": "",
        "followup_question_en": "",
        "quick_replies_te": [],
        "quick_replies_en": [],
        "updated_context": conv["context"],
    }

    if ai_configured:
        try:
            ai_res = await chat_adapter.respond(
                message=corrected_info["corrected_text"],
                corrected_info=corrected_info,
                context=conv["context"],
                history=history,
                weather_context=weather_ctx,
                language=req.language,
            )
            reply = {**ai_res, "ai_configured": True}
        except AIServiceUnavailableError as exc:
            ai_error = str(exc)
    else:
        ai_error = "AI సలహాదారు సేవ ప్రస్తుతం కాన్ఫిగర్ చేయబడలేదు. మీ మాట ఆటో-కరెక్షన్ పూర్తయింది; లైవ్ AI సమాధానాల కోసం backend/.env లో GEMINI_API_KEY జోడించండి."

    save_chat_turn(
        conv_id=conv["id"],
        user_original=corrected_info["original_text"],
        user_corrected=corrected_info["corrected_text"],
        assistant_te=reply.get("reply_te", ""),
        assistant_en=reply.get("reply_en", ""),
        meta=corrected_info,
        updated_context=reply.get("updated_context", conv["context"]),
    )

    return {
        "conversation_id": conv["id"],
        "speech_analysis": corrected_info,
        "ai_error": ai_error,
        **reply,
    }


@app.get("/api/conversations/{conversation_id}")
def get_conversation(conversation_id: str):
    return get_or_create_conversation(conversation_id)


@app.get("/api/reports")
def api_list_reports(search: str = Query("", max_length=100), limit: int = 50):
    return {"reports": list_reports(search=search, limit=limit)}


@app.get("/api/reports/compare")
def api_compare_reports(a: str, b: str):
    ra = get_report(a)
    rb = get_report(b)
    if not ra or not rb:
        raise HTTPException(status_code=404, detail="పోల్చడానికి ఎంచుకున్న నివేదికలు కనుగొనబడలేదు.")
    return {"report_a": ra, "report_b": rb}


@app.get("/api/reports/{report_id}")
def api_get_report(report_id: str):
    r = get_report(report_id)
    if not r:
        raise HTTPException(status_code=404, detail="నివేదిక కనుగొనబడలేదు.")
    return r


@app.delete("/api/reports/{report_id}")
def api_delete_report(report_id: str):
    if not delete_report(report_id):
        raise HTTPException(status_code=404, detail="నివేదిక కనుగొనబడలేదు.")
    return {"deleted": True}


@app.get("/api/timeline")
def api_get_timeline():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM timeline_events ORDER BY created_at DESC LIMIT 80").fetchall()
    conn.close()
    return {"events": [dict(r) for r in rows]}


@app.post("/api/timeline")
def api_create_timeline_event(item: TimelineCreate):
    conn = get_conn()
    eid = str(uuid.uuid4())
    ts = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO timeline_events (id, crop_name_te, crop_name_en, event_type, title_te, title_en, details_te, severity, report_id, created_at)
        VALUES (?, ?, ?, 'observation', ?, ?, ?, ?, ?, ?)
        """,
        (eid, item.crop_name_te, item.crop_name_en or "", item.title_te, item.title_te, item.details_te or "", item.severity or "", item.report_id, ts),
    )
    conn.commit()
    conn.close()
    return {"id": eid, "created_at": ts, "status": "ok"}


@app.get("/api/reminders")
def api_get_reminders():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM reminders ORDER BY completed ASC, due_date ASC").fetchall()
    conn.close()
    return {"reminders": [{**dict(r), "completed": bool(r["completed"])} for r in rows]}


@app.post("/api/reminders")
def api_create_reminder(item: ReminderCreate):
    conn = get_conn()
    rid = str(uuid.uuid4())
    ts = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO reminders (id, report_id, title_te, title_en, due_date, notes_te, completed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
        """,
        (rid, item.report_id, item.title_te, item.title_en or "", item.due_date, item.notes_te or "", ts),
    )
    conn.commit()
    conn.close()
    return {"id": rid, "completed": False, "created_at": ts, **item.model_dump()}


@app.patch("/api/reminders/{reminder_id}")
def api_patch_reminder(reminder_id: str, item: ReminderPatch):
    conn = get_conn()
    cur = conn.execute("UPDATE reminders SET completed = ? WHERE id = ?", (1 if item.completed else 0, reminder_id))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="రిమైండర్ కనుగొనబడలేదు.")
    return {"id": reminder_id, "completed": item.completed}


@app.delete("/api/reminders/{reminder_id}")
def api_delete_reminder(reminder_id: str):
    conn = get_conn()
    cur = conn.execute("DELETE FROM reminders WHERE id = ?", (reminder_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="రిమైండర్ కనుగొనబడలేదు.")
    return {"deleted": True}


@app.post("/api/expert-consult")
def api_create_expert_consult(item: ExpertRequestCreate):
    conn = get_conn()
    eid = str(uuid.uuid4())
    ts = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO expert_requests (id, report_id, farmer_name, phone, district, crop_name, urgency, question, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?)
        """,
        (eid, item.report_id, item.farmer_name, item.phone, item.district, item.crop_name or "", item.urgency, item.question, ts),
    )
    conn.commit()
    conn.close()
    return {
        "id": eid,
        "status": "submitted",
        "created_at": ts,
        "message_te": "మీ అభ్యర్థన నమోదు చేయబడింది.",
        "message_en": "Your request has been saved.",
    }


@app.get("/api/expert-consult")
def api_list_expert_consult():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM expert_requests ORDER BY created_at DESC LIMIT 30").fetchall()
    conn.close()
    return {"requests": [dict(r) for r in rows]}


# --- Serve built React frontend (single-URL deployment for phones, laptops & cloud) ---
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (FRONTEND_DIST / full_path).resolve()
        if (
            full_path
            and candidate.is_file()
            and str(candidate).startswith(str(FRONTEND_DIST.resolve()))
        ):
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
