from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class ElementInfo:
    number: int
    symbol: str
    name: str
    category: str
    color: str
    tilt_deg: int = 46


ELEMENTS: tuple[ElementInfo, ...] = (
    ElementInfo(1, "H", "Hydrogen", "nonmetal", "#38bdf8", 44),
    ElementInfo(2, "He", "Helium", "noble_gas", "#67e8f9", 42),
    ElementInfo(3, "Li", "Lithium", "alkali_metal", "#f97316", 48),
    ElementInfo(4, "Be", "Beryllium", "alkaline_earth", "#94a3b8", 45),
    ElementInfo(5, "B", "Boron", "metalloid", "#a3e635", 45),
    ElementInfo(6, "C", "Carbon", "nonmetal", "#475569", 46),
    ElementInfo(7, "N", "Nitrogen", "nonmetal", "#60a5fa", 44),
    ElementInfo(8, "O", "Oxygen", "nonmetal", "#fb923c", 45),
    ElementInfo(9, "F", "Fluorine", "halogen", "#fde047", 48),
    ElementInfo(10, "Ne", "Neon", "noble_gas", "#f43f5e", 42),
    ElementInfo(11, "Na", "Sodium", "alkali_metal", "#cbd5e1", 48),
    ElementInfo(12, "Mg", "Magnesium", "alkaline_earth", "#e2e8f0", 46),
    ElementInfo(13, "Al", "Aluminum", "post_transition", "#94a3b8", 46),
    ElementInfo(14, "Si", "Silicon", "metalloid", "#64748b", 45),
    ElementInfo(15, "P", "Phosphorus", "nonmetal", "#f59e0b", 46),
    ElementInfo(16, "S", "Sulfur", "nonmetal", "#facc15", 46),
    ElementInfo(17, "Cl", "Chlorine", "halogen", "#84cc16", 48),
    ElementInfo(18, "Ar", "Argon", "noble_gas", "#c084fc", 42),
    ElementInfo(19, "K", "Potassium", "alkali_metal", "#a855f7", 49),
    ElementInfo(20, "Ca", "Calcium", "alkaline_earth", "#f1f5f9", 46),
    ElementInfo(21, "Sc", "Scandium", "transition_metal", "#cbd5e1", 45),
    ElementInfo(22, "Ti", "Titanium", "transition_metal", "#94a3b8", 45),
    ElementInfo(23, "V", "Vanadium", "transition_metal", "#60a5fa", 45),
    ElementInfo(24, "Cr", "Chromium", "transition_metal", "#38bdf8", 45),
    ElementInfo(25, "Mn", "Manganese", "transition_metal", "#a855f7", 46),
    ElementInfo(26, "Fe", "Iron", "transition_metal", "#d97706", 46),
    ElementInfo(27, "Co", "Cobalt", "transition_metal", "#2563eb", 46),
    ElementInfo(28, "Ni", "Nickel", "transition_metal", "#10b981", 46),
    ElementInfo(29, "Cu", "Copper", "transition_metal", "#ea580c", 46),
    ElementInfo(30, "Zn", "Zinc", "transition_metal", "#9ca3af", 46),
    ElementInfo(31, "Ga", "Gallium", "post_transition", "#cbd5e1", 45),
    ElementInfo(32, "Ge", "Germanium", "metalloid", "#64748b", 45),
    ElementInfo(33, "As", "Arsenic", "metalloid", "#a3e635", 46),
    ElementInfo(34, "Se", "Selenium", "nonmetal", "#f59e0b", 45),
    ElementInfo(35, "Br", "Bromine", "halogen", "#b45309", 48),
    ElementInfo(36, "Kr", "Krypton", "noble_gas", "#22d3ee", 42),
    ElementInfo(37, "Rb", "Rubidium", "alkali_metal", "#ec4899", 49),
    ElementInfo(38, "Sr", "Strontium", "alkaline_earth", "#ef4444", 46),
    ElementInfo(39, "Y", "Yttrium", "transition_metal", "#cbd5e1", 45),
    ElementInfo(40, "Zr", "Zirconium", "transition_metal", "#94a3b8", 45),
    ElementInfo(41, "Nb", "Niobium", "transition_metal", "#60a5fa", 45),
    ElementInfo(42, "Mo", "Molybdenum", "transition_metal", "#64748b", 45),
    ElementInfo(43, "Tc", "Technetium", "transition_metal", "#94a3b8", 45),
    ElementInfo(44, "Ru", "Ruthenium", "transition_metal", "#475569", 45),
    ElementInfo(45, "Rh", "Rhodium", "transition_metal", "#60a5fa", 45),
    ElementInfo(46, "Pd", "Palladium", "transition_metal", "#cbd5e1", 45),
    ElementInfo(47, "Ag", "Silver", "transition_metal", "#e2e8f0", 46),
    ElementInfo(48, "Cd", "Cadmium", "transition_metal", "#eab308", 46),
    ElementInfo(49, "In", "Indium", "post_transition", "#818cf8", 45),
    ElementInfo(50, "Sn", "Tin", "post_transition", "#94a3b8", 46),
    ElementInfo(51, "Sb", "Antimony", "metalloid", "#a78bfa", 45),
    ElementInfo(52, "Te", "Tellurium", "metalloid", "#f59e0b", 45),
    ElementInfo(53, "I", "Iodine", "halogen", "#6b21a8", 48),
    ElementInfo(54, "Xe", "Xenon", "noble_gas", "#38bdf8", 42),
    ElementInfo(55, "Cs", "Cesium", "alkali_metal", "#f59e0b", 50),
    ElementInfo(56, "Ba", "Barium", "alkaline_earth", "#22c55e", 46),
    ElementInfo(57, "La", "Lanthanum", "lanthanide", "#38bdf8", 45),
    ElementInfo(58, "Ce", "Cerium", "lanthanide", "#fde047", 45),
    ElementInfo(59, "Pr", "Praseodymium", "lanthanide", "#84cc16", 45),
    ElementInfo(60, "Nd", "Neodymium", "lanthanide", "#c084fc", 45),
    ElementInfo(61, "Pm", "Promethium", "lanthanide", "#fb7185", 45),
    ElementInfo(62, "Sm", "Samarium", "lanthanide", "#facc15", 45),
    ElementInfo(63, "Eu", "Europium", "lanthanide", "#f472b6", 45),
    ElementInfo(64, "Gd", "Gadolinium", "lanthanide", "#94a3b8", 45),
    ElementInfo(65, "Tb", "Terbium", "lanthanide", "#4ade80", 45),
    ElementInfo(66, "Dy", "Dysprosium", "lanthanide", "#cbd5e1", 45),
    ElementInfo(67, "Ho", "Holmium", "lanthanide", "#fbbf24", 45),
    ElementInfo(68, "Er", "Erbium", "lanthanide", "#f43f5e", 45),
    ElementInfo(69, "Tm", "Thulium", "lanthanide", "#22d3ee", 45),
    ElementInfo(70, "Yb", "Ytterbium", "lanthanide", "#34d399", 45),
    ElementInfo(71, "Lu", "Lutetium", "lanthanide", "#60a5fa", 45),
    ElementInfo(72, "Hf", "Hafnium", "transition_metal", "#94a3b8", 45),
    ElementInfo(73, "Ta", "Tantalum", "transition_metal", "#64748b", 45),
    ElementInfo(74, "W", "Tungsten", "transition_metal", "#475569", 45),
    ElementInfo(75, "Re", "Rhenium", "transition_metal", "#94a3b8", 45),
    ElementInfo(76, "Os", "Osmium", "transition_metal", "#3b82f6", 45),
    ElementInfo(77, "Ir", "Iridium", "transition_metal", "#cbd5e1", 45),
    ElementInfo(78, "Pt", "Platinum", "transition_metal", "#e2e8f0", 45),
    ElementInfo(79, "Au", "Gold", "transition_metal", "#eab308", 46),
    ElementInfo(80, "Hg", "Mercury", "transition_metal", "#cbd5e1", 47),
    ElementInfo(81, "Tl", "Thallium", "post_transition", "#64748b", 46),
    ElementInfo(82, "Pb", "Lead", "post_transition", "#475569", 46),
    ElementInfo(83, "Bi", "Bismuth", "post_transition", "#ec4899", 46),
    ElementInfo(84, "Po", "Polonium", "metalloid", "#94a3b8", 46),
    ElementInfo(85, "At", "Astatine", "halogen", "#334155", 47),
    ElementInfo(86, "Rn", "Radon", "noble_gas", "#a855f7", 42),
    ElementInfo(87, "Fr", "Francium", "alkali_metal", "#dc2626", 50),
    ElementInfo(88, "Ra", "Radium", "alkaline_earth", "#4ade80", 47),
    ElementInfo(89, "Ac", "Actinium", "actinide", "#38bdf8", 46),
    ElementInfo(90, "Th", "Thorium", "actinide", "#eab308", 46),
    ElementInfo(91, "Pa", "Protactinium", "actinide", "#f59e0b", 46),
    ElementInfo(92, "U", "Uranium", "actinide", "#84cc16", 46),
    ElementInfo(93, "Np", "Neptunium", "actinide", "#22d3ee", 46),
    ElementInfo(94, "Pu", "Plutonium", "actinide", "#f97316", 46),
    ElementInfo(95, "Am", "Americium", "actinide", "#ef4444", 46),
    ElementInfo(96, "Cm", "Curium", "actinide", "#c084fc", 46),
    ElementInfo(97, "Bk", "Berkelium", "actinide", "#a855f7", 46),
    ElementInfo(98, "Cf", "Californium", "actinide", "#ec4899", 46),
    ElementInfo(99, "Es", "Einsteinium", "actinide", "#f43f5e", 46),
    ElementInfo(100, "Fm", "Fermium", "actinide", "#38bdf8", 46),
    ElementInfo(101, "Md", "Mendelevium", "actinide", "#60a5fa", 46),
    ElementInfo(102, "No", "Nobelium", "actinide", "#818cf8", 46),
    ElementInfo(103, "Lr", "Lawrencium", "actinide", "#a78bfa", 46),
    ElementInfo(104, "Rf", "Rutherfordium", "transition_metal", "#94a3b8", 45),
    ElementInfo(105, "Db", "Dubnium", "transition_metal", "#94a3b8", 45),
    ElementInfo(106, "Sg", "Seaborgium", "transition_metal", "#94a3b8", 45),
    ElementInfo(107, "Bh", "Bohrium", "transition_metal", "#94a3b8", 45),
    ElementInfo(108, "Hs", "Hassium", "transition_metal", "#94a3b8", 45),
    ElementInfo(109, "Mt", "Meitnerium", "unknown", "#64748b", 45),
    ElementInfo(110, "Ds", "Darmstadtium", "unknown", "#64748b", 45),
    ElementInfo(111, "Rg", "Roentgenium", "unknown", "#64748b", 45),
    ElementInfo(112, "Cn", "Copernicium", "transition_metal", "#94a3b8", 45),
    ElementInfo(113, "Nh", "Nihonium", "unknown", "#64748b", 45),
    ElementInfo(114, "Fl", "Flerovium", "post_transition", "#64748b", 45),
    ElementInfo(115, "Mc", "Moscovium", "unknown", "#64748b", 45),
    ElementInfo(116, "Lv", "Livermorium", "unknown", "#64748b", 45),
    ElementInfo(117, "Ts", "Tennessine", "unknown", "#64748b", 45),
    ElementInfo(118, "Og", "Oganesson", "noble_gas", "#64748b", 42),
)

