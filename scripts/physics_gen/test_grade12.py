"""Automated test & verification suite for the V-SAT Physics Grade 12 engine."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List

# Allow direct execution: `python3 scripts/physics_gen/test_grade12.py`
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from physics_gen import svg_plotter
from physics_gen.grade12 import (
    ALL_PART1_TEMPLATES,
    ALL_PART2_CLUSTERS,
    ALL_PART3_TEMPLATES,
    ALL_PART4_TEMPLATES,
    CHAPTER_MODULES,
)
from physics_gen.utils import build_exam_shell, build_part4_group, make_rng
from physics_gen.validator import (
    MAX_SVG_BYTES,
    ValidationReport,
    validate_exam_dict,
    validate_part1_item,
    validate_part2_cluster,
    validate_part3_item,
    validate_part4_blank,
)


def _check_all_svg_primitives(tmp_dir: Path) -> List[Dict[str, Any]]:
    """Smoke-test every SVG generator function in svg_plotter.py."""
    results = []
    tests = [
        (
            "plot_pv_cycle",
            lambda p: svg_plotter.plot_pv_cycle(
                [("1", 10.0, 1.0), ("2", 5.0, 2.0), ("3", 10.0, 2.0)],
                [(0, 1, "isothermal"), (1, 2, "isobaric"), (2, 0, "isochoric")],
                out_path=str(p),
            ),
        ),
        (
            "plot_pt_cycle",
            lambda p: svg_plotter.plot_pt_cycle(
                [("1", 300, 1.0), ("2", 600, 2.0), ("3", 600, 1.0)],
                [(0, 1, "isochoric"), (1, 2, "isothermal"), (2, 0, "isobaric")],
                out_path=str(p),
            ),
        ),
        (
            "plot_vt_cycle",
            lambda p: svg_plotter.plot_vt_cycle(
                [("1", 300, 6.0), ("2", 600, 12.0), ("3", 600, 6.0)],
                [(0, 1, "isobaric"), (1, 2, "isothermal"), (2, 0, "isochoric")],
                out_path=str(p),
            ),
        ),
        (
            "plot_heating_curve_ph",
            lambda p: svg_plotter.plot_heating_curve_ph(100, 30.0, 300, 50.0, out_path=str(p)),
        ),
        (
            "plot_melting_comparison",
            lambda p: svg_plotter.plot_melting_comparison(20, 80, 110, 3.0, 8.0, 11.0, out_path=str(p)),
        ),
        (
            "plot_radioactive_decay",
            lambda p: svg_plotter.plot_radioactive_decay(8.0, 8.0, out_path=str(p), mode="H", t_unit="ngày", y_unit="MBq"),
        ),
        (
            "plot_magnetic_loop_in_b",
            lambda p: svg_plotter.plot_magnetic_loop_in_b(0.5, 100, 25.0, 60, out_path=str(p)),
        ),
        (
            "plot_current_balance",
            lambda p: svg_plotter.plot_current_balance(4.0, 10.0, 3.2, out_path=str(p)),
        ),
        (
            "plot_magnet_solenoid",
            lambda p: svg_plotter.plot_magnet_solenoid("N", "toward", out_path=str(p)),
        ),
        (
            "plot_sliding_rod_rails",
            lambda p: svg_plotter.plot_sliding_rod_rails(0.5, 40.0, 4.0, 2.0, out_path=str(p)),
        ),
    ]

    for name, fn in tests:
        out_p = tmp_dir / f"smoke_{name}.svg"
        fn(out_p)
        raw = out_p.read_text(encoding="utf-8")
        root = ET.fromstring(raw)
        assert root.tag.endswith("svg"), f"{name}: invalid SVG root tag {root.tag}"
        size_b = out_p.stat().st_size
        assert 0 < size_b <= MAX_SVG_BYTES, f"{name}: SVG size {size_b} exceeds {MAX_SVG_BYTES}"
        results.append({"name": name, "bytes": size_b})
    return results


def _cross_check_with_js_validator(exam_paths: List[Path]) -> None:
    """Run official scripts/validateExams.mjs and src/utils/shortAnswerGrader.js on temp exams."""
    js_script = f"""
