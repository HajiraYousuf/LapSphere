
from __future__ import annotations

import hashlib
import json
import os
import re
import threading
from collections import Counter
from pathlib import Path
from typing import Any

from anthropic import Anthropic

from .elements import lookup_element
from .schemas import (
    AutoLabPlan,
    ReactionResult,
    ResultTubeSpec,
    SourceTubeSpec,
    StudentContext,
)


# ============================================================
# CONFIGURATION
# ============================================================

ANTHROPIC_MODEL = os.getenv(
    "ANTHROPIC_MODEL",
    "claude-haiku-5-5",
)

CACHE_SCHEMA_VERSION = 3

_CACHE_LOCK = threading.Lock()
_MEMORY_CACHE: dict[str, dict[str, Any]] = {}
_CACHE_FILE = Path(__file__).resolve().parent / ".reaction_cache.json"


# ============================================================
# VERIFIED REACTION DATABASE
# ============================================================

REACTIONS: list[dict[str, Any]] = [
    {
        "id": "acid_base_neutralization",
        "names": ["acid base neutralization"],
        "aliases": ["hcl + naoh", "hcl naoh"],
        "reaction_name": "Acid-Base Neutralization",
        "equation": "HCl + NaOH → NaCl + H₂O",
        "reactants": [
            ("HCl", "Hydrochloric Acid"),
            ("NaOH", "Sodium Hydroxide"),
        ],
        "effect": "none",
        "intensity": "low",
        "hazard": "medium",
        "warning": "Virtual simulation only. Hydrochloric acid and sodium hydroxide are corrosive.",
        "base_color": "#E7EDF3",
        "final_color": "#E7EDF3",
        "steps": [
            "Identify hydrochloric acid and sodium hydroxide.",
            "An acid-base neutralization reaction occurs.",
            "Sodium chloride and water are formed.",
            "No visible color change is expected without an indicator.",
        ],
        "feedback": "This reaction forms sodium chloride and water.",
        "narration": "Hydrochloric acid reacts with sodium hydroxide.",
    },
    {
        "id": "vinegar_baking_soda",
        "names": ["vinegar and baking soda", "acetic acid and sodium bicarbonate"],
        "aliases": ["ch3cooh + nahco3", "vinegar baking soda"],
        "reaction_name": "Acid-Carbonate Reaction",
        "equation": "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂",
        "reactants": [
            ("CH₃COOH", "Acetic Acid"),
            ("NaHCO₃", "Sodium Bicarbonate"),
        ],
        "effect": "bubbles",
        "intensity": "medium",
        "hazard": "low",
        "warning": "Virtual simulation only. Carbon dioxide gas is produced.",
        "base_color": "#E9EDF0",
        "final_color": "#E9EDF0",
        "steps": [
            "Identify acetic acid and sodium bicarbonate.",
            "The acid reacts with bicarbonate ions.",
            "Carbon dioxide gas is produced.",
            "The gas is represented by bubbles.",
        ],
        "feedback": "The bubbles represent carbon dioxide gas.",
        "narration": "Acetic acid reacts with sodium bicarbonate and releases carbon dioxide.",
    },
    {
        "id": "silver_chloride",
        "names": ["silver nitrate and sodium chloride", "silver chloride precipitation"],
        "aliases": ["agno3 + nacl"],
        "reaction_name": "Silver Chloride Precipitation",
        "equation": "AgNO₃ + NaCl → AgCl + NaNO₃",
        "reactants": [
            ("AgNO₃", "Silver Nitrate"),
            ("NaCl", "Sodium Chloride"),
        ],
        "effect": "precipitate",
        "intensity": "medium",
        "hazard": "high",
        "warning": "Simulation only. Silver nitrate can damage skin and eyes.",
        "base_color": "#E9EDF0",
        "final_color": "#F2F2F2",
        "steps": [
            "Identify silver nitrate and sodium chloride.",
            "The ions exchange partners.",
            "Silver chloride forms as an insoluble solid.",
            "A white precipitate appears.",
        ],
        "feedback": "Silver chloride forms a white precipitate.",
        "narration": "Silver ions combine with chloride ions.",
    },
    {
        "id": "lead_iodide",
        "names": ["potassium iodide and lead nitrate", "lead iodide precipitation"],
        "aliases": ["ki + pb(no3)2"],
        "reaction_name": "Lead Iodide Precipitation",
        "equation": "2KI + Pb(NO₃)₂ → PbI₂ + 2KNO₃",
        "reactants": [
            ("KI", "Potassium Iodide"),
            ("Pb(NO₃)₂", "Lead Nitrate"),
        ],
        "effect": "precipitate",
        "intensity": "high",
        "hazard": "high",
        "warning": "Simulation only. Lead compounds are highly toxic.",
        "base_color": "#E9EDF0",
        "final_color": "#F2CF36",
        "steps": [
            "Identify potassium iodide and lead nitrate.",
            "The ions exchange partners.",
            "Lead iodide forms as a solid.",
            "A yellow precipitate appears.",
        ],
        "feedback": "Lead iodide forms a characteristic yellow precipitate.",
        "narration": "The reaction produces yellow lead iodide.",
    },
    {
        "id": "copper_hydroxide",
        "names": ["copper sulfate and sodium hydroxide"],
        "aliases": ["cuso4 + naoh"],
        "reaction_name": "Copper Hydroxide Precipitation",
        "equation": "CuSO₄ + 2NaOH → Cu(OH)₂ + Na₂SO₄",
        "reactants": [
            ("CuSO₄", "Copper Sulfate"),
            ("NaOH", "Sodium Hydroxide"),
        ],
        "effect": "precipitate",
        "intensity": "medium",
        "hazard": "medium",
        "warning": "Simulation only. Sodium hydroxide is corrosive.",
        "base_color": "#E9EDF0",
        "final_color": "#2588D8",
        "steps": [
            "Identify copper sulfate and sodium hydroxide.",
            "The ions exchange partners.",
            "Copper hydroxide forms.",
            "A blue precipitate appears.",
        ],
        "feedback": "Copper hydroxide forms a blue precipitate.",
        "narration": "Copper sulfate reacts with sodium hydroxide.",
    },
    {
        "id": "iron_copper_sulfate",
        "names": ["iron and copper sulfate", "iron displacement reaction"],
        "aliases": ["fe + cuso4"],
        "reaction_name": "Single Displacement Reaction",
        "equation": "Fe + CuSO₄ → FeSO₄ + Cu",
        "reactants": [
            ("Fe", "Iron"),
            ("CuSO₄", "Copper Sulfate"),
        ],
        "effect": "color_change",
        "intensity": "medium",
        "hazard": "low",
        "warning": "Virtual simulation. Use appropriate laboratory supervision.",
        "base_color": "#2787D2",
        "final_color": "#76A77D",
        "steps": [
            "Identify iron and copper sulfate.",
            "Iron displaces copper because it is more reactive.",
            "Iron sulfate forms.",
            "Copper is deposited and the solution changes color.",
        ],
        "feedback": "Iron displaces copper from copper sulfate.",
        "narration": "Iron reacts with copper sulfate.",
    },
    {
        "id": "hydrogen_peroxide",
        "names": ["hydrogen peroxide decomposition"],
        "aliases": ["h2o2", "2h2o2", "hydrogen peroxide"],
        "reaction_name": "Hydrogen Peroxide Decomposition",
        "equation": "2H₂O₂ → 2H₂O + O₂",
        "reactants": [
            ("H₂O₂", "Hydrogen Peroxide"),
        ],
        "effect": "bubbles",
        "intensity": "medium",
        "hazard": "medium",
        "warning": "Simulation only. Concentrated hydrogen peroxide can cause serious injury.",
        "base_color": "#E9EDF0",
        "final_color": "#E9EDF0",
        "steps": [
            "Identify hydrogen peroxide.",
            "A catalyst can accelerate decomposition.",
            "Hydrogen peroxide forms water and oxygen.",
            "Oxygen gas is represented by bubbles.",
        ],
        "feedback": "One compound breaks down into simpler substances.",
        "narration": "Hydrogen peroxide decomposes into water and oxygen.",
    },
    {
        "id": "magnesium_hydrochloric_acid",
        "names": ["magnesium and hydrochloric acid"],
        "aliases": ["mg + hcl"],
        "reaction_name": "Metal-Acid Reaction",
        "equation": "Mg + 2HCl → MgCl₂ + H₂",
        "reactants": [
            ("Mg", "Magnesium"),
            ("HCl", "Hydrochloric Acid"),
        ],
        "effect": "bubbles",
        "intensity": "high",
        "hazard": "high",
        "warning": "Simulation only. Hydrogen gas is flammable and hydrochloric acid is corrosive.",
        "base_color": "#E9EDF0",
        "final_color": "#E9EDF0",
        "steps": [
            "Identify magnesium and hydrochloric acid.",
            "Magnesium reacts with the acid.",
            "Magnesium chloride and hydrogen gas form.",
            "Hydrogen gas is represented by bubbles.",
        ],
        "feedback": "A reactive metal can displace hydrogen from an acid.",
        "narration": "Magnesium reacts with hydrochloric acid.",
    },
    {
        "id": "calcium_carbonate_hcl",
        "names": ["calcium carbonate and hydrochloric acid"],
        "aliases": ["caco3 + hcl"],
        "reaction_name": "Carbonate-Acid Reaction",
        "equation": "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂",
        "reactants": [
            ("CaCO₃", "Calcium Carbonate"),
            ("HCl", "Hydrochloric Acid"),
        ],
        "effect": "bubbles",
        "intensity": "medium",
        "hazard": "medium",
        "warning": "Simulation only. Hydrochloric acid is corrosive.",
        "base_color": "#E9EDF0",
        "final_color": "#E9EDF0",
        "steps": [
            "Identify calcium carbonate and hydrochloric acid.",
            "The acid reacts with the carbonate.",
            "Calcium chloride, water and carbon dioxide form.",
            "Carbon dioxide is represented by bubbles.",
        ],
        "feedback": "Acids react with carbonates to produce salt, water and carbon dioxide.",
        "narration": "Calcium carbonate reacts with hydrochloric acid.",
    },
    {
        "id": "sodium_carbonate_calcium_chloride",
        "names": ["sodium carbonate and calcium chloride"],
        "aliases": ["na2co3 + cacl2"],
        "reaction_name": "Calcium Carbonate Precipitation",
        "equation": "Na₂CO₃ + CaCl₂ → CaCO₃ + 2NaCl",
        "reactants": [
            ("Na₂CO₃", "Sodium Carbonate"),
            ("CaCl₂", "Calcium Chloride"),
        ],
        "effect": "precipitate",
        "intensity": "medium",
        "hazard": "low",
        "warning": "Virtual simulation only.",
        "base_color": "#E9EDF0",
        "final_color": "#F2F2F2",
        "steps": [
            "Identify sodium carbonate and calcium chloride.",
            "The ions exchange partners.",
            "Calcium carbonate forms as a solid.",
            "A white precipitate appears.",
        ],
        "feedback": "Calcium carbonate forms a white precipitate.",
        "narration": "Sodium carbonate reacts with calcium chloride.",
    },
]


