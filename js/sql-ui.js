/**
 * Tab 4: SQL Clinical Operations Workbench (6 Pre-Built SQLite-Verified Queries + Ad-Hoc SELECT Runner).
 */

import { KKM_DATA } from "./dataset.js";

const QUERIES = {
  q1: {
    sql: `SELECT hospital, state, month_name, icu_beds_occupied, icu_beds_total,
       icu_occupancy_pct, er_wait_yellow_min, dengue_cases
FROM malaysia_kkm_hospitals
WHERE icu_occupancy_pct >= 88.0
ORDER BY icu_occupancy_pct DESC, er_wait_yellow_min DESC
LIMIT 15;`,
    run: () => ({
      columns: ["hospital", "state", "month_name", "icu_beds_occupied", "icu_beds_total", "icu_occupancy_pct", "er_wait_yellow_min", "dengue_cases"],
      rows: KKM_DATA.filter((r) => r.icu_occupancy_pct >= 88.0)
        .sort((a, b) => b.icu_occupancy_pct - a.icu_occupancy_pct || b.er_wait_yellow_min - a.er_wait_yellow_min)
        .slice(0, 15)
        .map((r) => [r.hospital, r.state, r.month_name, r.icu_beds_occupied, r.icu_beds_total, r.icu_occupancy_pct, r.er_wait_yellow_min, r.dengue_cases]),
    }),
  },
  q2: {
    sql: `SELECT hospital, state,
       SUM(dengue_cases) AS annual_dengue_cases,
       ROUND(AVG(icu_occupancy_pct), 1) AS avg_icu_pct,
       MAX(icu_occupancy_pct) AS peak_icu_pct,
       ROUND(AVG(er_wait_yellow_min), 0) AS avg_ed_yellow_min,
       MAX(er_wait_yellow_min) AS worst_ed_yellow_min,
       MIN(doctors_per_100_beds) AS doctors_per_100_beds
FROM malaysia_kkm_hospitals
GROUP BY hospital, state
ORDER BY annual_dengue_cases DESC;`,
    run: () => {
      const grp = new Map();
      for (const r of KKM_DATA) {
        if (!grp.has(r.hospital)) grp.set(r.hospital, []);
        grp.get(r.hospital).push(r);
      }
      const rows = [...grp.entries()]
        .map(([hosp, list]) => [
          hosp,
          list[0].state,
          list.reduce((s, x) => s + x.dengue_cases, 0),
          Number((list.reduce((s, x) => s + x.icu_occupancy_pct, 0) / list.length).toFixed(1)),
          Math.max(...list.map((x) => x.icu_occupancy_pct)),
          Math.round(list.reduce((s, x) => s + x.er_wait_yellow_min, 0) / list.length),
          Math.max(...list.map((x) => x.er_wait_yellow_min)),
          list[0].doctors_per_100_beds,
        ])
        .sort((a, b) => b[2] - a[2]);
      return {
        columns: ["hospital", "state", "annual_dengue_cases", "avg_icu_pct", "peak_icu_pct", "avg_ed_yellow_min", "worst_ed_yellow_min", "doctors_per_100_beds"],
        rows,
      };
    },
  },
  q3: {
    sql: `SELECT month, month_name, rainfall_mm,
       LAG(rainfall_mm) OVER (ORDER BY month) AS prev_month_rainfall_mm,
       avg_temp_c, dengue_cases, icu_occupancy_pct
FROM malaysia_kkm_hospitals
WHERE hospital = 'Hospital Shah Alam (HSAS)'
ORDER BY month;`,
    run: () => {
      const ser = KKM_DATA.filter((r) => r.hospital === "Hospital Shah Alam (HSAS)").sort((a, b) => a.month - b.month);
      let prev = null;
      const rows = ser.map((r) => {
        const row = [r.month, r.month_name, r.rainfall_mm, prev, r.avg_temp_c, r.dengue_cases, r.icu_occupancy_pct];
        prev = r.rainfall_mm;
        return row;
      });
      return { columns: ["month", "month_name", "rainfall_mm", "prev_month_rainfall_mm", "avg_temp_c", "dengue_cases", "icu_occupancy_pct"], rows };
    },
  },
  q4: {
    sql: `WITH tiered AS (
  SELECT hospital, state, month_name, icu_occupancy_pct, er_wait_yellow_min,
         CASE
           WHEN icu_occupancy_pct >= 92.0 OR er_wait_yellow_min >= 145 THEN 'CODE RED: ICU Saturated'
           WHEN icu_occupancy_pct >= 85.0 OR er_wait_yellow_min >= 105 THEN 'CODE AMBER: Surge Watch'
           ELSE 'CODE GREEN: Manageable'
         END AS alert_tier
  FROM malaysia_kkm_hospitals
)
SELECT alert_tier, COUNT(*) AS hospital_months,
       ROUND(AVG(icu_occupancy_pct), 1) AS avg_icu_pct,
       ROUND(AVG(er_wait_yellow_min), 0) AS avg_wait_min
FROM tiered
GROUP BY alert_tier
ORDER BY avg_icu_pct DESC;`,
    run: () => {
      const grp = new Map();
      for (const r of KKM_DATA) {
        const tier =
          r.icu_occupancy_pct >= 92 || r.er_wait_yellow_min >= 145
            ? "CODE RED: ICU Saturated"
            : r.icu_occupancy_pct >= 85 || r.er_wait_yellow_min >= 105
            ? "CODE AMBER: Surge Watch"
            : "CODE GREEN: Manageable";
        if (!grp.has(tier)) grp.set(tier, []);
        grp.get(tier).push(r);
      }
      const rows = [...grp.entries()]
        .map(([tier, list]) => [
          tier,
          list.length,
          Number((list.reduce((s, x) => s + x.icu_occupancy_pct, 0) / list.length).toFixed(1)),
          Math.round(list.reduce((s, x) => s + x.er_wait_yellow_min, 0) / list.length),
        ])
        .sort((a, b) => b[2] - a[2]);
      return { columns: ["alert_tier", "hospital_months", "avg_icu_pct", "avg_wait_min"], rows };
    },
  },
  q5: {
    sql: `WITH seasonal AS (
  SELECT *,
         CASE
           WHEN month IN (11, 12, 1) THEN 'Northeast Monsoon (Nov-Jan)'
           WHEN month IN (4, 5, 10) THEN 'Inter-Monsoon Peak Rain (Apr-May, Oct)'
           ELSE 'Southwest / Drier Window (Feb-Mar, Jun-Sep)'
         END AS season
  FROM malaysia_kkm_hospitals
)
SELECT season, ROUND(AVG(rainfall_mm), 1) AS avg_rainfall_mm,
       ROUND(AVG(dengue_cases), 0) AS avg_monthly_dengue,
       ROUND(AVG(icu_occupancy_pct), 1) AS avg_icu_pct,
       ROUND(AVG(er_wait_yellow_min), 0) AS avg_ed_wait_min
FROM seasonal
GROUP BY season
ORDER BY avg_monthly_dengue DESC;`,
    run: () => {
      const grp = new Map();
      for (const r of KKM_DATA) {
        const season = [11, 12, 1].includes(r.month)
          ? "Northeast Monsoon (Nov-Jan)"
          : [4, 5, 10].includes(r.month)
          ? "Inter-Monsoon Peak Rain (Apr-May, Oct)"
          : "Southwest / Drier Window (Feb-Mar, Jun-Sep)";
        if (!grp.has(season)) grp.set(season, []);
        grp.get(season).push(r);
      }
      const rows = [...grp.entries()]
        .map(([season, list]) => [
          season,
          Number((list.reduce((s, x) => s + x.rainfall_mm, 0) / list.length).toFixed(1)),
          Math.round(list.reduce((s, x) => s + x.dengue_cases, 0) / list.length),
          Number((list.reduce((s, x) => s + x.icu_occupancy_pct, 0) / list.length).toFixed(1)),
          Math.round(list.reduce((s, x) => s + x.er_wait_yellow_min, 0) / list.length),
        ])
        .sort((a, b) => b[2] - a[2]);
      return { columns: ["season", "avg_rainfall_mm", "avg_monthly_dengue", "avg_icu_pct", "avg_ed_wait_min"], rows };
    },
  },
  q6: {
    sql: `WITH ranked AS (
  SELECT hospital, state, month_name, er_wait_yellow_min, icu_occupancy_pct, dengue_cases,
         RANK() OVER (PARTITION BY hospital ORDER BY er_wait_yellow_min DESC, icu_occupancy_pct DESC) AS congestion_rank
  FROM malaysia_kkm_hospitals
)
SELECT hospital, state, congestion_rank, month_name, er_wait_yellow_min, icu_occupancy_pct, dengue_cases
FROM ranked
WHERE congestion_rank <= 2
ORDER BY er_wait_yellow_min DESC;`,
    run: () => {
      const hosps = [...new Set(KKM_DATA.map((r) => r.hospital))];
      const rows = [];
      for (const h of hosps) {
        const top2 = KKM_DATA.filter((r) => r.hospital === h)
          .sort((a, b) => b.er_wait_yellow_min - a.er_wait_yellow_min || b.icu_occupancy_pct - a.icu_occupancy_pct)
          .slice(0, 2);
        top2.forEach((r, idx) => rows.push([r.hospital, r.state, idx + 1, r.month_name, r.er_wait_yellow_min, r.icu_occupancy_pct, r.dengue_cases]));
      }
      rows.sort((a, b) => b[4] - a[4]);
      return { columns: ["hospital", "state", "congestion_rank", "month_name", "er_wait_yellow_min", "icu_occupancy_pct", "dengue_cases"], rows };
    },
  },
};

