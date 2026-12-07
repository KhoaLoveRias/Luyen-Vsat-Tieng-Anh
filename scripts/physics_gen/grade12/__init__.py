"""Grade 12 Physics (GDPT 2018) unified template registry."""

from . import ideal_gas, magnetism, nuclear, part2_clusters, thermal

CHAPTER_MODULES = {
    "thermal": ("Vật lí nhiệt", thermal),
    "ideal_gas": ("Khí lí tưởng", ideal_gas),
    "magnetism": ("Từ trường & Cảm ứng điện từ", magnetism),
    "nuclear": ("Vật lí hạt nhân", nuclear),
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
