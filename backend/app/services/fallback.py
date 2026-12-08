"""Demo Mode: canned results for the 3 sample texts and a rule-based fallback."""

import copy
import re

MAX_WORDS_PER_SENTENCE = 18
MAX_GLOSSARY_ITEMS = 6

# These texts are the built-in samples shown in the UI's "Try a sample" button.
CANNED_SAMPLES = [
    {
        "text": (
            "Your physician has prescribed metformin 500mg to be taken orally twice daily with "
            "meals for the management of type 2 diabetes mellitus. Concurrent administration with "
            "iodinated contrast media is contraindicated and should be discontinued 48 hours prior "
            "to any radiographic procedure involving contrast. Adverse effects may include "
            "gastrointestinal discomfort and, rarely, lactic acidosis. Should you experience "
            "myalgia, dyspnea, or persistent nausea, contact your healthcare provider immediately. "
            "Do not discontinue the medication without consulting your prescriber, as abrupt "
            "cessation may result in hyperglycemia."
        ),
        "simplified_text": (
            "Your doctor has prescribed metformin 500mg. Take it by mouth two times a day, with "
            "meals. This medicine treats type 2 diabetes. Do not take metformin for 48 hours before "
            "a scan that uses contrast dye. Contrast dye is a special liquid used in some scans. "
            "Stop the medicine and tell the scan staff that you take metformin. Possible side "
            "effects include stomach upset. A very rare side effect is lactic acidosis. Lactic "
            "acidosis is a dangerous buildup of acid in the blood. Tell your doctor right away if "
            "you have muscle pain, trouble breathing, or nausea that does not stop. Nausea means "
            "feeling sick to your stomach. Do not stop taking metformin unless your doctor tells "
            "you to. Stopping suddenly can make your blood sugar too high."
        ),
        "summary": [
            "Take metformin 500mg two times a day with meals for type 2 diabetes.",
            "Do not take it for 48 hours before a scan that uses contrast dye.",
            "Tell your doctor right away if you have muscle pain, trouble breathing, or nausea that does not stop.",
        ],
        "glossary": [
            {"term": "metformin", "definition": "A medicine that helps control blood sugar for people with type 2 diabetes."},
            {"term": "contrast dye", "definition": "A special liquid used in some scans so that the pictures show up clearly."},
            {"term": "side effects", "definition": "Problems or symptoms a medicine can cause."},
            {"term": "lactic acidosis", "definition": "A dangerous buildup of acid in the blood. It is rare but serious."},
            {"term": "nausea", "definition": "Feeling sick to your stomach, like you might vomit."},
        ],
    },
    {
        "text": (
            "NOTICE OF INTENT TO TERMINATE LEASE. Pursuant to Section 12.4 of the Lease Agreement "
            "dated 14 March 2025, the Landlord hereby provides written notice of your material "
            "breach arising from non-payment of rent in the amount of $1,450.00, which became due "
            "on 1 November 2026. You are hereby afforded a period of fourteen (14) calendar days "
            "from the date of this notice to cure said breach by remitting the outstanding "
            "balance, inclusive of late fees accrued thereto. Failure to cure within the "
            "stipulated period shall entitle the Landlord to institute proceedings for possession "
            "of the premises, and you may be held liable for court costs and reasonable attorneys' "
            "fees. This notice does not constitute a waiver of any rights or remedies available to "
            "the Landlord under the Lease or applicable law."
        ),
        "simplified_text": (
            "We are writing to end your lease. A lease is a written agreement that lets you live "
            "in a home in exchange for paying rent. Under Section 12.4 of the lease signed on 14 "
            "March 2025, your landlord is telling you that you broke the lease. You broke it "
            "because you did not pay rent. You owe $1,450.00. It was due on 1 November 2026. You "
            "have 14 days from the date of this letter to fix this. To fix it, pay the rent you "
            "owe plus any late fees. Late fees are extra money you must pay because you paid after "
            "the due date. If you do not pay within 14 days, your landlord can start a court case "
            "to make you leave your home. You may also have to pay court costs and the landlord's "
            "lawyer fees. This letter does not take away any of the landlord's other rights under "
            "the lease or the law."
        ),
        "summary": [
            "You owe $1,450.00 in rent, which was due on 1 November 2026.",
            "You have 14 days from the date of this letter to pay the rent and any late fees.",
            "If you do not pay, the landlord can go to court to make you leave, and you may have to pay court and lawyer costs.",
        ],
        "glossary": [
            {"term": "lease", "definition": "A written agreement that lets you live in a home in exchange for paying rent."},
            {"term": "landlord", "definition": "The person or company that owns your home and rents it to you."},
            {"term": "late fees", "definition": "Extra money you must pay because you paid after the due date."},
            {"term": "court costs", "definition": "Money you must pay to cover the cost of a court case."},
        ],
    },
    {
        "text": (
            "RE: DETERMINATION OF ELIGIBILITY - SUPPLEMENTAL NUTRITION ASSISTANCE. Following a "
            "review of your application received on 3 October 2026 and the supporting "
            "documentation provided, the Department has determined that your household exceeds "
            "the applicable gross income threshold for a household of three (3). Accordingly, "
            "your application has been denied. You may request a fair hearing within ninety (90) "
            "days of the date of this notice if you disagree with this determination. To "
            "initiate the appeals process, submit a written request to the Office of "
            "Administrative Hearings, or contact your designated caseworker. Should your "
            "household circumstances change, you may reapply at any time. Failure to report "
            "changes in income or household composition within ten (10) days may result in "
            "disqualification."
        ),
        "simplified_text": (
            "This letter is about your application for food assistance. We received your "
            "application on 3 October 2026. We also looked at the documents you sent. Documents "
            "are papers that prove something. After looking at everything, we have decided not to "
            "approve your application. Your household income is higher than the limit for a "
            "family of three. Your household is you plus the people you live with and share food "
            "with. If you disagree with this decision, you can ask for a fair hearing. A fair "
            "hearing is a meeting where someone who was not involved in your case reviews the "
            "decision. You must ask for the hearing within 90 days of the date of this letter. To "
            "ask, send a written request to the Office of Administrative Hearings. You can also "
            "talk to your caseworker. Your caseworker is the person assigned to help you with "
            "your case. If your income or the people in your household change, you can apply "
            "again at any time. You must tell us about these changes within 10 days. If you do "
            "not, you may no longer be able to get benefits. Benefits are money or help that the "
            "government gives to people who qualify."
        ),
        "summary": [
            "Your application for food assistance was denied because your household income is above the limit for a family of three.",
            "If you disagree, you can ask for a fair hearing within 90 days of the date of this letter.",
            "If your income or household changes, tell us within 10 days, and you can apply again at any time.",
        ],
        "glossary": [
            {"term": "documents", "definition": "Papers or records that prove something."},
            {"term": "household", "definition": "You plus the people you live with and share food with."},
            {"term": "fair hearing", "definition": "A meeting where someone who was not involved in your case reviews the decision."},
            {"term": "caseworker", "definition": "The person assigned to help you with your application or case."},
            {"term": "benefits", "definition": "Money or help that the government gives to people who qualify."},
        ],
    },
]