import fs from 'node:fs';
import {{ validateExamRecord }} from '{(REPO_ROOT / "scripts" / "validateExams.mjs").as_posix()}';
import {{ gradeShortAnswer }} from '{(REPO_ROOT / "src" / "utils" / "shortAnswerGrader.js").as_posix()}';

const paths = {json.dumps([str(p) for p in exam_paths])};
let failed = 0;
let gradedBlanks = 0;
for (const p of paths) {{
  const exam = JSON.parse(fs.readFileSync(p, 'utf8'));
  const rep = validateExamRecord(exam, {{ fileName: p.split('/').pop(), subjectSlug: 'vat-ly' }});
  if (!rep.valid) {{
    failed += 1;
    console.error('JS VALIDATION FAIL:', p, JSON.stringify(rep.errors, null, 2));
  }}
  for (const grp of exam.parts.part4) {{
    for (const b of grp.blanks) {{
      const dotRes = gradeShortAnswer(b.correctAnswer, b);
      const commaStr = String(b.correctAnswer).replace('.', ',');
      const commaRes = gradeShortAnswer(commaStr, b);
      if (!dotRes.isCorrect || !commaRes.isCorrect) {{
        failed += 1;
        console.error('SHORT ANSWER GRADER FAIL:', p, b.number, b.correctAnswer, dotRes, commaRes);
      }}
      gradedBlanks += 1;
    }}
  }}
}}
if (failed > 0) {{
  process.exit(1);
}}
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
        raise RuntimeError(f"JS validator cross-check failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
    print(f"[OK] {proc.stdout.strip()}")


def run_suite(seeds_per_template: int = 5) -> None:
    with tempfile.TemporaryDirectory(prefix="vsat_phys12_test_") as tmp_str:
        tmp_root = Path(tmp_str)
        assets_dir = tmp_root / "exams" / "vat-ly" / "assets"
        assets_dir.mkdir(parents=True, exist_ok=True)
        exams_dir = tmp_root / "exams_json"
        exams_dir.mkdir(parents=True, exist_ok=True)

        # 1. Smoke-test all 10 SVG primitives
        svg_smoke = _check_all_svg_primitives(assets_dir)
        print(
            f"[OK] Verified all {len(svg_smoke)} SVG plotter templates "
            f"(min={min(r['bytes'] for r in svg_smoke)} B, max={max(r['bytes'] for r in svg_smoke)} B, limit={MAX_SVG_BYTES} B)."
        )

        # 2. Exhaustive multi-seed test of EVERY Grade 12 template
        total_p1 = total_p2 = total_p3 = total_p4 = 0
        errors_all = []

        for seed_idx in range(seeds_per_template):
            base_seed = 202600 + seed_idx * 97

            # Part 1
            for idx, (ch, name, fn) in enumerate(ALL_PART1_TEMPLATES, start=1):
                rng = make_rng(base_seed + idx * 13)
                item = fn(
                    rng=rng,
                    code=f"t1_s{seed_idx}_{idx:02d}",
                    item_id=f"test-s{seed_idx}-p1-{idx}",
                    exam_id=f"test-s{seed_idx}",
                    number=idx,
                    asset_dir=assets_dir,
                )
                rep = validate_part1_item(item, public_root=tmp_root)
                total_p1 += 1
                if not rep.valid:
                    errors_all.extend([(f"P1/{ch}/{name}/s{seed_idx}", e) for e in rep.errors])

            # Part 2 (all 30 independent clusters)
            seen_titles = set()
            table_cluster_count = 0
            svg_cluster_count = 0
            for idx, (ckey, ch, has_tbl, fn) in enumerate(ALL_PART2_CLUSTERS, start=1):
                rng = make_rng(base_seed + 500 + idx * 17)
                cluster = fn(
                    rng=rng,
                    code=f"t2_s{seed_idx}_{idx:02d}",
                    cluster_id=f"test-s{seed_idx}-p2-c{idx}",
                    exam_id=f"test-s{seed_idx}",
                    start_num=10,
                    asset_dir=assets_dir,
                )
                rep = validate_part2_cluster(cluster, public_root=tmp_root)
                total_p2 += 1
                seen_titles.add(cluster["title"])
                if cluster.get("tables"):
                    table_cluster_count += 1
                if cluster.get("image"):
                    svg_cluster_count += 1
                if not rep.valid:
                    errors_all.extend([(f"P2/{ch}/{ckey}/s{seed_idx}", e) for e in rep.errors])
                if has_tbl and not cluster.get("tables"):
                    errors_all.append((f"P2/{ckey}", "Marked has_table=True but emitted no tables"))

            assert len(ALL_PART2_CLUSTERS) == 30, f"Expected 30 Part II clusters, got {len(ALL_PART2_CLUSTERS)}"
            assert len(seen_titles) == 30, f"Expected 30 distinct Part II titles, got {len(seen_titles)}"
            assert table_cluster_count >= 12, f"Expected >= 12 table clusters, got {table_cluster_count}"

            # Part 3
            for idx, (ch, name, fn) in enumerate(ALL_PART3_TEMPLATES, start=1):
                rng = make_rng(base_seed + 1000 + idx * 19)
                item = fn(
                    rng=rng,
                    code=f"t3_s{seed_idx}_{idx:02d}",
                    item_id=f"test-s{seed_idx}-p3-{idx}",
                    exam_id=f"test-s{seed_idx}",
                    number=15 + idx,
                )
                rep = validate_part3_item(item, public_root=tmp_root)
                total_p3 += 1
                if not rep.valid:
                    errors_all.extend([(f"P3/{ch}/{name}/s{seed_idx}", e) for e in rep.errors])

            # Part 4
            for idx, (ch, name, fn) in enumerate(ALL_PART4_TEMPLATES, start=1):
                rng = make_rng(base_seed + 2000 + idx * 23)
                blank = fn(
                    rng=rng,
                    index=idx,
                    number=20 + idx,
                    asset_dir=assets_dir,
                )
                rep = validate_part4_blank(blank, public_root=tmp_root)
                total_p4 += 1
                if not rep.valid:
                    errors_all.extend([(f"P4/{ch}/{name}/s{seed_idx}", e) for e in rep.errors])

        if errors_all:
            for ctx, err in errors_all[:25]:
                print(f"[FAIL] {ctx}: {err}", file=sys.stderr)
            raise SystemExit(f"Template validation failed with {len(errors_all)} error(s).")

        print(
            f"[OK] Multi-seed validation passed 100%: "
            f"P1={total_p1}, P2={total_p2} clusters ({total_p2 * 3} MCQs), P3={total_p3}, P4={total_p4} blanks."
        )

        # 3. Assemble 15 full Schema v2.0 exams covering all 30 Part II clusters (2 per exam)
        exam_paths: List[Path] = []
        for ex_idx in range(1, 16):
            rng = make_rng(9000 + ex_idx * 101)
            exam_id = f"vat-ly-{ex_idx:03d}"

            p1_picked = rng.sample(ALL_PART1_TEMPLATES, 9)
            part1 = [
                fn(
                    rng=rng,
                    code=f"vl1_e{ex_idx:03d}_{q_n:02d}",
                    item_id=f"{exam_id}-p1-q{q_n}",
                    exam_id=exam_id,
                    number=q_n,
                    asset_dir=assets_dir,
                )
                for q_n, (_, _, fn) in enumerate(p1_picked, start=1)
            ]

            c_pair = ALL_PART2_CLUSTERS[(ex_idx - 1) * 2 : ex_idx * 2]
            part2 = []
            for c_i, (_, _, _, fn) in enumerate(c_pair, start=1):
                start_q = 10 + (c_i - 1) * 3
                part2.append(
                    fn(
                        rng=rng,
                        code=f"vl2_e{ex_idx:03d}_{c_i:02d}",
                        cluster_id=f"{exam_id}-p2-c{c_i}",
                        exam_id=exam_id,
                        start_num=start_q,
                        asset_dir=assets_dir,
                    )
                )

            p3_picked = rng.sample(ALL_PART3_TEMPLATES, 5)
            part3 = [
                fn(
                    rng=rng,
                    code=f"vl3_e{ex_idx:03d}_{i:02d}",
                    item_id=f"{exam_id}-p3-q{15 + i}",
                    exam_id=exam_id,
                    number=15 + i,
                )
                for i, (_, _, fn) in enumerate(p3_picked, start=1)
            ]

            p4_picked = rng.sample(ALL_PART4_TEMPLATES, 5)
            blanks = [
                fn(
                    rng=rng,
                    index=i,
                    number=20 + i,
                    asset_dir=assets_dir,
                )
                for i, (_, _, fn) in enumerate(p4_picked, start=1)
            ]
            part4 = [build_part4_group(f"vl4_e{ex_idx:03d}_01", f"{exam_id}-p4", exam_id, blanks)]

            exam = build_exam_shell(ex_idx, part1, part2, part3, part4)
            rep = validate_exam_dict(exam, public_root=tmp_root)
            if not rep.valid:
                for e in rep.errors:
                    print(f"[EXAM FAIL] {exam_id}: {e}", file=sys.stderr)
                raise SystemExit(f"Full exam validation failed for {exam_id}")

            out_json = exams_dir / f"DE_VSAT_VAT_LY_{ex_idx:03d}.json"
            out_json.write_text(json.dumps(exam, ensure_ascii=False, indent=2), encoding="utf-8")
            exam_paths.append(out_json)

        print(f"[OK] Assembled & Python-validated {len(exam_paths)} full Schema v2.0 exams in temp dir.")

        # 4. Cross-check all 15 full exams with official JS validator + shortAnswerGrader
        _cross_check_with_js_validator(exam_paths)

        # 5. Audit all generated SVG files in temp dir
        all_svgs = list(assets_dir.glob("*.svg"))
        max_svg = max((p.stat().st_size for p in all_svgs), default=0)
        for p in all_svgs:
            ET.fromstring(p.read_text(encoding="utf-8"))
            assert p.stat().st_size <= MAX_SVG_BYTES, f"SVG too big: {p.name}"
        print(f"[OK] Audited {len(all_svgs)} generated SVG files: 100% valid XML, max size = {max_svg} bytes (< 15 KB).")

        # 6. Print structured summary statistics
        print("\n=== GRADE 12 PHYSICS ENGINE SUMMARY ===")
        for ch_key, (ch_label, mod) in CHAPTER_MODULES.items():
            p2_ch = [c for c in ALL_PART2_CLUSTERS if c[1] == ch_key]
            p2_tbl = [c for c in p2_ch if c[2]]
            print(
                f"  - {ch_label:30s} | Part I: {len(mod.PART1_TEMPLATES):2d} | "
                f"Part II: {len(p2_ch):2d} (có bảng: {len(p2_tbl):2d}) | "
                f"Part III: {len(mod.PART3_TEMPLATES):2d} | Part IV: {len(mod.PART4_TEMPLATES):2d}"
            )
        total_tbl = sum(1 for c in ALL_PART2_CLUSTERS if c[2])
        print(
            f"  TOTAL GRADE 12                | Part I: {len(ALL_PART1_TEMPLATES):2d} | "
            f"Part II: {len(ALL_PART2_CLUSTERS):2d} (có bảng: {total_tbl:2d}) | "
            f"Part III: {len(ALL_PART3_TEMPLATES):2d} | Part IV: {len(ALL_PART4_TEMPLATES):2d}"
        )
        print(f"  SVG PLOTTER TEMPLATES         : {len(svg_plotter.SVG_TEMPLATES_CATALOG)} mẫu chuẩn XML")


if __name__ == "__main__":
    run_suite(seeds_per_template=5)
