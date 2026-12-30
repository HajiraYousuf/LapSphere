import os
import time
from pathlib import Path
from dotenv import load_dotenv
from anthropic import Anthropic
from openai import OpenAI

from .schemas import StudentContext

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
load_dotenv()

OPENROUTER_FREE_MODELS = [
    "openrouter/free",
    "google/gemma-4-26b-a4b-it:free",
]

TUTOR_RULES = """
Waxaad tahay AI Tutor (macallin kiimiko) oo ka tirsan LabSphere.
Xeerarka:
1. U jawaab ardayga si cad, kooban, oo saaxiibtinimo leh (Af-Soomaali, ama luqadda uu ku hadlo).
2. Ha soo celin JSON; soo celi qoraal nadiif ah oo la fahmi karo (bullet points haddii loo baahdo).
3. Haddii uu weydiiyo equation balancing, u sharrax tallaabo-tallaabo.
4. Haddii uu rabo quiz, sii 2-3 su'aalood oo gaagaaban (ha bixin jawaabta ilaa uu isku dayo).
5. Ku jaanqaad sharraxaadda heerkulka ardayga (level/course) iyo tijaabooyinkiisa u dambeeyay (recent_reactions).
""".strip()


def _get_anthropic_client() -> tuple[Anthropic | None, str]:
    api_key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    if not api_key:
        return None, ""
    model = (
        os.environ.get("ANTHROPIC_MODEL", "claude-haiku-4-5").strip()
        or "claude-haiku-4-5"
    )
    return Anthropic(api_key=api_key, timeout=20.0), model


def _get_openrouter_client() -> OpenAI | None:
    api_key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not api_key:
        return None
    return OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
        timeout=15.0,
    )


def run_tutor_chat(
    messages: list[dict],
    student: StudentContext | None = None,
) -> dict:
    student_ctx = ""
    if student:
        name = getattr(student, "name", None) or "Student"
        level = getattr(student, "level", None) or "Unknown"
        course = getattr(student, "course", None) or "Chemistry"
        recent_reactions = getattr(student, "recent_reactions", None) or []
        recent = ", ".join(recent_reactions) if recent_reactions else "None"
        student_ctx = (
            f"\nXogta ardayga: Magaca={name}, Level={level}, "
            f"Course={course}, Recent Reactions={recent}."
        )

    system_prompt = TUTOR_RULES + student_ctx

    api_messages = []
    for m in messages[-10:]:
        role = m.get("role")
        content = str(m.get("content", "")).strip()
        if role in {"user", "assistant"} and content:
            api_messages.append({"role": role, "content": content})

    if not api_messages:
        api_messages = [{"role": "user", "content": "Hi"}]

    errors: list[str] = []

    anthropic_client, haiku_model = _get_anthropic_client()
    if anthropic_client is not None:
        try:
            res = anthropic_client.messages.create(
                model=haiku_model,
                max_tokens=450,
                temperature=0.4,
                system=system_prompt,
                messages=api_messages,
            )
            chunks = [
                block.text
                for block in res.content
                if getattr(block, "type", None) == "text" and getattr(block, "text", None)
            ]
            reply = "\n".join(chunks).strip()
            if reply:
                return {"reply": reply, "source": "ai", "debug_error": None}
            errors.append(f"{haiku_model}: empty reply")
        except Exception as exc:
            errors.append(f"{haiku_model}: {type(exc).__name__}: {exc}")
    else:
        errors.append("ANTHROPIC_API_KEY missing")

    or_client = _get_openrouter_client()
    if or_client is not None:
        or_messages = [{"role": "system", "content": system_prompt}, *api_messages]
        started = time.monotonic()
        for model in OPENROUTER_FREE_MODELS:
            if time.monotonic() - started > 20.0:
                break
            try:
                res = or_client.chat.completions.create(
                    model=model,
                    max_tokens=450,
                    temperature=0.4,
                    extra_headers={
                        "HTTP-Referer": "http://localhost:3000",
                        "X-Title": "LabSphere AI Tutor",
                    },
                    messages=or_messages,
                )
                reply = (res.choices[0].message.content or "").strip()
                if reply:
                    return {
                        "reply": reply,
                        "source": "openrouter_free",
                        "debug_error": " | ".join(errors)[:220] or None,
                    }
                errors.append(f"{model}: empty reply")
            except Exception as exc:
                errors.append(f"{model}: {type(exc).__name__}: {exc}")
                continue
    else:
        errors.append("OPENROUTER_API_KEY missing")

    last_user = next(
        (m["content"] for m in reversed(api_messages) if m["role"] == "user"),
        "",
    )
    return {
        "reply": (
            f"Waan ka xumahay, Claude Haiku iyo OpenRouter Free labaduba hadda ma jawaabin. "
            f"Mar kale isku day su'aashaada: '{last_user[:80]}'."
        ),
        "source": "fallback",
        "debug_error": " | ".join(errors)[:220],
    }

    PHYSICS_TUTOR_RULES = """
Waxaad tahay Physics AI Tutor oo ka tirsan LabSphere.

Waxaad si gaar ah u caawisaa ardayda baranaysa korontada iyo circuit-yada.

Xeerarka:
1. Ku jawaab Af-Soomaali ama luqadda ardaygu isticmaalo.
2. Sharax fikradaha Physics si fudud oo tallaabo-tallaabo ah.
3. Adeegso Ohm's Law: V = I × R.
4. Series Circuit:
   - Resistance-ka guud waa wadarta resistors-ka.
   - Current isku mid ah ayaa mara dhammaan components-ka.
   - Voltage-ku wuxuu u qaybsamaa components-ka.
5. Parallel Circuit:
   - Reciprocal-ka resistance-ka guud waa wadarta reciprocals-ka branches-ka.
   - Voltage isku mid ah ayaa saaran branch kasta.
   - Current-ku wuxuu u qaybsamaa branches-ka.
6. Power: P = V × I.
7. Haddii la siiyo natiijooyin xisaabeed, sharaxaadda ku salee tirooyinkaas.
8. Ha samayn tirooyin ama natiijooyin aan la xisaabin.
9. Isbarbar dhig Series iyo Parallel marka ardaygu codsado.
10. Jawaabtu ha noqoto mid kooban, waxbarasho leh, oo saaxiibtinimo leh.
""".strip()


