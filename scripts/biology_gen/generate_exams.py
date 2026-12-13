#!/usr/bin/env python3
"""Official V-SAT Biology Exam Generator (50 exams, Schema v2.0, GDPT 2018, 60 min, 25 Qs, 150 pts).

Usage:
    python3 scripts/biology_gen/generate_exams.py --count 50 --seed 2026
"""

from __future__ import annotations

import argparse
import json
import random
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Sequence, Set, Tuple

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from biology_gen import grade11, grade12
from biology_gen.part2_clusters import G11_CLUSTERS, G12_CLUSTERS
from biology_gen.utils import build_exam_shell, build_part4_group, make_rng
from biology_gen.validator import MAX_SVG_BYTES, validate_exam_corpus, validate_exam_dict


# ---------------------------------------------------------------------------
# Fine-grained Topic Tags (for strict intra-exam non-overlap across 4 parts)
# ---------------------------------------------------------------------------
TOPIC_TAG_MAP: Dict[str, str] = {
    # Grade 11 - Plant Physiology
    "g11_plant_p1_water_minerals_xylem_phloem": "g11_xylem_phloem_paraffin",
    "g11_plant_p1_stomata_transpiration": "g11_stomata_transp",
    "g11_plant_p1_nitrogen_metabolism": "g11_nitrogen_cycle",
    "g11_plant_p1_photosynthesis_co2_graph": "g11_photosyn_co2",
    "g11_plant_p1_maize_vs_rice_biomass": "g11_maize_rice",
    "g11_plant_p1_aerobic_respiration": "g11_plant_resp",
    "g11_plant_p1_plant_tropisms_hormones": "g11_tropism_hormone",
    "g11_plant_p3_nitrogen_processes": "g11_nitrogen_cycle",
    "g11_plant_p3_photosyn_groups": "g11_photosyn_groups",
    "g11_plant_p3_respiration_stages": "g11_plant_resp",
    "g11_plant_p3_hormones_tropisms": "g11_tropism_hormone",
    "g11_plant_p4_atp_respiration": "g11_plant_resp",
    "g11_plant_p4_transpiration_efficiency": "g11_stomata_transp",
    "g11_plant_p4_k_ion_paraffin": "g11_xylem_phloem_paraffin",
    "g11_plant_p4_photosyn_net_co2": "g11_photosyn_co2",
    "g11_plant_p4_tropism_sequence": "g11_tropism_seq",
    # Grade 11 - Animal Physiology
    "g11_anim_p1_digestion_gallbladder_pylorus": "g11_digestion",
    "g11_anim_p1_heart_chambers_circulation": "g11_circulation",
    "g11_anim_p1_gas_exchange_hypoxia": "g11_hypoxia",
    "g11_anim_p1_endotherm_ectotherm_resp": "g11_thermo_resp",
    "g11_anim_p1_blood_glucose_insulin_graph": "g11_glucose_insulin",
    "g11_anim_p1_liver_vessels_ethanol": "g11_liver_ethanol",
    "g11_anim_p1_immunity_repro_learning": "g11_immunity_repro",
    "g11_anim_p3_respiratory_organs": "g11_resp_organs",
    "g11_anim_p3_immunity_disorders": "g11_immunity",
    "g11_anim_p3_hormones_repro": "g11_hormones_repro",
    "g11_anim_p3_animal_learning": "g11_learning",
    "g11_anim_p4_cardiac_output": "g11_circulation",
    "g11_anim_p4_ethanol_bac": "g11_liver_ethanol",
    "g11_anim_p4_urine_filtration": "g11_nephron",
    "g11_anim_p4_heart_wall_or_vessels_order": "g11_vessels_order",
    "g11_anim_p4_hypoxia_hematocrit_calc": "g11_hypoxia",
    # Grade 11 - Part II Clusters
    "b2_g11_01_jetlag_cxcl12": "g11_jetlag",
    "b2_g11_02_fish_digestion_diet": "g11_digestion",
    "b2_g11_03_liposome_peg_drug": "g11_liposome",
    "b2_g11_04_hypoxia_mice_6weeks": "g11_hypoxia",
    "b2_g11_05_endotherm_vs_ectotherm": "g11_thermo_resp",
    "b2_g11_06_maize_vs_rice_co2": "g11_photosyn_co2",
    "b2_g11_07_tenebrio_molitor_diet": "g11_tenebrio",
    "b2_g11_08_pro_tomato_seedless": "g11_pro_tomato",
    "b2_g11_09_paraffin_k_xylem": "g11_xylem_phloem_paraffin",
    "b2_g11_10_diabetes_glucose_insulin": "g11_glucose_insulin",
    "b2_g11_11_stomata_aquatic_terrestrial": "g11_stomata_transp",
    "b2_g11_12_nitrogen_fertilizer_soil": "g11_nitrogen_cycle",
    "b2_g11_13_phototropism_box_holes": "g11_phototropism_box",
    "b2_g11_14_clinostat_gravitropism": "g11_clinostat",
    "b2_g11_15_aerobic_vs_anaerobic_yeast": "g11_yeast_pasteur",
    "b2_g11_16_heart_chambers_pressure": "g11_circulation",
    "b2_g11_17_fish_gill_countercurrent": "g11_resp_organs",
    "b2_g11_18_nephron_adh_osmoreg": "g11_nephron",
    "b2_g11_19_liver_portal_blood_ethanol": "g11_liver_ethanol",
    "b2_g11_20_vaccine_primary_secondary": "g11_immunity",
    "b2_g11_21_allergy_anaphylaxis_mast": "g11_allergy",
    "b2_g11_22_menstrual_cycle_hormones": "g11_menstrual",
    "b2_g11_23_thyroxine_gh_growth": "g11_hormones_repro",
    "b2_g11_24_animal_learning_imprinting": "g11_learning",
    "b2_g11_25_cam_pineapple_malate": "g11_cam_malate",
    # Grade 12 - Molecular Genetics
    "g12_mol_p1_dna_structure_melting": "g12_dna_struct",
    "g12_mol_p1_dna_replication": "g12_dna_rep",
    "g12_mol_p1_gene_structure_splicing": "g12_gene_struct",
    "g12_mol_p1_operon_lac_mutants": "g12_operon_lac",
    "g12_mol_p1_gel_electrophoresis_mutants": "g12_gel_mutants",
    "g12_mol_p1_gene_mutation_recombinant": "g12_mut_recombinant",
    "g12_mol_p3_enzymes_central_dogma": "g12_enzymes_mol",
    "g12_mol_p3_operon_lac_regions": "g12_operon_lac",
    "g12_mol_p3_mutation_agents_effects": "g12_mut_agents",
    "g12_mol_p4_dna_replication_calc": "g12_dna_rep",
    "g12_mol_p4_mrna_combinations": "g12_mrna_combos",
    "g12_mol_p4_translation_codon_mutation": "g12_translation",
    "g12_mol_p4_glycoprotein_or_rdna_order": "g12_rdna_glyco_seq",
    # Grade 12 - Chromosomal Inheritance
    "g12_chr_p1_cell_cycle_dna_graph": "g12_cell_cycle",
    "g12_chr_p1_aneuploidy_polyploidy_colchicine": "g12_ploidy",
    "g12_chr_p1_metabolic_pathway_epistasis": "g12_epistasis",
    "g12_chr_p1_multiple_alleles_blood": "g12_multiple_alleles",
    "g12_chr_p1_linkage_recombination": "g12_linkage",
    "g12_chr_p1_sex_linked_extranuclear": "g12_sex_extranuc",
    "g12_chr_p3_chrom_struct_mutations": "g12_chrom_struct",
    "g12_chr_p3_inheritance_ratios": "g12_inh_ratios",
    "g12_chr_p3_cell_division_stages": "g12_cell_div",
    "g12_chr_p4_recombination_freq": "g12_linkage",
    "g12_chr_p4_polyploidy_or_chromatid_count": "g12_ploidy",
    "g12_chr_p4_pedigree_prob": "g12_pedigree",
    "g12_chr_p4_polygenic_or_multiple_allele": "g12_multiple_alleles",
    # Grade 12 - Population Genetics & Evolution
    "g12_pop_p1_selfing_graph": "g12_selfing",
    "g12_pop_p1_hardy_weinberg_bar": "g12_hw_bar",
    "g12_pop_p1_evolution_evidences_phylogeny": "g12_evidences",
    "g12_pop_p1_darwin_and_modern_factors": "g12_evo_factors",
    "g12_pop_p1_speciation_pathways": "g12_speciation",
    "g12_pop_p3_evolution_factors": "g12_evo_factors",
    "g12_pop_p3_evolution_evidences": "g12_evidences",
    "g12_pop_p3_speciation_modes": "g12_speciation",
    "g12_pop_p4_hardy_weinberg_carrier": "g12_hw_calc",
    "g12_pop_p4_selfing_homozygote": "g12_selfing",
    "g12_pop_p4_assortative_mating": "g12_assortative",
    "g12_pop_p4_lethal_recessive_selection": "g12_lethal_sel",
    # Grade 12 - Ecology
    "g12_eco_p1_age_pyramid_graph": "g12_age_pyramid",
    "g12_eco_p1_predator_prey_fluctuation": "g12_pred_prey",
    "g12_eco_p1_population_features_density": "g12_pop_density",
    "g12_eco_p1_community_interactions_keystone": "g12_interactions",
    "g12_eco_p1_energy_pyramid_foodweb": "g12_energy_pyramid",
    "g12_eco_p1_biogeochemical_biomes_conservation": "g12_biogeochem",
    "g12_eco_p3_species_interactions": "g12_interactions",
    "g12_eco_p3_energy_pyramid_levels": "g12_energy_pyramid",
    "g12_eco_p3_conservation_biomes": "g12_biogeochem",
    "g12_eco_p4_ecological_efficiency": "g12_eco_eff",
    "g12_eco_p4_population_density_mortality": "g12_pop_density",
    "g12_eco_p4_mark_recapture": "g12_mark_recap",
    "g12_eco_p4_foodweb_chain_count": "g12_foodweb_chains",
    # Grade 12 - Part II Clusters
    "b2_g12_01_streptococcus_griffith_avery": "g12_griffith",
    "b2_g12_02_antibiotic_disk_staph": "g12_antibiotic_disk",
    "b2_g12_03_down_syndrome_maternal_age": "g12_down_syndrome",
    "b2_g12_04_yellowstone_wolves_elk": "g12_yellowstone",
    "b2_g12_05_hawaii_toad_foodweb_bacteria": "g12_hawaii_toad",
    "b2_g12_06_red_grouse_raptors": "g12_pred_prey",
    "b2_g12_07_keystone_granivore_insects": "g12_keystone_insects",
    "b2_g12_08_pedigree_two_diseases_pq": "g12_pedigree",
    "b2_g12_09_gel_electrophoresis_mutants": "g12_gel_mutants",
    "b2_g12_10_operon_lac_diploid_mutants": "g12_operon_lac",
    "b2_g12_11_gene_structure_splicing_cdna": "g12_gene_struct",
    "b2_g12_12_recombinant_insulin_plasmid": "g12_mut_recombinant",
    "b2_g12_13_cell_cycle_inhibitors": "g12_cell_cycle",
    "b2_g12_14_metabolic_pathway_epistasis": "g12_epistasis",
    "b2_g12_15_drosophila_linkage_map": "g12_linkage",
    "b2_g12_16_rabbit_coat_multiple_alleles": "g12_multiple_alleles",
    "b2_g12_17_mitochondrial_maternal_disease": "g12_sex_extranuc",
    "b2_g12_18_selfing_vs_random_mating": "g12_selfing",
    "b2_g12_19_hardy_weinberg_selection": "g12_hw_bar",
    "b2_g12_20_molecular_phylogeny_intron_exon": "g12_evidences",
    "b2_g12_21_sympatric_allopatric_speciation": "g12_speciation",
    "b2_g12_22_energy_pyramid_grassland": "g12_energy_pyramid",
    "b2_g12_23_age_pyramid_fishery_policy": "g12_age_pyramid",
    "b2_g12_24_ecological_niche_intercropping": "g12_niche_intercrop",
    "b2_g12_25_carbon_cycle_eutrophication": "g12_biogeochem",
}

