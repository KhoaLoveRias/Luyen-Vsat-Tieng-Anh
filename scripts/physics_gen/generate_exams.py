#!/usr/bin/env python3
"""Official V-SAT Physics Exam Generator (50 exams, Schema v2.0, GDPT 2018).

Usage:
    python3 scripts/physics_gen/generate_exams.py --count 50 --seed 2026
"""

from __future__ import annotations

import argparse
import inspect
import json
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Sequence, Set, Tuple

# Ensure scripts/ is on sys.path for direct CLI execution
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

from physics_gen import grade11, grade12, svg_plotter
from physics_gen.utils import build_exam_shell, build_part4_group, make_rng
from physics_gen.validator import MAX_SVG_BYTES, validate_exam_dict


# ---------------------------------------------------------------------------
# Fine-grained Topic Tags (for strict intra-exam non-overlap across 4 parts)
# ---------------------------------------------------------------------------
TOPIC_TAG_MAP: Dict[str, str] = {
    # Grade 12 - Thermal
    "thermal_p1_first_law": "g12_first_law",
    "thermal_p1_heating_ph": "g12_heating_ph",
    "thermal_p1_melting_compare": "g12_melting",
    "thermal_p1_equilibrium_alloy": "g12_equilibrium",
    "thermal_p1_kettle_vap": "g12_kettle_vap",
    "thermal_p1_heat_engine": "g12_heat_engine",
    "thermal_p1_vap_scale": "g12_vap_scale",
    "thermal_p1_styrofoam_metal": "g12_styrofoam_c",
    "thermal_p3_units": "g12_th_units",
    "thermal_p3_formulas": "g12_th_formulas",
    "thermal_p3_phase": "g12_th_phase",
    "thermal_p3_first_law_signs": "g12_first_law",
    "thermal_p4_kelvin": "g12_kelvin",
    "thermal_p4_first_law": "g12_first_law",
    "thermal_p4_kettle": "g12_kettle_vap",
    "thermal_p4_melting": "g12_melting",
    "thermal_p4_equilibrium": "g12_equilibrium",
    "thermal_p4_heating_graph": "g12_heating_ph",
    "thermal_p4_vap_scale": "g12_vap_scale",
    "thermal_p4_styrofoam_metal": "g12_styrofoam_c",
    # Grade 12 - Ideal Gas
    "gas_p1_pv_cycle": "g12_pv_cycle",
    "gas_p1_pt_cycle": "g12_pt_cycle",
    "gas_p1_vt_cycle": "g12_vt_cycle",
    "gas_p1_weather_balloon": "g12_balloon",
    "gas_p1_diver_bubble": "g12_diver",
    "gas_p1_kinetic_rms": "g12_vrms",
    "gas_p1_mercury_tube": "g12_mercury_tube",
    "gas_p3_laws": "g12_gas_laws",
    "gas_p3_graphs": "g12_gas_graphs",
    "gas_p3_kinetic": "g12_gas_kinetic",
    "gas_p3_real_apps": "g12_gas_apps",
    "gas_p4_boyle": "g12_boyle",
    "gas_p4_charles": "g12_charles",
    "gas_p4_airbag": "g12_airbag",
    "gas_p4_diver": "g12_diver",
    "gas_p4_balloon": "g12_balloon",
    "gas_p4_vrms": "g12_vrms",
    "gas_p4_mercury_tube": "g12_mercury_tube",
    # Grade 12 - Magnetism
    "mag_p1_current_balance": "g12_current_balance",
    "mag_p1_flux_faraday": "g12_flux_loop",
    "mag_p1_magnet_solenoid": "g12_lenz_solenoid",
    "mag_p1_sliding_rod": "g12_sliding_rod",
    "mag_p1_ac_basic": "g12_ac_gen",
    "mag_p1_transformer_loss": "g12_transformer",
    "mag_p1_flux_piecewise": "g12_flux_piecewise",
    "mag_p1_window_earth": "g12_window_earth",
    "mag_p3_units": "g12_mag_units",
    "mag_p3_formulas": "g12_mag_formulas",
    "mag_p3_apps": "g12_mag_apps",
    "mag_p3_lenz_cases": "g12_lenz_solenoid",
    "mag_p3_flux_piecewise": "g12_flux_piecewise",
    "mag_p4_force_wire": "g12_force_wire",
    "mag_p4_balance_b": "g12_current_balance",
    "mag_p4_faraday": "g12_flux_loop",
    "mag_p4_sliding_power": "g12_sliding_rod",
    "mag_p4_ac_max_emf": "g12_ac_gen",
    "mag_p4_transmission": "g12_transformer",
    "mag_p4_flux_piecewise": "g12_flux_piecewise",
    "mag_p4_window_earth": "g12_window_earth",
    # Grade 12 - Nuclear
    "nuc_p1_structure_binding": "g12_binding",
    "nuc_p1_decay_graph": "g12_decay_curve",
    "nuc_p1_alpha_beta_gamma": "g12_radiation_types",
    "nuc_p1_fission_fusion": "g12_fission_fusion",
    "nuc_p1_carbon14": "g12_carbon14",
    "nuc_p1_nuclear_med": "g12_nuc_med",
    "nuc_p1_ln_decay": "g12_ln_decay",
    "nuc_p3_radiations": "g12_radiation_types",
    "nuc_p3_formulas": "g12_nuc_formulas",
    "nuc_p3_isotopes": "g12_nuc_isotopes",
    "nuc_p3_reactions": "g12_fission_fusion",
    "nuc_p4_nucleons": "g12_nucleons",
    "nuc_p4_binding_per_nuc": "g12_binding",
    "nuc_p4_reaction_energy": "g12_reaction_energy",
    "nuc_p4_remaining_mass": "g12_decay_mass",
    "nuc_p4_med_activity": "g12_nuc_med",
    "nuc_p4_carbon14_age": "g12_carbon14",
    "nuc_p4_ln_decay_t": "g12_ln_decay",
    # Grade 12 - Part II Clusters
    "c01_calorimeter_water": "g12_calorimeter",
    "c02_solar_water_heater": "g12_solar_heater",
    "c03_alloy_casting_foundry": "g12_equilibrium",
    "c04_ice_cold_storage": "g12_melting",
    "c05_induction_vs_electric_stove": "g12_stove_eff",
    "c06_steam_autoclave_sterilizer": "g12_kettle_vap",
    "c07_geothermal_heat_engine": "g12_heat_engine",
    "c08_metal_quenching_oil": "g12_styrofoam_c",
    "c09_medical_oxygen_cylinder": "g12_o2_cylinder",
    "c10_stratospheric_weather_balloon": "g12_balloon",
    "c11_boyle_syringe_experiment": "g12_boyle",
    "c12_charles_isobaric_lab": "g12_charles",
    "c13_car_airbag_deployment": "g12_airbag",
    "c14_scuba_diving_decompression": "g12_diver",
    "c15_tire_pressure_tpms": "g12_tpms",
    "c16_helium_gas_cycle_svg": "g12_pv_cycle",
    "c17_eds_maglev_train": "g12_maglev",
    "c18_current_balance_lab": "g12_current_balance",
    "c19_mri_superconducting_coil": "g12_mri",
    "c20_hydroelectric_ac_generator": "g12_ac_gen",
    "c21_high_voltage_500kv_grid": "g12_transformer",
    "c22_eddy_current_train_brake": "g12_eddy_brake",
    "c23_wireless_ev_charging": "g12_wireless_ev",
    "c24_nuclear_binding_stability": "g12_binding",
    "c25_pet_scan_f18_hospital": "g12_nuc_med",
    "c26_iodine131_thyroid_therapy": "g12_i131",
    "c27_archaeology_c14_shipwreck": "g12_carbon14",
    "c28_nuclear_power_plant_u235": "g12_fission_fusion",
    "c29_iter_tokamak_fusion": "g12_fission_fusion",
    "c30_radiation_safety_shielding": "g12_radiation_types",
    # Grade 11 - Oscillation
    "osc_p1_equation_xva": "g11_shm_eq",
    "osc_p1_two_curves": "g11_shm_graph",
    "osc_p1_energy_time": "g11_energy_time",
    "osc_p1_indep_distance": "g11_shm_indep",
    "osc_p1_pendulum_energy": "g11_pendulum",
    "osc_p1_barton_resonance": "g11_resonance",
    "osc_p3_formulas": "g11_osc_formulas",
    "osc_p3_graph_states": "g11_shm_graph",
    "osc_p3_types_apps": "g11_resonance",
    "osc_p3_energy_pos": "g11_energy_pos",
    "osc_p4_period_freq": "g11_freq_basic",
    "osc_p4_vmax": "g11_shm_eq",
    "osc_p4_spring_energy": "g11_spring_en",
    "osc_p4_graph_vmax": "g11_shm_graph",
    "osc_p4_indep_amp": "g11_shm_indep",
    "osc_p4_resonance_speed": "g11_resonance",
    # Grade 11 - Waves
    "wav_p1_transverse_phase": "g11_wave_phase",
    "wav_p1_interference_2src": "g11_interference",
    "wav_p1_standing_ff": "g11_standing_ff",
    "wav_p1_standing_fr": "g11_standing_fr",
    "wav_p1_young": "g11_young",
    "wav_p1_em_intensity": "g11_em_intensity",
    "wav_p3_em_spectrum": "g11_em_spectrum",
    "wav_p3_standing_read": "g11_standing_ff",
    "wav_p3_formulas": "g11_wave_formulas",
    "wav_p3_young_table": "g11_young",
    "wav_p4_wavelength": "g11_wave_basic",
    "wav_p4_intensity": "g11_em_intensity",
    "wav_p4_standing_speed": "g11_standing_ff",
    "wav_p4_interference_max": "g11_interference",
    "wav_p4_young_shift": "g11_young",
    "wav_p4_pipe_harmonic": "g11_standing_fr",
    # Grade 11 - Electric Field
    "ef_p1_field_coulomb": "g11_coulomb",
    "ef_p1_superposition": "g11_zero_field",
    "ef_p1_uniform_triangle": "g11_ef_triangle",
    "ef_p1_drop_electron": "g11_drop_electron",
    "ef_p1_cap_keyboard": "g11_cap_keyboard",
    "ef_p1_cap_network": "g11_cap_network",
    "ef_p3_units": "g11_ef_units",
    "ef_p3_triangle": "g11_ef_triangle",
    "ef_p3_cap_ops": "g11_cap_ops",
    "ef_p3_formulas": "g11_ef_formulas",
    "ef_p4_coulomb_contact": "g11_coulomb",
    "ef_p4_work_electric": "g11_ef_work",
    "ef_p4_zero_field": "g11_zero_field",
    "ef_p4_drop_eq": "g11_drop_electron",
    "ef_p4_electron_accel": "g11_crt_accel",
    "ef_p4_cap_energy": "g11_cap_network",
    # Grade 11 - DC Circuits
    "dc_p1_vi_graph": "g11_vi_graph",
    "dc_p1_lamp_rx": "g11_lamp_rx",
    "dc_p1_ohm_mixed": "g11_ohm_mixed",
    "dc_p1_switches_k1k2": "g11_switches",
    "dc_p1_wire_drift": "g11_wire_res",
    "dc_p1_bill_usb": "g11_bill_usb",
    "dc_p3_formulas": "g11_dc_formulas",
    "dc_p3_vi_match": "g11_vi_graph",
    "dc_p3_circuit_match": "g11_ohm_mixed",
    "dc_p3_appliances": "g11_bill_usb",
    "dc_p4_charge_current": "g11_charge_basic",
    "dc_p4_wire_resistance": "g11_wire_res",
    "dc_p4_lamp_rx": "g11_lamp_rx",
    "dc_p4_ohm_eff": "g11_ohm_mixed",
    "dc_p4_electric_bill": "g11_bill_usb",
    "dc_p4_usb_charging": "g11_usb_charge",
    # Grade 11 - Part II Clusters
    "g11_c01_young_laser_lab": "g11_young",
    "g11_c02_vinasat_telemetry": "g11_em_intensity",
    "g11_c03_fiber_optics_em": "g11_em_spectrum",
    "g11_c04_bamboo_flute_resonance": "g11_standing_fr",
    "g11_c05_car_shock_absorber": "g11_resonance",
    "g11_c06_defibrillator_capacitor": "g11_cap_ops",
    "g11_c07_crt_electron_gun": "g11_crt_accel",
    "g11_c08_ev_usb_charger": "g11_usb_charge",
    "g11_c09_residential_power_line": "g11_wire_res",
    "g11_c10_resistor_va_measurement": "g11_vi_graph",
    "g11_c11_capacitive_keyboard": "g11_cap_keyboard",
    "g11_c12_electric_guitar_pickup": "g11_guitar_pickup",
    "g11_c13_induction_cooktop_eddy": "g11_cooktop",
    "g11_c14_wireless_qi_charger": "g11_qi_charger",
    "g11_c15_foucault_magnetic_brake": "g11_foucault_brake",
    "g11_c16_diving_bell_pressure": "g12_diver",
    "g11_c17_mercury_tube_boyle": "g12_mercury_tube",
    "g11_c18_am241_smoke_detector": "g11_smoke_am241",
    "g11_c19_radon222_indoor_air": "g11_radon222",
    "g11_c20_spect_tc99m_imaging": "g11_spect_tc99m",
    "g11_c21_seismograph_shm": "g11_shm_graph",
    "g11_c22_pendulum_gravimeter": "g11_pendulum",
    "g11_c23_spring_energy_graph": "g11_energy_time",
    "g11_c24_ultrasonic_sonar_wave": "g11_sonar",
    "g11_c25_standing_wave_melde": "g11_standing_ff",
    "g11_c26_electrostatic_precipitator": "g11_precipitator",
    "g11_c27_inkjet_printer_deflection": "g11_inkjet",
    "g11_c28_solar_pv_dc_microgrid": "g11_solar_pv",
    "g11_c29_car_battery_starter": "g11_car_bat",
    "g11_c30_home_circuit_breaker": "g11_breaker",
}

