"""Live weather adapter: Open-Meteo primary + MET Norway secondary live fallback.

IMPORTANT: Zero hardcoded, sample, demo, or fallback numerical weather values.
Every displayed metric must come directly from a successful live meteorological API response
for the farmer's exact coordinates.
"""

from collections import defaultdict
from typing import Any, Dict, List, Optional
import httpx

from app.adapters.base import WeatherAdapter
from app.config import OPEN_METEO_ENABLED

WMO_WEATHER_MAP = {
    0: ("నిర్మలమైన ఆకాశం", "Clear sky"),
    1: ("ఎక్కువగా నిర్మలంగా ఉంది", "Mainly clear"),
    2: ("కొంత మేఘావృతం", "Partly cloudy"),
    3: ("మేఘావృతం", "Overcast"),
    45: ("మంచు / పొగమంచు", "Foggy"),
    48: ("దట్టమైన మంచు", "Depositing rime fog"),
    51: ("తేలికపాటి జల్లులు", "Light drizzle"),
    53: ("జల్లులు", "Moderate drizzle"),
    55: ("భారీ జల్లులు", "Dense drizzle"),
    61: ("తేలికపాటి వర్షం", "Light rain"),
    63: ("మధ్యస్థ వర్షం", "Moderate rain"),
    65: ("భారీ వర్షం", "Heavy rain"),
    80: ("అక్కడక్కడా జల్లులు", "Rain showers"),
    81: ("మధ్యస్థ జల్లులు", "Moderate rain showers"),
    82: ("అతి భారీ జల్లులు", "Violent rain showers"),
    95: ("ఉరుములతో కూడిన వర్షం", "Thunderstorm"),
    96: ("ఉరుములు & వడగండ్ల వాన", "Thunderstorm with hail"),
}

MET_SYMBOL_MAP = {
    "clearsky": ("నిర్మలమైన ఆకాశం", "Clear sky"),
    "fair": ("ఎక్కువగా నిర్మలంగా ఉంది", "Mostly clear"),
    "partlycloudy": ("కొంత మేఘావృతం", "Partly cloudy"),
    "cloudy": ("మేఘావృతం", "Cloudy"),
    "fog": ("మంచు / పొగమంచు", "Foggy"),
    "lightrain": ("తేలికపాటి వర్షం", "Light rain"),
    "rain": ("వర్షం", "Rain"),
    "heavyrain": ("భారీ వర్షం", "Heavy rain"),
    "lightrainshowers": ("తేలికపాటి జల్లులు", "Light showers"),
    "rainshowers": ("వర్షపు జల్లులు", "Rain showers"),
    "heavyrainshowers": ("భారీ జల్లులు", "Heavy showers"),
    "thunder": ("ఉరుములతో కూడిన వర్షం", "Thunderstorm"),
}


class WeatherUnavailableError(RuntimeError):
    """Raised when live weather cannot be retrieved from any live provider."""


def _map_met_symbol(symbol_code: str) -> tuple[str, str]:
    base = (symbol_code or "").split("_")[0].lower()
    if base in MET_SYMBOL_MAP:
        return MET_SYMBOL_MAP[base]
    if "thunder" in base:
        return MET_SYMBOL_MAP["thunder"]
    if "rain" in base or "drizzle" in base:
        return MET_SYMBOL_MAP["rain"]
    if "cloud" in base:
        return MET_SYMBOL_MAP["cloudy"]
    return ("వాతావరణ వివరాలు", "Current conditions")


