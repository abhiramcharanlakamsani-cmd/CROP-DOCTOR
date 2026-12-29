"""Agriculture-specific Telugu, English & Tenglish vocabulary for ASR auto-correction."""

CROPS = {
    "paddy": {
        "name_te": "వరి",
        "name_en": "Paddy (Rice)",
        "variants": [
            "వరి", "వరిపంట", "వరిపైరు", "వరిలో", "వరిని", "వరీ", "పారి", "బరి",
            "paddy", "rice", "wari", "vari", "varipanta", "vari panta", "vadi", "dhanyam", "ధాన్యం",
        ],
    },
    "chilli": {
        "name_te": "మిరప",
        "name_en": "Chilli",
        "variants": [
            "మిరప", "మిరపకాయ", "మిరపలో", "మిర్చి", "మిర్చీ", "మీరప", "మిరపా",
            "chilli", "chili", "mirchi", "mirapa", "mirpa", "mirapakaaya", "merapa", "mirchee",
        ],
    },
    "cotton": {
        "name_te": "పత్తి",
        "name_en": "Cotton",
        "variants": [
            "పత్తి", "పత్తిలో", "పత్తిపంట", "పతి", "పత్తీ", "పాత్తి",
            "cotton", "patti", "pathi", "patthi", "kapas",
        ],
    },
    "tomato": {
        "name_te": "టమోటా",
        "name_en": "Tomato",
        "variants": [
            "టమోటా", "టమాటా", "టమాటో", "టమట", "టమోట", "టమాటాలు", "టమాటోలు",
            "tomato", "tamata", "tamota", "tamato", "tomatoes",
        ],
    },
    "groundnut": {
        "name_te": "వేరుశనగ",
        "name_en": "Groundnut",
        "variants": [
            "వేరుశనగ", "వేరుసెనగ", "వేరుశెనగ", "పల్లీలు", "పల్లి", "వేరు సెనగ", "వేరు షనగ",
            "groundnut", "peanut", "verusanaga", "verusenaga", "palli", "pallilu", "shenaga",
        ],
    },
    "maize": {
        "name_te": "మొక్కజొన్న",
        "name_en": "Maize (Corn)",
        "variants": [
            "మొక్కజొన్న", "మొక్క జొన్న", "మక్కజొన్న", "జొన్న", "మోక్కజొన్న",
            "maize", "corn", "mokkajonna", "makkajonna", "mokka jonna",
        ],
    },
    "mango": {
        "name_te": "మామిడి",
        "name_en": "Mango",
        "variants": [
            "మామిడి", "మామిడిచెట్టు", "మావిడి", "మామిడీ",
            "mango", "mamidi", "mavidi",
        ],
    },
    "banana": {
        "name_te": "అరటి",
        "name_en": "Banana",
        "variants": [
            "అరటి", "అరటిచెట్టు", "అరటిలో", "అరాటి",
            "banana", "arati", "ariti", "plantain",
        ],
    },
    "blackgram": {
        "name_te": "మినుము",
        "name_en": "Blackgram",
        "variants": [
            "మినుము", "మినుములు", "మినుమ", "మినప",
            "blackgram", "minumu", "minumulu", "urad",
        ],
    },
    "brinjal": {
        "name_te": "వంకాయ",
        "name_en": "Brinjal (Eggplant)",
        "variants": [
            "వంకాయ", "వంగ", "వంకాయలు",
            "brinjal", "eggplant", "vankaya", "vankaaya",
        ],
    },
}

