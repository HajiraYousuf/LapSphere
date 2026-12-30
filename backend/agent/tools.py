
from __future__ import annotations

import json
import re
from typing import Any

from .elements import (
    ALKALI_METALS,
    ELEMENTS,
    HALOGENS,
    lookup_element,
)


# ============================================================
# CHEMICAL FORMULA DETECTION
# ============================================================

FORMULA_PATTERN = re.compile(
    r"(?<![A-Za-z0-9])"
    r"(?:[A-Z][a-z]?\d*|\([A-Z][a-z]?\d*\)\d*)+"
    r"(?![A-Za-z0-9])"
)

ELEMENT_NAME_PATTERN = {
    element.name.lower(): element
    for element in ELEMENTS
}


def _formula_symbols(formula: str) -> list[str]:
    """Extract and validate element symbols from a chemical formula."""
    symbols = re.findall(r"[A-Z][a-z]?", formula)

    if not symbols:
        return []

    for symbol in symbols:
        if lookup_element(symbol) is None:
            return []

    return symbols


def _extract_compounds(prompt: str) -> list[dict[str, Any]]:
    """
    Detect actual formula tokens such as:
    HCl, NaOH, CuSO4, CH3COOH, Pb(NO3)2.

    A compound remains one reactant. It is never split into
    individual element tubes.
    """
    results: list[dict[str, Any]] = []
    seen: set[str] = set()

    for match in FORMULA_PATTERN.finditer(prompt):
        formula = match.group(0)
        symbols = _formula_symbols(formula)

        if not symbols:
            continue

        # A single-letter element such as I or C is ambiguous
        # in normal writing. Accept it only in clear formula context.
        if len(formula) == 1:
            before = prompt[:match.start()].rstrip()
            after = prompt[match.end():].lstrip()

            formula_context = (
                before.endswith(("+", "→", "->", "with"))
                or after.startswith(("+", "→", "->"))
            )

            if not formula_context:
                continue

        normalized = formula.lower()

        if normalized in seen:
            continue

        seen.add(normalized)

        first_element = lookup_element(symbols[0])

        results.append(
            {
                "formula": formula,
                "label": formula,
                "color": first_element.color if first_element else "#8B95A5",
                "tilt_deg": first_element.tilt_deg if first_element else 46,
                "symbols": symbols,
            }
        )

    # Also recognize full element names when no formula token
    # already identifies that element.
    lower = prompt.lower()

    for name, element in ELEMENT_NAME_PATTERN.items():
        if not re.search(rf"\b{re.escape(name)}\b", lower):
            continue

        # Avoid treating an element inside a compound as a
        # separate reactant.
        if element.symbol.lower() in seen:
            continue

        if any(
            element.symbol.lower() in item["formula"].lower()
            for item in results
        ):
            continue

        results.append(
            {
                "formula": element.symbol,
                "label": f"{element.name} ({element.symbol})",
                "color": element.color,
                "tilt_deg": element.tilt_deg,
                "symbols": [element.symbol],
            }
        )

    return results[:4]


# ============================================================
# CHEMISTRY GUARDRAILS
# ============================================================

def _contains_any(text: str, terms: list[str]) -> bool:
    return any(term in text for term in terms)


