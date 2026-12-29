"""Andhra Pradesh districts with real coordinates and primary regional crops."""

AP_DISTRICTS = [
    {"id": "guntur", "name_te": "గుంటూరు", "name_en": "Guntur", "lat": 16.3067, "lon": 80.4365, "crops": ["chilli", "cotton", "paddy"]},
    {"id": "krishna", "name_te": "కృష్ణా (మచిలీపట్నం)", "name_en": "Krishna", "lat": 16.1875, "lon": 81.1389, "crops": ["paddy", "blackgram", "sugarcane"]},
    {"id": "ntr", "name_te": "ఎన్టీఆర్ (విజయవాడ)", "name_en": "NTR (Vijayawada)", "lat": 16.5062, "lon": 80.6480, "crops": ["paddy", "mango", "cotton"]},
    {"id": "west_godavari", "name_te": "పశ్చిమ గోదావరి", "name_en": "West Godavari", "lat": 16.5449, "lon": 81.5212, "crops": ["paddy", "banana", "coconut"]},
    {"id": "east_godavari", "name_te": "తూర్పు గోదావరి", "name_en": "East Godavari", "lat": 17.0005, "lon": 81.8040, "crops": ["paddy", "banana", "maize"]},
    {"id": "kakinada", "name_te": "కాకినాడ", "name_en": "Kakinada", "lat": 16.9891, "lon": 82.2475, "crops": ["paddy", "banana", "cotton"]},
    {"id": "eluru", "name_te": "ఏలూరు", "name_en": "Eluru", "lat": 16.7107, "lon": 81.0952, "crops": ["paddy", "maize", "palm_oil"]},
    {"id": "prakasam", "name_te": "ప్రకాశం (ఒంగోలు)", "name_en": "Prakasam", "lat": 15.5057, "lon": 80.0499, "crops": ["chilli", "cotton", "blackgram"]},
    {"id": "palnadu", "name_te": "పల్నాడు", "name_en": "Palnadu", "lat": 16.2359, "lon": 80.0490, "crops": ["chilli", "cotton", "paddy"]},
    {"id": "bapatla", "name_te": "బాపట్ల", "name_en": "Bapatla", "lat": 15.9044, "lon": 80.4675, "crops": ["paddy", "blackgram", "chilli"]},
    {"id": "nellore", "name_te": "నెల్లూరు", "name_en": "Nellore", "lat": 14.4426, "lon": 79.9865, "crops": ["paddy", "lemon", "blackgram"]},
    {"id": "tirupati", "name_te": "తిరుపతి", "name_en": "Tirupati", "lat": 13.6288, "lon": 79.4192, "crops": ["paddy", "groundnut", "mango"]},
    {"id": "chittoor", "name_te": "చిత్తూరు", "name_en": "Chittoor", "lat": 13.2172, "lon": 79.1003, "crops": ["tomato", "mango", "groundnut"]},
    {"id": "kadapa", "name_te": "వైఎస్ఆర్ కడప", "name_en": "YSR Kadapa", "lat": 14.4673, "lon": 78.8242, "crops": ["banana", "groundnut", "cotton"]},
    {"id": "annamayya", "name_te": "అన్నమయ్య (రాయచోటి)", "name_en": "Annamayya", "lat": 14.0545, "lon": 78.7519, "crops": ["tomato", "groundnut", "mango"]},
    {"id": "ananthapur", "name_te": "అనంతపురం", "name_en": "Ananthapuramu", "lat": 14.6819, "lon": 77.6006, "crops": ["groundnut", "cotton", "maize"]},
    {"id": "sri_sathya_sai", "name_te": "శ్రీ సత్యసాయి", "name_en": "Sri Sathya Sai", "lat": 14.1670, "lon": 77.8100, "crops": ["groundnut", "tomato", "maize"]},
    {"id": "kurnool", "name_te": "కర్నూలు", "name_en": "Kurnool", "lat": 15.8281, "lon": 78.0373, "crops": ["cotton", "chilli", "groundnut"]},
    {"id": "nandyal", "name_te": "నంద్యాల", "name_en": "Nandyal", "lat": 15.4777, "lon": 78.4836, "crops": ["paddy", "cotton", "chilli"]},
    {"id": "visakhapatnam", "name_te": "విశాఖపట్నం", "name_en": "Visakhapatnam", "lat": 17.6868, "lon": 83.2185, "crops": ["paddy", "mango", "banana"]},
    {"id": "anakapalli", "name_te": "అనకాపల్లి", "name_en": "Anakapalli", "lat": 17.6913, "lon": 83.0039, "crops": ["paddy", "sugarcane", "maize"]},
    {"id": "vizianagaram", "name_te": "విజయనగరం", "name_en": "Vizianagaram", "lat": 18.1067, "lon": 83.3956, "crops": ["paddy", "maize", "mango"]},
    {"id": "srikakulam", "name_te": "శ్రీకాకుళం", "name_en": "Srikakulam", "lat": 18.2949, "lon": 83.8938, "crops": ["paddy", "groundnut", "blackgram"]},
    {"id": "konaseema", "name_te": "డా. బి.ఆర్. అంబేద్కర్ కోనసీమ", "name_en": "Konaseema", "lat": 16.5787, "lon": 82.0061, "crops": ["paddy", "coconut", "banana"]},
]


def find_district(district_id: str | None = None, lat: float | None = None, lon: float | None = None):
    if district_id:
        key = district_id.strip().lower()
        for d in AP_DISTRICTS:
            if d["id"] == key or d["name_en"].lower() == key or d["name_te"] == district_id.strip():
                return d
    if lat is not None and lon is not None:
        best = min(
            AP_DISTRICTS,
            key=lambda d: (d["lat"] - lat) ** 2 + (d["lon"] - lon) ** 2,
        )
        return best
    return None
