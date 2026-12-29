from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional


class AIServiceUnavailableError(RuntimeError):
    """Raised when live AI analysis or advisor service is not configured or fails."""


class VisionDiseaseAdapter(ABC):
    provider_name: str = "base"

    @abstractmethod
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
        """Analyze full crop image and return structured Telugu/English report."""


class ChatAdvisorAdapter(ABC):
    provider_name: str = "base"

    @abstractmethod
    async def respond(
        self,
        message: str,
        corrected_info: Dict[str, Any],
        context: Dict[str, Any],
        history: List[Dict[str, str]],
        weather_context: Optional[Dict[str, Any]] = None,
        language: str = "te",
    ) -> Dict[str, Any]:
        """Generate natural farmer-friendly Telugu/English advisor reply."""


class WeatherAdapter(ABC):
    @abstractmethod
    async def get_weather_and_risks(
        self,
        lat: float,
        lon: float,
        district_name_te: str,
        district_name_en: str,
        crop: str = "",
    ) -> Dict[str, Any]:
        """Fetch live current weather, forecast, and risk alerts."""