# Misheard words/phrases -> (canonical_te, canonical_en, confidence_note)
PHRASE_CORRECTIONS = [
    # Crop misrecognitions (ASR frequently confuses similar Telugu sounds)
    ("వారి ఆకుల", "వరి ఆకుల", "crop_fix", "high"),
    ("వారి పంట", "వరి పంట", "crop_fix", "high"),
    ("వారిపై", "వరిపై", "crop_fix", "high"),
    ("వారీ ఆకులు", "వరి ఆకులు", "crop_fix", "high"),
    ("మీరప", "మిరప", "crop_fix", "high"),
    ("మిర్చి లో", "మిరపలో", "crop_fix", "high"),
    ("వేరు సెనగ", "వేరుశనగ", "crop_fix", "high"),
    ("వేరు షనగ", "వేరుశనగ", "crop_fix", "high"),
    ("మక్కజొన్న", "మొక్కజొన్న", "crop_fix", "high"),
    ("టమాట", "టమోటా", "crop_fix", "high"),
    ("టమట", "టమోటా", "crop_fix", "high"),
    ("పతి పంట", "పత్తి పంట", "crop_fix", "high"),
    ("పతి ఆకులు", "పత్తి ఆకులు", "crop_fix", "high"),
    # Symptom & disease misrecognitions
    ("గోదుమ రంగు", "గోధుమ రంగు", "symptom_fix", "high"),
    ("గోధుమరంగు", "గోధుమ రంగు", "symptom_fix", "high"),
    ("మచ్చలున్నాయి", "మచ్చలు ఉన్నాయి", "symptom_fix", "high"),
    ("ఆకుల మీద మచ్చ", "ఆకుల మీద మచ్చలు", "symptom_fix", "high"),
    ("ఆకు ముడత", "ఆకు ముడత", "symptom_fix", "high"),
    ("ఆకు ముడతలు", "ఆకు ముడత", "symptom_fix", "high"),
    ("ఆకుమోడత", "ఆకు ముడత", "symptom_fix", "high"),
    ("అగ్గితెగులు", "అగ్గి తెగులు", "disease_fix", "high"),
    ("అగి తెగులు", "అగ్గి తెగులు", "disease_fix", "high"),
    ("అగ్గి తేగులు", "అగ్గి తెగులు", "disease_fix", "high"),
    ("ఆకు ఎండు", "ఆకు ఎండు తెగులు", "disease_fix", "high"),
    ("పసుపు రంగు", "పసుపు రంగు", "symptom_fix", "high"),
    ("పసపు రంగు", "పసుపు రంగు", "symptom_fix", "high"),
    ("పసుపుపచ్చ", "పసుపు రంగు", "symptom_fix", "high"),
    ("నల్ల మచ్చలు", "నల్లని మచ్చలు", "symptom_fix", "high"),
    ("తెల్ల మచ్చలు", "తెల్లని మచ్చలు", "symptom_fix", "high"),
    ("కత్తెర పురుగు", "కత్తెర పురుగు", "pest_fix", "high"),
    ("కతర పురుగు", "కత్తెర పురుగు", "pest_fix", "high"),
    ("కాండం పురుగు", "కాండం తొలుచు పురుగు", "pest_fix", "high"),
    ("గులాబీ పురుగు", "గులాబీ రంగు పురుగు", "pest_fix", "high"),
    ("తామర పురుగు", "తామర పురుగులు (త్రిప్స్)", "pest_fix", "high"),
    ("పచ్చ దోమ", "పచ్చ దోమ", "pest_fix", "high"),
    ("తెల్ల దోమ", "తెల్ల దోమ", "pest_fix", "high"),
    ("బోర్డర్ మందు", "బోర్డో మిశ్రమం", "term_fix", "ambiguous"),
    # Tenglish / romanized phrases commonly produced by speech recognition
    ("vari aakula", "వరి ఆకుల", "tenglish_fix", "high"),
    ("wari aakula", "వరి ఆకుల", "tenglish_fix", "high"),
    ("vari panta", "వరి పంట", "tenglish_fix", "high"),
    ("mirchi aaku", "మిరప ఆకు", "tenglish_fix", "high"),
    ("mirapa aaku", "మిరప ఆకు", "tenglish_fix", "high"),
    ("patti panta", "పత్తి పంట", "tenglish_fix", "high"),
    ("goduma rangu", "గోధుమ రంగు", "tenglish_fix", "high"),
    ("godhuma rangu", "గోధుమ రంగు", "tenglish_fix", "high"),
    ("pasupu rangu", "పసుపు రంగు", "tenglish_fix", "high"),
    ("nalla machalu", "నల్లని మచ్చలు", "tenglish_fix", "high"),
    ("tella machalu", "తెల్లని మచ్చలు", "tenglish_fix", "high"),
    ("aaku machalu", "ఆకు మచ్చలు", "tenglish_fix", "high"),
    ("aku machalu", "ఆకు మచ్చలు", "tenglish_fix", "high"),
    ("aaku mudata", "ఆకు ముడత", "tenglish_fix", "high"),
    ("aku mudatha", "ఆకు ముడత", "tenglish_fix", "high"),
    ("mudatha", "ముడత", "tenglish_fix", "high"),
    ("mudata", "ముడత", "tenglish_fix", "high"),
    ("vachindi", "వచ్చింది", "tenglish_fix", "high"),
    ("aggi tegulu", "అగ్గి తెగులు", "tenglish_fix", "high"),
    ("aggu thegulu", "అగ్గి తెగులు", "tenglish_fix", "high"),
    ("kattera purugu", "కత్తెర పురుగు", "tenglish_fix", "high"),
    ("tikka macha", "టిక్కా ఆకు మచ్చ", "tenglish_fix", "high"),
    ("endipotunnayi", "ఎండిపోతున్నాయి", "tenglish_fix", "high"),
    ("endipotundi", "ఎండిపోతోంది", "tenglish_fix", "high"),
    ("kullipotundi", "కుళ్ళిపోతోంది", "tenglish_fix", "high"),
    ("kullu tegulu", "కుళ్ళు తెగులు", "tenglish_fix", "high"),
    ("raalipotunnayi", "రాలిపోతున్నాయి", "tenglish_fix", "high"),
    ("budida tegulu", "బూడిద తెగులు", "tenglish_fix", "high"),
    ("mandulu", "మందులు", "tenglish_fix", "high"),
    ("em mandu", "ఏ మందు", "tenglish_fix", "high"),
    ("em cheyali", "ఏం చేయాలి", "tenglish_fix", "high"),
    ("leaf spot", "ఆకు మచ్చలు", "en_to_te", "high"),
    ("leaf curl", "ఆకు ముడత", "en_to_te", "high"),
    ("brown spots", "గోధుమ రంగు మచ్చలు", "en_to_te", "high"),
    ("brown spot", "గోధుమ రంగు మచ్చలు", "en_to_te", "high"),
    ("yellow leaves", "పసుపు రంగు ఆకులు", "en_to_te", "high"),
    ("yellowing", "పసుపు రంగుకు మారడం", "en_to_te", "high"),
    ("powdery mildew", "బూడిద తెగులు", "en_to_te", "high"),
    ("blast disease", "అగ్గి తెగులు", "en_to_te", "high"),
    ("blight", "ఎండు తెగులు", "en_to_te", "high"),
    ("rot", "కుళ్ళు", "en_to_te", "high"),
    ("wilting", "వడలిపోవడం", "en_to_te", "high"),
    ("fall armyworm", "కత్తెర పురుగు", "en_to_te", "high"),
    ("pink bollworm", "గులాబీ రంగు పురుగు", "en_to_te", "high"),
    ("thrips", "తామర పురుగులు", "en_to_te", "high"),
    ("whitefly", "తెల్ల దోమ", "en_to_te", "high"),
]