def _detect_guardrail(
    prompt: str,
    temperature_c: float = 25.0,
) -> dict[str, Any]:
    """
    Conservative visual and safety detection.

    This function does not claim that an unknown reaction
    definitely occurs.
    """
    lower = prompt.lower()
    compact = re.sub(r"\s+", "", lower)

    compounds = _extract_compounds(prompt)
    formulas = {item["formula"].lower() for item in compounds}

    has_water = _contains_any(
        compact,
        ["h2o", "water", "biyo", "aqueous"],
    )

    # Detect elemental alkali metals, not sodium inside NaCl or NaOH.
    has_elemental_alkali = any(
        re.search(
            rf"(?<![A-Za-z0-9]){symbol}(?![a-z])",
            prompt,
        )
        for symbol in ALKALI_METALS
    )

    has_alkali_name = _contains_any(
        lower,
        [
            "sodium metal",
            "potassium metal",
            "lithium metal",
            "rubidium metal",
            "cesium metal",
            "caesium metal",
        ],
    )

    has_alkali_water = (
        (has_elemental_alkali or has_alkali_name)
        and has_water
    )

    has_acid = _contains_any(
        lower,
        [
            "acid",
            "hcl",
            "h2so4",
            "hno3",
            "ch3cooh",
            "vinegar",
            "hydrochloric",
            "sulfuric",
            "sulphuric",
            "nitric acid",
            "acetic acid",
        ],
    )

    has_base = _contains_any(
        lower,
        [
            "naoh",
            "koh",
            "base",
            "alkali solution",
            "ammonia",
            "nh3",
            "sodium hydroxide",
            "potassium hydroxide",
        ],
    )

    has_carbonate = _contains_any(
        lower,
        [
            "carbonate",
            "bicarbonate",
            "baking soda",
            "nahco3",
            "na2co3",
            "caco3",
        ],
    )

    has_combustible = _contains_any(
        lower,
        [
            "ethanol",
            "methanol",
            "alcohol",
            "c2h5oh",
            "methane",
            "propane",
            "butane",
            "hydrocarbon",
            "combustion",
            "burning",
            "burn",
        ],
    )

    has_oxygen_gas = "o2" in formulas or bool(
        re.search(r"(?<![A-Za-z0-9])O2(?![A-Za-z0-9])", prompt)
    )

    # Oxygen alone is not evidence of combustion.
    has_combustion = (
        has_combustible
        and (
            "combustion" in lower
            or "burn" in lower
            or "flame" in lower
            or has_oxygen_gas
        )
    )

    # Only recognize specific oxidizing chemicals.
    has_known_oxidizer = _contains_any(
        compact,
        [
            "kmno4",
            "permanganate",
            "k2cr2o7",
            "naocl",
            "naclo",
            "hypochlorite",
            "bleach",
            "cl2",
            "chlorinegas",
        ],
    )

    # Do not classify every halogen-containing compound as oxidizer.
    has_free_halogen = any(
        re.search(
            rf"(?<![A-Za-z0-9]){symbol}2(?![A-Za-z0-9])",
            prompt,
        )
        for symbol in HALOGENS
    )

    if has_alkali_water:
        return {
            "category": "alkali_water",
            "visual_effect": "flame",
            "intensity": "high",
            "hazard_level": "high",
            "safety_warning": (
                "Virtual simulation only. Alkali metals react vigorously "
                "with water and may release flammable hydrogen gas."
            ),
            "base_color": "#E9EDF0",
            "final_color": "#F97316",
        }

    if has_known_oxidizer and (has_acid or has_free_halogen):
        return {
            "category": "oxidizer_acid",
            "visual_effect": "smoke",
            "intensity": "high",
            "hazard_level": "high",
            "safety_warning": (
                "Virtual simulation only. Some oxidizers and acids can "
                "release toxic gases. Never mix these chemicals outside "
                "a properly equipped professional laboratory."
            ),
            "base_color": "#E9EDF0",
            "final_color": "#A855F7",
        }

    if has_combustion:
        return {
            "category": "combustion",
            "visual_effect": "flame",
            "intensity": "high",
            "hazard_level": "high",
            "safety_warning": (
                "Virtual simulation only. Combustion can produce heat "
                "and fire. Keep flammable materials away from ignition sources."
            ),
            "base_color": "#E9EDF0",
            "final_color": "#F97316",
        }

    if has_carbonate and has_acid:
        return {
            "category": "effervescence",
            "visual_effect": "bubbles",
            "intensity": "medium",
            "hazard_level": "medium",
            "safety_warning": (
                "Virtual simulation. Carbon dioxide gas may be released. "
                "Never seal a gas-producing reaction container."
            ),
            "base_color": "#E9EDF0",
            "final_color": "#E9EDF0",
        }

    if has_acid and has_base:
        return {
            "category": "neutralization",
            "visual_effect": "none",
            "intensity": "low",
            "hazard_level": "medium",
            "safety_warning": (
                "Virtual simulation. Acids and bases can be corrosive. "
                "A neutralization reaction does not necessarily show "
                "a visible color change without an indicator."
            ),
            "base_color": "#E9EDF0",
            "final_color": "#E9EDF0",
        }

    if has_oxygen_gas:
        return {
            "category": "oxygen_gas",
            "visual_effect": "none",
            "intensity": "low",
            "hazard_level": "low",
            "safety_warning": (
                "Oxygen supports combustion. This simulation does not "
                "mean that oxygen itself is burning."
            ),
            "base_color": "#E9EDF0",
            "final_color": "#E9EDF0",
        }

    hazard = "medium" if temperature_c >= 80 else "low"

    return {
        "category": "unknown",
        "visual_effect": "none",
        "intensity": "low",
        "hazard_level": hazard,
        "safety_warning": (
            "The reaction has not been identified with sufficient "
            "confidence. Its products and visual effects are not verified."
        ),
        "base_color": "#E9EDF0",
        "final_color": "#E9EDF0",
    }


# ============================================================
# SOURCE TUBE PLANNING
# ============================================================