def compute_risk_alerts(
    temp: Optional[float],
    humidity: Optional[float],
    rain_prob: Optional[float],
    rain_mm: Optional[float],
    wind: Optional[float],
    crop: str = "",
) -> List[Dict[str, str]]:
    alerts: List[Dict[str, str]] = []

    if humidity is not None and temp is not None and humidity >= 78 and (18 <= temp <= 31):
        is_high = (rain_prob is not None and rain_prob >= 55) or (rain_mm is not None and rain_mm >= 2)
        alerts.append(
            {
                "level": "high" if is_high else "moderate",
                "title_te": "ఫంగస్ / ఆకు మచ్చ తెగుళ్ళ ప్రమాద సూచన",
                "title_en": "Elevated Fungal / Leaf Spot Risk",
                "body_te": "గాలిలో తేమ ఎక్కువగా ఉండటం వల్ల ఆకు మచ్చ, అగ్గి తెగులు లేదా కుళ్ళు వచ్చే అవకాశం పెరగొచ్చు. ముందుజాగ్రత్తగా పొలాన్ని పరిశీలించండి మరియు యూరియా ఎక్కువ వేయకండి.",
                "body_en": "High humidity with mild temperatures can favor fungal leaf spots or blast. This is a preventive signal, not a confirmed outbreak — scout fields and avoid excess urea.",
                "crop_hint": crop or "వరి, మిరప, టమోటా, వేరుశనగ",
            }
        )

    if (rain_prob is not None and rain_prob >= 60) or (rain_mm is not None and rain_mm >= 5):
        alerts.append(
            {
                "level": "moderate",
                "title_te": "వర్షం హెచ్చరిక — డ్రైనేజీ & పిచికారీ సూచన",
                "title_en": "Rain Advisory — Drainage & Spray Timing",
                "body_te": "వర్షం పడే అవకాశం ఉన్నందున మందు పిచికారీని వాయిదా వేయడం మంచిది. పొలాల్లో నీరు నిల్వ ఉండకుండా డ్రైనేజీ కాలువలు శుభ్రం చేయండి.",
                "body_en": "Rain is likely; delay pesticide/fungicide spraying so it isn't washed off, and clear drainage channels to prevent standing water.",
                "crop_hint": crop or "అన్ని పంటలు",
            }
        )

    if temp is not None and humidity is not None and temp >= 34 and humidity <= 48:
        alerts.append(
            {
                "level": "moderate",
                "title_te": "వేడి, పొడి వాతావరణం — రసం పీల్చు పురుగుల పరిశీలన",
                "title_en": "Warm & Dry Spell — Watch for Sucking Pests",
                "body_te": "ఎండ ఎక్కువగా, తేమ తక్కువగా ఉన్నప్పుడు మిరప, పత్తి, టమోటాల్లో తామర పురుగులు, నల్లి పెరిగే అవకాశం ఉంటుంది. నీటి ఎద్దడి లేకుండా చూసుకోండి.",
                "body_en": "Hot, dry weather can encourage thrips and mites in chilli, cotton, and tomato. Maintain soil moisture and check leaf undersides.",
                "crop_hint": crop or "మిరప, పత్తి, టమోటా",
            }
        )

    if wind is not None and wind >= 25:
        alerts.append(
            {
                "level": "moderate",
                "title_te": "బలమైన గాలి సూచన",
                "title_en": "High Wind Advisory",
                "body_te": "గాలి వేగం ఎక్కువగా ఉన్నప్పుడు పిచికారీ చేయకండి — మందు పక్క పొలాలకు వెళ్ళే ప్రమాదం ఉంది.",
                "body_en": "Avoid spraying during strong winds to prevent chemical drift.",
                "crop_hint": crop or "అన్ని పంటలు",
            }
        )

    if not alerts and (temp is not None or humidity is not None):
        alerts.append(
            {
                "level": "low",
                "title_te": "సాధారణ వాతావరణం",
                "title_en": "Favorable Conditions",
                "body_te": "ప్రస్తుత వాతావరణం సాధారణంగా ఉంది. వారానికోసారి పొలాన్ని పరిశీలిస్తూ సాధారణ సంరక్షణ కొనసాగించండి.",
                "body_en": "Current weather looks calm. Continue routine weekly field scouting.",
                "crop_hint": crop or "అన్ని పంటలు",
            }
        )
    return alerts


def _num_or_none(value: Any, decimals: Optional[int] = None) -> Optional[float]:
    if value is None:
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    return round(num, decimals) if decimals is not None else num