# Templates that emit SVG diagrams or data tables (for guaranteed visual/table quota)
PART1_MEDIA_TEMPLATES: Set[str] = {
    # Grade 12
    "thermal_p1_heating_ph",
    "thermal_p1_melting_compare",
    "thermal_p1_vap_scale",
    "gas_p1_pv_cycle",
    "gas_p1_pt_cycle",
    "gas_p1_vt_cycle",
    "mag_p1_current_balance",
    "mag_p1_flux_faraday",
    "mag_p1_magnet_solenoid",
    "mag_p1_sliding_rod",
    "mag_p1_flux_piecewise",
    "nuc_p1_decay_graph",
    "nuc_p1_ln_decay",
    # Grade 11
    "osc_p1_two_curves",
    "osc_p1_energy_time",
    "osc_p1_barton_resonance",
    "wav_p1_standing_ff",
    "wav_p1_standing_fr",
    "ef_p1_field_coulomb",
    "ef_p1_uniform_triangle",
    "ef_p1_cap_network",
    "dc_p1_vi_graph",
    "dc_p1_lamp_rx",
    "dc_p1_ohm_mixed",
    "dc_p1_switches_k1k2",
    "dc_p1_bill_usb",
}

PART3_MEDIA_TEMPLATES: Set[str] = {
    "mag_p3_flux_piecewise",
    "osc_p3_graph_states",
    "osc_p3_energy_pos",
    "wav_p3_standing_read",
    "wav_p3_young_table",
    "ef_p3_triangle",
    "dc_p3_vi_match",
    "dc_p3_circuit_match",
    "dc_p3_appliances",
}