def tool_plan_pouring_sequence(
    reactants: list[dict[str, Any]],
    temperature_c: float = 25.0,
) -> dict[str, Any]:

    speed_factor = 0.85 if temperature_c >= 60 else 1.0
    source_tubes: list[dict[str, Any]] = []

    for index, reactant in enumerate(reactants[:4]):
        formula = str(reactant.get("formula") or "?")
        symbols = _formula_symbols(formula)

        element = lookup_element(symbols[0]) if symbols else None

        source_tubes.append(
            {
                "id": f"tube_{index + 1}",
                "label": str(
                    reactant.get("label")
                    or reactant.get("name")
                    or formula
                ),
                "formula": formula,
                "color": str(
                    reactant.get("color")
                    or (element.color if element else "#8B95A5")
                ),
                "fill_level": 72,
                "tilt_deg": int(
                    reactant.get("tilt_deg")
                    or (element.tilt_deg if element else 46)
                ),
                "pour_delay_ms": int(index * 650 * speed_factor),
                "pour_duration_ms": int(1250 * speed_factor),
            }
        )

    return {"source_tubes": source_tubes}


# ============================================================
# GENERIC PLAN
# ============================================================

def build_dynamic_generic_plan(
    prompt: str,
    temperature_c: float = 25.0,
) -> dict[str, Any]:

    guard = _detect_guardrail(prompt, temperature_c)
    detected = _extract_compounds(prompt)

    reactants = [
        {
            "label": item["label"],
            "formula": item["formula"],
            "color": item["color"],
            "tilt_deg": item["tilt_deg"],
        }
        for item in detected
    ]

    # Do not invent a second reactant when only one is identified.
    # A single neutral placeholder is retained only because the
    # current AutoLabPlan schema requires at least one source tube.
    if not reactants:
        reactants = [
            {
                "label": "Unidentified Sample",
                "formula": "?",
                "color": "#8B95A5",
                "tilt_deg": 46,
            }
        ]

    source_tubes = tool_plan_pouring_sequence(
        reactants,
        temperature_c,
    )["source_tubes"]

    clean_prompt = re.sub(r"\s+", " ", prompt).strip()

    if len(detected) >= 2:
        equation = (
            "Reaction not established — equation requires verification."
        )
    elif len(detected) == 1:
        equation = (
            "Single reactant identified — products not established."
        )
    else:
        equation = (
            "Reactants not identified — equation unavailable."
        )

    reaction_name = (
        f"Unverified Reaction: {clean_prompt[:45]}"
        if clean_prompt
        else "Unverified Reaction"
    )

    steps = [
        "Review the chemical substances mentioned in the prompt.",
        "Check the identity and formula of each detected reactant.",
        "The reaction products have not been verified.",
    ]

    if len(detected) >= 2:
        steps.append(
            "A balanced equation and verified reaction data are required "
            "before assigning a reaction result."
        )

    return {
        "reaction_name": reaction_name,
        "equation": equation,
        "source_tubes": source_tubes,
        "result_tube": {
            "id": "tube_result",
            "label": "Unverified Result",
            "base_color": guard["base_color"],
            "final_color": guard["final_color"],
            "fill_level": 72,
        },
        "visual_effect": guard["visual_effect"],
        "intensity": guard["intensity"],
        "hazard_level": guard["hazard_level"],
        "safety_warning": guard["safety_warning"],
        "steps": steps,
        "narration": (
            "This reaction has not been verified. The simulation "
            "does not invent products or observable effects."
        ),
        "student_feedback": (
            "The reactants need to be identified and the reaction "
            "verified before a scientifically reliable result can be shown."
        ),
    }


# ============================================================
# AGENT TOOLS
# ============================================================

def tool_identify_reactants(
    prompt: str,
    temperature_c: float = 25.0,
) -> dict[str, Any]:

    compounds = _extract_compounds(prompt)

    return {
        "prompt": prompt,
        "temperature_c": temperature_c,
        "reactants": [
            {
                "label": item["label"],
                "formula": item["formula"],
                "color": item["color"],
                "tilt_deg": item["tilt_deg"],
            }
            for item in compounds
        ],
        "count": len(compounds),
        "identified": bool(compounds),
    }


def tool_balance_equation(prompt: str) -> dict[str, Any]:
    """
    Never claim that an equation is balanced unless a real
    balancing implementation has verified it.
    """
    plan = build_dynamic_generic_plan(prompt)

    return {
        "equation": plan["equation"],
        "balanced": False,
        "verified": False,
        "message": "No verified balanced equation is available.",
    }


