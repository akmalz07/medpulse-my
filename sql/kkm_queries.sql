-- MedPulse MY: Production SQL Healthcare Operations & Dengue Epidemiologic Queries (SQLite / PostgreSQL)
-- Table: malaysia_kkm_hospitals (6 KKM state hospitals x 12 months = 72 rows)

-- Q1: Peak-Congestion Hospital Leaderboard (ICU Saturation & ED Yellow-Zone Wait Times)
SELECT
    hospital,
    state,
    month_name,
    icu_beds_occupied,
    icu_beds_total,
    icu_occupancy_pct,
    er_wait_yellow_min,
    dengue_cases
FROM malaysia_kkm_hospitals
WHERE icu_occupancy_pct >= 88.0
ORDER BY icu_occupancy_pct DESC, er_wait_yellow_min DESC
LIMIT 15;

-- Q2: Annual KKM Hospital Burden & Dengue Case Summary (GROUP BY)
SELECT
    hospital,
    state,
    SUM(dengue_cases) AS annual_dengue_cases,
    ROUND(AVG(icu_occupancy_pct), 1) AS avg_icu_pct,
    MAX(icu_occupancy_pct) AS peak_icu_pct,
    ROUND(AVG(er_wait_yellow_min), 0) AS avg_ed_yellow_min,
    MAX(er_wait_yellow_min) AS worst_ed_yellow_min,
    MIN(doctors_per_100_beds) AS doctors_per_100_beds
FROM malaysia_kkm_hospitals
GROUP BY hospital, state
ORDER BY annual_dengue_cases DESC;

-- Q3: Rainfall -> Dengue 1-Month Time-Lag Alignment for Hospital Shah Alam (LAG Window Function)
SELECT
    month,
    month_name,
    rainfall_mm,
    LAG(rainfall_mm) OVER (ORDER BY month) AS prev_month_rainfall_mm,
    avg_temp_c,
    dengue_cases,
    icu_occupancy_pct
FROM malaysia_kkm_hospitals
WHERE hospital = 'Hospital Shah Alam (HSAS)'
ORDER BY month;

-- Q4: KKM Code Red / Amber Clinical Surge Triage Tiers (CASE WHEN Aggregation)
WITH tiered AS (
    SELECT
        hospital,
        state,
        month_name,
        icu_occupancy_pct,
        er_wait_yellow_min,
        CASE
            WHEN icu_occupancy_pct >= 92.0 OR er_wait_yellow_min >= 145 THEN 'CODE RED: ICU Saturated'
            WHEN icu_occupancy_pct >= 85.0 OR er_wait_yellow_min >= 105 THEN 'CODE AMBER: Surge Watch'
            ELSE 'CODE GREEN: Manageable'
        END AS alert_tier
    FROM malaysia_kkm_hospitals
)
SELECT
    alert_tier,
    COUNT(*) AS hospital_months,
    ROUND(AVG(icu_occupancy_pct), 1) AS avg_icu_pct,
    ROUND(AVG(er_wait_yellow_min), 0) AS avg_wait_min
FROM tiered
GROUP BY alert_tier
ORDER BY avg_icu_pct DESC;

-- Q5: Monsoon vs. Inter-Monsoon Seasonal Burden Comparison (CTE)
WITH seasonal AS (
    SELECT
        *,
        CASE
            WHEN month IN (11, 12, 1) THEN 'Northeast Monsoon (Nov-Jan)'
            WHEN month IN (4, 5, 10) THEN 'Inter-Monsoon Peak Rain (Apr-May, Oct)'
            ELSE 'Southwest / Drier Window (Feb-Mar, Jun-Sep)'
        END AS season
    FROM malaysia_kkm_hospitals
)
SELECT
    season,
    ROUND(AVG(rainfall_mm), 1) AS avg_rainfall_mm,
    ROUND(AVG(dengue_cases), 0) AS avg_monthly_dengue,
    ROUND(AVG(icu_occupancy_pct), 1) AS avg_icu_pct,
    ROUND(AVG(er_wait_yellow_min), 0) AS avg_ed_wait_min
FROM seasonal
GROUP BY season
ORDER BY avg_monthly_dengue DESC;

-- Q6: Top 2 Worst ED Congestion Months per KKM Hospital (RANK Window Function)
WITH ranked AS (
    SELECT
        hospital,
        state,
        month_name,
        er_wait_yellow_min,
        icu_occupancy_pct,
        dengue_cases,
        RANK() OVER (PARTITION BY hospital ORDER BY er_wait_yellow_min DESC, icu_occupancy_pct DESC) AS congestion_rank
    FROM malaysia_kkm_hospitals
)
SELECT hospital, state, congestion_rank, month_name, er_wait_yellow_min, icu_occupancy_pct, dengue_cases
FROM ranked
WHERE congestion_rank <= 2
ORDER BY er_wait_yellow_min DESC;
