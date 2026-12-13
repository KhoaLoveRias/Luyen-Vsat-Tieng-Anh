"""Grade 12 Biology (GDPT 2018) unified template registry."""

from . import chromosomal_inheritance, ecology, molecular_genetics, population_evolution

CHAPTER_MODULES = {
    "molecular_genetics": ("Di truyền phân tử & Biến dị", molecular_genetics),
    "chromosomal_inheritance": ("Di truyền nhiễm sắc thể & Di truyền học người", chromosomal_inheritance),
    "population_evolution": ("Di truyền quần thể & Tiến hóa", population_evolution),
    "ecology": ("Sinh thái học & Môi trường", ecology),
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