def tool_assess_safety(
    prompt: str,
    temperature_c: float = 25.0,
) -> dict[str, Any]:

    guard = _detect_guardrail(prompt, temperature_c)

    hazard = guard["hazard_level"]
    warning = guard["safety_warning"]

    if temperature_c >= 80 and hazard == "low":
        hazard = "medium"
        warning += (
            f" Elevated temperature ({temperature_c}°C) may increase "
            "reaction rate and risk."
        )

    return {
        "hazard_level": hazard,
        "safety_warning": warning,
    }


def tool_select_visual_effect(
    prompt: str,
    temperature_c: float = 25.0,
    hazard_level: str = "medium",
) -> dict[str, Any]:

    guard = _detect_guardrail(prompt, temperature_c)

    intensity = guard["intensity"]

    if temperature_c >= 90 and hazard_level == "high":
        intensity = "high"

    return {
        "visual_effect": guard["visual_effect"],
        "intensity": intensity,
        "base_color": guard["base_color"],
        "final_color": guard["final_color"],
        "hazard_level": guard["hazard_level"],
    }


def tool_generate_protocol(
    reaction_name: str,
    equation: str,
) -> dict[str, Any]:

    return {
        "steps": [
            f"Review the proposed reaction: {reaction_name}.",
            f"Examine the equation: {equation}.",
            "Verify reactants, products, stoichiometry and safety before "
            "treating this as a confirmed experiment.",
        ],
        "narration": (
            "This is a preliminary chemistry review. "
            "Unverified reaction data must not be presented as confirmed."
        ),
    }


# ============================================================
# TOOL DECLARATIONS
# ============================================================

AGENT_TOOL_DECLARATIONS: list[dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "identify_reactants",
            "description": "Identify chemical compounds and source tubes.",
            "parameters": {
                "type": "object",
                "properties": {
                    "prompt": {"type": "string"},
                    "temperature_c": {"type": "number"},
                },
                "required": ["prompt"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "balance_equation",
            "description": "Check whether a verified balanced equation is available.",
            "parameters": {
                "type": "object",
                "properties": {
                    "prompt": {"type": "string"},
                },
                "required": ["prompt"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "assess_safety",
            "description": "Assess reaction hazards and safety warnings.",
            "parameters": {
                "type": "object",
                "properties": {
                    "prompt": {"type": "string"},
                    "temperature_c": {"type": "number"},
                },
                "required": ["prompt"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "plan_pouring_sequence",
            "description": "Plan source tube positions and pouring animation timing.",
            "parameters": {
                "type": "object",
                "properties": {
                    "reactants": {
                        "type": "array",
                        "items": {"type": "object"},
                    },
                    "temperature_c": {"type": "number"},
                },
                "required": ["reactants"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "select_visual_effect",
            "description": "Select a conservative visual effect for a reaction.",
            "parameters": {
                "type": "object",
                "properties": {
                    "prompt": {"type": "string"},
                    "temperature_c": {"type": "number"},
                    "hazard_level": {"type": "string"},
                },
                "required": ["prompt"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "generate_protocol",
            "description": "Generate a preliminary reaction review protocol.",
            "parameters": {
                "type": "object",
                "properties": {
                    "reaction_name": {"type": "string"},
                    "equation": {"type": "string"},
                },
                "required": ["reaction_name", "equation"],
            },
        },
    },
]


# ============================================================
# TOOL DISPATCHER
# ============================================================

def execute_tool(
    name: str,
    raw_args: str | dict[str, Any],
) -> dict[str, Any]:

    if isinstance(raw_args, str):
        try:
            args = json.loads(raw_args)
        except json.JSONDecodeError:
            return {"error": "Invalid tool arguments JSON."}
    else:
        args = raw_args or {}

    if not isinstance(args, dict):
        return {"error": "Tool arguments must be an object."}

    if name == "identify_reactants":
        return tool_identify_reactants(
            str(args.get("prompt", "")),
            float(args.get("temperature_c", 25.0)),
        )

    if name == "balance_equation":
        return tool_balance_equation(
            str(args.get("prompt", ""))
        )

    if name == "assess_safety":
        return tool_assess_safety(
            str(args.get("prompt", "")),
            float(args.get("temperature_c", 25.0)),
        )

    if name == "plan_pouring_sequence":
        reactants = args.get("reactants") or []

        if not isinstance(reactants, list):
            reactants = []

        return tool_plan_pouring_sequence(
            reactants,
            float(args.get("temperature_c", 25.0)),
        )

    if name == "select_visual_effect":
        return tool_select_visual_effect(
            str(args.get("prompt", "")),
            float(args.get("temperature_c", 25.0)),
            str(args.get("hazard_level", "medium")),
        )

    if name == "generate_protocol":
        return tool_generate_protocol(
            str(args.get("reaction_name", "")),
            str(args.get("equation", "")),
        )

    return {"error": f"Unknown tool: {name}"}