PART1_MEDIA_TEMPLATES: Set[str] = {
    "g11_plant_p1_water_minerals_xylem_phloem",
    "g11_plant_p1_stomata_transpiration",
    "g11_plant_p1_photosynthesis_co2_graph",
    "g11_plant_p1_maize_vs_rice_biomass",
    "g11_plant_p1_plant_tropisms_hormones",
    "g11_anim_p1_digestion_gallbladder_pylorus",
    "g11_anim_p1_heart_chambers_circulation",
    "g11_anim_p1_gas_exchange_hypoxia",
    "g11_anim_p1_endotherm_ectotherm_resp",
    "g11_anim_p1_blood_glucose_insulin_graph",
    "g12_mol_p1_dna_structure_melting",
    "g12_mol_p1_gene_structure_splicing",
    "g12_mol_p1_operon_lac_mutants",
    "g12_mol_p1_gel_electrophoresis_mutants",
    "g12_chr_p1_cell_cycle_dna_graph",
    "g12_chr_p1_aneuploidy_polyploidy_colchicine",
    "g12_chr_p1_metabolic_pathway_epistasis",
    "g12_chr_p1_multiple_alleles_blood",
    "g12_pop_p1_selfing_graph",
    "g12_pop_p1_hardy_weinberg_bar",
    "g12_pop_p1_evolution_evidences_phylogeny",
    "g12_eco_p1_age_pyramid_graph",
    "g12_eco_p1_predator_prey_fluctuation",
    "g12_eco_p1_population_features_density",
    "g12_eco_p1_energy_pyramid_foodweb",
}