class OpenMeteoWeatherAdapter(WeatherAdapter):
    async def _fetch_open_meteo(
        self, lat: float, lon: float, district_name_te: str, district_name_en: str, crop: str
    ) -> Dict[str, Any]:
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": lat,
            "longitude": lon,
            "current": "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum",
            "timezone": "Asia/Kolkata",
            "forecast_days": 5,
        }
        async with httpx.AsyncClient(timeout=12.0, headers={"User-Agent": "CropDoctorApp/1.0"}) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        cur = data.get("current")
        daily = data.get("daily") or {}
        if not isinstance(cur, dict) or not cur:
            raise WeatherUnavailableError("Open-Meteo returned empty current weather data.")

        w_code_raw = cur.get("weather_code")
        cond_te, cond_en = (
            WMO_WEATHER_MAP.get(int(w_code_raw), ("వాతావరణ వివరాలు", "Current conditions"))
            if w_code_raw is not None
            else ("వాతావరణ వివరాలు", "Current conditions")
        )

        temp = _num_or_none(cur.get("temperature_2m"), 1)
        humidity = _num_or_none(cur.get("relative_humidity_2m"), 0)
        wind = _num_or_none(cur.get("wind_speed_10m"), 1)
        rain_mm = _num_or_none(cur.get("precipitation"), 1)
        rain_probs = daily.get("precipitation_probability_max") or []
        today_rain_prob = _num_or_none(rain_probs[0], 0) if rain_probs else None

        forecast: List[Dict[str, Any]] = []
        times = daily.get("time") or []
        t_max_list = daily.get("temperature_2m_max") or []
        t_min_list = daily.get("temperature_2m_min") or []
        r_prob_list = daily.get("precipitation_probability_max") or []
        r_sum_list = daily.get("precipitation_sum") or []
        d_code_list = daily.get("weather_code") or []

        for i in range(min(5, len(times))):
            tmax = _num_or_none(t_max_list[i], 1) if i < len(t_max_list) else None
            tmin = _num_or_none(t_min_list[i], 1) if i < len(t_min_list) else None
            rprob = _num_or_none(r_prob_list[i], 0) if i < len(r_prob_list) else None
            rsum = _num_or_none(r_sum_list[i], 1) if i < len(r_sum_list) else None
            dc = d_code_list[i] if i < len(d_code_list) else None
            if tmax is None and tmin is None:
                continue
            dte, den = WMO_WEATHER_MAP.get(int(dc), ("", "")) if dc is not None else ("", "")
            forecast.append(
                {
                    "date": times[i],
                    "temp_max": tmax,
                    "temp_min": tmin,
                    "rain_prob": rprob,
                    "rain_mm": rsum,
                    "condition_te": dte,
                    "condition_en": den,
                }
            )

        alerts = compute_risk_alerts(temp, humidity, today_rain_prob, rain_mm, wind, crop)
        return {
            "source": "open-meteo-live",
            "is_live": True,
            "fetched_at": cur.get("time"),
            "latitude": data.get("latitude", lat),
            "longitude": data.get("longitude", lon),
            "district_te": district_name_te,
            "district_en": district_name_en,
            "current": {
                "temp_c": temp,
                "humidity": humidity,
                "wind_kmh": wind,
                "rain_mm": rain_mm,
                "rain_prob": today_rain_prob,
                "condition_te": cond_te,
                "condition_en": cond_en,
            },
            "forecast": forecast,
            "risk_alerts": alerts,
            "advisory_te": alerts[0]["body_te"] if alerts else "",
            "advisory_en": alerts[0]["body_en"] if alerts else "",
        }

    async def _fetch_met_norway(
        self, lat: float, lon: float, district_name_te: str, district_name_en: str, crop: str
    ) -> Dict[str, Any]:
        """Secondary live weather source (Norwegian Meteorological Institute) — works reliably on cloud IPs."""
        url = f"https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={lat:.4f}&lon={lon:.4f}"
        headers = {"User-Agent": "CropDoctorAP/1.0 (+https://github.com/abhiramcharanlakamsani-cmd/CROP-DOCTOR)"}
        async with httpx.AsyncClient(timeout=12.0, headers=headers) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()

        series = (data.get("properties") or {}).get("timeseries") or []
        if not series:
            raise WeatherUnavailableError("MET Norway returned empty forecast.")

        first = series[0]
        details = (first.get("data") or {}).get("instant", {}).get("details") or {}
        next1h = (first.get("data") or {}).get("next_1_hours") or (first.get("data") or {}).get("next_6_hours") or {}
        sym = ((next1h.get("summary") or {}).get("symbol_code")) or ""
        cond_te, cond_en = _map_met_symbol(sym)

        temp = _num_or_none(details.get("air_temperature"), 1)
        humidity = _num_or_none(details.get("relative_humidity"), 0)
        wind_ms = _num_or_none(details.get("wind_speed"))
        wind_kmh = round(wind_ms * 3.6, 1) if wind_ms is not None else None
        rain_mm = _num_or_none((next1h.get("details") or {}).get("precipitation_amount"), 1)

        # Aggregate daily min/max temps & precipitation from hourly timeseries (up to 5 days)
        by_day: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"temps": [], "rain": 0.0, "sym": ""})
        for entry in series:
            t_str = entry.get("time", "")
            if len(t_str) < 10:
                continue
            day = t_str[:10]
            det = (entry.get("data") or {}).get("instant", {}).get("details") or {}
            tv = _num_or_none(det.get("air_temperature"))
            if tv is not None:
                by_day[day]["temps"].append(tv)
            nxt = (entry.get("data") or {}).get("next_6_hours") or (entry.get("data") or {}).get("next_1_hours") or {}
            ra = _num_or_none((nxt.get("details") or {}).get("precipitation_amount"))
            if ra is not None:
                by_day[day]["rain"] += ra
            if not by_day[day]["sym"] and (nxt.get("summary") or {}).get("symbol_code"):
                by_day[day]["sym"] = nxt["summary"]["symbol_code"]

        forecast: List[Dict[str, Any]] = []
        for day in sorted(by_day.keys())[:5]:
            info = by_day[day]
            if not info["temps"]:
                continue
            dte, den = _map_met_symbol(info["sym"])
            forecast.append(
                {
                    "date": day,
                    "temp_max": round(max(info["temps"]), 1),
                    "temp_min": round(min(info["temps"]), 1),
                    "rain_prob": None,
                    "rain_mm": round(info["rain"], 1),
                    "condition_te": dte,
                    "condition_en": den,
                }
            )

        alerts = compute_risk_alerts(temp, humidity, None, rain_mm, wind_kmh, crop)
        return {
            "source": "met-norway-live",
            "is_live": True,
            "fetched_at": first.get("time"),
            "latitude": lat,
            "longitude": lon,
            "district_te": district_name_te,
            "district_en": district_name_en,
            "current": {
                "temp_c": temp,
                "humidity": humidity,
                "wind_kmh": wind_kmh,
                "rain_mm": rain_mm,
                "rain_prob": None,
                "condition_te": cond_te,
                "condition_en": cond_en,
            },
            "forecast": forecast,
            "risk_alerts": alerts,
            "advisory_te": alerts[0]["body_te"] if alerts else "",
            "advisory_en": alerts[0]["body_en"] if alerts else "",
        }

    async def get_weather_and_risks(
        self,
        lat: float,
        lon: float,
        district_name_te: str,
        district_name_en: str,
        crop: str = "",
    ) -> Dict[str, Any]:
        if not OPEN_METEO_ENABLED:
            raise WeatherUnavailableError("Live weather service is disabled.")

        # 1. Try Open-Meteo first
        try:
            return await self._fetch_open_meteo(lat, lon, district_name_te, district_name_en, crop)
        except Exception:
            pass

        # 2. Fallback to live MET Norway API (no key required; reliable on cloud IPs like Render)
        try:
            return await self._fetch_met_norway(lat, lon, district_name_te, district_name_en, crop)
        except Exception as exc:
            raise WeatherUnavailableError(f"All live weather providers failed: {type(exc).__name__}") from exc