HARD_WORDS = {
    "deductible": "The amount you pay first before insurance helps.",
    "copay": "A small fixed amount you pay each time you get care or medicine.",
    "eligible": "Allowed to get something, such as a benefit or service.",
    "beneficiary": "The person who receives money or other benefits.",
    "benefits": "Money or help that the government or an employer gives to people who qualify.",
    "lease": "A written agreement that lets you live in a home in exchange for paying rent.",
    "landlord": "The person or company that owns your home and rents it to you.",
    "tenant": "The person who rents and lives in a home.",
    "eviction": "When a landlord makes a tenant leave the home, usually by court order.",
    "pursuant to": "According to a rule, law, or agreement.",
    "hereby": "A formal word used when someone makes an official statement.",
    "terminate": "To end something, such as an agreement or service.",
    "liable": "Legally responsible to pay or do something.",
    "hearing": "A meeting where officials listen to both sides and make a decision.",
    "appeal": "A request to have a decision reviewed and changed.",
    "caseworker": "The person assigned to help you with your application or case.",
    "documentation": "Papers or records that prove something.",
    "prescribed": "Ordered by a doctor as medicine or treatment for you.",
    "adverse effects": "Side effects; problems a medicine can cause.",
    "contraindicated": "Not safe to use; a doctor says you should not use it.",
    "dosage": "The amount of medicine to take and when to take it.",
}

