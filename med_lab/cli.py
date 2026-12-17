"""CLI executive report for MedPulse MY."""

from __future__ import annotations

from .analytics import (
    compute_dengue_lag_correlation,
    load_kkm_data,
    run_persona_advisor,
    simulate_ward_capacity,
)


def main() -> None:
    rows = load_kkm_data()
    lag = compute_dengue_lag_correlation(rows=rows)
    crisis = simulate_ward_capacity(dengue_surge_pct=80.0, rainfall_anomaly_pct=45.0, rows=rows)
    relief = simulate_ward_capacity(
        dengue_surge_pct=80.0,
        rainfall_anomaly_pct=45.0,
        private_decant_pct=20.0,
        surge_icu_beds_pct=20.0,
        kk_diversion_pct=30.0,
        rows=rows,
    )

    print("=== MedPulse MY: Malaysia KKM Hospital ICU, Dengue Lag & Multi-Persona LLM ===")
    print(f"Hospital-Month Rows   : {len(rows)} (6 state hospitals x 12 months)")
    print(f"Rainfall->Dengue Lag  : Lag-0 r={lag['lag_0_r']} | Lag-+1m r={lag['lag_1m_r']} | Lag-+2m r={lag['lag_2m_r']}")
    print(f"Outbreak Crisis State : {crisis['alert_level']} | Avg ICU {crisis['avg_icu_pct']}% | Avg ED Wait {crisis['avg_wait_min']} min")
    print(
        f"After Integrated Plan : {relief['alert_level']} | Avg ICU {relief['avg_icu_pct']}% | "
        f"Avg ED Wait {relief['avg_wait_min']} min | Decant Cost RM {relief['private_decant_cost_rm_m']}M/mo"
    )
    print("\n--- Multi-Persona Advisory Sample (YB Menteri Kesihatan) ---")
    adv = run_persona_advisor("minister", "Cadangkan solusi krisis ICU & denggi", {"dengue_surge_pct": 80, "rainfall_anomaly_pct": 45}, rows)
    print(adv["answer"])


if __name__ == "__main__":
    main()