PART3_MEDIA_TEMPLATES: Set[str] = {
    "g11_plant_p3_respiration_stages",
    "g11_anim_p3_animal_learning",
    "g12_chr_p3_cell_division_stages",
    "g12_eco_p3_energy_pyramid_levels",
}


def _pick_template(
    candidates: Sequence[Tuple[str, str, Callable[..., Dict[str, Any]]]],
    used_tags: Set[str],
    used_templates: Set[str],
    usage_counter: Counter,
    rng: random.Random,
    prefer_media: Optional[Set[str]] = None,
) -> Tuple[str, str, Callable[..., Dict[str, Any]]]:
    eligible = [
        (ch, name, fn)
        for ch, name, fn in candidates
        if name not in used_templates and TOPIC_TAG_MAP[name] not in used_tags
    ]
    if prefer_media is not None:
        media_elig = [item for item in eligible if item[1] in prefer_media]
        if media_elig:
            eligible = media_elig
    if not eligible:
        # Fallback: relax used_tags only if strictly necessary, never repeat same template in exam
        eligible = [item for item in candidates if item[1] not in used_templates]
    if not eligible:
        raise RuntimeError("No eligible template available for exam assembly.")

    rng.shuffle(eligible)
    eligible.sort(key=lambda item: usage_counter[item[1]])
    chosen = eligible[0]
    used_templates.add(chosen[1])
    used_tags.add(TOPIC_TAG_MAP[chosen[1]])
    usage_counter[chosen[1]] += 1
    return chosen


