#!/usr/bin/env python3
"""Independent chemical verification & 50-exam cross-check suite for V-SAT Chemistry generator.

Usage:
    python3 scripts/chem_gen/test_chem_gen.py
"""

from __future__ import annotations

import json
import math
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from fractions import Fraction
from pathlib import Path
from typing import Any, List, Set, Tuple

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from chem_gen import svg_plotter
from chem_gen.generate_exams import generate_single_exam
from chem_gen.utils import ATOMIC_MASS, E0_TABLE, FARADAY, V_M, molar_mass
from chem_gen.validator import (
    MAX_SVG_BYTES,
    find_gdpt_2006_violations,
    validate_exam_corpus,
    validate_exam_dict,
)


# ---------------------------------------------------------------------------
# 1. Electrochemistry: Faraday's Law, E°pin & Post-Electrolysis pH
# ---------------------------------------------------------------------------
def test_electrochemistry_formulas() -> None:
    # 1a. Faraday's law: m = A * I * t / (n * F)
    # Ag+ + 1e -> Ag: I = 1.93 A, t = 2500 s -> n_e = 0.05 mol -> m_Ag = 5.40 g
    m_ag = (ATOMIC_MASS["Ag"] * Fraction(193, 100) * 2500) / (1 * FARADAY)
    assert m_ag == Fraction(54, 10), f"Expected 5.4 g Ag, got {m_ag}"

    # Cu2+ + 2e -> Cu: I = 3.86 A, t = 2500 s -> n_e = 0.10 mol -> n_Cu = 0.05 mol -> m_Cu = 3.20 g
    m_cu = (ATOMIC_MASS["Cu"] * Fraction(386, 100) * 2500) / (2 * FARADAY)
    assert m_cu == Fraction(32, 10), f"Expected 3.2 g Cu, got {m_cu}"

    # Molten Al2O3: 27 kg Al = 1000 mol Al -> 3000 mol e -> Q = 3000 * 96500 C
    # At I = 20 kA = 20000 A -> t = 289500000 / 20000 = 14475 s = 4.02083... h
    t_h = (Fraction(3000) * FARADAY) / (Fraction(20000) * 3600)
    assert abs(float(t_h) - 4.0208333333) < 1e-6

    # Molten RCl2 at đkc (24.79 L/mol): 4.0 g Ca -> 0.1 mol Cl2 -> 2.479 L
    v_cl2 = (Fraction(4, 1) / ATOMIC_MASS["Ca"]) * V_M
    assert v_cl2 == Fraction(2479, 1000)

    # 1b. Standard cell EMF E°pin = E°cathode - E°anode
    assert E0_TABLE["Cu2+/Cu"] - E0_TABLE["Zn2+/Zn"] == Fraction(1103, 1000)  # +1.103 V
    assert E0_TABLE["Ag+/Ag"] - E0_TABLE["Zn2+/Zn"] == Fraction(1562, 1000)  # +1.562 V
    assert E0_TABLE["Cu2+/Cu"] - E0_TABLE["Fe2+/Fe"] == Fraction(780, 1000)   # +0.780 V
    assert E0_TABLE["Fe2+/Fe"] - E0_TABLE["Mg2+/Mg"] == Fraction(1916, 1000)  # +1.916 V

    # 1c. pH after NaCl diaphragm electrolysis: 500 mL, I = 0.965 A, t = 500 s -> n_e = 0.005 mol -> [OH-] = 0.01 M -> pH = 12.0
    n_e = Fraction(965, 1000) * 500 / FARADAY
    c_oh = n_e / Fraction(500, 1000)
    ph = 14.0 + math.log10(float(c_oh))
    assert abs(ph - 12.0) < 1e-9

    print("[OK] 1. Independent Faraday, E°pin & post-electrolysis pH checks passed.")


# ---------------------------------------------------------------------------
# 2. Thermochemistry: ΔrH°298 from ΔfH°298 and Bond Energies Eb
# ---------------------------------------------------------------------------
def test_thermochemistry_formulas() -> None:
    # 2a. Ethanol combustion: C2H5OH(l) + 3O2(g) -> 2CO2(g) + 3H2O(l)
    dr_eth = 2 * Fraction(-3935, 10) + 3 * Fraction(-2858, 10) - Fraction(-2776, 10)
    assert dr_eth == Fraction(-13668, 10)

    # 2b. Lime kiln CaCO3(s) -> CaO(s) + CO2(g)
    dr_lime = Fraction(-6351, 10) + Fraction(-3935, 10) - Fraction(-12069, 10)
    assert dr_lime == Fraction(1783, 10)  # +178.3 kJ/mol

    # 2c. Bond energy calculation: N2 + 3H2 -> 2NH3
    dr_nh3_eb = 945 + 3 * 436 - 6 * 391
    assert dr_nh3_eb == -93

    # 2d. Bond energy calculation: CH4 + 2O2 -> CO2 + 2H2O
    dr_ch4_eb = 4 * 414 + 2 * 498 - (2 * 799 + 4 * 464)
    assert dr_ch4_eb == -802

    print("[OK] 2. Independent thermochemistry (ΔfH°298 & Eb) checks passed.")


