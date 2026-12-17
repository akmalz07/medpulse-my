"""Deterministic generator for 6 Malaysian KKM state hospitals x 12 months (72 rows).

Encodes realistic Malaysian monsoon rainfall profiles and an epidemiologically grounded
1-month (~3-4 week) time-lag relationship between rainfall spikes, urban temperature,
Aedes breeding cycles, dengue admissions, ICU occupancy, and ED Yellow-Zone wait times.
"""

from __future__ import annotations

import csv
from pathlib import Path
import random

OUT_CSV = Path(__file__).resolve().parent.parent / "data" / "malaysia_kkm_hospitals.csv"

MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

# (hospital, state, icu_total, base_icu_occ_pct, base_er_daily, base_dengue, docs_per_100, rain_profile_12m)
HOSPITALS = [
    (
        "Hospital Kuala Lumpur (HKL)", "W.P. Kuala Lumpur", 78, 84.0, 485, 420, 14.2,
        [240, 165, 225, 295, 215, 130, 125, 155, 210, 310, 345, 285],
    ),
    (
        "Hospital Shah Alam (HSAS)", "Selangor", 36, 88.5, 410, 560, 11.4,
        [255, 170, 235, 315, 230, 135, 120, 160, 225, 330, 365, 295],
    ),
    (
        "Hospital Sultanah Aminah (HSA JB)", "Johor", 54, 83.0, 430, 390, 12.1,
        [275, 175, 215, 265, 210, 155, 145, 165, 195, 280, 350, 340],
    ),
    (
        "Hospital Pulau Pinang (HPP)", "Pulau Pinang", 46, 80.5, 340, 285, 13.5,
        [140, 115, 175, 240, 225, 160, 170, 220, 310, 355, 260, 165],
    ),
    (
        "Hospital Queen Elizabeth (HQE)", "Sabah", 42, 79.0, 315, 245, 10.6,
        [210, 130, 145, 175, 235, 275, 240, 225, 265, 315, 325, 265],
    ),
    (
        "Hospital Umum Sarawak (HUS)", "Sarawak", 44, 77.5, 305, 210, 11.2,
        [385, 295, 250, 220, 205, 175, 165, 190, 230, 275, 325, 395],
    ),
]


def generate_kkm_dataset(out_path: Path = OUT_CSV, seed: int = 2026) -> list[dict]:
    rng = random.Random(seed)
    rows: list[dict] = []

    for hosp, state, icu_tot, base_icu, base_er, base_den, docs, rain_12 in HOSPITALS:
        # Base urban temperatures (slightly warmer in inter-monsoon / Klang Valley)
        base_temp = 28.9 if state in ("Selangor", "W.P. Kuala Lumpur") else 28.2
        temps = [
            round(base_temp + (0.65 if m in (3, 4, 5, 6, 7) else -0.35) + rng.uniform(-0.25, 0.25), 1)
            for m in range(12)
        ]

        for m_idx in range(12):
            rain = float(rain_12[m_idx])
            prev_rain = float(rain_12[(m_idx - 1) % 12])  # 1-month (~3-4 week) Aedes larval lag!
            prev2_rain = float(rain_12[(m_idx - 2) % 12])
            temp = temps[m_idx]

            # Dengue outbreak strongly driven by 1-month lagged rainfall + warm temperature
            rain_lag_factor = (prev_rain / 220.0) * 0.78 + (prev2_rain / 220.0) * 0.14 + (rain / 220.0) * 0.08
            temp_boost = 1.0 + max(0.0, (temp - 28.0) * 0.14)
            dengue = int(round(base_den * (0.45 + 0.72 * rain_lag_factor) * temp_boost + rng.uniform(-18, 18)))
            dengue = max(65, dengue)

            # ICU & ward occupancy rise with dengue surge
            dengue_pressure = (dengue - base_den) / max(1.0, base_den)
            icu_pct = round(min(98.5, max(66.0, base_icu + dengue_pressure * 16.5 + rng.uniform(-1.2, 1.2))), 1)
            icu_occ = min(icu_tot, max(1, int(round(icu_tot * icu_pct / 100.0))))
            icu_pct = round((icu_occ / icu_tot) * 100.0, 1)

            bor_pct = round(min(106.0, max(72.0, icu_pct + 3.5 + rng.uniform(-1.5, 2.0))), 1)
            er_arr = int(round(base_er * (1.0 + max(-0.1, dengue_pressure * 0.34)) + rng.uniform(-10, 12)))

            # Non-linear queueing blow-up in ED Yellow-Zone wait time when ICU/BOR crosses 85%
            congestion_over = max(0.0, icu_pct - 78.0)
            wait_yellow = int(round(48 + congestion_over * 5.8 + (congestion_over ** 1.35) * 1.15 + rng.uniform(-4, 4)))
            wait_green = int(round(wait_yellow * 1.48 + 25))

            rows.append(
                {
                    "hospital": hosp,
                    "state": state,
                    "month": m_idx + 1,
                    "month_name": MONTH_NAMES[m_idx],
                    "rainfall_mm": rain,
                    "avg_temp_c": temp,
                    "dengue_cases": dengue,
                    "icu_beds_total": icu_tot,
                    "icu_beds_occupied": icu_occ,
                    "icu_occupancy_pct": icu_pct,
                    "bed_occupancy_rate_pct": bor_pct,
                    "er_daily_arrivals": er_arr,
                    "er_wait_yellow_min": wait_yellow,
                    "er_wait_green_min": wait_green,
                    "doctors_per_100_beds": docs,
                }
            )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    return rows


if __name__ == "__main__":
    data = generate_kkm_dataset()
    print(f"Generated {len(data)} KKM hospital-month rows -> {OUT_CSV}")
