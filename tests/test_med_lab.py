"""Unit tests for MedPulse MY KKM dataset, rainfall-dengue lag, ward simulator, SQL & 5-Persona LLM."""

from __future__ import annotations

from pathlib import Path
import unittest

from med_lab.analytics import (
    build_sqlite_db,
    compute_dengue_lag_correlation,
    load_kkm_data,
    run_persona_advisor,
    run_sql_query,
    simulate_ward_capacity,
)

SQL_FILE = Path(__file__).resolve().parents[1] / "sql" / "kkm_queries.sql"


class TestMedPulseLab(unittest.TestCase):
    def test_dataset_and_rainfall_lag_peak(self) -> None:
        rows = load_kkm_data()
        self.assertEqual(len(rows), 72)
        lag = compute_dengue_lag_correlation(rows=rows)
        self.assertEqual(lag["peak_lag_months"], 1)
        self.assertGreater(lag["lag_1m_r"], 0.85)
        self.assertGreater(lag["lag_1m_r"], lag["lag_0_r"])

    def test_ward_surge_and_integrated_relief(self) -> None:
        crisis = simulate_ward_capacity(dengue_surge_pct=80.0, rainfall_anomaly_pct=45.0)
        relief = simulate_ward_capacity(
            dengue_surge_pct=80.0,
            rainfall_anomaly_pct=45.0,
            private_decant_pct=20.0,
            surge_icu_beds_pct=20.0,
            kk_diversion_pct=30.0,
        )
        self.assertTrue(crisis["alert_level"].startswith("CODE RED"))
        self.assertTrue(relief["alert_level"].startswith("CODE GREEN"))
        self.assertLess(relief["avg_icu_pct"], crisis["avg_icu_pct"])
        self.assertLess(relief["avg_wait_min"], crisis["avg_wait_min"])
        self.assertGreater(relief["private_decant_cost_rm_m"], 0.0)

    def test_all_six_sql_queries_in_sqlite(self) -> None:
        raw = SQL_FILE.read_text(encoding="utf-8")
        cleaned = [ln for ln in raw.splitlines() if not ln.strip().startswith("--")]
        stmts = [s.strip() for s in "\n".join(cleaned).split(";") if s.strip()]
        self.assertEqual(len(stmts), 6)
        conn = build_sqlite_db()
        try:
            for idx, stmt in enumerate(stmts, 1):
                res = run_sql_query(stmt, conn=conn)
                self.assertGreater(res["row_count"], 0, msg=f"Q{idx} returned 0 rows")
        finally:
            conn.close()

    def test_five_personas_and_roundtable(self) -> None:
        for role in ["minister", "dg", "jkn", "hospital", "clinical_private", "roundtable"]:
            res = run_persona_advisor(role, "Cadangkan pelan tindakan ICU & denggi")
            self.assertEqual(res["persona"], role)
            self.assertGreaterEqual(len(res["steps"]), 3)
            self.assertGreater(len(res["answer"]), 120)
            self.assertGreater(len(res["actions"]), 0)
        rt = run_persona_advisor("roundtable", "Crisis roundtable")
        self.assertIn("Minister", rt["answer"])
        self.assertIn("Director-General", rt["answer"])
        self.assertIn("State Health Director", rt["answer"])


if __name__ == "__main__":
    unittest.main()
