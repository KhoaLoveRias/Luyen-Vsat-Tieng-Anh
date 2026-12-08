#!/usr/bin/env python3
"""Official V-SAT Chemistry Exam Generator (Schema v2.0, GDPT 2018, 60 min, 25 Qs, 150 pts).

Usage:
    python3 scripts/chem_gen/generate_exams.py --count 50 --seed 2026
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from chem_gen.part1_tf import generate_part1
from chem_gen.part2_clusters import generate_part2
from chem_gen.part3_matching import generate_part3
from chem_gen.part4_short import generate_part4
from chem_gen.utils import build_exam_shell, make_rng
from chem_gen.validator import MAX_SVG_BYTES, validate_exam_corpus, validate_exam_dict


def generate_single_exam(
    exam_num: int,
    base_seed: int,
    assets_dir: Path,
    seen_p1: Optional[Set[Any]] = None,
    seen_p2: Optional[Set[Any]] = None,
    seen_p3: Optional[Set[Any]] = None,
    seen_p4: Optional[Set[Any]] = None,
) -> Dict[str, Any]:
    """Deterministically generate one complete 25-question V-SAT Chemistry exam."""
    rng = make_rng(base_seed + exam_num * 1013)
    exam_id = f"hoa-hoc-{exam_num:03d}"

    part1 = generate_part1(rng, exam_num, exam_id, assets_dir, base_seed=base_seed, seen_fingerprints=seen_p1)
    part2 = generate_part2(rng, exam_num, exam_id, assets_dir, base_seed=base_seed, seen_fingerprints=seen_p2)
    part3 = generate_part3(rng, exam_num, exam_id, assets_dir, base_seed=base_seed, seen_fingerprints=seen_p3)
    part4 = generate_part4(rng, exam_num, exam_id, assets_dir, base_seed=base_seed, seen_fingerprints=seen_p4)

    return build_exam_shell(
        exam_number=exam_num,
        part1=part1,
        part2=part2,
        part3=part3,
        part4=part4,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate V-SAT Chemistry Schema v2.0 exams.")
    parser.add_argument(
        "--count",
        type=int,
        default=50,
        help="Number of Chemistry exams to generate (default: 50).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=2026,
        help="Master random seed for reproducibility (default: 2026).",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=REPO_ROOT / "public" / "exams" / "hoa-hoc",
        help="Output directory for DE_VSAT_HOA_HOC_XXX.json files.",
    )
    args = parser.parse_args()

    out_dir: Path = args.out_dir.resolve()
    assets_dir = out_dir / "assets"
    public_root = REPO_ROOT / "public"

    out_dir.mkdir(parents=True, exist_ok=True)
    assets_dir.mkdir(parents=True, exist_ok=True)

    # Clean stale generated files from previous runs in the same output dir
    removed_json = 0
    for old_json in out_dir.glob("DE_VSAT_HOA_HOC_*.json"):
        old_json.unlink()
        removed_json += 1
    removed_svg = 0
    for old_svg in assets_dir.glob("*.svg"):
        old_svg.unlink()
        removed_svg += 1

    seen_p1: Set[Any] = set()
    seen_p2: Set[Any] = set()
    seen_p3: Set[Any] = set()
    seen_p4: Set[Any] = set()

    generated: List[Tuple[str, Dict[str, Any]]] = []
    for exam_num in range(1, args.count + 1):
        exam = generate_single_exam(
            exam_num,
            args.seed,
            assets_dir,
            seen_p1=seen_p1,
            seen_p2=seen_p2,
            seen_p3=seen_p3,
            seen_p4=seen_p4,
        )
        rep = validate_exam_dict(exam, public_root=public_root)
        if not rep.valid or rep.warnings:
            print(f"[chem-gen] Validation failed for exam {exam_num:03d}:")
            for err in rep.errors:
                print(f"  [ERROR][{err.rule}] {err.location}: {err.message}")
            for warn in rep.warnings:
                print(f"  [WARN][{warn.rule}] {warn.location}: {warn.message}")
            return 1

        out_name = f"DE_VSAT_HOA_HOC_{exam_num:03d}.json"
        out_path = out_dir / out_name
        out_path.write_text(
            json.dumps(exam, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        generated.append((out_name, exam))

    corpus_rep, stats = validate_exam_corpus(generated, assets_dir=assets_dir)
    if not corpus_rep.valid or corpus_rep.warnings:
        print("[chem-gen] Corpus validation failed:")
        for err in corpus_rep.errors:
            print(f"  [CORPUS ERROR][{err.rule}] {err.location}: {err.message}")
        for warn in corpus_rep.warnings:
            print(f"  [CORPUS WARN][{warn.rule}] {warn.location}: {warn.message}")
        return 1

    svg_files = list(assets_dir.glob("*.svg"))
    max_svg_bytes = max((p.stat().st_size for p in svg_files), default=0)
    total_dir_bytes = sum(p.stat().st_size for p in out_dir.rglob("*") if p.is_file())

    print(f"=== V-SAT CHEMISTRY GENERATOR COMPLETE (count={args.count}, seed={args.seed}) ===")
    print(f"Cleaned old files   : {removed_json} JSON, {removed_svg} SVG")
    print(f"Generated JSON exams: {args.count} ({args.count * 25} questions)")
    print(f"Generated SVG assets: {len(svg_files)} files (max={max_svg_bytes} B, limit={MAX_SVG_BYTES} B)")
    print(f"Orphan/Missing SVGs : {len(stats['orphan_svgs'])} orphan, {len(stats['missing_svgs'])} missing")
    print(f"Part I T/F balance  : TRUE={stats['tf_true_pct']:.1f}% {stats['tf_patterns']}")
    print(f"Part II MCQ balance : {stats['mcq_dist']} | Q10-12={stats['p2_slot1_groups']} ({stats['p2_a_slot1_pct']:.1f}% A)")
    print(f"Position dispersion : P1={stats['p1_worst_pos']} | P3={stats['p3_worst_pos']} | P4={stats['p4_worst_pos']}")
    print(f"Total folder size   : {total_dir_bytes / (1024 * 1024):.2f} MB ({total_dir_bytes:,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
