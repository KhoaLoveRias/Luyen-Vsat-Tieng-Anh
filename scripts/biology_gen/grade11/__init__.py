"""Grade 11 Biology (GDPT 2018) unified template registry."""

from . import animal_physiology, plant_physiology

CHAPTER_MODULES = {
    "plant_physiology": ("Sinh học cơ thể thực vật", plant_physiology),
    "animal_physiology": ("Sinh học cơ thể động vật", animal_physiology),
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