def generate_single_exam(
    exam_num: int,
    base_seed: int,
    assets_dir: Path,
    p2_schedule: List[Tuple[Tuple[str, Callable[..., Dict[str, Any]]], Tuple[str, Callable[..., Dict[str, Any]]]]],
    usage_counter: Counter,
    p2_tracker: Dict[str, List[int]],
) -> Dict[str, Any]:
    rng = make_rng(base_seed + exam_num * 1013)
    exam_id = f"sinh-hoc-{exam_num:03d}"
    num_str = f"{exam_num:03d}"

    used_tags: Set[str] = set()
    used_templates: Set[str] = set()

    # -------------------------------------------------------------------
    # PART 2 (2 clusters: 1 Grade 12 + 1 Grade 11, gap >= 25 exams)
    # -------------------------------------------------------------------
    idx0 = exam_num - 1
    variant = 1 if idx0 < 25 else 2
    g12_cluster, g11_cluster = p2_schedule[idx0]

    # Alternate order of Grade 12 vs Grade 11 across exams (and flip in second pass)
    if (idx0 % 2 == 0) ^ (variant == 2):
        ordered_p2 = [g12_cluster, g11_cluster]
    else:
        ordered_p2 = [g11_cluster, g12_cluster]

    part2: List[Dict[str, Any]] = []
    q_num = 10
    for c_idx, (c_name, c_fn) in enumerate(ordered_p2, start=1):
        used_tags.add(TOPIC_TAG_MAP[c_name])
        used_templates.add(c_name)
        p2_tracker[c_name].append(exam_num)
        c_code = f"sh2_e{num_str}_{c_idx:02d}"
        cluster_obj = c_fn(
            rng=rng,
            code=c_code,
            cluster_id=f"{exam_id}-p2-c{c_idx}",
            exam_id=exam_id,
            start_q_num=q_num,
            asset_dir=assets_dir,
            asset_url_prefix="/exams/sinh-hoc/assets",
            variant=variant,
        )
        part2.append(cluster_obj)
        q_num += 3

    # -------------------------------------------------------------------
    # PART 1 (9 T/F questions: 6 Grade 12 + 3 Grade 11, >= 3 with media)
    # -------------------------------------------------------------------
    g12_p1_by_ch: Dict[str, List[Tuple[str, str, Callable[..., Dict[str, Any]]]]] = defaultdict(list)
    for item in grade12.ALL_PART1_TEMPLATES:
        g12_p1_by_ch[item[0]].append(item)

    g11_p1_by_ch: Dict[str, List[Tuple[str, str, Callable[..., Dict[str, Any]]]]] = defaultdict(list)
    for item in grade11.ALL_PART1_TEMPLATES:
        g11_p1_by_ch[item[0]].append(item)

    p1_chosen: List[Tuple[str, str, Callable[..., Dict[str, Any]]]] = []
    # Guarantee 1 from each of the 4 Grade 12 chapters
    g12_chapters = list(grade12.CHAPTER_MODULES.keys())
    rng.shuffle(g12_chapters)
    for ch in g12_chapters:
        prefer = PART1_MEDIA_TEMPLATES if sum(1 for _, nm, _ in p1_chosen if nm in PART1_MEDIA_TEMPLATES) < 2 else None
        p1_chosen.append(_pick_template(g12_p1_by_ch[ch], used_tags, used_templates, usage_counter, rng, prefer_media=prefer))

    # Pick 2 more Grade 12 Part 1 from all Grade 12 Part 1
    for _ in range(2):
        prefer = PART1_MEDIA_TEMPLATES if sum(1 for _, nm, _ in p1_chosen if nm in PART1_MEDIA_TEMPLATES) < 3 else None
        p1_chosen.append(_pick_template(grade12.ALL_PART1_TEMPLATES, used_tags, used_templates, usage_counter, rng, prefer_media=prefer))

    # Guarantee 1 plant + 1 animal + 1 more Grade 11
    for ch in ("plant_physiology", "animal_physiology"):
        prefer = PART1_MEDIA_TEMPLATES if sum(1 for _, nm, _ in p1_chosen if nm in PART1_MEDIA_TEMPLATES) < 3 else None
        p1_chosen.append(_pick_template(g11_p1_by_ch[ch], used_tags, used_templates, usage_counter, rng, prefer_media=prefer))
    p1_chosen.append(_pick_template(grade11.ALL_PART1_TEMPLATES, used_tags, used_templates, usage_counter, rng))

    rng.shuffle(p1_chosen)
    part1: List[Dict[str, Any]] = []
    for idx, (_, tpl_name, fn) in enumerate(p1_chosen, start=1):
        q_code = f"sh1_e{num_str}_{idx:02d}"
        item = fn(
            rng=rng,
            code=q_code,
            item_id=f"{exam_id}-p1-q{idx}",
            exam_id=exam_id,
            number=idx,
            asset_dir=assets_dir,
            asset_url_prefix="/exams/sinh-hoc/assets",
        )
        part1.append(item)

    # -------------------------------------------------------------------
    # PART 3 (5 Matching 4x6 questions: 3 Grade 12 + 2 Grade 11, >= 1 media)
    # -------------------------------------------------------------------
    p3_chosen: List[Tuple[str, str, Callable[..., Dict[str, Any]]]] = []
    # 1 media-bearing Part 3 first
    p3_all = grade12.ALL_PART3_TEMPLATES + grade11.ALL_PART3_TEMPLATES
    media_p3 = _pick_template(p3_all, used_tags, used_templates, usage_counter, rng, prefer_media=PART3_MEDIA_TEMPLATES)
    p3_chosen.append(media_p3)
    is_media_g12 = media_p3[0] in grade12.CHAPTER_MODULES
    rem_g12_p3 = 2 if is_media_g12 else 3
    rem_g11_p3 = 2 if is_media_g12 else 1

    for _ in range(rem_g12_p3):
        p3_chosen.append(_pick_template(grade12.ALL_PART3_TEMPLATES, used_tags, used_templates, usage_counter, rng))
    for _ in range(rem_g11_p3):
        p3_chosen.append(_pick_template(grade11.ALL_PART3_TEMPLATES, used_tags, used_templates, usage_counter, rng))

    rng.shuffle(p3_chosen)
    part3: List[Dict[str, Any]] = []
    for idx, (_, tpl_name, fn) in enumerate(p3_chosen, start=16):
        q_code = f"sh3_e{num_str}_{idx - 15:02d}"
        item = fn(
            rng=rng,
            code=q_code,
            item_id=f"{exam_id}-p3-q{idx}",
            exam_id=exam_id,
            number=idx,
            asset_dir=assets_dir,
            asset_url_prefix="/exams/sinh-hoc/assets",
        )
        part3.append(item)

    # -------------------------------------------------------------------
    # PART 4 (5 Short-answer questions: 3 Grade 12 + 2 Grade 11)
    # -------------------------------------------------------------------
    g11_p4_by_ch: Dict[str, List[Tuple[str, str, Callable[..., Dict[str, Any]]]]] = defaultdict(list)
    for item in grade11.ALL_PART4_TEMPLATES:
        g11_p4_by_ch[item[0]].append(item)

    p4_chosen: List[Tuple[str, str, Callable[..., Dict[str, Any]]]] = []
    for _ in range(3):
        p4_chosen.append(_pick_template(grade12.ALL_PART4_TEMPLATES, used_tags, used_templates, usage_counter, rng))
    p4_chosen.append(_pick_template(g11_p4_by_ch["plant_physiology"], used_tags, used_templates, usage_counter, rng))
    p4_chosen.append(_pick_template(g11_p4_by_ch["animal_physiology"], used_tags, used_templates, usage_counter, rng))

    rng.shuffle(p4_chosen)
    blanks: List[Dict[str, Any]] = []
    for idx, (_, tpl_name, fn) in enumerate(p4_chosen, start=1):
        q_num = 20 + idx
        b = fn(
            rng=rng,
            index=idx,
            number=q_num,
            asset_dir=assets_dir,
            asset_url_prefix="/exams/sinh-hoc/assets",
        )
        blanks.append(b)

    part4 = [
        build_part4_group(
            code=f"sh4_e{num_str}_01",
            group_id=f"{exam_id}-p4",
            exam_id=exam_id,
            blanks=blanks,
        )
    ]

    return build_exam_shell(
        exam_number=exam_num,
        part1=part1,
        part2=part2,
        part3=part3,
        part4=part4,
    )


