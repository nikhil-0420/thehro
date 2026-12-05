import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai

_ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH)


def get_gemini_client() -> genai.Client:
    """Return a configured Gemini API client using GEMINI_API_KEY from .env."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Copy backend/.env.example to backend/.env and add your key."
        )
    return genai.Client(api_key=api_key)