# Part IV difficulty tiers (1 = easy recognition/1-step, 2 = medium, 3 = application/multi-step)
PART4_DIFFICULTY: Dict[str, int] = {
    # Grade 12
    "thermal_p4_kelvin": 1,
    "thermal_p4_first_law": 1,
    "thermal_p4_kettle": 2,
    "thermal_p4_melting": 2,
    "thermal_p4_equilibrium": 3,
    "thermal_p4_heating_graph": 2,
    "thermal_p4_vap_scale": 2,
    "thermal_p4_styrofoam_metal": 3,
    "gas_p4_boyle": 1,
    "gas_p4_charles": 1,
    "gas_p4_airbag": 2,
    "gas_p4_diver": 2,
    "gas_p4_balloon": 3,
    "gas_p4_vrms": 3,
    "gas_p4_mercury_tube": 2,
    "mag_p4_force_wire": 1,
    "mag_p4_balance_b": 2,
    "mag_p4_faraday": 2,
    "mag_p4_sliding_power": 3,
    "mag_p4_ac_max_emf": 2,
    "mag_p4_transmission": 3,
    "mag_p4_flux_piecewise": 2,
    "mag_p4_window_earth": 2,
    "nuc_p4_nucleons": 1,
    "nuc_p4_binding_per_nuc": 2,
    "nuc_p4_reaction_energy": 2,
    "nuc_p4_remaining_mass": 1,
    "nuc_p4_med_activity": 2,
    "nuc_p4_carbon14_age": 3,
    "nuc_p4_ln_decay_t": 3,
    # Grade 11
    "osc_p4_period_freq": 1,
    "osc_p4_vmax": 1,
    "osc_p4_spring_energy": 2,
    "osc_p4_graph_vmax": 2,
    "osc_p4_indep_amp": 3,
    "osc_p4_resonance_speed": 3,
    "wav_p4_wavelength": 1,
    "wav_p4_intensity": 2,
    "wav_p4_standing_speed": 2,
    "wav_p4_interference_max": 2,
    "wav_p4_young_shift": 3,
    "wav_p4_pipe_harmonic": 3,
    "ef_p4_coulomb_contact": 2,
    "ef_p4_work_electric": 1,
    "ef_p4_zero_field": 2,
    "ef_p4_drop_eq": 2,
    "ef_p4_electron_accel": 3,
    "ef_p4_cap_energy": 3,
    "dc_p4_charge_current": 1,
    "dc_p4_wire_resistance": 2,
    "dc_p4_lamp_rx": 2,
    "dc_p4_ohm_eff": 3,
    "dc_p4_electric_bill": 2,
    "dc_p4_usb_charging": 3,
}