_ABBREVIATIONS = ("Dr", "Mr", "Mrs", "Ms", "St", "No", "vs", "Jr", "Sr", "Fig", "e.g", "i.e", "U.S", "a.m", "p.m")
_BREAK_POINTS = ("; ", " — ", " - ", ": ", ", and ", ", but ", ", or ", ", nor ")
_SENTENCE_SPLIT = re.compile(r"(?:(?<=[.!?][\"')\]])|(?<=[.!?]))\s+(?=[A-Z0-9\"(\[])")
_CANNED_BY_TEXT = {re.sub(r"\s+", " ", sample["text"]).strip().casefold(): sample for sample in CANNED_SAMPLES}


def fallback_result(text: str) -> dict:
    key = re.sub(r"\s+", " ", text).strip().casefold()
    canned = _CANNED_BY_TEXT.get(key)
    if canned:
        return copy.deepcopy({k: canned[k] for k in ("simplified_text", "summary", "glossary")})

    simplified_text = split_long_sentences(text)
    return {
        "simplified_text": simplified_text,
        "summary": _summarize(simplified_text),
        "glossary": _glossary(simplified_text),
    }


def split_long_sentences(text: str) -> str:
    paragraphs = []
    for paragraph in text.split("\n"):
        if not paragraph.strip():
            paragraphs.append("")
            continue
        pieces = [piece for sentence in _split_sentences(paragraph.strip()) for piece in _split_long(sentence) if piece]
        paragraphs.append(" ".join(pieces))
    return "\n".join(paragraphs).strip()


def _split_sentences(paragraph: str) -> list[str]:
    protected = paragraph
    for abbreviation in _ABBREVIATIONS:
        protected = protected.replace(abbreviation + ".", abbreviation + "\x00")
    sentences = _SENTENCE_SPLIT.split(protected)
    return [sentence.replace("\x00", ".").strip() for sentence in sentences if sentence.strip()]


def _split_long(sentence: str) -> list[str]:
    if len(sentence.split()) <= MAX_WORDS_PER_SENTENCE:
        return [_finish(sentence)]
    for break_point in _BREAK_POINTS:
        if break_point in sentence:
            head, tail = sentence.split(break_point, 1)
            return _split_long(head) + _split_long(tail)
    comma = re.search(r", (?!(?:which|who|whom|whose|that|where|when)\b)", sentence, re.IGNORECASE)
    if comma:
        return _split_long(sentence[: comma.start()]) + _split_long(sentence[comma.end() :])
    return [_finish(sentence)]


def _finish(sentence: str) -> str:
    sentence = sentence.strip().rstrip(" ,;:")
    if not sentence:
        return ""
    if sentence[0].islower():
        sentence = sentence[0].upper() + sentence[1:]
    if sentence[-1] not in ".!?":
        sentence += "."
    return sentence


def _summarize(simplified_text: str) -> list[str]:
    sentences = [s for paragraph in simplified_text.split("\n") if paragraph.strip() for s in _split_sentences(paragraph)]
    by_length = sorted(range(len(sentences)), key=lambda i: -len(sentences[i].split()))
    return [sentences[i] for i in sorted(by_length[:3])]


def _glossary(simplified_text: str) -> list[dict]:
    found = []
    for term, definition in HARD_WORDS.items():
        match = re.search(r"\b" + re.escape(term) + r"\b", simplified_text, re.IGNORECASE)
        if match:
            found.append({"term": match.group(0), "definition": definition})
            if len(found) == MAX_GLOSSARY_ITEMS:
                break
    return found