BY_SYMBOL: dict[str, ElementInfo] = {el.symbol.lower(): el for el in ELEMENTS}
BY_NAME: dict[str, ElementInfo] = {el.name.lower(): el for el in ELEMENTS}
BY_NUMBER: dict[int, ElementInfo] = {el.number: el for el in ELEMENTS}

ALKALI_METALS = {"Li", "Na", "K", "Rb", "Cs", "Fr"}
HALOGENS = {"F", "Cl", "Br", "I", "At", "Ts"}


def lookup_element(query: str) -> ElementInfo | None:
    q = query.strip().lower()
    if not q:
        return None
    if q.isdigit():
        return BY_NUMBER.get(int(q))
    if q in BY_SYMBOL:
        return BY_SYMBOL[q]
    return BY_NAME.get(q)


def extract_elements_from_text(text: str, limit: int = 4) -> list[dict[str, Any]]:
    found: list[ElementInfo] = []
    seen_numbers: set[int] = set()

    lower = text.lower()
    for el in ELEMENTS:
        if re.search(rf"\b{re.escape(el.name.lower())}\b", lower) and el.number not in seen_numbers:
            found.append(el)
            seen_numbers.add(el.number)
            if len(found) >= limit:
                break

    if len(found) < limit:
        tokens = re.findall(r"\b[A-Z][a-z]?\b", text)
        for tok in tokens:
            el = BY_SYMBOL.get(tok.lower())
            if el and el.number not in seen_numbers:
                found.append(el)
                seen_numbers.add(el.number)
                if len(found) >= limit:
                    break

    return [
        {
            "number": el.number,
            "symbol": el.symbol,
            "name": el.name,
            "category": el.category,
            "label": f"{el.name} ({el.symbol})",
            "formula": el.symbol,
            "color": el.color,
            "tilt_deg": el.tilt_deg,
        }
        for el in found
    ]
    