# ---------------------------------------------------------------------------
# 3. Solubility Crystallization, Titration (3-trial mean) & Conservation Laws
# ---------------------------------------------------------------------------
def test_solubility_titration_conservation() -> None:
    # 3a. Solubility crystallization: KNO3 S(80°C)=169, S(20°C)=32; 538 g saturated at 80°C -> 200 g H2O + 338 g KNO3
    # At 20°C: 200 g H2O holds 64 g -> crystallized = 338 - 64 = 274 g
    s2, s1 = Fraction(169), Fraction(32)
    m_dd = Fraction(538)
    m_h2o = m_dd * Fraction(100, 100 + s2)
    m_salt2 = m_dd - m_h2o
    m_salt1 = m_h2o * s1 / 100
    assert m_h2o == 200 and (m_salt2 - m_salt1) == 274

    # 3b. Mohr's salt KMnO4 titration (5Fe2+ + MnO4- + 8H+ -> 5Fe3+ + Mn2+ + 4H2O)
    # 3 trials: 12.4, 12.5, 12.6 mL -> mean 12.5 mL of 0.02 M KMnO4 for 10 mL aliquot (out of 100 mL)
    v_mean = (Fraction(124, 10) + Fraction(125, 10) + Fraction(126, 10)) / 3
    assert v_mean == Fraction(25, 2)
    n_fe_total = 10 * 5 * Fraction(2, 100) * (v_mean / 1000)  # 0.0125 mol
    m_mohr = n_fe_total * molar_mass({"N": 2, "H": 20, "Fe": 1, "S": 2, "O": 14})
    assert molar_mass({"N": 2, "H": 20, "Fe": 1, "S": 2, "O": 14}) == 392
    assert m_mohr == Fraction(49, 10)  # 4.90 g

    # 3c. Acid-base vinegar titration: 10 mL diluted 10x -> 10 mL titrated with 8.0 mL NaOH 0.10 M -> C_orig = 0.80 M
    c_vinegar = 10 * (Fraction(1, 10) * Fraction(8, 1) / Fraction(10, 1))
    assert c_vinegar == Fraction(4, 5)

    # 3d. Mass & electron conservation: Al-Mg alloy split into 2 equal parts (0.1 mol Al, 0.2 mol Mg per part)
    # Part 1 (NaOH): n_H2 = 0.15 mol -> V1 = 3.7185 L
    # Part 2 (HCl): n_H2 = 0.35 mol -> V2 = 8.6765 L
    n_al, n_mg = Fraction(1, 10), Fraction(2, 10)
    v1 = Fraction(3, 2) * n_al * V_M
    v2 = (Fraction(3, 2) * n_al + n_mg) * V_M
    # Recover from volumes:
    n_h2_1 = v1 / V_M
    n_h2_2 = v2 / V_M
    assert n_h2_1 * Fraction(2, 3) == n_al
    assert (n_h2_2 - n_h2_1) == n_mg

    # 3e. Saponification mass conservation: tristearin (890) + 3 NaOH (120) == 3 C17H35COONa (918) + glycerol (92)
    m_tri = molar_mass({"C": 57, "H": 110, "O": 6})
    m_naoh = molar_mass({"Na": 1, "O": 1, "H": 1})
    m_stear = molar_mass({"C": 18, "H": 35, "O": 2, "Na": 1})
    m_gly = molar_mass({"C": 3, "H": 8, "O": 3})
    assert m_tri + 3 * m_naoh == 3 * m_stear + m_gly == 1010

    # 3f. Peptide hydrolysis mass conservation: Gly-Ala-Val (245) + 3 NaOH (120) == salts (347) + H2O (18)
    m_pep = 75 + 89 + 117 - 2 * 18
    assert m_pep == 245
    assert m_pep + 3 * 40 == (75 + 22) + (89 + 22) + (117 + 22) + 18

    print("[OK] 3. Independent solubility, titration & mass/electron conservation checks passed.")


