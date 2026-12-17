/**
 * Tab 2: Ward Capacity, Outbreak Surge & Private Decanting (IHH/KPJ) Simulator.
 */

import { SCENARIO_STATE, simulateWardCapacity } from "./dataset.js";

const PRESETS = {
  crisis: { den: 80, rain: 45, dec: 0, icu: 0, kk: 0 },
  baseline: { den: 0, rain: 0, dec: 0, icu: 0, kk: 0 },
  decant: { den: 80, rain: 45, dec: 25, icu: 0, kk: 0 },
  integrated: { den: 80, rain: 45, dec: 20, icu: 20, kk: 30 },
};

export function initWardTab({ switchTab }) {
  const presetSel = document.getElementById("ward-preset");
  const slDen = document.getElementById("wd-den");
  const slRain = document.getElementById("wd-rain");
  const slDec = document.getElementById("wd-dec");
  const slIcu = document.getElementById("wd-icu");
  const slKk = document.getElementById("wd-kk");

  const vDen = document.getElementById("wd-den-val");
  const vRain = document.getElementById("wd-rain-val");
  const vDec = document.getElementById("wd-dec-val");
  const vIcu = document.getElementById("wd-icu-val");
  const vKk = document.getElementById("wd-kk-val");

  const alertCard = document.getElementById("wd-alert-card");
  const alertEl = document.getElementById("wd-alert");
  const alertSub = document.getElementById("wd-alert-sub");
  const avgIcuEl = document.getElementById("wd-avg-icu");
  const redHospEl = document.getElementById("wd-red-hosp");
  const avgWaitEl = document.getElementById("wd-avg-wait");
  const costEl = document.getElementById("wd-cost");
  const denTotEl = document.getElementById("wd-den-tot");

  const icuCanvas = document.getElementById("ward-icu-canvas");
  const waitCanvas = document.getElementById("ward-wait-canvas");

  function syncSlidersFromState() {
    slDen.value = String(SCENARIO_STATE.dengueSurgePct);
    slRain.value = String(SCENARIO_STATE.rainfallAnomalyPct);
    slDec.value = String(SCENARIO_STATE.privateDecantPct);
    slIcu.value = String(SCENARIO_STATE.surgeIcuPct);
    slKk.value = String(SCENARIO_STATE.kkDiversionPct);

    vDen.textContent = `+${SCENARIO_STATE.dengueSurgePct}%`;
    const r = SCENARIO_STATE.rainfallAnomalyPct;
    vRain.textContent = `${r >= 0 ? "+" : ""}${r}%`;
    vDec.textContent = `${SCENARIO_STATE.privateDecantPct}%`;
    vIcu.textContent = `+${SCENARIO_STATE.surgeIcuPct}%`;
    vKk.textContent = `${SCENARIO_STATE.kkDiversionPct}%`;
  }

  function drawGroupedBars(canvas, hospitals, baseKey, newKey, maxVal, unit, refLines) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 152, padR = 54, padT = 32, padB = 22;
    const pw = w - padL - padR;
    const rowH = (h - padT - padB) / hospitals.length;
    const bh = Math.min(13, rowH * 0.34);

    // Legend
    ctx.font = '600 9.5px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
    ctx.fillRect(padL, 8, 10, 9);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("Baseline Dec", padL + 14, 16);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(padL + 104, 8, 10, 9);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("Projected Scenario", padL + 118, 16);

    for (const [val, col, lbl] of refLines) {
      const x = padL + (val / maxVal) * pw;
      if (x > w - padR) continue;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(lbl, x, h - 8);
    }

    hospitals.forEach((r, idx) => {
      const yMid = padT + idx * rowH + rowH / 2;
      const short = r.hospital.replace("Hospital ", "H. ").split(" (")[0];
      ctx.fillStyle = "#e3f0ff";
      ctx.font = '600 10.5px "Inter", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(short, padL - 10, yMid);

      const bv = r[baseKey];
      const nv = r[newKey];
      const bw1 = (Math.min(maxVal, bv) / maxVal) * pw;
      const bw2 = (Math.min(maxVal, nv) / maxVal) * pw;

      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      ctx.fillRect(padL, yMid - bh - 1, bw1, bh);

      const col2 =
        unit === "%"
          ? nv >= 92 ? "#fb7185" : nv >= 85 ? "#f59e0b" : "#34d399"
          : nv >= 150 ? "#fb7185" : nv >= 90 ? "#f59e0b" : "#34d399";
      ctx.fillStyle = col2;
      ctx.fillRect(padL, yMid + 1, bw2, bh);

      ctx.fillStyle = col2;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(`${unit === "%" ? nv.toFixed(1) : nv}${unit}`, padL + bw2 + 5, yMid + bh / 2 + 1);
    });
  }

  function render() {
    syncSlidersFromState();
    const sim = simulateWardCapacity(SCENARIO_STATE, 12);

    const isRed = sim.alertLevel.startsWith("CODE RED");
    const isAmber = sim.alertLevel.startsWith("CODE AMBER");
    alertEl.textContent = isRed ? "CODE RED" : isAmber ? "CODE AMBER" : "CODE GREEN";
    alertEl.className = `kpi-value mono ${isRed ? "rose-txt" : isAmber ? "gold-txt" : "emerald-txt"}`;
    alertSub.textContent = isRed
      ? "National ICU surge crisis"
      : isAmber
      ? "Elevated hospital strain"
      : "Capacity stabilized safely";
    alertCard.style.borderColor = isRed
      ? "rgba(251,113,133,0.55)"
      : isAmber
      ? "rgba(245,158,11,0.5)"
      : "rgba(52,211,153,0.5)";

    avgIcuEl.textContent = `${sim.avgIcu.toFixed(1)}%`;
    redHospEl.textContent = `${sim.codeRed} / ${sim.hospitals.length} hospitals ≥92%`;
    avgWaitEl.textContent = `${sim.avgWait} min`;
    costEl.textContent = `RM ${sim.decantCostRmM.toFixed(1)}M/mo`;
    denTotEl.textContent = sim.totalDengue.toLocaleString();

    const sorted = [...sim.hospitals].sort((a, b) => b.newIcuPct - a.newIcuPct);
    drawGroupedBars(icuCanvas, sorted, "baseIcuPct", "newIcuPct", 120, "%", [
      [85, "#f59e0b", "85%"],
      [92, "#fb7185", "92% Red"],
    ]);
    drawGroupedBars(waitCanvas, sorted, "baseWaitMin", "newWaitMin", Math.max(220, ...sorted.map((x) => Math.ceil(x.newWaitMin * 1.12))), "m", [
      [60, "#34d399", "60m KPI"],
      [150, "#fb7185", "150m"],
    ]);
  }

  function pushSliderState() {
    SCENARIO_STATE.update({
      dengueSurgePct: Number(slDen.value),
      rainfallAnomalyPct: Number(slRain.value),
      privateDecantPct: Number(slDec.value),
      surgeIcuPct: Number(slIcu.value),
      kkDiversionPct: Number(slKk.value),
    });
  }

  presetSel.addEventListener("change", () => {
    const cfg = PRESETS[presetSel.value];
    if (!cfg) return;
    SCENARIO_STATE.update({
      dengueSurgePct: cfg.den,
      rainfallAnomalyPct: cfg.rain,
      privateDecantPct: cfg.dec,
      surgeIcuPct: cfg.icu,
      kkDiversionPct: cfg.kk,
    });
  });

  [slDen, slRain, slDec, slIcu, slKk].forEach((el) => el.addEventListener("input", pushSliderState));
  document.getElementById("btn-ask-personas").addEventListener("click", () => switchTab("persona"));
  SCENARIO_STATE.onChange(render);

  render();
}