# Ambiguous words: do NOT silently replace; ask the farmer to confirm!
AMBIGUOUS_HINTS = {
    "మందు": {
        "options_te": ["తెగులు మందు (ఫంగిసైడ్)", "పురుగు మందు (ఇన్సెక్టిసైడ్)", "ఎరువు / పోషకం"],
        "question_te": "మీరు 'మందు' అన్నారు — ఇది తెగులు మందా, పురుగు మందా లేదా పోషకాల గురించా?",
    },
    "పచ్చ": {
        "options_te": ["ఆకులు పసుపుపచ్చగా మారుతున్నాయి", "పచ్చ దోమ కనిపిస్తోంది"],
        "question_te": "'పచ్చ' అంటే ఆకులు పసుపు రంగులోకి మారుతున్నాయా, లేదా పచ్చ దోమ ఉందా?",
    },
    "వాడి": {
        "options_te": ["మొక్క వడలిపోతోంది", "మందు వాడాను"],
        "question_te": "'వాడి' అంటే మొక్క వడలిపోతోందా లేదా మీరు ఏదైనా మందు వాడారా?",
    },
    "బరి": {
        "options_te": ["వరి (Paddy)", "బర్సీమ్ / ఇతర పంట"],
        "question_te": "మీరు 'బరి' అన్నారు — మీరు 'వరి' పంట గురించి చెబుతున్నారా?",
    },
    "పతి": {
        "options_te": ["పత్తి (Cotton)", "ఇతర పంట"],
        "question_te": "మీరు 'పతి' అన్నారు — ఇది 'పత్తి' పంటనా?",
    },
    "wari": {
        "options_te": ["వరి (Paddy)"],
        "question_te": "మీరు 'wari' అన్నారు — ఇది 'వరి' పంటనా?",
    },
}