# ============================================================
# NORMALIZATION
# ============================================================

SUBSCRIPT_MAP = str.maketrans(
    "₀₁₂₃₄₅₆₇₈₉",
    "0123456789",
)

SUPERSCRIPT_MAP = str.maketrans(
    "⁰¹²³⁴⁵⁶⁷⁸⁹",
    "0123456789",
)


def _normalize_formula(value: str) -> str:
    value = value.translate(SUBSCRIPT_MAP)
    value = value.translate(SUPERSCRIPT_MAP)
    value = value.replace(" ", "")
    value = value.replace("−", "-")
    return value


def _normalize_text(value: str) -> str:
    value = _normalize_formula(value).lower()
    value = value.replace("→", " ")
    value = value.replace("->", " ")
    value = re.sub(r"[^a-z0-9()]+", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def _find_known_reaction(prompt: str) -> dict[str, Any] | None:
    normalized = _normalize_text(prompt)

    # Avoid matching a reaction explicitly negated by the user.
    if re.search(
        r"\b(not|without|exclude|excluding|cannot|can't|doesn't)\b",
        normalized,
    ):
        return None

    for reaction in REACTIONS:
        terms = (
            reaction["aliases"]
            + reaction["names"]
            + [reaction["id"].replace("_", " ")]
        )

        for term in terms:
            candidate = _normalize_text(term)

            if not candidate:
                continue

            pattern = (
                r"(?<![a-z0-9])"
                + re.escape(candidate)
                + r"(?![a-z0-9])"
            )

            if re.search(pattern, normalized):
                return reaction

    return None


# ============================================================
# CHEMICAL FORMULA PARSER
# ============================================================

def _parse_formula_segment(formula: str) -> Counter[str]:
    tokens = re.findall(
        r"[A-Z][a-z]?|[0-9]+|[()]",
        formula,
    )

    if not tokens:
        raise ValueError("Empty chemical formula.")

    compact = "".join(tokens)

    if compact != formula:
        raise ValueError(f"Invalid chemical formula: {formula}")

    index = 0

    def parse_group(stop_at_close: bool = False) -> Counter[str]:
        nonlocal index

        atoms: Counter[str] = Counter()

        while index < len(tokens):
            token = tokens[index]

            if token == ")":
                if not stop_at_close:
                    raise ValueError("Unexpected closing bracket.")

                index += 1
                return atoms

            if token == "(":
                index += 1
                nested = parse_group(True)

                multiplier = 1

                if index < len(tokens) and tokens[index].isdigit():
                    multiplier = int(tokens[index])
                    index += 1

                for element, count in nested.items():
                    atoms[element] += count * multiplier

                continue

            if re.fullmatch(r"[A-Z][a-z]?", token):
                element = token
                index += 1

                multiplier = 1

                if index < len(tokens) and tokens[index].isdigit():
                    multiplier = int(tokens[index])
                    index += 1

                atoms[element] += multiplier
                continue

            raise ValueError(f"Unexpected formula token: {token}")

        if stop_at_close:
            raise ValueError("Missing closing bracket.")

        return atoms

    result = parse_group()

    if index != len(tokens):
        raise ValueError("Could not parse chemical formula.")

    return result


def _parse_formula(formula: str) -> Counter[str]:
    formula = _normalize_formula(formula)

    # Remove physical state notation.
    formula = re.sub(r"\((aq|s|l|g)\)$", "", formula, flags=re.I)

    # Remove common charge notation.
    formula = re.sub(r"\^[0-9]*[+-]$", "", formula)
    formula = re.sub(r"[+-]$", "", formula)

    # Support hydrates, for example CuSO4·5H2O.
    formula = formula.replace("·", ".")
    formula = formula.replace("⋅", ".")

    total: Counter[str] = Counter()

    for segment in formula.split("."):
        if not segment:
            raise ValueError("Invalid hydrate formula.")

        match = re.match(r"^([0-9]+)(.+)$", segment)

        multiplier = 1

        if match:
            multiplier = int(match.group(1))
            segment = match.group(2)

        atoms = _parse_formula_segment(segment)

        for element, count in atoms.items():
            total[element] += count * multiplier

    return total


def _split_equation(equation: str) -> tuple[list[str], list[str]]:
    equation = equation.replace("⟶", "→")
    equation = equation.replace("⇒", "→")
    equation = equation.replace("->", "→")

    parts = re.split(r"\s*→\s*", equation)

    if len(parts) != 2:
        raise ValueError("Equation must contain exactly one reaction arrow.")

    left = [x.strip() for x in parts[0].split("+") if x.strip()]
    right = [x.strip() for x in parts[1].split("+") if x.strip()]

    if not left or not right:
        raise ValueError("Equation must contain reactants and products.")

    return left, right


def _parse_equation_term(term: str) -> tuple[int, str]:
    term = term.strip()

    match = re.match(r"^(\d+)\s*(.+)$", term)

    if match:
        coefficient = int(match.group(1))
        formula = match.group(2).strip()
    else:
        coefficient = 1
        formula = term

    if coefficient < 1:
        raise ValueError("Invalid equation coefficient.")

    return coefficient, formula


def _is_balanced_equation(equation: str) -> bool:
    try:
        left, right = _split_equation(equation)

        left_atoms: Counter[str] = Counter()
        right_atoms: Counter[str] = Counter()

        for term in left:
            coefficient, formula = _parse_equation_term(term)
            atoms = _parse_formula(formula)

            for element, count in atoms.items():
                left_atoms[element] += count * coefficient

        for term in right:
            coefficient, formula = _parse_equation_term(term)
            atoms = _parse_formula(formula)

            for element, count in atoms.items():
                right_atoms[element] += count * coefficient

        return left_atoms == right_atoms

    except (ValueError, TypeError):
        return False


# ============================================================
# TUBE HELPERS
# ============================================================

def _element_color(formula: str) -> str:
    match = re.search(r"[A-Z][a-z]?", _normalize_formula(formula))

    if not match:
        return "#8B95A5"

    try:
        element = lookup_element(match.group(0))

        if element:
            return getattr(element, "color", "#8B95A5")
    except Exception:
        pass

    return "#8B95A5"


def _make_source_tubes(
    reactants: list[tuple[str, str]],
) -> list[SourceTubeSpec]:
    tubes: list[SourceTubeSpec] = []

    for index, (formula, label) in enumerate(reactants):
        tubes.append(
            SourceTubeSpec(
                id=f"tube_{index + 1}",
                label=label,
                formula=formula,
                color=_element_color(formula),
                fill_level=72,
                tilt_deg=42 if index % 2 == 0 else 48,
                pour_delay_ms=index * 650,
                pour_duration_ms=1250,
            )
        )

    return tubes


def _equation_reactants(equation: str) -> list[str]:
    left, _ = _split_equation(equation)

    formulas = []

    for term in left:
        _, formula = _parse_equation_term(term)
        formulas.append(formula)

    return formulas


# ============================================================
# CACHE
# ============================================================

def _cache_key(
    prompt: str,
    temperature_c: float,
    tubes: dict[str, Any] | None,
) -> str:
    raw = json.dumps(
        {
            "version": CACHE_SCHEMA_VERSION,
            "prompt": _normalize_text(prompt),
            "temperature": round(temperature_c, 1),
            "tubes": tubes or {},
            "model": ANTHROPIC_MODEL,
        },
        sort_keys=True,
        ensure_ascii=False,
    )

    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _load_disk_cache() -> dict[str, dict[str, Any]]:
    if not _CACHE_FILE.exists():
        return {}

    try:
        data = json.loads(_CACHE_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def _get_cached_result(key: str) -> dict[str, Any] | None:
    with _CACHE_LOCK:
        if key in _MEMORY_CACHE:
            return dict(_MEMORY_CACHE[key])

        value = _load_disk_cache().get(key)

        if isinstance(value, dict):
            _MEMORY_CACHE[key] = dict(value)
            return dict(value)

    return None


def _save_cached_result(
    key: str,
    payload: dict[str, Any],
) -> None:
    with _CACHE_LOCK:
        _MEMORY_CACHE[key] = dict(payload)

        disk = _load_disk_cache()
        disk[key] = dict(payload)

        if len(disk) > 200:
            disk = dict(list(disk.items())[-200:])

        try:
            _CACHE_FILE.write_text(
                json.dumps(disk, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except OSError:
            pass


# ============================================================
# SAFETY OVERRIDES
# ============================================================

def _safety_override(
    prompt: str,
    equation: str,
    hazard: str,
    visual_effect: str,
) -> str:
    text = f"{prompt} {equation}".lower()

    high_risk_terms = (
        "lead",
        "pb(",
        "mercury",
        "hg",
        "fluorine",
        "hydrofluoric",
        "chlorine gas",
        "cyanide",
        "sodium metal",
        "potassium metal",
        "lithium metal",
        "thermite",
        "explosive",
    )

    if any(term in text for term in high_risk_terms):
        hazard = "high"

    if visual_effect in ("flame", "explosion", "smoke"):
        hazard = "high"

    if hazard not in ("low", "medium", "high"):
        hazard = "medium"

    return hazard


# ============================================================
# KNOWN REACTION BUILDER
# ============================================================

def _build_known_payload(
    reaction: dict[str, Any],
    prompt: str,
    temperature_c: float,
) -> dict[str, Any]:

    source_tubes = _make_source_tubes(reaction["reactants"])

    effect = reaction["effect"]
    intensity = reaction["intensity"]
    hazard = reaction["hazard"]

    result_tube = ResultTubeSpec(
        id="result_tube",
        label="Reaction Result",
        base_color=reaction["base_color"],
        final_color=reaction["final_color"],
        fill_level=78,
    )

    auto_plan = AutoLabPlan(
        reaction_name=reaction["reaction_name"],
        balanced_equation=reaction["equation"],
        source_tubes=source_tubes,
        result_tube=result_tube,
        visual_effect=effect,
        intensity=intensity,
        hazard_level=hazard,
        safety_warning=reaction["warning"],
        narration=reaction["narration"],
    )

    result = ReactionResult(
        source="ai_agent",
        prompt=prompt,
        temperature_c=temperature_c,
        reaction_name=reaction["reaction_name"],
        equation=reaction["equation"],
        visual_effect=effect,
        intensity=intensity,
        hazard_level=hazard,
        safety_warning=reaction["warning"],
        steps=reaction["steps"],
        student_feedback=reaction["feedback"],
        tools_used=["verified_reaction_database", "equation_validation"],
        auto_plan=auto_plan,
    )

    return result.model_dump()


# ============================================================
# CLAUDE RESPONSE PARSING
# ============================================================

def _extract_json(text: str) -> dict[str, Any]:
    text = text.strip()

    # Remove optional Markdown fences.
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.I)
    text = re.sub(r"\s*```$", "", text)

    start = text.find("{")
    end = text.rfind("}")

    if start == -1 or end == -1 or end <= start:
        raise ValueError("Claude did not return valid JSON.")

    data = json.loads(text[start:end + 1])

    if not isinstance(data, dict):
        raise ValueError("Claude response must be a JSON object.")

    return data


def _claude_chemistry_analysis(
    prompt: str,
    temperature_c: float,
    student: StudentContext | None,
) -> dict[str, Any]:

    api_key = os.getenv("ANTHROPIC_API_KEY")

    if not api_key:
        raise RuntimeError(
            "ANTHROPIC_API_KEY is missing from the backend environment."
        )

    client = Anthropic(api_key=api_key)

    language = student.language if student else "so"
    student_level = student.level if student else "general"

    system_prompt = """
You are the chemistry analysis engine for LabSphere,
an educational virtual chemistry laboratory.

Your job is to determine whether a requested chemical reaction
is scientifically established and suitable for an educational
virtual simulation.

STRICT RULES:

1. Never invent products or chemical equations.
2. Do not assume that mixing two substances necessarily causes
   a chemical reaction.
3. Distinguish a real chemical reaction from simple mixing,
   dissolution, or no observable reaction.
4. Provide a correctly balanced equation.
5. If products or reaction conditions are uncertain, set supported=false.
6. A balanced equation alone does not prove that a reaction occurs.
7. Consider solubility, reactivity, reaction conditions and temperature.
8. Never suggest performing dangerous experiments in real life.
9. All simulations are virtual.
10. Decomposition reactions may have one source tube.
11. Use one source tube per distinct reactant species.
12. Use only these visual effects:
    none, flame, bubbles, explosion, color_change, smoke, precipitate.
13. Use only these intensity values: low, medium, high.
14. Use only these hazard levels: low, medium, high.
15. If uncertain about safety, choose high hazard.
16. Temperature is the supplied simulation temperature, not proof
    that a reaction occurs.

Return ONLY valid JSON with this structure:

{
  "supported": true,
  "confidence": 0.95,
  "reason": "Scientific explanation",
  "reaction_name": "Reaction name",
  "equation": "A + B -> C",
  "visual_effect": "bubbles",
  "intensity": "medium",
  "hazard_level": "low",
  "safety_warning": "Virtual simulation only.",
  "steps": ["Step 1", "Step 2"],
  "narration": "Short narration",
  "student_feedback": "Educational explanation",
  "source_tubes": [
    {"formula": "A", "label": "Reactant A"}
  ],
  "result_tube": {
    "base_color": "#E9EDF0",
    "final_color": "#E9EDF0"
  }
}

When the reaction is unsupported, return:
- supported=false
- confidence=0
- equation=""
- source_tubes=[]
- visual_effect="none"
- hazard_level="medium"

Do not include Markdown or any text outside JSON.
"""

    user_prompt = f"""
Student request:
{prompt}

Simulation temperature:
{temperature_c} °C

Student language:
{language}

Student level:
{student_level}

Analyze the requested chemistry.
Do not invent a reaction if the chemistry is uncertain.
"""

    response = client.messages.create(
        model=ANTHROPIC_MODEL,
        max_tokens=1800,
        system=system_prompt,
        messages=[
            {
                "role": "user",
                "content": user_prompt,
            }
        ],
    )

    text_parts = [
        block.text
        for block in response.content
        if getattr(block, "type", None) == "text"
    ]

    if not text_parts:
        raise ValueError("Claude returned an empty response.")

    return _extract_json("\n".join(text_parts))


# ============================================================
# AI RESULT VALIDATION
# ============================================================

ALLOWED_EFFECTS = {
    "none",
    "flame",
    "bubbles",
    "explosion",
    "color_change",
    "smoke",
    "precipitate",
}

ALLOWED_INTENSITIES = {"low", "medium", "high"}
ALLOWED_HAZARDS = {"low", "medium", "high"}


def _safe_color(value: Any, default: str) -> str:
    if not isinstance(value, str):
        return default

    if re.fullmatch(r"#[0-9A-Fa-f]{6}", value):
        return value

    return default


def _validate_ai_reaction(
    data: dict[str, Any],
    prompt: str,
) -> dict[str, Any] | None:

    if data.get("supported") is not True:
        return None

    try:
        confidence = float(data.get("confidence", 0))
    except (TypeError, ValueError):
        return None

    # Conservative threshold. This is an AI estimate, not
    # an independent scientific proof.
    if confidence < 0.85:
        return None

    reaction_name = str(data.get("reaction_name", "")).strip()
    equation = str(data.get("equation", "")).strip()

    if not reaction_name or not equation:
        return None

    if not _is_balanced_equation(equation):
        return None

    try:
        equation_reactants = _equation_reactants(equation)
    except ValueError:
        return None

    if not equation_reactants:
        return None

    ai_tubes = data.get("source_tubes")

    if not isinstance(ai_tubes, list) or not ai_tubes:
        return None

    # The AI tube list must agree with the equation's reactants.
    ai_formulas = []

    for tube in ai_tubes:
        if not isinstance(tube, dict):
            return None

        formula = str(tube.get("formula", "")).strip()

        if not formula:
            return None

        try:
            _parse_formula(formula)
        except ValueError:
            return None

        ai_formulas.append(_normalize_formula(formula))

    equation_formulas = [
        _normalize_formula(formula)
        for formula in equation_reactants
    ]

    if Counter(ai_formulas) != Counter(equation_formulas):
        return None

    effect = data.get("visual_effect", "none")
    intensity = data.get("intensity", "low")
    hazard = data.get("hazard_level", "medium")

    if effect not in ALLOWED_EFFECTS:
        return None

    if intensity not in ALLOWED_INTENSITIES:
        intensity = "medium"

    if hazard not in ALLOWED_HAZARDS:
        hazard = "medium"

    hazard = _safety_override(
        prompt=prompt,
        equation=equation,
        hazard=hazard,
        visual_effect=effect,
    )

    labels: dict[str, str] = {}

    for tube in ai_tubes:
        formula = _normalize_formula(str(tube["formula"]))
        label = str(tube.get("label", formula)).strip()
        labels[formula] = label or formula

    reactants = [
        (
            formula,
            labels.get(_normalize_formula(formula), formula),
        )
        for formula in equation_reactants
    ]

    result_tube_data = data.get("result_tube", {})

    if not isinstance(result_tube_data, dict):
        result_tube_data = {}

    warning = data.get("safety_warning")

    if not isinstance(warning, str) or not warning.strip():
        warning = "Virtual simulation only. Review the chemical hazards before studying this reaction."

    if hazard == "high":
        warning = (
            "HIGH HAZARD — virtual simulation only. "
            + warning
        )

    steps = data.get("steps", [])

    if not isinstance(steps, list):
        steps = []

    steps = [
        str(step).strip()
        for step in steps
        if str(step).strip()
    ][:10]

    if not steps:
        steps = [
            "Identify the reactants.",
            "Review the balanced chemical equation.",
            "Observe the virtual reaction.",
        ]

    return {
        "reaction_name": reaction_name,
        "equation": equation,
        "reactants": reactants,
        "effect": effect,
        "intensity": intensity,
        "hazard": hazard,
        "warning": warning,
        "base_color": _safe_color(
            result_tube_data.get("base_color"),
            "#E9EDF0",
        ),
        "final_color": _safe_color(
            result_tube_data.get("final_color"),
            "#E9EDF0",
        ),
        "steps": steps,
        "feedback": str(
            data.get("student_feedback", "")
        ).strip(),
        "narration": str(
            data.get("narration", "")
        ).strip(),
    }


# ============================================================
# AI REACTION PAYLOAD
# ============================================================

def _build_ai_payload(
    reaction: dict[str, Any],
    prompt: str,
    temperature_c: float,
) -> dict[str, Any]:

    source_tubes = _make_source_tubes(reaction["reactants"])

    result_tube = ResultTubeSpec(
        id="result_tube",
        label="Reaction Result",
        base_color=reaction["base_color"],
        final_color=reaction["final_color"],
        fill_level=78,
    )

    auto_plan = AutoLabPlan(
        reaction_name=reaction["reaction_name"],
        balanced_equation=reaction["equation"],
        source_tubes=source_tubes,
        result_tube=result_tube,
        visual_effect=reaction["effect"],
        intensity=reaction["intensity"],
        hazard_level=reaction["hazard"],
        safety_warning=reaction["warning"],
        narration=reaction["narration"],
    )

    result = ReactionResult(
        source="ai_agent",
        prompt=prompt,
        temperature_c=temperature_c,
        reaction_name=reaction["reaction_name"],
        equation=reaction["equation"],
        visual_effect=reaction["effect"],
        intensity=reaction["intensity"],
        hazard_level=reaction["hazard"],
        safety_warning=reaction["warning"],
        steps=reaction["steps"],
        student_feedback=reaction["feedback"],
        tools_used=[
            "anthropic_claude_haiku",
            "chemical_formula_parser",
            "equation_atom_balance_validation",
        ],
        auto_plan=auto_plan,
    )

    return result.model_dump()


# ============================================================
# UNSUPPORTED RESPONSE
# ============================================================

def _build_unsupported_payload(
    prompt: str,
    temperature_c: float,
    reason: str | None = None,
) -> dict[str, Any]:

    message = (
        "LabSphere could not verify this reaction sufficiently. "
        "The products, equation or reaction conditions may be uncertain. "
        "No reaction simulation was generated."
    )

    if reason:
        message += f" Reason: {reason}"

    result_tube = ResultTubeSpec(
        id="result_tube",
        label="No Verified Result",
        base_color="#E9EDF0",
        final_color="#E9EDF0",
        fill_level=0,
    )

    auto_plan = AutoLabPlan(
        reaction_name="Unsupported Reaction",
        balanced_equation="No verified equation available.",
        source_tubes=[],
        result_tube=result_tube,
        visual_effect="none",
        intensity="low",
        hazard_level="medium",
        safety_warning=message,
        narration=message,
    )

    result = ReactionResult(
        source="fallback",
        prompt=prompt,
        temperature_c=temperature_c,
        reaction_name="Unsupported Reaction",
        equation="No verified equation available.",
        visual_effect="none",
        intensity="low",
        hazard_level="medium",
        safety_warning=message,
        steps=[
            "The requested reaction could not be verified.",
            "The equation and products were not accepted.",
            "No visual simulation was generated.",
        ],
        student_feedback=(
            "Try providing the chemical names or formulas. "
            "LabSphere will only simulate reactions that pass validation."
        ),
        tools_used=[],
        auto_plan=auto_plan,
    )

    return result.model_dump()


# ============================================================
# MAIN CHEMISTRY AGENT
# ============================================================

def run_chemistry_agent(
    prompt: str,
    student: StudentContext | None = None,
    temperature_c: float = 25.0,
    tubes: dict[str, Any] | None = None,
) -> dict[str, Any]:

    prompt = prompt.strip()

    if not prompt:
        raise ValueError("Reaction prompt cannot be empty.")

    temperature_c = float(temperature_c)

    if not 0 <= temperature_c <= 500:
        raise ValueError(
            "Temperature must be between 0°C and 500°C."
        )

    cache_key = _cache_key(
        prompt,
        temperature_c,
        tubes,
    )

    cached = _get_cached_result(cache_key)

    if cached is not None:
        cached["source"] = "cached"
        return cached

    # --------------------------------------------------------
    # 1. Try the known verified reaction database.
    # --------------------------------------------------------

    known_reaction = _find_known_reaction(prompt)

    if known_reaction is not None:
        payload = _build_known_payload(
            reaction=known_reaction,
            prompt=prompt,
            temperature_c=temperature_c,
        )

        _save_cached_result(cache_key, payload)
        return payload

    # --------------------------------------------------------
    # 2. Unknown reaction: ask Claude Haiku.
    # --------------------------------------------------------

    try:
        ai_data = _claude_chemistry_analysis(
            prompt=prompt,
            temperature_c=temperature_c,
            student=student,
        )

        validated_reaction = _validate_ai_reaction(
            data=ai_data,
            prompt=prompt,
        )

        if validated_reaction is None:
            return _build_unsupported_payload(
                prompt=prompt,
                temperature_c=temperature_c,
                reason="AI analysis or equation validation did not pass.",
            )

        payload = _build_ai_payload(
            reaction=validated_reaction,
            prompt=prompt,
            temperature_c=temperature_c,
        )

        _save_cached_result(cache_key, payload)

        return payload

    except Exception as exc:
        # Do not expose API keys or internal exception details
        # to the student.
        print(
            "[LabSphere Chemistry Agent] "
            f"AI analysis failed: {type(exc).__name__}: {exc}"
        )

        return _build_unsupported_payload(
            prompt=prompt,
            temperature_c=temperature_c,
            reason="Chemistry AI service is currently unavailable.",
        )


# ============================================================
# LABSPHERE PHYSICS AGENT - ANTHROPIC + OPENROUTER
# Append to existing services.py
# ============================================================

import json as physics_json
import os as physics_os
import re as physics_re

from anthropic import Anthropic
from openai import OpenAI


def extract_physics_json(content: str) -> dict:
    content = content.strip()

    content = physics_re.sub(
        r"^```(?:json)?\s*",
        "",
        content,
        flags=physics_re.I,
    )

    content = physics_re.sub(r"\s*```$", "", content)

    try:
        result = physics_json.loads(content)

    except physics_json.JSONDecodeError:
        start = content.find("{")
        end = content.rfind("}")

        if start < 0 or end <= start:
            raise ValueError("AI did not return valid JSON.")

        result = physics_json.loads(content[start:end + 1])

    if not isinstance(result, dict):
        raise ValueError("Physics response must be a JSON object.")

    return result


def validate_physics_plan(raw: dict) -> dict:
    allowed_kinds = {
        "battery",
        "bulb",
        "switch",
        "resistor",
    }

    components = raw.get("components")
    connections = raw.get("connections")

    if not isinstance(components, list):
        raise ValueError("Circuit components are missing.")

    if not isinstance(connections, list):
        raise ValueError("Circuit connections are missing.")

    if not 2 <= len(components) <= 12:
        raise ValueError("Circuit needs 2 to 12 components.")

    if not 1 <= len(connections) <= 30:
        raise ValueError("Circuit needs valid wire connections.")

    clean_components = []
    component_ids = set()

    for index, item in enumerate(components):

        if not isinstance(item, dict):
            raise ValueError("Invalid circuit component.")

        kind = str(item.get("kind", "")).lower()

        component_id = str(
            item.get("id", f"component-{index + 1}")
        )

        if kind not in allowed_kinds:
            raise ValueError(f"Unsupported component: {kind}")

        if component_id in component_ids:
            raise ValueError("Duplicate component ID.")

        component_ids.add(component_id)

        voltage = float(item.get("voltage") or 6)
        resistance = float(item.get("resistance") or 12)

        if kind == "battery" and not 0 < voltage <= 24:
            raise ValueError("Battery must be between 1 and 24 volts.")

        if kind in {"bulb", "resistor"}:
            if not 0.1 <= resistance <= 10000:
                raise ValueError("Invalid resistance value.")

        x = min(840, max(60, float(item.get("x", 150 + index * 100))))
        y = min(440, max(70, float(item.get("y", 200))))

        clean_components.append({
            "id": component_id,
            "kind": kind,
            "label": str(item.get("label", kind.title()))[:48],
            "voltage": voltage if kind == "battery" else None,
            "resistance": (
                resistance
                if kind in {"bulb", "resistor"}
                else None
            ),
            "x": x,
            "y": y,
        })

    batteries = [
        item for item in clean_components
        if item["kind"] == "battery"
    ]

    bulbs = [
        item for item in clean_components
        if item["kind"] == "bulb"
    ]

    if len(batteries) != 1:
        raise ValueError("Exactly one battery is required.")

    if not bulbs:
        raise ValueError("At least one light bulb is required.")

    clean_connections = []
    connection_ids = set()

    for index, item in enumerate(connections):

        if not isinstance(item, dict):
            raise ValueError("Invalid wire connection.")

        wire_id = str(item.get("id", f"wire-{index + 1}"))

        if wire_id in connection_ids:
            raise ValueError("Duplicate wire ID.")

        connection_ids.add(wire_id)

        start = str(item.get("from", ""))
        end = str(item.get("to", ""))

        for terminal in (start, end):

            parts = terminal.split(":")

            if len(parts) != 2:
                raise ValueError(
                    "Wire format must be component-id:left or component-id:right."
                )

            component_id, side = parts

            if component_id not in component_ids:
                raise ValueError("Wire references unknown component.")

            if side not in {"left", "right"}:
                raise ValueError("Invalid wire terminal.")

        if start == end:
            raise ValueError("Wire cannot connect a terminal to itself.")

        clean_connections.append({
            "id": wire_id,
            "from": start,
            "to": end,
            "label": str(item.get("label", ""))[:60],
        })

    battery = batteries[0]
    voltage = float(battery["voltage"])

    electrical_items = [
        item for item in clean_components
        if item["kind"] in {"bulb", "resistor"}
    ]

    resistances = [
        float(item["resistance"])
        for item in electrical_items
    ]

    circuit_type = str(
        raw.get("circuit_type", "series")
    ).lower()

    if circuit_type not in {"series", "parallel", "custom"}:
        circuit_type = "series"

    if circuit_type == "parallel":
        conductance = sum(
            1 / max(0.1, resistance)
            for resistance in resistances
        )

        total_resistance = (
            1 / conductance if conductance else 12
        )

    else:
        total_resistance = sum(resistances) or 12

    current = voltage / max(total_resistance, 0.1)
    power = voltage * current

    switch_on = bool(raw.get("switch_on", True))

    if not any(
        item["kind"] == "switch"
        for item in clean_components
    ):
        switch_on = True

    return {
        "title": str(
            raw.get("title", "AI Physics Circuit")
        )[:100],

        "explanation": str(
            raw.get("explanation", "")
        )[:1200],

        "circuit_type": circuit_type,

        "components": clean_components,

        "connections": clean_connections,

        "circuit_closed": bool(
            raw.get("circuit_closed", True)
        ),

        "switch_on": switch_on,

        "total_voltage": round(voltage, 3),

        "total_resistance": round(total_resistance, 3),

        "current": round(current, 4),

        "power": round(power, 4),

        "learning_points": [
            str(point)[:240]
            for point in raw.get("learning_points", [])
            if isinstance(point, (str, int, float))
        ][:6],
    }


PHYSICS_SYSTEM_PROMPT = """
You are LabSphere Physics Circuit Agent.

Create educational virtual low-voltage DC circuit experiments.

Return ONLY valid JSON.

SAFETY:
- Use virtual educational DC circuits only.
- Battery voltage must be 1 to 24 volts.
- Never create mains or high-voltage wiring instructions.
- Components allowed: battery, bulb, switch, resistor.
- Exactly one battery.
- At least one bulb.

CIRCUIT RULES:
- Every component has a unique ID.
- Coordinates x: 60 to 840.
- Coordinates y: 70 to 440.
- Wire format: component-id:left or component-id:right.
- Every wire must connect two real terminals.
- Create complete closed paths for working circuits.
- Arrange components clearly without overlapping.
- Return wires in logical connection order.

SERIES:
Create one continuous loop.

PARALLEL:
Create separate branches connected to common battery rails.

SWITCH:
A switch belongs in the circuit path.
switch_on true means closed.

JSON FORMAT:

{
  "title": "Series circuit",
  "explanation": "Explain the experiment.",
  "circuit_type": "series",
  "components": [
    {
      "id": "battery-1",
      "kind": "battery",
      "label": "6V Battery",
      "voltage": 6,
      "resistance": 0,
      "x": 150,
      "y": 250
    },
    {
      "id": "bulb-1",
      "kind": "bulb",
      "label": "Bulb 1",
      "voltage": 0,
      "resistance": 12,
      "x": 450,
      "y": 150
    }
  ],
  "connections": [
    {
      "id": "wire-1",
      "from": "battery-1:left",
      "to": "bulb-1:left",
      "label": "Battery to bulb"
    }
  ],
  "circuit_closed": true,
  "switch_on": true,
  "learning_points": [
    "Current flows through a closed circuit."
  ]
}

Make enough wires to complete the requested circuit.
Use 6V when voltage is not specified.
Use 12 ohms for bulbs by default.
If the requested experiment is unsupported, explain the limitation
and generate a safe beginner circuit.
"""


def run_physics_agent(prompt: str) -> dict:
    """
    Uses Anthropic Claude as the primary provider.
    Uses OpenRouter as a fallback if Anthropic is unavailable.
    """

    prompt = str(prompt or "").strip()

    if not prompt:
        raise ValueError("Please enter a Physics experiment prompt.")

    if len(prompt) > 1200:
        raise ValueError("Prompt must be under 1200 characters.")

    anthropic_key = physics_os.getenv("ANTHROPIC_API_KEY")
    anthropic_model = physics_os.getenv("ANTHROPIC_MODEL")

    openrouter_key = physics_os.getenv("OPENROUTER_API_KEY")

    content = None

    # --------------------------------------------------------
    # PRIMARY: ANTHROPIC CLAUDE
    # --------------------------------------------------------

    if anthropic_key and anthropic_model:

        try:
            client = Anthropic(
                api_key=anthropic_key,
                timeout=60,
            )

            response = client.messages.create(
                model=anthropic_model,
                max_tokens=5000,
                temperature=0.2,
                system=PHYSICS_SYSTEM_PROMPT,
                messages=[
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
            )

            text_blocks = [
                block.text
                for block in response.content
                if getattr(block, "type", None) == "text"
            ]

            content = "\n".join(text_blocks)

        except Exception:
            # Log the provider error without exposing API keys.
            import logging
            logging.getLogger(__name__).exception(
                "Anthropic Physics Agent failed."
            )

    # --------------------------------------------------------
    # FALLBACK: OPENROUTER
    # --------------------------------------------------------

    if not content and openrouter_key:

        openrouter_model = physics_os.getenv(
            "PHYSICS_OPENROUTER_MODEL",
            "anthropic/claude-3.5-haiku",
        )

        client = OpenAI(
            api_key=openrouter_key,
            base_url="https://openrouter.ai/api/v1",
        )

        response = client.chat.completions.create(
            model=openrouter_model,
            temperature=0.2,
            max_tokens=5000,
            messages=[
                {
                    "role": "system",
                    "content": PHYSICS_SYSTEM_PROMPT,
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
        )

        content = response.choices[0].message.content

    if not content:
        raise RuntimeError(
            "Physics AI providers are unavailable. "
            "Check your Anthropic and OpenRouter configuration."
        )

    raw = extract_physics_json(content)

    return validate_physics_plan(raw)
