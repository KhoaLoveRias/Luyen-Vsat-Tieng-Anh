"""Registry of 50 independent Part II experimental biology clusters (25 Grade 11 + 25 Grade 12)."""

from ._p2_grade11 import G11_CLUSTERS
from ._p2_grade12 import G12_CLUSTERS

ALL_PART2_CLUSTERS = G12_CLUSTERS + G11_CLUSTERS

__all__ = ["G11_CLUSTERS", "G12_CLUSTERS", "ALL_PART2_CLUSTERS"]