def _build_part2_schedule(count: int, seed: int) -> List[Tuple[Tuple[str, Callable[..., Dict[str, Any]]], Tuple[str, Callable[..., Dict[str, Any]]]]]:
    rng = make_rng(seed + 7777)
    g12_perm = list(G12_CLUSTERS)
    g11_perm = list(G11_CLUSTERS)
    rng.shuffle(g12_perm)
    rng.shuffle(g11_perm)
    # In pass 1 (0..24) and pass 2 (25..49), each cluster repeats at distance exactly 25!
    schedule = []
    for i in range(count):
        slot = i % 25
        schedule.append((g12_perm[slot], g11_perm[slot]))
    return schedule


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate V-SAT Biology Schema v2.0 exams.")
    parser.add_argument("--count", type=int, default=50, help="Number of Biology exams to generate (default: 50).")
    parser.add_argument("--seed", type=int, default=2026, help="Master random seed (default: 2026).")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=REPO_ROOT / "public" / "exams" / "sinh-hoc",
        help="Output directory for DE_VSAT_SINH_HOC_XXX.json files.",
    )
    args = parser.parse_args()

    out_dir: Path = args.out_dir.resolve()
    assets_dir = out_dir / "assets"
    public_root = REPO_ROOT / "public"

    out_dir.mkdir(parents=True, exist_ok=True)
    assets_dir.mkdir(parents=True, exist_ok=True)

    # Clean old sample/stale JSON and SVG files
    removed_json = 0
    for old_json in out_dir.glob("DE_VSAT_SINH_HOC_*.json"):
        old_json.unlink()
        removed_json += 1
    removed_svg = 0
    for old_svg in assets_dir.glob("*.svg"):
        old_svg.unlink()
        removed_svg += 1

    p2_schedule = _build_part2_schedule(args.count, args.seed)
    usage_counter: Counter = Counter()
    p2_tracker: Dict[str, List[int]] = defaultdict(list)

    for exam_num in range(1, args.count + 1):
        exam = generate_single_exam(
            exam_num=exam_num,
            base_seed=args.seed,
            assets_dir=assets_dir,
            p2_schedule=p2_schedule,
            usage_counter=usage_counter,
            p2_tracker=p2_tracker,
        )
        rep = validate_exam_dict(exam, public_root=public_root)
        if not rep.valid or rep.warnings:
            print(f"[biology-gen] Validation failed for exam {exam_num:03d}:")
            for err in rep.errors:
                print(f"  [ERROR][{err.rule}] {err.location}: {err.message}")
            for warn in rep.warnings:
                print(f"  [WARN][{warn.rule}] {warn.location}: {warn.message}")
            return 1

        out_path = out_dir / f"DE_VSAT_SINH_HOC_{exam_num:03d}.json"
        out_path.write_text(json.dumps(exam, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Verify Part II spacing >= 25 and max count <= 2
    for cname, exams_list in p2_tracker.items():
        if len(exams_list) > 2:
            print(f"[biology-gen] ERROR: Cluster {cname} appeared {len(exams_list)} times (>2)")
            return 1
        if len(exams_list) == 2 and (exams_list[1] - exams_list[0]) < 25:
            print(f"[biology-gen] ERROR: Cluster {cname} spacing {exams_list[1] - exams_list[0]} < 25")
            return 1

    passed, failed = validate_exam_corpus(out_dir, public_root=public_root)
    if failed > 0:
        print(f"[biology-gen] Corpus validation failed: {failed} failures.")
        return 1

    svg_files = list(assets_dir.glob("*.svg"))
    max_svg_bytes = max((p.stat().st_size for p in svg_files), default=0)
    total_dir_bytes = sum(p.stat().st_size for p in out_dir.rglob("*") if p.is_file())

    print(f"=== V-SAT BIOLOGY GENERATOR COMPLETE (count={args.count}, seed={args.seed}) ===")
    print(f"Cleaned old files   : {removed_json} JSON, {removed_svg} SVG")
    print(f"Generated JSON exams: {passed}/{args.count} ({args.count * 25} questions)")
    print(f"Part II clusters    : {len(p2_tracker)} unique clusters (max 2x, min gap=25 exams)")
    print(f"Generated SVG assets: {len(svg_files)} files (max={max_svg_bytes} B, limit={MAX_SVG_BYTES} B)")
    print(f"Total folder size   : {total_dir_bytes / (1024 * 1024):.2f} MB ({total_dir_bytes:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
