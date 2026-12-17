/**
 * Tab 1: KKM Hospital ICU Occupancy, ED Wait Times & 12-Month Rainfall-Dengue Time-Lag Chart.
 */

import { HOSPITALS, KKM_DATA, computeLagCorrelation } from "./dataset.js";

export function initOpsTab() {
  const monthSel = document.getElementById("ops-month");
  const hospSel = document.getElementById("ops-hosp-select");
  const kpiIcu = document.getElementById("kpi-icu-avg");
  const kpiBeds = document.getElementById("kpi-icu-beds");
  const kpiWait = document.getElementById("kpi-ed-wait");
  const kpiWorst = document.getElementById("kpi-ed-worst");
  const kpiDengue = document.getElementById("kpi-dengue-sum");
  const kpiRed = document.getElementById("kpi-red-cnt");
  const kpiLagR = document.getElementById("kpi-lag-r");
  const kpiLagComp = document.getElementById("kpi-lag-comp");
  const lagBadge = document.getElementById("lag-hosp-badge");
  const headerPill = document.getElementById("header-kkm-pill");

  const icuCanvas = document.getElementById("icu-bar-canvas");
  const lagCanvas = document.getElementById("dengue-lag-canvas");
  const tbody = document.getElementById("ops-tbody");

  HOSPITALS.forEach((h, i) => {
    const opt = document.createElement("option");
    opt.value = h;
    opt.textContent = h;
    if (i === 1) opt.selected = true; // Default Hospital Shah Alam (HSAS)
    hospSel.appendChild(opt);
  });

  const pooledLag = computeLagCorrelation();
  kpiLagR.textContent = `r = ${pooledLag.lag1.toFixed(3)}`;
  kpiLagComp.textContent = `vs Lag 0: r = ${pooledLag.lag0.toFixed(3)}`;
  headerPill.textContent = `CPRC Live · Lag +1m r = ${pooledLag.lag1.toFixed(3)}`;

  function drawIcuBars(rows) {
    const ctx = icuCanvas.getContext("2d");
    const w = icuCanvas.width;
    const h = icuCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 166, padR = 64, padT = 32, padB = 26;
    const pw = w - padL - padR;
    const rowH = (h - padT - padB) / rows.length;
    const barH = Math.min(24, rowH * 0.56);

    // Reference lines: 85% amber & 92% red
    [
      [85, "#f59e0b", "85% Warn"],
      [92, "#fb7185", "92% Red"],
    ].forEach(([pct, col, lbl]) => {
      const x = padL + (pct / 105) * pw;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x, padT - 4); ctx.lineTo(x, h - padB); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(lbl, x, 16);
    });

    rows.forEach((r, idx) => {
      const y = padT + idx * rowH + (rowH - barH) / 2;
      const shortName = r.hospital.replace("Hospital ", "H. ");
      ctx.fillStyle = "#d8eef8";
      ctx.font = '600 10.5px "Inter", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(shortName, padL - 10, y + barH / 2 - 5);
      ctx.fillStyle = "#8ea7c5";
      ctx.font = '500 9px "JetBrains Mono", monospace';
      ctx.fillText(`ED ${r.er_wait_yellow_min}m · ${r.state}`, padL - 10, y + barH / 2 + 7);

      const bw = (Math.min(105, r.icu_occupancy_pct) / 105) * pw;
      ctx.fillStyle = r.icu_occupancy_pct >= 92 ? "#fb7185" : r.icu_occupancy_pct >= 85 ? "#f59e0b" : "#34d399";
      ctx.globalAlpha = 0.88;
      ctx.fillRect(padL, y, bw, barH);
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#e3f0ff";
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(`${r.icu_occupancy_pct.toFixed(1)}%`, padL + bw + 6, y + barH / 2);
    });
  }

  function drawLagChart(hospital, activeMonth) {
    const ctx = lagCanvas.getContext("2d");
    const w = lagCanvas.width;
    const h = lagCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const series = KKM_DATA.filter((r) => r.hospital === hospital).sort((a, b) => a.month - b.month);
    const hLag = computeLagCorrelation(hospital);
    lagBadge.textContent = `Lag 0: ${hLag.lag0.toFixed(2)} → Lag +1m: ${hLag.lag1.toFixed(2)}`;

    const padL = 44, padR = 46, padT = 34, padB = 32;
    const pw = w - padL - padR, ph = h - padT - padB;
    const maxRain = Math.max(400, ...series.map((s) => s.rainfall_mm)) * 1.1;
    const maxDen = Math.max(400, ...series.map((s) => s.dengue_cases)) * 1.12;
    const colW = pw / 12;

    // Grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.13)";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (i / 4) * ph;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    }

    // Rainfall bars (blue)
    series.forEach((s, i) => {
      const x = padL + i * colW + colW * 0.16;
      const bw = colW * 0.68;
      const bh = (s.rainfall_mm / maxRain) * ph;
      ctx.fillStyle = s.month === activeMonth ? "rgba(56, 189, 248, 0.72)" : "rgba(56, 189, 248, 0.34)";
      ctx.fillRect(x, padT + ph - bh, bw, bh);

      ctx.fillStyle = s.month === activeMonth ? "#fff" : "#8ea7c5";
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(s.month_name, padL + i * colW + colW / 2, h - 10);
    });

    // Dengue line (crimson)
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    series.forEach((s, i) => {
      const x = padL + i * colW + colW / 2;
      const y = padT + (1 - s.dengue_cases / maxDen) * ph;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    series.forEach((s, i) => {
      const x = padL + i * colW + colW / 2;
      const y = padT + (1 - s.dengue_cases / maxDen) * ph;
      ctx.fillStyle = s.month === activeMonth ? "#fff" : "#fb7185";
      ctx.beginPath(); ctx.arc(x, y, s.month === activeMonth ? 5.2 : 3.6, 0, Math.PI * 2); ctx.fill();
    });

    // Axis labels & legend
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = "#38bdf8";
    ctx.textAlign = "left";
    ctx.fillText("■ Rainfall (mm)", padL, 16);
    ctx.fillStyle = "#fb7185";
    ctx.textAlign = "right";
    ctx.fillText("● Dengue Cases (+1m lag)", w - padR, 16);

    ctx.fillStyle = "#38bdf8";
    ctx.textAlign = "right";
    ctx.fillText(`${Math.round(maxRain)}`, padL - 6, padT + 6);
    ctx.fillText("0", padL - 6, padT + ph + 3);

    ctx.fillStyle = "#fb7185";
    ctx.textAlign = "left";
    ctx.fillText(`${Math.round(maxDen)}`, w - padR + 6, padT + 6);
    ctx.fillText("0", w - padR + 6, padT + ph + 3);
  }

  function render() {
    const m = parseInt(monthSel.value, 10);
    const rows = KKM_DATA.filter((r) => r.month === m).sort((a, b) => b.icu_occupancy_pct - a.icu_occupancy_pct);

    const avgIcu = rows.reduce((s, r) => s + r.icu_occupancy_pct, 0) / rows.length;
    const occBeds = rows.reduce((s, r) => s + r.icu_beds_occupied, 0);
    const totBeds = rows.reduce((s, r) => s + r.icu_beds_total, 0);
    const avgWait = Math.round(rows.reduce((s, r) => s + r.er_wait_yellow_min, 0) / rows.length);
    const worst = [...rows].sort((a, b) => b.er_wait_yellow_min - a.er_wait_yellow_min)[0];
    const denSum = rows.reduce((s, r) => s + r.dengue_cases, 0);
    const redCnt = rows.filter((r) => r.icu_occupancy_pct >= 92).length;

    kpiIcu.textContent = `${avgIcu.toFixed(1)}%`;
    kpiBeds.textContent = `${occBeds} / ${totBeds} ICU beds occupied`;
    kpiWait.textContent = `${avgWait} min`;
    kpiWorst.textContent = `Worst: ${worst.hospital.split(" (")[1]?.replace(")", "") || worst.state} ${worst.er_wait_yellow_min}m`;
    kpiDengue.textContent = denSum.toLocaleString();
    kpiRed.textContent = `${redCnt} / ${rows.length}`;

    drawIcuBars(rows);
    drawLagChart(hospSel.value, m);

    tbody.innerHTML = "";
    for (const r of rows) {
      const cls = r.icu_occupancy_pct >= 92 ? "red" : r.icu_occupancy_pct >= 85 ? "amber" : "green";
      const lbl = r.icu_occupancy_pct >= 92 ? "CODE RED" : r.icu_occupancy_pct >= 85 ? "AMBER" : "NORMAL";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${r.hospital}</strong></td>
        <td>${r.state}</td>
        <td>${r.icu_beds_occupied} / ${r.icu_beds_total}</td>
        <td class="${cls === "red" ? "rose-txt" : cls === "amber" ? "gold-txt" : "emerald-txt"}"><strong>${r.icu_occupancy_pct.toFixed(1)}%</strong></td>
        <td>${r.bed_occupancy_rate_pct.toFixed(1)}%</td>
        <td class="gold-txt">${r.er_wait_yellow_min} min</td>
        <td class="cyan-txt">${r.dengue_cases.toLocaleString()}</td>
        <td>${r.rainfall_mm} mm</td>
        <td><span class="pill-tag ${cls}">${lbl}</span></td>
      `;
      tbody.appendChild(tr);
    }
  }

  document.getElementById("btn-export-kkm-csv").addEventListener("click", () => {
    const cols = Object.keys(KKM_DATA[0]);
    const csv = [cols.join(","), ...KKM_DATA.map((r) => cols.map((c) => r[c]).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "medpulse_malaysia_kkm_2026.csv";
    a.click();
  });

  monthSel.addEventListener("change", render);
  hospSel.addEventListener("change", render);
  render();
}
