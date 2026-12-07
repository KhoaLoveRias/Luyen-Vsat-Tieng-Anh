"""Grade 11 Physics (GDPT 2018) unified template registry."""

from . import dc_circuits, electric_field, oscillation, part2_clusters, waves

CHAPTER_MODULES = {
    "oscillation": ("Dao động", oscillation),
    "waves": ("Sóng", waves),
    "electric_field": ("Điện trường & Tụ điện", electric_field),
    "dc_circuits": ("Dòng điện không đổi", dc_circuits),
}

ALL_PART1_TEMPLATES = [
    (ch_key, tpl_name, fn)
    for ch_key, (_, mod) in CHAPTER_MODULES.items()
    for tpl_name, fn in mod.PART1_TEMPLATES
]

ALL_PART3_TEMPLATES = [
    (ch_key, tpl_name, fn)
    for ch_key, (_, mod) in CHAPTER_MODULES.items()
    for tpl_name, fn in mod.PART3_TEMPLATES
]

ALL_PART4_TEMPLATES = [
    (ch_key, tpl_name, fn)
    for ch_key, (_, mod) in CHAPTER_MODULES.items()
    for tpl_name, fn in mod.PART4_TEMPLATES
]

ALL_PART2_CLUSTERS = part2_clusters.PART2_CLUSTERS