# ---------------------------------------------------------------------------
# 4. GDPT 2018 Nomenclature Filter Precision Test
# ---------------------------------------------------------------------------
def test_gdpt_2018_filter() -> None:
    # Must catch pre-2018 terms
    banned_samples = [
        "Thể tích ở đktc là 22,4 L.",
        "Thể tích 22.4 L khí hiđro.",
        "Dung dịch axit clohiđric phản ứng với natri.",
        "Thủy phân este thu được ancol etylic và glixerol.",
        "Phản ứng của anilin và polime.",
        "Thủy phân saccarozơ thu glucozơ và fructozơ.",
        "Dùng canxi, magie, kali và metyl axetat.",
        "Andehit và xeton là hợp chất carbonyl.",
        "Khí oxi tinh khiết.",
    ]
    for sample in banned_samples:
        v = find_gdpt_2006_violations(sample)
        assert len(v) > 0, f"Filter missed pre-2018 violation in: {sample!r}"

    # Must NOT false-flag valid GDPT 2018 Vietnamese terms
    valid_samples = [
        "Phản ứng oxi hóa – khử và số oxi hóa của sắt, nhôm, đồng, kẽm, bạc ở đkc (24,79 L/mol).",
        "Chất oxi hóa mạnh oxi hóa ethanol thành acetic acid và glycerol.",
        "Polymer PVC, aniline, glucose, fructose, saccharose, cellulose, sodium, potassium, calcium, magnesium.",
    ]
    for sample in valid_samples:
        v = find_gdpt_2006_violations(sample)
        assert len(v) == 0, f"False positive GDPT 2018 flag {v} on valid text: {sample!r}"

    print("[OK] 4. GDPT 2018 nomenclature filter (zero false negatives & zero false positives) passed.")


# ---------------------------------------------------------------------------
# 5. Smoke-Test Every SVG Plotter Function (Valid XML & Size <= 15 KB)
# ---------------------------------------------------------------------------
def test_all_svg_plotters(tmp_dir: Path) -> None:
    tests = [
        ("ir", lambda p: svg_plotter.plot_ir_spectrum("Phổ IR mẫu", [(3350, 0.75, 130, "3350 (O-H)"), (1740, 0.80, 26, "1740 (C=O)")], p)),
        ("ms", lambda p: svg_plotter.plot_ms_spectrum("Phổ MS mẫu", [(29, 35, None), (43, 100, "43"), (88, 32, "[M⁺] = 88")], 100, 88, p)),
        ("galvani", lambda p: svg_plotter.plot_galvanic_cell("Pin Zn – Cu", "Zn", "Cu", "dd ZnSO₄ 1M", "dd CuSO₄ 1M", "E° = 1,103 V", out_path=p)),
        ("al2o3", lambda p: svg_plotter.plot_al2o3_electrolysis(out_path=p)),
        ("saponif", lambda p: svg_plotter.plot_saponification_lab(out_path=p)),
        ("titration", lambda p: svg_plotter.plot_titration_setup(out_path=p)),
        ("solvay", lambda p: svg_plotter.plot_solvay_process(out_path=p)),
        ("lime_kiln", lambda p: svg_plotter.plot_lime_kiln_process(out_path=p)),
        ("brine", lambda p: svg_plotter.plot_brine_electrolysis_process(out_path=p)),
        ("haber", lambda p: svg_plotter.plot_haber_bosch_process(out_path=p)),
        ("contact", lambda p: svg_plotter.plot_contact_h2so4_process(out_path=p)),
    ]
    sizes: List[int] = []
    for name, fn in tests:
        out_p = tmp_dir / f"smoke_{name}.svg"
        fn(out_p)
        raw = out_p.read_text(encoding="utf-8")
        root = ET.fromstring(raw)
        assert root.tag.endswith("svg"), f"{name}: bad root {root.tag}"
        sz = out_p.stat().st_size
        assert 0 < sz <= MAX_SVG_BYTES, f"{name}: size {sz} > {MAX_SVG_BYTES}"
        sizes.append(sz)
    print(f"[OK] 5. Verified all {len(tests)} Chemistry SVG plotters (min={min(sizes)} B, max={max(sizes)} B, limit={MAX_SVG_BYTES} B).")


