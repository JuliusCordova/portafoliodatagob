"""Static regression checks for V2 shell ownership and existing catalog actions."""
from pathlib import Path
import unittest

APP = Path(__file__).resolve().parents[3] / "apps/web/src/app"


class V2CatalogLayoutContractTest(unittest.TestCase):
    def test_only_root_layout_mounts_product_navigation(self):
        self.assertIn("<ProductNavigation />", (APP / "layout.tsx").read_text())
        for page in APP.rglob("page.tsx"):
            self.assertNotIn("<ProductNavigation", page.read_text(), str(page))

    def test_catalog_preserves_governed_crud(self):
        page = (APP / "governance-catalog/page.tsx").read_text()
        for marker in ('switchTab("policies")', 'switchTab("architecture_patterns")', 'switchTab("audit")', 'saveEditor()', 'cloneRecord(', 'runRowAction("activate"', 'runRowAction("retire"', 'runRowAction("delete"', '/api/governance-catalog'):
            self.assertIn(marker, page)

    def test_kpi_has_long_value_layout(self):
        self.assertIn("kpi-long-value", (APP / "page.tsx").read_text())
        css = (APP / "globals.css").read_text()
        self.assertIn(".kpi-card strong.kpi-long-value", css)
        self.assertIn("overflow-wrap:anywhere", css)
