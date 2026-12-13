#!/usr/bin/env python3
"""Verification suite for scripts/biology_gen/: exports all 12 SVG diagrams, checks <15KB XML,
tests automated Biology calculators in utils.py, GDPT 2018 terminology, and validates DE_VSAT_SINH_HOC_001.json.

Usage:
    python3 scripts/biology_gen/test_plotter.py
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from biology_gen import svg_plotter
from biology_gen.utils import (
    allele_frequencies,
    cross_independent,
    cross_linked,
    dna_metrics,
    dna_replication_metrics,
    ecological_efficiency,
    format_prob_answer,
    format_sequence_short_answer,
    gamete_ratios_independent,
    gamete_ratios_linked,
    hardy_weinberg_equilibrium,
    is_hardy_weinberg,
    make_numeric_distractors,
    make_rng,
    mark_recapture_estimate,
    normalize_short_answer,
    pedigree_prob_autosomal_recessive,
    pedigree_prob_two_traits,
    population_density,
    recombination_freq_from_aabb,
    recombination_freq_from_testcross,
    round_for_short_answer,
    select_balanced_tf_statements,
    selfing_after_n_generations,
    transcription_translation_metrics,
)
from biology_gen.validator import (
    MAX_SVG_BYTES,
    find_gdpt_2006_bio_violations,
    validate_exam_dict,
    validate_svg_file,
)


def test_utils_calculators() -> None:
    # 1. Gametes & Recombination
    g_ind = gamete_ratios_independent("AaBb")
    assert g_ind == {k: Fraction(1, 4) for k in ("AB", "Ab", "aB", "ab")}

    g_cis = gamete_ratios_linked("cis", Fraction(20, 100))
    assert g_cis == {
        "AB": Fraction(2, 5),
        "ab": Fraction(2, 5),
        "Ab": Fraction(1, 10),
        "aB": Fraction(1, 10),
    }

    off_ind = cross_independent("AaBb", "AaBb")
    assert off_ind["AABB"] == Fraction(1, 16)
    assert off_ind["AaBb"] == Fraction(1, 4)

    ph_link = cross_linked("cis", 20, "cis", 20)
    assert ph_link["aabb"] == Fraction(4, 25)  # 0.16
    assert ph_link["A-B-"] == Fraction(33, 50)  # 0.66

    assert recombination_freq_from_testcross(180, 1000) == Fraction(9, 50)
    assert recombination_freq_from_aabb(Fraction(16, 100), parent_phase="cis") == Fraction(1, 5)
    assert recombination_freq_from_aabb(Fraction(4, 100), parent_phase="trans") == Fraction(2, 5)

    # 2. Pedigree probabilities
    p_aff, f_aff = pedigree_prob_autosomal_recessive(Fraction(2, 3), Fraction(1, 2), target="affected")
    assert p_aff == Fraction(1, 12) and abs(f_aff - 1 / 12) < 1e-12
    p_joint = pedigree_prob_two_traits(Fraction(1, 12), Fraction(1, 4), want_p=False, want_q=False)
    assert p_joint == Fraction(11, 16)
    frac_p, str_p = format_prob_answer(Fraction(1, 8), decimals=1, as_percent=True)
    assert frac_p == Fraction(1, 8) and str_p == "12.5"

    # 3. Population Genetics
    p_a, q_a = allele_frequencies(400, 400, 200)
    assert p_a == Fraction(3, 5) and q_a == Fraction(2, 5)
    assert is_hardy_weinberg(360, 480, 160) is True
    assert is_hardy_weinberg(400, 400, 200) is False
    d_eq, h_eq, r_eq = hardy_weinberg_equilibrium(p_a)
    assert (d_eq, h_eq, r_eq) == (Fraction(9, 25), Fraction(12, 25), Fraction(4, 25))
    f3 = selfing_after_n_generations(Fraction(1, 5), Fraction(4, 5), 0, 3)
    assert f3 == (Fraction(11, 20), Fraction(1, 10), Fraction(7, 20))

    # 4. Molecular Biology (DNA - RNA - Protein)
    m = dna_metrics(total_nu=2400, pct_A=20)
    assert m["L_angstrom"] == 4080.0 and m["A"] == 480 and m["G"] == 720 and m["H_bonds"] == 3120
    rep = dna_replication_metrics(m["N"], m["A"], m["G"], k=3)
    assert rep["G_env"] == 5040 and rep["H_broken"] == 21840
    tt = transcription_translation_metrics(1800, k_transcriptions=4, m_ribosomes=5)
    assert tt["codons"] == 300 and tt["water_released_total"] == 5960

    # 5. Ecology
    assert ecological_efficiency(1200, 10000) == Fraction(12, 1)
    assert population_density(1200, 20) == Fraction(60, 1)
    assert mark_recapture_estimate(120, 150, 15) == Fraction(1200, 1)

    # 6. Distractors, Statement Pool & Part IV pure-numeric normalization
    rng = make_rng(42)
    dists = make_numeric_distractors(12, [10, 12, 15, 18, 20], lambda v: str(int(v)), rng, count=3)
    assert len(dists) == 3 and "12" not in dists and len(set(dists)) == 3

    pool = [(f"Ý {i}", i % 2 == 0, f"Giải thích {i}") for i in range(1, 8)]
    picked = select_balanced_tf_statements(pool, rng)
    n_true = sum(1 for _, is_t, _ in picked if is_t)
    assert len(picked) == 4 and n_true in (1, 2, 3)

    assert round_for_short_answer(0.48, decimals=2)[0] == "0.48"
    assert format_sequence_short_answer([1, 3, 4])[0] == "134"
    assert normalize_short_answer("4312", is_sequence=True)[0] == "4312"

    # 7. GDPT 2018 Biology terminology filter
    assert find_gdpt_2006_bio_violations("Phân tử gene quy định protein và glucose.") == []
    assert len(find_gdpt_2006_bio_violations("Phân tử ADN và ARN gồm các nuclêôtit")) >= 3

    print("[OK] 1. Biology utils calculators, statement pool, Part IV numeric normalizer & GDPT 2018 filter passed.")


def test_12_svg_plotters(out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    specs = [
        ("01_photosynthesis_co2.svg", svg_plotter.plot_photosynthesis_co2),
        ("02_cell_cycle_dna.svg", svg_plotter.plot_cell_cycle_dna),
        ("03_gel_electrophoresis.svg", svg_plotter.plot_gel_electrophoresis),
        ("04_metabolic_pathway.svg", svg_plotter.plot_metabolic_pathway),
        ("05_gene_structure.svg", svg_plotter.plot_gene_structure),
        ("06_pedigree.svg", svg_plotter.plot_pedigree),
        ("07_population_genetics_line.svg", svg_plotter.plot_population_genetics),
        ("08_blood_glucose_insulin.svg", svg_plotter.plot_blood_glucose_insulin),
        ("09_predator_prey.svg", svg_plotter.plot_predator_prey),
        ("10_energy_pyramid.svg", svg_plotter.plot_energy_pyramid),
        ("11_age_pyramid.svg", svg_plotter.plot_age_pyramid),
        ("12_antibiotic_disk.svg", svg_plotter.plot_antibiotic_disk),
    ]
    for fname, fn in specs:
        fpath = out_dir / fname
        fn(out_path=fpath)
        rep = validate_svg_file(fpath, location=fname)
        assert rep.valid, f"{fname} failed SVG validation: {[e.message for e in rep.errors]}"
        sz = fpath.stat().st_size
        assert 0 < sz < MAX_SVG_BYTES, f"{fname} size {sz} out of bounds"
        print(f"  [SVG OK] {fname:<32} {sz:5d} bytes (< {MAX_SVG_BYTES} bytes, XML & white-bg valid)")

    # Also test bar mode for plot_population_genetics
    bar_path = out_dir / "07b_population_genetics_bar.svg"
    svg_plotter.plot_population_genetics(mode="bar", out_path=bar_path)
    bar_rep = validate_svg_file(bar_path, location="07b_population_genetics_bar.svg")
    assert bar_rep.valid, f"bar mode failed: {[e.message for e in bar_rep.errors]}"

    print(f"[OK] 2. All {len(specs)} Biology SVG plotters (+ bar variant) generated & validated (< 15 KB, 0 XML errors).")


def test_sample_exam() -> None:
    exam_path = REPO_ROOT / "public" / "exams" / "sinh-hoc" / "DE_VSAT_SINH_HOC_001.json"
    assert exam_path.exists(), f"Missing sample exam: {exam_path}"
    data = json.loads(exam_path.read_text(encoding="utf-8"))
    rep = validate_exam_dict(data, public_root=REPO_ROOT / "public")
    assert rep.valid and not rep.warnings, (
        f"Sample exam validation failed: errors={[e.__dict__ for e in rep.errors]}, "
        f"warnings={[w.__dict__ for w in rep.warnings]}"
    )
    print(f"[OK] 3. Sample exam {exam_path.name} passed validator.py (0 errors, 0 warnings).")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", type=Path, default=None, help="Optional directory to inspect generated test SVGs")
    args = parser.parse_args()

    test_utils_calculators()
    if args.out_dir is not None:
        test_12_svg_plotters(args.out_dir)
    else:
        with tempfile.TemporaryDirectory(prefix="vsat_bio_svg_") as tmp:
            test_12_svg_plotters(Path(tmp))
    test_sample_exam()
    print("\nALL BIOLOGY GENERATOR & 12-SVG PLOTTER CHECKS PASSED!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