# ---------------------------------------------------------------------------
# 6. Full 50-Exam Temp-Dir Audit + JS validateExams & shortAnswerGrader Cross-Check
# ---------------------------------------------------------------------------
def test_50_exams_and_js_crosscheck(tmp_root: Path) -> None:
    assets_dir = tmp_root / "exams" / "hoa-hoc" / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)
    json_dir = tmp_root / "json_exams"
    json_dir.mkdir(parents=True, exist_ok=True)

    seen_p1: Set[Any] = set()
    seen_p2: Set[Any] = set()
    seen_p3: Set[Any] = set()
    seen_p4: Set[Any] = set()

    generated: List[Tuple[str, dict]] = []
    exam_paths: List[Path] = []
    for exam_num in range(1, 51):
        exam = generate_single_exam(
            exam_num, 2026, assets_dir,
            seen_p1=seen_p1, seen_p2=seen_p2, seen_p3=seen_p3, seen_p4=seen_p4,
        )
        rep = validate_exam_dict(exam, public_root=tmp_root)
        if not rep.valid or rep.warnings:
            msgs = [f"[{e.rule}] {e.location}: {e.message}" for e in rep.errors + rep.warnings]
            raise AssertionError(f"Exam {exam_num:03d} failed validation:\n" + "\n".join(msgs[:10]))
        fname = f"DE_VSAT_HOA_HOC_{exam_num:03d}.json"
        out_p = json_dir / fname
        out_p.write_text(json.dumps(exam, ensure_ascii=False, indent=2), encoding="utf-8")
        generated.append((fname, exam))
        exam_paths.append(out_p)

    # Determinism check: regenerating exam 1 with same seed produces identical JSON
    det_assets = tmp_root / "det_assets"
    det_assets.mkdir(parents=True, exist_ok=True)
    exam1_again = generate_single_exam(1, 2026, det_assets)
    assert exam1_again == generated[0][1], "Generator is not deterministic for seed=2026!"

    corpus_rep, stats = validate_exam_corpus(generated, assets_dir=assets_dir)
    if not corpus_rep.valid or corpus_rep.warnings:
        msgs = [f"[{e.rule}] {e.location}: {e.message}" for e in corpus_rep.errors + corpus_rep.warnings]
        raise AssertionError("50-exam corpus check failed:\n" + "\n".join(msgs[:15]))

    print(
        f"[OK] 6a. Generated & validated 50 Chemistry exams (1,250 Qs, {stats['svg_on_disk']} SVGs, "
        f"0 duplicates, 0 orphans, TRUE={stats['tf_true_pct']:.1f}%, MCQ={stats['mcq_dist']}, "
        f"P2 Q10-12={stats['p2_slot1_groups']}, maxPos P1/P3/P4={stats['p1_max_pos_pct']:.0f}%/{stats['p3_max_pos_pct']:.0f}%/{stats['p4_max_pos_pct']:.0f}%)."
    )

    # Cross-check all 50 exams (250 Part IV blanks) with JS validateExams.mjs + shortAnswerGrader.js
    js_script = f"""
import fs from 'node:fs';
import {{ validateExamRecord }} from '{(REPO_ROOT / "scripts" / "validateExams.mjs").as_posix()}';
import {{ gradeShortAnswer }} from '{(REPO_ROOT / "src" / "utils" / "shortAnswerGrader.js").as_posix()}';

const paths = {json.dumps([str(p) for p in exam_paths])};
let failed = 0;
let gradedBlanks = 0;
for (const p of paths) {{
  const exam = JSON.parse(fs.readFileSync(p, 'utf8'));
  const rep = validateExamRecord(exam, {{ fileName: p.split('/').pop(), subjectSlug: 'hoa-hoc' }});
  if (!rep.valid || rep.warnings.length > 0) {{
    failed += 1;
    console.error('JS VALIDATION FAIL:', p, JSON.stringify({{ errors: rep.errors, warnings: rep.warnings }}, null, 2));
  }}
  for (const grp of exam.parts.part4) {{
    for (const b of grp.blanks) {{
      const dotRes = gradeShortAnswer(b.correctAnswer, b);
      const commaRes = gradeShortAnswer(String(b.correctAnswer).replace('.', ','), b);
      const spacedRes = gradeShortAnswer('  ' + String(b.correctAnswer).replace('.', ',') + '  ', b);
      if (!dotRes.isCorrect || !commaRes.isCorrect || !spacedRes.isCorrect) {{
        failed += 1;
        console.error('SHORT ANSWER GRADER FAIL:', p, b.number, b.correctAnswer, dotRes, commaRes);
      }}
      gradedBlanks += 1;
    }}
  }}
}}
if (failed > 0) process.exit(1);
console.log(`JS_CROSSCHECK_OK exams=${{paths.length}} blanks=${{gradedBlanks}}`);
"""
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", js_script],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"JS cross-check failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
    print(f"[OK] 6b. {proc.stdout.strip()}")


def main() -> int:
    test_electrochemistry_formulas()
    test_thermochemistry_formulas()
    test_solubility_titration_conservation()
    test_gdpt_2018_filter()
    with tempfile.TemporaryDirectory(prefix="vsat_chem_test_") as tmp_str:
        tmp_root = Path(tmp_str)
        smoke_dir = tmp_root / "svg_smoke"
        smoke_dir.mkdir(parents=True, exist_ok=True)
        test_all_svg_plotters(smoke_dir)
        test_50_exams_and_js_crosscheck(tmp_root)
    print("\nALL V-SAT CHEMISTRY INDEPENDENT UNIT TESTS & 50-EXAM CROSS-CHECKS PASSED 100%!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