def _topic_of(tpl_name: str) -> str:
    return TOPIC_TAG_MAP.get(tpl_name, tpl_name)


def _build_part2_schedule(
    rng,
    g12_clusters: Sequence[Tuple[str, str, bool, Callable[..., Dict[str, Any]]]],
    g11_clusters: Sequence[Tuple[str, str, bool, Callable[..., Dict[str, Any]]]],
    count: int,
) -> List[Tuple[Tuple[str, str, bool, Callable[..., Dict[str, Any]]], Tuple[str, str, bool, Callable[..., Dict[str, Any]]]]]:
    """Create a cyclic non-repeating Part II schedule with >= 30-exam gap & >= 1 table/exam."""
    n12 = len(g12_clusters)
    n11 = len(g11_clusters)
    assert n12 >= 30 and n11 >= 30, "Need at least 30 clusters each for Grade 12 and Grade 11."

    order12 = list(g12_clusters)
    order11 = list(g11_clusters)
    rng.shuffle(order12)
    rng.shuffle(order11)

    # Guarantee that for every slot i in 0..29, at least one of (order12[i], order11[i]) has_table=True
    # AND their topic tags do not collide.
    for _ in range(500):
        bad = [
            i
            for i in range(n12)
            if (not order12[i][2] and not order11[i][2])
            or (_topic_of(order12[i][0]) == _topic_of(order11[i][0]))
        ]
        if not bad:
            break
        i = bad[0]
        # Find a swap index j in order11 that fixes i without breaking j
        swapped = False
        for j in range(n11):
            if j == i:
                continue
            ok_i = (order12[i][2] or order11[j][2]) and (_topic_of(order12[i][0]) != _topic_of(order11[j][0]))
            ok_j = (order12[j][2] or order11[i][2]) and (_topic_of(order12[j][0]) != _topic_of(order11[i][0]))
            if ok_i and ok_j:
                order11[i], order11[j] = order11[j], order11[i]
                swapped = True
                break
        if not swapped:
            rng.shuffle(order11)

    # Verify invariant
    for i in range(n12):
        assert order12[i][2] or order11[i][2], f"Slot {i} has no table cluster!"
        assert _topic_of(order12[i][0]) != _topic_of(order11[i][0]), f"Slot {i} topic collision!"

    # Build cyclic schedule of length `count` -> exact repeat distance is 30 exams (>= 25!)
    schedule = []
    for ex_idx in range(count):
        c12 = order12[ex_idx % n12]
        c11 = order11[ex_idx % n11]
        schedule.append((c12, c11))
    return schedule