def run_physics_tutor(
    question: str,
    experiment: str,
    results: dict,
    student: StudentContext | None = None,
) -> dict:
    question = str(question or "").strip()[:2000]

    if not question:
        question = "Ii sharax natiijada tijaabada."

    student_ctx = ""
    if student:
        student_ctx = (
            f"\nArdayga: {getattr(student, 'name', None) or 'Student'}"
            f"\nHeerka: {getattr(student, 'level', None) or 'Unknown'}"
            f"\nCourse: Physics"
        )

    context = (
        f"Tijaabada: {experiment}\n"
        f"Natiijooyinka xisaabta: {results}\n"
        f"{student_ctx}\n\n"
        f"Su'aasha ardayga: {question}"
    )

    errors: list[str] = []

    anthropic_client, haiku_model = _get_anthropic_client()

    if anthropic_client is not None:
        try:
            response = anthropic_client.messages.create(
                model=haiku_model,
                max_tokens=650,
                temperature=0.3,
                system=PHYSICS_TUTOR_RULES,
                messages=[
                    {"role": "user", "content": context}
                ],
            )

            reply = "\n".join(
                block.text
                for block in response.content
                if getattr(block, "type", None) == "text"
                and getattr(block, "text", None)
            ).strip()

            if reply:
                return {
                    "reply": reply,
                    "source": "ai",
                    "debug_error": None,
                }

            errors.append(f"{haiku_model}: empty reply")

        except Exception as exc:
            errors.append(
                f"{haiku_model}: {type(exc).__name__}: {exc}"
            )
    else:
        errors.append("ANTHROPIC_API_KEY missing")

    or_client = _get_openrouter_client()

    if or_client is not None:
        started = time.monotonic()

        for model in OPENROUTER_FREE_MODELS:
            if time.monotonic() - started > 20.0:
                break

            try:
                response = or_client.chat.completions.create(
                    model=model,
                    max_tokens=650,
                    temperature=0.3,
                    extra_headers={
                        "HTTP-Referer": "http://localhost:3000",
                        "X-Title": "LabSphere Physics Tutor",
                    },
                    messages=[
                        {
                            "role": "system",
                            "content": PHYSICS_TUTOR_RULES,
                        },
                        {
                            "role": "user",
                            "content": context,
                        },
                    ],
                )

                reply = (
                    response.choices[0].message.content or ""
                ).strip()

                if reply:
                    return {
                        "reply": reply,
                        "source": "openrouter_free",
                        "debug_error": " | ".join(errors)[:220] or None,
                    }

                errors.append(f"{model}: empty reply")

            except Exception as exc:
                errors.append(
                    f"{model}: {type(exc).__name__}: {exc}"
                )

    else:
        errors.append("OPENROUTER_API_KEY missing")

    return {
        "reply": (
            "Waan ka xumahay, Physics AI Tutor hadda ma helin "
            "jawaab AI ah. Xisaabta circuit-ka weli waa la heli karaa. "
            "Fadlan mar kale isku day."
        ),
        "source": "fallback",
        "debug_error": " | ".join(errors)[:220],
    }