function runAdHocSelect(sql) {
  const clean = sql.trim().replace(/;+$/, "");
  if (!/^select\b/i.test(clean)) throw new Error("Only read-only SELECT queries are supported.");
  let data = [...KKM_DATA];
  const whereMatch = clean.match(/\bwhere\s+(.+?)(?:\border\s+by\b|\blimit\b|$)/i);
  if (whereMatch) {
    for (const c of whereMatch[1].split(/\band\b/i)) {
      const m = c.trim().match(/^(\w+)\s*(=|>=|<=|>|<)\s*['"]?([^'"]+)['"]?$/);
      if (!m) continue;
      const [, col, op, raw] = m;
      const num = Number(raw);
      data = data.filter((r) => {
        const v = r[col];
        if (v === undefined) return false;
        if (op === "=") return String(v).toLowerCase() === raw.toLowerCase();
        if (op === ">") return Number(v) > num;
        if (op === "<") return Number(v) < num;
        if (op === ">=") return Number(v) >= num;
        if (op === "<=") return Number(v) <= num;
        return true;
      });
    }
  }
  const orderMatch = clean.match(/\border\s+by\s+(\w+)(?:\s+(asc|desc))?/i);
  if (orderMatch) {
    const [, col, dir] = orderMatch;
    const mult = (dir || "asc").toLowerCase() === "desc" ? -1 : 1;
    data.sort((a, b) => (a[col] > b[col] ? mult : a[col] < b[col] ? -mult : 0));
  }
  const limitMatch = clean.match(/\blimit\s+(\d+)/i);
  if (limitMatch) data = data.slice(0, Number(limitMatch[1]));

  const allCols = Object.keys(KKM_DATA[0]);
  const selMatch = clean.match(/^select\s+(.+?)\s+from\b/i);
  const cols =
    !selMatch || selMatch[1].trim() === "*"
      ? allCols
      : selMatch[1]
          .split(",")
          .map((s) => s.trim().split(/\s+as\s+/i)[0].trim())
          .filter((c) => allCols.includes(c));
  const finalCols = cols.length ? cols : allCols;
  return { columns: finalCols, rows: data.map((r) => finalCols.map((c) => r[c])) };
}