def _pick_balanced_templates(
    rng,
    pool: Sequence[Tuple[str, str, Callable[..., Dict[str, Any]]]],
    k: int,
    usage_counts: Counter,
    forbidden_topics: Set[str],
    require_distinct_chapters: bool = True,
    min_media_count: int = 0,
    media_set: Optional[Set[str]] = None,
    prefer_tiers: Optional[Sequence[int]] = None,
) -> List[Tuple[str, str, Callable[..., Dict[str, Any]]]]:
    """Select k templates minimizing usage imbalance, avoiding forbidden topics, and honoring chapter/media/tier quotas."""
    media_names = media_set or set()
    chosen: List[Tuple[str, str, Callable[..., Dict[str, Any]]]] = []
    used_topics = set(forbidden_topics)
    used_names: Set[str] = set()
    chapter_counts: Counter = Counter()

    all_chapters = list(dict.fromkeys(ch for ch, _, _ in pool))

    def _candidates(allow_dup_chapter: bool, only_media: bool = False, target_tier: Optional[int] = None):
        res = []
        for entry in pool:
            ch, name, fn = entry
            if name in used_names:
                continue
            if _topic_of(name) in used_topics:
                continue
            if only_media and name not in media_names:
                continue
            if target_tier is not None and PART4_DIFFICULTY.get(name, 2) != target_tier:
                continue
            if not allow_dup_chapter and chapter_counts[ch] > 0:
                continue
            res.append(entry)
        return res

    def _select_one(cands: List[Tuple[str, str, Callable[..., Dict[str, Any]]]]) -> Optional[Tuple[str, str, Callable[..., Dict[str, Any]]]]:
        if not cands:
            return None
        # Score: prioritize least-used template, then least-represented chapter in this exam, plus small random jitter
        scored = []
        for entry in cands:
            ch, name, _ = entry
            score = (usage_counts[name], chapter_counts[ch], rng.random())
            scored.append((score, entry))
        scored.sort(key=lambda x: x[0])
        # Pick from top 2 least-used to keep variety high while staying balanced
        top_slice = [e for _, e in scored[: min(2, len(scored))]]
        pick = rng.choice(top_slice)
        chosen.append(pick)
        used_names.add(pick[1])
        used_topics.add(_topic_of(pick[1]))
        chapter_counts[pick[0]] += 1
        return pick

    # Phase 1: If tier schedule specified (for Part 4), pick one per target tier
    if prefer_tiers:
        for t in prefer_tiers:
            cands = _candidates(allow_dup_chapter=False, target_tier=t)
            if not cands:
                cands = _candidates(allow_dup_chapter=True, target_tier=t)
            if not cands:
                cands = _candidates(allow_dup_chapter=False)
            if not cands:
                cands = _candidates(allow_dup_chapter=True)
            _select_one(cands)
        return chosen

    # Phase 2: Ensure media quota first
    media_picked = 0
    while media_picked < min_media_count and len(chosen) < k:
        cands = _candidates(allow_dup_chapter=False, only_media=True)
        if not cands:
            cands = _candidates(allow_dup_chapter=True, only_media=True)
        if not cands:
            break
        _select_one(cands)
        media_picked += 1

    # Phase 3: Ensure every chapter in pool gets represented when k >= len(all_chapters)
    if require_distinct_chapters:
        rem_chapters = [ch for ch in all_chapters if chapter_counts[ch] == 0]
        rng.shuffle(rem_chapters)
        for ch in rem_chapters:
            if len(chosen) >= k:
                break
            cands = [e for e in _candidates(allow_dup_chapter=False) if e[0] == ch]
            if cands:
                _select_one(cands)

    # Phase 4: Fill remaining slots cleanly
    while len(chosen) < k:
        cands = _candidates(allow_dup_chapter=False)
        if not cands:
            cands = _candidates(allow_dup_chapter=True)
        if not cands:
            raise RuntimeError(f"Could not pick {k} non-overlapping templates (got {len(chosen)})")
        _select_one(cands)

    return chosen


def _call_part3_template(
    fn: Callable[..., Dict[str, Any]],
    rng,
    code: str,
    item_id: str,
    exam_id: str,
    number: int,
    asset_dir: Path,
    asset_url_prefix: str,
) -> Dict[str, Any]:
    sig = inspect.signature(fn).parameters
    if "asset_dir" in sig:
        return fn(
            rng=rng, code=code, item_id=item_id, exam_id=exam_id, number=number,
            asset_dir=asset_dir, asset_url_prefix=asset_url_prefix,
        )
    return fn(rng=rng, code=code, item_id=item_id, exam_id=exam_id, number=number)


def _collect_exam_assets(exam: Dict[str, Any]) -> Set[str]:
    """Return set of all SVG filenames referenced in an exam."""
    refs: Set[str] = set()

    def _scan(obj: Any) -> None:
        if isinstance(obj, dict):
            img = obj.get("image")
            if isinstance(img, str) and img.strip():
                refs.add(Path(img).name)
            for v in obj.values():
                _scan(v)
        elif isinstance(obj, list):
            for el in obj:
                _scan(el)

    _scan(exam)
    return refs