SYMPTOMS = [
    {"id": "brown_spots", "te": "గోధుమ రంగు మచ్చలు", "en": "Brown spots", "keywords": ["గోధుమ", "బ్రౌన్", "brown", "godhuma", "goduma", "rust"]},
    {"id": "black_spots", "te": "నల్లని మచ్చలు", "en": "Black / dark spots", "keywords": ["నల్ల", "నలుపు", "black", "dark", "nalla"]},
    {"id": "white_powder", "te": "తెల్లని పొడి / బూడిద", "en": "White powdery coating", "keywords": ["తెల్ల", "బూడిద", "పొడి", "white", "powdery", "mildew", "budida"]},
    {"id": "yellowing", "te": "ఆకులు పసుపు రంగుకు మారడం", "en": "Yellowing leaves", "keywords": ["పసుపు", "yellow", "pasupu", "pale"]},
    {"id": "leaf_curl", "te": "ఆకు ముడత / వంకర తిరగడం", "en": "Leaf curling / distortion", "keywords": ["ముడత", "వంకర", "చుట్టుకు", "curl", "mudata", "mudatha", "twist"]},
    {"id": "drying", "te": "ఆకులు ఎండిపోవడం / కాలిపోవడం", "en": "Drying / scorching", "keywords": ["ఎండి", "కాలి", "dry", "scorch", "burn", "blight", "endipo"]},
    {"id": "wilting", "te": "మొక్క వడలిపోవడం", "en": "Wilting", "keywords": ["వడలి", "wilt", "droop", "vadili"]},
    {"id": "rot", "te": "కుళ్ళు / మెత్తబడటం", "en": "Rotting / soft decay", "keywords": ["కుళ్ళు", "కుల్లి", "మెత్త", "rot", "decay", "kullu"]},
    {"id": "spots", "te": "ఆకులపై మచ్చలు", "en": "Leaf spots", "keywords": ["మచ్చ", "spot", "lesion", "macha", "machalu"]},
    {"id": "holes", "te": "ఆకులకు రంధ్రాలు / పురుగు నష్టం", "en": "Holes / insect feeding damage", "keywords": ["రంధ్ర", "తింటు", "పురుగు", "hole", "chew", "worm", "purugu", "bore"]},
    {"id": "dropping", "te": "పూత / కాయ రాలిపోవడం", "en": "Flower / fruit drop", "keywords": ["రాలి", "drop", "raali", "falling"]},
]

PLANT_PARTS = [
    {"id": "leaf", "te": "ఆకులు", "en": "Leaves", "keywords": ["ఆకు", "ఆకులు", "ఆకుల", "leaf", "leaves", "aaku", "aku"]},
    {"id": "stem", "te": "కాండం", "en": "Stem", "keywords": ["కాండం", "కొమ్మ", "stem", "branch", "kaandam"]},
    {"id": "fruit", "te": "కాయ / పండు", "en": "Fruit / Pod", "keywords": ["కాయ", "పండు", "మిరపకాయ", "fruit", "pod", "kaya", "pandu"]},
    {"id": "root", "te": "వేర్లు", "en": "Roots", "keywords": ["వేరు", "వేర్లు", "root", "roots", "verlu"]},
    {"id": "whole", "te": "మొత్తం మొక్క", "en": "Whole plant", "keywords": ["మొత్తం మొక్క", "మొక్క అంతా", "whole plant", "plant"]},
]