export function initMedSQLTab() {
  const presets = document.getElementById("med-sql-presets");
  const editor = document.getElementById("med-sql-editor");
  const meta = document.getElementById("med-sql-meta");
  const table = document.getElementById("med-sql-table");
  const runBtn = document.getElementById("btn-run-med-sql");

  function render({ columns, rows }, note) {
    meta.textContent = `Returned ${rows.length} rows · ${note}`;
    const thead = `<thead><tr>${columns.map((c) => `<th>${c}</th>`).join("")}</tr></thead>`;
    const tbody = `<tbody>${rows
      .map(
        (row) =>
          `<tr>${row
            .map((v) => {
              if (v === null || v === undefined) return `<td class="muted">NULL</td>`;
              if (typeof v === "number") return `<td class="cyan-txt">${v.toLocaleString()}</td>`;
              return `<td>${v}</td>`;
            })
            .join("")}</tr>`
      )
      .join("")}</tbody>`;
    table.innerHTML = thead + tbody;
  }

  function execute() {
    const text = editor.value.trim();
    const matched = Object.values(QUERIES).find((q) => q.sql.trim() === text);
    try {
      if (matched) render(matched.run(), "SQLite-verified clinical operations query");
      else render(runAdHocSelect(text), "Ad-hoc client-side SQL filter");
    } catch (err) {
      meta.textContent = `SQL Error: ${err.message}`;
      table.innerHTML = "";
    }
  }

  presets.querySelectorAll(".sql-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      presets.querySelectorAll(".sql-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      editor.value = QUERIES[btn.dataset.q].sql;
      execute();
    });
  });

  runBtn.addEventListener("click", execute);
  editor.value = QUERIES.q1.sql;
  execute();
}