def generate_all_exams(count: int, seed: int, out_dir: Path) -> Dict[str, Any]:
    """Clean old files and generate `count` official V-SAT Physics exams + SVG assets."""
    out_dir.mkdir(parents=True, exist_ok=True)
    asset_dir = out_dir / "assets"
    asset_dir.mkdir(parents=True, exist_ok=True)
    public_root = out_dir.parents[1]  # public/

    # 1. Remove old sample exam JSONs and old SVG assets
    removed_json = 0
    for old_f in out_dir.glob("DE_VSAT_VAT_LY_*.json"):
        old_f.unlink()
        removed_json += 1
    removed_svg = 0
    for old_s in asset_dir.glob("*.svg"):
        old_s.unlink()
        removed_svg += 1

    master_rng = make_rng(seed)

    # 2. Build anti-duplication Part II cyclic schedule (>= 30 exams separation)
    p2_schedule = _build_part2_schedule(
        master_rng, grade12.ALL_PART2_CLUSTERS, grade11.ALL_PART2_CLUSTERS, count
    )

    usage_p1 = Counter()
    usage_p2 = Counter()
    usage_p3 = Counter()
    usage_p4 = Counter()

    p2_appearances: Dict[str, List[int]] = defaultdict(list)
    referenced_svgs: Set[str] = set()
    validation_errors: List[str] = []

    p1_media_counts: List[int] = []
    p2_table_counts: List[int] = []
    p3_media_counts: List[int] = []

    # 3. Generate each exam 001..count
    for ex_num in range(1, count + 1):
        exam_rng = make_rng(seed * 1009 + ex_num * 7919)
        num_str = f"{ex_num:03d}"
        exam_id = f"vat-ly-{num_str}"
        used_topics_in_exam: Set[str] = set()

        # --- PART II (2 clusters: 1 Grade 12 + 1 Grade 11/applied, >= 1 with table) ---
        c12, c11 = p2_schedule[ex_num - 1]
        used_topics_in_exam.add(_topic_of(c12[0]))
        used_topics_in_exam.add(_topic_of(c11[0]))
        usage_p2[c12[0]] += 1
        usage_p2[c11[0]] += 1
        p2_appearances[c12[0]].append(ex_num)
        p2_appearances[c11[0]].append(ex_num)

        # Alternate cluster order across exams (odd: G12 first; even: G11 first)
        ordered_p2 = [c12, c11] if (ex_num % 2 == 1) else [c11, c12]
        part2_items: List[Dict[str, Any]] = []
        for c_idx, (ckey, ch, has_tbl, fn) in enumerate(ordered_p2, start=1):
            start_q = 10 + (c_idx - 1) * 3
            cl_obj = fn(
                rng=make_rng(seed * 31 + ex_num * 131 + c_idx * 17),
                code=f"vl2_e{num_str}_{c_idx:02d}",
                cluster_id=f"{exam_id}-p2-c{c_idx}",
                exam_id=exam_id,
                start_num=start_q,
                asset_dir=asset_dir,
                asset_url_prefix="/exams/vat-ly/assets",
            )
            part2_items.append(cl_obj)
        p2_table_counts.append(sum(1 for c in part2_items if c.get("tables")))

        # --- PART I (9 T/F: 6 Grade 12 + 3 Grade 11, >= 3 with SVG/table) ---
        p1_g12 = _pick_balanced_templates(
            exam_rng, grade12.ALL_PART1_TEMPLATES, k=6,
            usage_counts=usage_p1, forbidden_topics=used_topics_in_exam,
            require_distinct_chapters=True, min_media_count=2, media_set=PART1_MEDIA_TEMPLATES,
        )
        for _, name, _ in p1_g12:
            used_topics_in_exam.add(_topic_of(name))
            usage_p1[name] += 1

        p1_g11 = _pick_balanced_templates(
            exam_rng, grade11.ALL_PART1_TEMPLATES, k=3,
            usage_counts=usage_p1, forbidden_topics=used_topics_in_exam,
            require_distinct_chapters=True, min_media_count=1, media_set=PART1_MEDIA_TEMPLATES,
        )
        for _, name, _ in p1_g11:
            used_topics_in_exam.add(_topic_of(name))
            usage_p1[name] += 1

        # Interleave G12 & G11 nicely: e.g. G12, G12, G11, G12, G12, G11, G12, G12, G11
        exam_rng.shuffle(p1_g12)
        exam_rng.shuffle(p1_g11)
        p1_ordered = [
            p1_g12[0], p1_g12[1], p1_g11[0],
            p1_g12[2], p1_g12[3], p1_g11[1],
            p1_g12[4], p1_g12[5], p1_g11[2],
        ]
        part1_items: List[Dict[str, Any]] = []
        for q_num, (_, tpl_name, fn) in enumerate(p1_ordered, start=1):
            item = fn(
                rng=make_rng(seed * 53 + ex_num * 211 + q_num * 29),
                code=f"vl1_e{num_str}_{q_num:02d}",
                item_id=f"{exam_id}-p1-q{q_num}",
                exam_id=exam_id,
                number=q_num,
                asset_dir=asset_dir,
                asset_url_prefix="/exams/vat-ly/assets",
            )
            part1_items.append(item)
        p1_media_counts.append(sum(1 for it in part1_items if it.get("image") or it.get("tables")))

        # --- PART III (5 Matching 4x6: 3 Grade 12 + 2 Grade 11, 1-2 with SVG/table) ---
        p3_g12 = _pick_balanced_templates(
            exam_rng, grade12.ALL_PART3_TEMPLATES, k=3,
            usage_counts=usage_p3, forbidden_topics=used_topics_in_exam,
            require_distinct_chapters=True, min_media_count=0, media_set=PART3_MEDIA_TEMPLATES,
        )
        for _, name, _ in p3_g12:
            used_topics_in_exam.add(_topic_of(name))
            usage_p3[name] += 1

        g12_p3_has_media = sum(1 for _, n, _ in p3_g12 if n in PART3_MEDIA_TEMPLATES)
        need_g11_p3_media = 1 if g12_p3_has_media >= 1 else (2 if ex_num % 2 == 0 else 1)
        p3_g11 = _pick_balanced_templates(
            exam_rng, grade11.ALL_PART3_TEMPLATES, k=2,
            usage_counts=usage_p3, forbidden_topics=used_topics_in_exam,
            require_distinct_chapters=True, min_media_count=need_g11_p3_media, media_set=PART3_MEDIA_TEMPLATES,
        )
        for _, name, _ in p3_g11:
            used_topics_in_exam.add(_topic_of(name))
            usage_p3[name] += 1

        p3_ordered = [p3_g12[0], p3_g11[0], p3_g12[1], p3_g11[1], p3_g12[2]]
        part3_items: List[Dict[str, Any]] = []
        for idx3, (_, tpl_name, fn) in enumerate(p3_ordered, start=1):
            q_num = 15 + idx3
            item = _call_part3_template(
                fn=fn,
                rng=make_rng(seed * 71 + ex_num * 307 + idx3 * 37),
                code=f"vl3_e{num_str}_{idx3:02d}",
                item_id=f"{exam_id}-p3-q{q_num}",
                exam_id=exam_id,
                number=q_num,
                asset_dir=asset_dir,
                asset_url_prefix="/exams/vat-ly/assets",
            )
            part3_items.append(item)
        p3_media_counts.append(sum(1 for it in part3_items if it.get("image") or it.get("tables")))

        # --- PART IV (5 Short Answer: 3 Grade 12 + 2 Grade 11, increasing difficulty Q21 -> Q25) ---
        # Split tiers cleanly across G12 (3) and G11 (2): total tiers [1, 2, 2, 3, 3] or [1, 1, 2, 3, 3]
        if ex_num % 2 == 1:
            tiers_g12 = [1, 2, 3]
            tiers_g11 = [2, 3]
        else:
            tiers_g12 = [2, 2, 3]
            tiers_g11 = [1, 3]

        p4_g12 = _pick_balanced_templates(
            exam_rng, grade12.ALL_PART4_TEMPLATES, k=3,
            usage_counts=usage_p4, forbidden_topics=used_topics_in_exam,
            require_distinct_chapters=True, prefer_tiers=tiers_g12,
        )
        for _, name, _ in p4_g12:
            used_topics_in_exam.add(_topic_of(name))
            usage_p4[name] += 1

        p4_g11 = _pick_balanced_templates(
            exam_rng, grade11.ALL_PART4_TEMPLATES, k=2,
            usage_counts=usage_p4, forbidden_topics=used_topics_in_exam,
            require_distinct_chapters=True, prefer_tiers=tiers_g11,
        )
        for _, name, _ in p4_g11:
            used_topics_in_exam.add(_topic_of(name))
            usage_p4[name] += 1

        p4_combined = list(p4_g12) + list(p4_g11)
        # Sort strictly by ascending difficulty tier (Q21 easiest -> Q25 hardest)
        p4_combined.sort(key=lambda e: (PART4_DIFFICULTY.get(e[1], 2), exam_rng.random()))

        blanks: List[Dict[str, Any]] = []
        for idx4, (_, tpl_name, fn) in enumerate(p4_combined, start=1):
            q_num = 20 + idx4
            blank = fn(
                rng=make_rng(seed * 97 + ex_num * 401 + idx4 * 43),
                index=idx4,
                number=q_num,
                asset_dir=asset_dir,
                asset_url_prefix="/exams/vat-ly/assets",
            )
            # Ensure unique SVG filename per exam if a Part 4 template emitted an SVG
            if blank.get("image"):
                old_name = Path(blank["image"]).name
                old_path = asset_dir / old_name
                new_name = f"e{num_str}-{old_name}"
                new_path = asset_dir / new_name
                if old_path.exists() and not old_path.name.startswith(f"e{num_str}-"):
                    old_path.rename(new_path)
                    blank["image"] = f"/exams/vat-ly/assets/{new_name}"
            blanks.append(blank)

        part4_items = [
            build_part4_group(
                code=f"vl4_e{num_str}_01",
                group_id=f"{exam_id}-p4",
                exam_id=exam_id,
                blanks=blanks,
            )
        ]

        exam = build_exam_shell(
            exam_number=ex_num,
            part1=part1_items,
            part2=part2_items,
            part3=part3_items,
            part4=part4_items,
            title=f"Đề thi luyện tập V-SAT Vật lí {num_str}",
        )

        # Validate immediately
        rep = validate_exam_dict(exam, public_root=public_root)
        if not rep.valid:
            for err in rep.errors:
                validation_errors.append(f"{exam_id} [{err.rule}] {err.location}: {err.message}")

        referenced_svgs.update(_collect_exam_assets(exam))

        out_path = out_dir / f"DE_VSAT_VAT_LY_{num_str}.json"
        out_path.write_text(json.dumps(exam, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 4. Audit SVG files: zero orphans, 100% valid XML, all < 15 KB
    disk_svgs = {p.name: p for p in asset_dir.glob("*.svg")}
    orphan_svgs = sorted(set(disk_svgs.keys()) - referenced_svgs)
    missing_svgs = sorted(referenced_svgs - set(disk_svgs.keys()))

    max_svg_bytes = 0
    invalid_svgs: List[str] = []
    for name, p in disk_svgs.items():
        sz = p.stat().st_size
        if sz > max_svg_bytes:
            max_svg_bytes = sz
        if sz == 0 or sz > MAX_SVG_BYTES:
            invalid_svgs.append(f"{name} ({sz} B)")
        try:
            root = ET.fromstring(p.read_text(encoding="utf-8"))
            if not root.tag.endswith("svg"):
                invalid_svgs.append(f"{name} (bad root {root.tag})")
        except ET.ParseError as exc:
            invalid_svgs.append(f"{name} (XML error: {exc})")

    # 5. Audit Part II anti-duplication gap
    min_p2_gap = count
    for ckey, ex_list in p2_appearances.items():
        for a, b in zip(ex_list, ex_list[1:]):
            gap = b - a
            if gap < min_p2_gap:
                min_p2_gap = gap

    total_dir_bytes = sum(p.stat().st_size for p in out_dir.rglob("*") if p.is_file())

    summary = {
        "count": count,
        "seed": seed,
        "removed_old_json": removed_json,
        "removed_old_svg": removed_svg,
        "validation_errors": validation_errors,
        "svg_count": len(disk_svgs),
        "orphan_svgs": orphan_svgs,
        "missing_svgs": missing_svgs,
        "invalid_svgs": invalid_svgs,
        "max_svg_bytes": max_svg_bytes,
        "min_p2_gap": min_p2_gap,
        "p2_unique_used": len(p2_appearances),
        "p1_media_min": min(p1_media_counts),
        "p1_media_max": max(p1_media_counts),
        "p2_table_min": min(p2_table_counts),
        "p3_media_min": min(p3_media_counts),
        "p3_media_max": max(p3_media_counts),
        "total_dir_bytes": total_dir_bytes,
    }
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate official V-SAT Physics exams (Schema v2.0).")
    parser.add_argument("--count", type=int, default=50, help="Number of exams to generate (default: 50).")
    parser.add_argument("--seed", type=int, default=2026, help="Deterministic RNG seed (default: 2026).")
    parser.add_argument(
        "--out-dir",
        type=str,
        default=str(REPO_ROOT / "public" / "exams" / "vat-ly"),
        help="Output directory for exam JSON files.",
    )
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve()
    stats = generate_all_exams(count=args.count, seed=args.seed, out_dir=out_dir)

    print(f"=== V-SAT PHYSICS GENERATOR COMPLETE (count={stats['count']}, seed={stats['seed']}) ===")
    print(f"Cleaned old files   : {stats['removed_old_json']} JSON, {stats['removed_old_svg']} SVG")
    print(f"Generated JSON exams: {stats['count']} ({stats['count'] * 25} questions)")
    print(f"Generated SVG assets: {stats['svg_count']} files (max={stats['max_svg_bytes']} B, limit={MAX_SVG_BYTES} B)")
    print(f"Orphan/Missing SVGs : {len(stats['orphan_svgs'])} orphan, {len(stats['missing_svgs'])} missing, {len(stats['invalid_svgs'])} invalid")
    print(f"Part I media/exam   : min={stats['p1_media_min']}, max={stats['p1_media_max']} (SVG or table)")
    print(f"Part II table/exam  : min={stats['p2_table_min']} | unique clusters used={stats['p2_unique_used']}/60 | min repeat gap={stats['min_p2_gap']} exams")
    print(f"Part III media/exam : min={stats['p3_media_min']}, max={stats['p3_media_max']} (SVG or table)")
    print(f"Total folder size   : {stats['total_dir_bytes'] / (1024 * 1024):.2f} MB ({stats['total_dir_bytes']:,} bytes)")
    print(f"Validation errors   : {len(stats['validation_errors'])}")

    if stats["validation_errors"] or stats["orphan_svgs"] or stats["missing_svgs"] or stats["invalid_svgs"]:
        for e in stats["validation_errors"][:25]:
            print(f"  [ERR] {e}", file=sys.stderr)
        if stats["orphan_svgs"]:
            print(f"  [ORPHAN SVGS] {stats['orphan_svgs'][:10]}", file=sys.stderr)
        if stats["missing_svgs"]:
            print(f"  [MISSING SVGS] {stats['missing_svgs'][:10]}", file=sys.stderr)
        if stats["invalid_svgs"]:
            print(f"  [INVALID SVGS] {stats['invalid_svgs'][:10]}", file=sys.stderr)
        raise SystemExit(1)

    if stats["count"] >= 30 and stats["min_p2_gap"] < 25:
        print(f"  [FAIL] Part II anti-duplication gap {stats['min_p2_gap']} < 25!", file=sys.stderr)
        raise SystemExit(1)


if __name__ == "__main__":
    main()
