import json
import re

from google import genai
from google.genai import types

from .. import config

SYSTEM_INSTRUCTION = (
    "You are a plain-language editor for people with reading difficulties. "
    "Rewrite the text at the requested level. Use short sentences, common words, active voice. "
    "Keep every important fact, number, date and warning. Never invent information. "
    "Return ONLY valid JSON matching: {simplified_text, summary (exactly 3 strings), "
    "glossary (max 6 items of {term, definition}; terms must appear verbatim in simplified_text)}."
)

LEVEL_DESCRIPTIONS = {
    "easy": "Easy (for an 8-year-old)",
    "simple": "Simple (for a 12-year-old)",
    "standard": "Standard (clear but complete)",
}


def simplify_with_gemini(text: str, level: str) -> dict:
    client = genai.Client(api_key=config.GEMINI_API_KEY)
    response = client.models.generate_content(
        model=config.GEMINI_MODEL,
        contents=f"Reading level: {LEVEL_DESCRIPTIONS[level]}\n\nText:\n{text}",
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
        ),
    )
    return _parse(response.text)


def _parse(raw: str) -> dict:
    stripped = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip()).strip()
    start, end = stripped.find("{"), stripped.rfind("}")
    if start == -1 or end <= start:
        raise ValueError("Gemini response contains no JSON object")
    data = json.loads(stripped[start : end + 1])

    simplified_text = data.get("simplified_text")
    summary = data.get("summary")
    glossary = data.get("glossary")
    if not isinstance(simplified_text, str) or not simplified_text.strip():
        raise ValueError("simplified_text missing")
    if not isinstance(summary, list) or not summary:
        raise ValueError("summary missing")
    if not isinstance(glossary, list):
        raise ValueError("glossary missing")

    items = []
    for entry in glossary:
        if not isinstance(entry, dict) or not entry.get("term") or not entry.get("definition"):
            continue
        items.append({"term": str(entry["term"]).strip(), "definition": str(entry["definition"]).strip()})
    return {
        "simplified_text": simplified_text.strip(),
        "summary": [str(point).strip() for point in summary if str(point).strip()][:3],
        "glossary": items[:6],
    }
