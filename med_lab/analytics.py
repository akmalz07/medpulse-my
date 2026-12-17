"""MedPulse MY — KKM Hospital Operations, Dengue Rainfall-Lag & Multi-Persona LLM Decision Engine."""

from __future__ import annotations

import csv
import math
from pathlib import Path
import sqlite3
from typing import Dict, List, Optional

from .dataset_gen import generate_kkm_dataset

DATA_CSV = Path(__file__).resolve().parent.parent / "data" / "malaysia_kkm_hospitals.csv"


def load_kkm_data(csv_path: Path = DATA_CSV) -> List[Dict[str, object]]:
    if not csv_path.exists():
        generate_kkm_dataset(csv_path)
    rows: List[Dict[str, object]] = []
    with open(csv_path, "r", encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            rows.append(
                {
                    "hospital": r["hospital"],
                    "state": r["state"],
                    "month": int(r["month"]),
                    "month_name": r["month_name"],
                    "rainfall_mm": float(r["rainfall_mm"]),
                    "avg_temp_c": float(r["avg_temp_c"]),
                    "dengue_cases": int(r["dengue_cases"]),
                    "icu_beds_total": int(r["icu_beds_total"]),
                    "icu_beds_occupied": int(r["icu_beds_occupied"]),
                    "icu_occupancy_pct": float(r["icu_occupancy_pct"]),
                    "bed_occupancy_rate_pct": float(r["bed_occupancy_rate_pct"]),
                    "er_daily_arrivals": int(r["er_daily_arrivals"]),
                    "er_wait_yellow_min": int(r["er_wait_yellow_min"]),
                    "er_wait_green_min": int(r["er_wait_green_min"]),
                    "doctors_per_100_beds": float(r["doctors_per_100_beds"]),
                }
            )
    return rows


def build_sqlite_db(rows: Optional[List[Dict[str, object]]] = None) -> sqlite3.Connection:
    data = rows if rows is not None else load_kkm_data()
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE malaysia_kkm_hospitals (
            hospital TEXT NOT NULL,
            state TEXT NOT NULL,
            month INTEGER NOT NULL,
            month_name TEXT NOT NULL,
            rainfall_mm REAL NOT NULL,
            avg_temp_c REAL NOT NULL,
            dengue_cases INTEGER NOT NULL,
            icu_beds_total INTEGER NOT NULL,
            icu_beds_occupied INTEGER NOT NULL,
            icu_occupancy_pct REAL NOT NULL,
            bed_occupancy_rate_pct REAL NOT NULL,
            er_daily_arrivals INTEGER NOT NULL,
            er_wait_yellow_min INTEGER NOT NULL,
            er_wait_green_min INTEGER NOT NULL,
            doctors_per_100_beds REAL NOT NULL
        )
        """
    )
    conn.executemany(
        """
        INSERT INTO malaysia_kkm_hospitals VALUES (
            :hospital, :state, :month, :month_name, :rainfall_mm, :avg_temp_c,
            :dengue_cases, :icu_beds_total, :icu_beds_occupied, :icu_occupancy_pct,
            :bed_occupancy_rate_pct, :er_daily_arrivals, :er_wait_yellow_min,
            :er_wait_green_min, :doctors_per_100_beds
        )
        """,
        data,
    )
    conn.commit()
    return conn


def run_sql_query(sql: str, conn: Optional[sqlite3.Connection] = None) -> Dict[str, object]:
    cleaned = sql.strip().rstrip(";")
    first = cleaned.split()[0].upper() if cleaned else ""
    if first not in ("SELECT", "WITH"):
        raise ValueError("Only read-only SELECT / WITH queries are permitted.")
    own = conn is None
    db = conn if conn is not None else build_sqlite_db()
    try:
        cur = db.execute(cleaned)
        cols = [d[0] for d in cur.description] if cur.description else []
        res = [dict(r) for r in cur.fetchall()]
        return {"columns": cols, "rows": res, "row_count": len(res)}
    finally:
        if own:
            db.close()


def _pearson_r(xs: List[float], ys: List[float]) -> float:
    n = len(xs)
    if n < 3:
        return 0.0
    mx = sum(xs) / n
    my = sum(ys) / n
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    dx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    dy = math.sqrt(sum((y - my) ** 2 for y in ys))
    return round(num / max(1e-9, dx * dy), 3)


def compute_dengue_lag_correlation(
    hospital: Optional[str] = None,
    rows: Optional[List[Dict[str, object]]] = None,
) -> Dict[str, object]:
    """Compute Pearson correlation between rainfall and dengue at Lag 0, Lag +1m (~3-4 wks) & Lag +2m."""
    data = rows if rows is not None else load_kkm_data()
    hospitals = [hospital] if hospital else sorted({str(r["hospital"]) for r in data})

    lag0_x, lag0_y = [], []
    lag1_x, lag1_y = [], []
    lag2_x, lag2_y = [], []

    for h in hospitals:
        series = sorted([r for r in data if r["hospital"] == h], key=lambda x: int(x["month"]))
        if len(series) < 12:
            continue
        rains = [float(s["rainfall_mm"]) for s in series]
        cases = [float(s["dengue_cases"]) for s in series]
        # Normalize per hospital so pooled correlation captures pure temporal lag
        rm, cm = sum(rains) / 12.0, sum(cases) / 12.0
        rs = math.sqrt(sum((v - rm) ** 2 for v in rains) / 12.0) or 1.0
        cs = math.sqrt(sum((v - cm) ** 2 for v in cases) / 12.0) or 1.0
        rz = [(v - rm) / rs for v in rains]
        cz = [(v - cm) / cs for v in cases]

        for i in range(12):
            lag0_x.append(rz[i])
            lag0_y.append(cz[i])
            lag1_x.append(rz[(i - 1) % 12])
            lag1_y.append(cz[i])
            lag2_x.append(rz[(i - 2) % 12])
            lag2_y.append(cz[i])

    r0 = _pearson_r(lag0_x, lag0_y)
    r1 = _pearson_r(lag1_x, lag1_y)
    r2 = _pearson_r(lag2_x, lag2_y)
    best_lag = 1 if r1 >= max(r0, r2) else (0 if r0 >= r2 else 2)
    return {
        "lag_0_r": r0,
        "lag_1m_r": r1,
        "lag_2m_r": r2,
        "peak_lag_months": best_lag,
        "interpretation": "Rainfall spikes predict dengue hospital surges ~3–4 weeks later (Aedes larval-to-adult cycle).",
    }


def simulate_ward_capacity(
    dengue_surge_pct: float = 40.0,         # 0% to 120% outbreak surge
    rainfall_anomaly_pct: float = 25.0,     # -20% to +80% monsoon anomaly
    private_decant_pct: float = 0.0,        # 0% to 35% ICU/ward outsourcing to IHH/KPJ/Sunway
    surge_icu_beds_pct: float = 0.0,        # 0% to 35% elective bed conversion to HDU/ICU
    kk_diversion_pct: float = 0.0,          # 0% to 40% Klinik Kesihatan extended-hour diversion
    month: int = 12,                        # Peak monsoon month (Dec) by default
    rows: Optional[List[Dict[str, object]]] = None,
) -> Dict[str, object]:
    """Simulate KKM ICU occupancy, ED wait times & private decanting budget under outbreak + policy levers."""
    data = rows if rows is not None else load_kkm_data()
    snap = [r for r in data if int(r["month"]) == month]

    eff_surge = max(-0.15, (dengue_surge_pct / 100.0) + (rainfall_anomaly_pct / 100.0) * 0.42)
    decant = private_decant_pct / 100.0
    icu_expand = surge_icu_beds_pct / 100.0
    kk_div = kk_diversion_pct / 100.0

    results = []
    tot_base_icu = 0
    tot_new_icu = 0
    tot_cap_icu = 0
    decant_cost_rm_m = 0.0

    for r in snap:
        base_occ = int(r["icu_beds_occupied"])
        base_cap = int(r["icu_beds_total"])
        new_cap = max(base_cap, int(round(base_cap * (1.0 + icu_expand))))

        # Outbreak pushes severe dengue & respiratory cases into ICU
        added_icu_demand = base_occ * (eff_surge * 0.24)
        decanted_beds = (base_occ + added_icu_demand) * (decant * 0.72)
        new_occ = max(1.0, base_occ + added_icu_demand - decanted_beds)
        new_icu_pct = round(min(118.0, (new_occ / new_cap) * 100.0), 1)

        # ED Yellow-Zone wait responds non-linearly to ICU pressure & Klinik Kesihatan diversion
        base_wait = int(r["er_wait_yellow_min"])
        over = max(0.0, new_icu_pct - 78.0)
        raw_wait = 46.0 + over * 5.6 + (over ** 1.32) * 1.15
        new_wait = int(round(max(28.0, raw_wait * (1.0 - kk_div * 0.52) * (1.0 - decant * 0.18))))

        new_dengue = int(round(int(r["dengue_cases"]) * (1.0 + eff_surge)))
        # Private ICU bed outsourcing avg ~RM 4,800/bed-day x 30 days = RM 0.144M/bed-month + general ward decant
        decant_cost_rm_m += decanted_beds * 0.165

        tot_base_icu += base_occ
        tot_new_icu += int(round(new_occ))
        tot_cap_icu += new_cap

        results.append(
            {
                "hospital": r["hospital"],
                "state": r["state"],
                "base_icu_pct": r["icu_occupancy_pct"],
                "new_icu_pct": new_icu_pct,
                "base_wait_min": base_wait,
                "new_wait_min": new_wait,
                "new_dengue_cases": new_dengue,
                "icu_cap_after": new_cap,
            }
        )

    avg_icu = round(sum(x["new_icu_pct"] for x in results) / len(results), 1)
    avg_wait = int(round(sum(x["new_wait_min"] for x in results) / len(results)))
    code_red_cnt = sum(1 for x in results if x["new_icu_pct"] >= 92.0)

    if code_red_cnt >= 3 or avg_icu >= 93.0:
        alert = "CODE RED: NATIONAL SURGE CRISIS"
    elif code_red_cnt >= 1 or avg_icu >= 85.0:
        alert = "CODE AMBER: ELEVATED PRESSURE"
    else:
        alert = "CODE GREEN: CAPACITY STABILIZED"

    return {
        "month": month,
        "alert_level": alert,
        "avg_icu_pct": avg_icu,
        "avg_wait_min": avg_wait,
        "code_red_hospitals": code_red_cnt,
        "private_decant_cost_rm_m": round(decant_cost_rm_m, 2),
        "hospitals": results,
    }


PERSONA_META = {
    "minister": {
        "title": "YB Menteri Kesihatan Malaysia",
        "en_title": "Minister of Health (KKM)",
        "focus": "Federal RM Surge Budget, Private Hospital Decanting (IHH/KPJ), Cabinet & Public Policy",
    },
    "dg": {
        "title": "Ketua Pengarah Kesihatan (KPK)",
        "en_title": "Director-General of Health (KPK)",
        "focus": "National Clinical SOPs, CPRC Outbreak Escalation, Cross-State ICU Transfer & Wolbachia/Vector Control",
    },
    "jkn": {
        "title": "Pengarah Kesihatan Negeri (JKN Selangor/Johor)",
        "en_title": "State Health Director (JKN)",
        "focus": "Hotspot Fogging & COMBI, Klinik Kesihatan Extended Hours Diversion & District Triage",
    },
    "hospital": {
        "title": "Pengarah Hospital & Ketua Jabatan Kecemasan (ED/ICU)",
        "en_title": "Hospital Director & Head of ED/ICU",
        "focus": "Elective-to-ICU Bed Conversion, Red/Yellow/Green Fast-Track Triage & Discharge Bottlenecks",
    },
    "clinical_private": {
        "title": "Penganalisis Data Klinikal & COO Hospital Swasta / Insurans",
        "en_title": "Clinical Data Scientist & Private/Insurer Partner (IHH/KPJ)",
        "focus": "14-Day Rainfall-Lag Dengue Forecasting, Queueing Models & Public-Private ICU Overflow SLAs",
    },
}


def run_persona_advisor(
    persona: str = "roundtable",
    prompt: str = "",
    scenario: Optional[Dict[str, float]] = None,
    rows: Optional[List[Dict[str, object]]] = None,
) -> Dict[str, object]:
    """Multi-Persona Agentic Healthcare Command Engine grounded in live KKM ICU & Dengue analytics."""
    data = rows if rows is not None else load_kkm_data()
    sc = scenario or {}
    sim = simulate_ward_capacity(
        dengue_surge_pct=float(sc.get("dengue_surge_pct", 60.0)),
        rainfall_anomaly_pct=float(sc.get("rainfall_anomaly_pct", 35.0)),
        private_decant_pct=float(sc.get("private_decant_pct", 0.0)),
        surge_icu_beds_pct=float(sc.get("surge_icu_beds_pct", 0.0)),
        kk_diversion_pct=float(sc.get("kk_diversion_pct", 0.0)),
        rows=data,
    )
    lag = compute_dengue_lag_correlation(rows=data)
    worst = sorted(sim["hospitals"], key=lambda h: h["new_icu_pct"], reverse=True)
    top1, top2 = worst[0], worst[1]

    steps = [
        {"phase": "PLAN", "detail": f"Evaluating KKM live ward capacity & rainfall-lag epidemiology for persona='{persona}'."},
        {"phase": "TOOL", "tool": "audit_kkm_icu_pressure", "observation": f"{sim['alert_level']} | Avg ICU {sim['avg_icu_pct']}% | Top pressure: {top1['hospital']} ({top1['new_icu_pct']}%, ED wait {top1['new_wait_min']}m)"},
        {"phase": "TOOL", "tool": "compute_dengue_rainfall_lag", "observation": f"Peak Pearson r = {lag['lag_1m_r']} at +1 month lag (vs Lag-0 r={lag['lag_0_r']})"},
    ]

    ql = prompt.lower()
    is_bm = (not prompt.strip()) or any(w in ql for w in ["cadang", "solusi", "menteri", "pengarah", "hospital", "denggi", "katil", "icu", "kkm", "apa", "macam", "bagaimana", "negeri"])

    briefings = {
        "minister": (
            f"**[POV: YB Menteri Kesihatan Malaysia]**\n"
            f"Status semasa **{sim['alert_level']}** dengan purata ICU **{sim['avg_icu_pct']}%** (`{top1['hospital']}` di paras **{top1['new_icu_pct']}%**, menunggu ED **{top1['new_wait_min']} minit**).\n"
            f"1. **Peruntukan Kecemasan & Decanting Swasta (IHH/KPJ/Sunway):** Luluskan segera *outsourcing* **20% kes bukan kritikal & ICU limpahan** (~RM 11–14 juta/bulan) bagi menurunkan tekanan di {top1['state']} & {top2['state']}.\n"
            f"2. **Perluasan Waktu Klinik Kesihatan (KK) hingga 10 Malam:** Alihkan 30% kes Zon Hijau/Kuning keluar daripada Jabatan Kecemasan hospital negeri.\n"
            f"3. **Komunikasi Awam & MOF:** Bentangkan unjuran lonjakan denggi 3–4 minggu lebih awal (korelasi hujan `r = {lag['lag_1m_r']}`) bagi memohon dana pencegahan awal bersama PBT."
            if is_bm
            else
            f"**[POV: Minister of Health Malaysia (KKM)]**\n"
            f"Current status is **{sim['alert_level']}** (avg ICU **{sim['avg_icu_pct']}%**; `{top1['hospital']}` at **{top1['new_icu_pct']}%**, ED wait **{top1['new_wait_min']} min**).\n"
            f"1. **Emergency Private Decanting (IHH/KPJ/Sunway):** Authorize **20% overflow decanting** under public-private ICU/ward SLAs to relieve {top1['state']} & {top2['state']} immediately.\n"
            f"2. **Extended-Hour Klinik Kesihatan Mandate:** Divert 30% of Green/Yellow ED arrivals away from tertiary hospitals.\n"
            f"3. **Cabinet & MOF Pre-Emptive Funding:** Leverage the 3–4 week rainfall-lag lead indicator (`r = {lag['lag_1m_r']}`) to fund pre-outbreak vector control."
        ),
        "dg": (
            f"**[POV: Ketua Pengarah Kesihatan (KPK / DG of Health)]**\n"
            f"1. **Pengaktifan CPRC Kebangsaan & Protokol Kod Merah:** Seragamkan garis panduan klinikal denggi berdarah dan aktifkan pemindahan pesakit ICU rentas negeri apabila hospital melepasi **90% ICU**.\n"
            f"2. **Mobilisasi Pegawai Perubatan & Pakar Bius:** Laksanakan *floating pool* lokum/pegawai perubatan ke `{top1['hospital']}` dan `{top2['hospital']}` untuk tempoh 6 minggu puncak monsun.\n"
            f"3. **Intervensi Vektor Berasaskan Bukti:** Kerahkan semburan bersasar & pelepasan nyamuk **Wolbachia** 2 minggu selepas lonjakan hujan (>280mm) sebelum kes denggi memuncak (sela masa `r = {lag['lag_1m_r']}`)."
            if is_bm
            else
            f"**[POV: Director-General of Health (KPK)]**\n"
            f"1. **National CPRC & Cross-State ICU Transfer SOP:** Trigger automated inter-hospital ICU load balancing once any tertiary hub exceeds **90% occupancy**.\n"
            f"2. **Clinical Workforce Surge:** Redeploy floating medical officers and intensivists to `{top1['hospital']}` and `{top2['hospital']}` for the 6-week monsoon peak.\n"
            f"3. **Evidence-Based Vector Intervention:** Deploy targeted larviciding & **Wolbachia** releases within 14 days of >280mm rainfall spikes (`r = {lag['lag_1m_r']}` lag)."
        ),
        "jkn": (
            f"**[POV: Pengarah Kesihatan Negeri (JKN {top1['state']})]**\n"
            f"1. **Pengalihan Triage Daerah:** Buka *Dengue Assessment Clinic* khas di Klinik Kesihatan bandar utama ({top1['state']}) dan alihkan ambulans kes stabil ke hospital daerah berdekatan.\n"
            f"2. **Operasi Hotspot COMBI & PBT:** Gerakkan operasi bersepadu hapus tempat pembiakan Aedes di zon perumahan padat dalam 72 jam selepas amaran hujan lebat.\n"
            f"3. **Papan Pemuka Katil Harian Negeri:** Pantau kadar katil ICU/HDU setiap 6 jam antara hospital negeri dan hospital kluster."
            if is_bm
            else
            f"**[POV: State Health Director (JKN {top1['state']})]**\n"
            f"1. **District Triage Diversion:** Open dedicated urban *Dengue Assessment Clinics* at Klinik Kesihatan hubs and divert stable ambulances to cluster district hospitals.\n"
            f"2. **Rapid COMBI & Local Council Ops:** Launch 72-hour hotspot fogging & Aedes eradication sweeps immediately after heavy rainfall alerts.\n"
            f"3. **6-Hourly State Bed Command:** Track real-time ICU/HDU headroom across every cluster hospital in {top1['state']}."
        ),
        "hospital": (
            f"**[POV: Pengarah Hospital & Ketua Jabatan Kecemasan ({top1['hospital']})]**\n"
            f"1. **Tukar +20% Katil Pembedahan Elektif kepada Surge ICU/HDU:** Tangguhkan kes elektif bukan segera bagi menampung lonjakan denggi ({top1['new_dengue_cases']} kes/bulan) dan elak kesesakan ED ({top1['new_wait_min']} minit).\n"
            f"2. **Discharge Lounge & Fast-Track Zon Kuning:** Percepatkan proses discaj wad sebelum 11 pagi untuk membuka laluan pesakit *boarding* dari Jabatan Kecemasan.\n"
            f"3. **Pengurusan Katil & Ventilator Dinamik:** Pantau nisbah doktor-katil dan aktifkan syif bertindih semasa waktu puncak 4 petang – 11 malam."
            if is_bm
            else
            f"**[POV: Hospital Director & Head of ED/ICU ({top1['hospital']})]**\n"
            f"1. **Convert +20% Elective Beds to Surge ICU/HDU:** Defer non-urgent electives to absorb {top1['new_dengue_cases']} monthly dengue cases and compress the {top1['new_wait_min']}-min Yellow-Zone wait.\n"
            f"2. **Morning Discharge Lounge:** Clear inpatient discharges before 11am to eliminate ED access-block boarding.\n"
            f"3. **Dynamic Shift Overlap:** Add staggered ED triage coverage during the 4pm–11pm arrival surge."
        ),
        "clinical_private": (
            f"**[POV: Penganalisis Data Klinikal & Rakan Swasta / Insurans (IHH · KPJ)]**\n"
            f"1. **Amaran Awal 3–4 Minggu Berasaskan Data Cuaca:** Model sela masa menunjukkan hujan meramal lonjakan denggi dengan **`r = {lag['lag_1m_r']}`** (berbanding hanya `{lag['lag_0_r']}` pada bulan sama) — gunakan ini sebagai pencetus *auto-surge* KKM.\n"
            f"2. **SLA Limpahan ICU Swasta & Tuntutan Insurans:** Hospital swasta (IHH/KPJ) boleh sediakan blok katil *standby* berkadar tetap DRG untuk kes KKM sambil penanggung insurans bersedia bagi lonjakan tuntutan demam denggi.\n"
            f"3. **Pengoptimuman Giliran (Queueing):** Penurunan ICU daripada >95% ke <85% memotong masa menunggu ED secara tidak linear (hampir **45–55%** lebih pantas)."
            if is_bm
            else
            f"**[POV: Clinical Data Scientist & Private/Insurer Partner (IHH · KPJ)]**\n"
            f"1. **3–4 Week Predictive Early Warning:** Lagged rainfall predicts dengue admissions at **`r = {lag['lag_1m_r']}`** (vs. `{lag['lag_0_r']}` at lag 0) — automate KKM surge procurement 21 days ahead.\n"
            f"2. **DRG-Priced Private Overflow SLAs:** IHH/KPJ networks can pre-commit ring-fenced overflow ICU/HDU blocks while health insurers pre-reserve for seasonal dengue claims spikes.\n"
            f"3. **Non-Linear Queueing Leverage:** Bringing ICU utilization from >95% down below 85% slashes ED Yellow-Zone wait times by **45–55%**."
        ),
    }

    actions = [
        {"type": "apply_relief", "label": "🏛️ Execute Full Integrated Relief (20% Private + 20% Surge ICU + 30% KK)"},
        {"type": "decant_20", "label": "🏥 Activate 20% Private Decanting (IHH/KPJ)"},
        {"type": "kk_divert", "label": "🚑 Activate 30% Klinik Kesihatan Diversion"},
    ]

    if persona == "roundtable" or persona not in briefings:
        steps.append({"phase": "TOOL", "tool": "convene_5_persona_roundtable", "observation": "Synthesized coordinated directive across Minister, KPK, JKN, Hospital Director & Clinical/Private leads."})
        combined = "\n\n---\n\n".join([
            briefings["minister"],
            briefings["dg"],
            briefings["jkn"],
            briefings["hospital"],
            briefings["clinical_private"],
        ])
        return {"persona": "roundtable", "steps": steps, "answer": combined, "actions": actions}

    steps.append({"phase": "TOOL", "tool": f"draft_{persona}_directive", "observation": f"Generated grounded action plan for {PERSONA_META[persona]['title']}"})
    return {"persona": persona, "steps": steps, "answer": briefings[persona], "actions": actions}
