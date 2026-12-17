/**
 * Tab 3: Multi-Persona Healthcare Command LLM (Menteri, KPK, JKN, Hospital Director & Clinical/Private IHH-KPJ).
 */

import { SCENARIO_STATE, computeLagCorrelation, simulateWardCapacity } from "./dataset.js";

const PERSONAS = {
  minister: { name: "YB Menteri Kesihatan Malaysia", icon: "🏛️", accent: "emerald" },
  dg: { name: "Ketua Pengarah Kesihatan (KPK)", icon: "🩺", accent: "cyan" },
  jkn: { name: "Pengarah Kesihatan Negeri (JKN)", icon: "🗺️", accent: "gold" },
  hospital: { name: "Pengarah Hospital & Ketua ED/ICU", icon: "🏥", accent: "rose" },
  clinical_private: { name: "Penganalisis Data Klinikal / Swasta (IHH·KPJ)", icon: "📊", accent: "violet" },
};

function generatePersonaAdvice(persona, prompt) {
  const sim = simulateWardCapacity(SCENARIO_STATE, 12);
  const lag = computeLagCorrelation();
  const sorted = [...sim.hospitals].sort((a, b) => b.newIcuPct - a.newIcuPct);
  const top1 = sorted[0];
  const top2 = sorted[1];

  const ql = (prompt || "").toLowerCase();
  const isBm =
    !ql.trim() ||
    ["cadang", "solusi", "menteri", "pengarah", "hospital", "denggi", "katil", "kkm", "apa", "bagaimana", "negeri", "guna", "arahan", "bajet"].some(
      (w) => ql.includes(w)
    );

  const steps = [
    { tag: "PLAN", text: `Ground stakeholder recommendation (${persona}) in live KKM ICU saturation & dengue lag data.` },
    {
      tag: "TOOL",
      text: `audit_kkm_icu_pressure(dengue=+${SCENARIO_STATE.dengueSurgePct}%, decant=${SCENARIO_STATE.privateDecantPct}%, kk_div=${SCENARIO_STATE.kkDiversionPct}%)`,
    },
    {
      tag: "OBS",
      text: `${sim.alertLevel} · Avg ICU ${sim.avgIcu}% · ED Wait ${sim.avgWait}m · Worst: ${top1.hospital} (${top1.newIcuPct}%, ${top1.newWaitMin}m) · Rain→Dengue Lag +1m r=${lag.lag1}.`,
    },
  ];

  const blocks = {
    minister: isBm
      ? `<strong>🏛️ POV: YB Menteri Kesihatan Malaysia</strong><br/>
         Status nasional kini <strong>${sim.alertLevel}</strong> (purata ICU <strong>${sim.avgIcu}%</strong>; <code>${top1.hospital}</code> di paras <strong>${top1.newIcuPct}%</strong> dengan masa menunggu ED <strong>${top1.newWaitMin} minit</strong>).<br/>
         1. <strong>Peruntukan Kecemasan &amp; Decanting Swasta (IHH/KPJ/Sunway):</strong> Luluskan segera <em>outsourcing</em> <strong>20% kes limpahan &amp; ICU swasta</strong> (~RM 8–12 juta/bulan) bagi melegakan ${top1.state} &amp; ${top2.state}.<br/>
         2. <strong>Waktu Operasi Klinik Kesihatan hingga 10 Malam:</strong> Alihkan 30% kes Zon Hijau/Kuning keluar daripada ED hospital negeri.<br/>
         3. <strong>Kertas Kabinet &amp; MOF Berasaskan Bukti:</strong> Guna indikator awal hujan→denggi 3–4 minggu (<code>r = ${lag.lag1}</code>) untuk peruntukan pencegahan awal bersama PBT.`
      : `<strong>🏛️ POV: Minister of Health Malaysia (KKM)</strong><br/>
         Current national state is <strong>${sim.alertLevel}</strong> (avg ICU <strong>${sim.avgIcu}%</strong>; <code>${top1.hospital}</code> at <strong>${top1.newIcuPct}%</strong>, ED wait <strong>${top1.newWaitMin} min</strong>).<br/>
         1. <strong>Private Hospital Decanting (IHH/KPJ/Sunway):</strong> Authorize <strong>20% overflow outsourcing</strong> (~RM 8–12M/mo) to immediately relieve ${top1.state} &amp; ${top2.state}.<br/>
         2. <strong>Extended-Hour Klinik Kesihatan Mandate:</strong> Divert 30% of Green/Yellow ED arrivals from tertiary hospitals.<br/>
         3. <strong>Pre-Emptive MOF Funding:</strong> Present the 3–4 week rainfall-lag lead signal (<code>r = ${lag.lag1}</code>) to fund vector control before ICU saturation hits.`,

    dg: isBm
      ? `<strong>🩺 POV: Ketua Pengarah Kesihatan (KPK / Director-General)</strong><br/>
         1. <strong>Pengaktifan CPRC &amp; Pemindahan ICU Rentas Negeri:</strong> Aktifkan protokol Kod Merah bagi semua hospital ≥92% ICU (${sim.codeRed}/6 hospital) dengan penyelarasan ambulans antara negeri.<br/>
         2. <strong>Mobilisasi Doktor &amp; Pakar Bius (Floating Pool):</strong> Kerahkan pegawai perubatan &amp; jururawat ICU ke <code>${top1.hospital}</code> dan <code>${top2.hospital}</code> sepanjang puncak monsun.<br/>
         3. <strong>Kawalan Vektor Berasaskan Sela Masa:</strong> Lancarkan pelepasan <strong>nyamuk Wolbachia</strong> &amp; semburan larvisid 14 hari selepas lonjakan hujan (>280mm) sebelum kes memuncak (<code>r = ${lag.lag1}</code>).`
      : `<strong>🩺 POV: Director-General of Health (KPK)</strong><br/>
         1. <strong>National CPRC &amp; Cross-State ICU Transfer SOP:</strong> Trigger Code Red load balancing across all ${sim.codeRed}/6 hubs above 92% ICU.<br/>
         2. <strong>Workforce Surge Redeployment:</strong> Deploy floating medical officers and intensivists to <code>${top1.hospital}</code> and <code>${top2.hospital}</code>.<br/>
         3. <strong>Evidence-Based Vector Control:</strong> Target larviciding and <strong>Wolbachia</strong> deployment 14 days after >280mm rainfall spikes (<code>r = ${lag.lag1}</code>).`,

    jkn: isBm
      ? `<strong>🗺️ POV: Pengarah Kesihatan Negeri (JKN ${top1.state})</strong><br/>
         1. <strong>Klinik Penilaian Denggi &amp; Triage Daerah:</strong> Buka laluan khas demam denggi di Klinik Kesihatan bandar utama ${top1.state} dan alihkan ambulans kes stabil ke hospital daerah kluster.<br/>
         2. <strong>Operasi Bersepadu COMBI &amp; PBT:</strong> Gerakkan gotong-royong hapus tempat pembiakan Aedes di lokaliti hotspot dalam 72 jam selepas hujan lebat.<br/>
         3. <strong>Pemantauan Katil 6-Jam:</strong> Pantau baki katil ICU/HDU secara masa nyata antara hospital negeri dan hospital daerah.`
      : `<strong>🗺️ POV: State Health Director (JKN ${top1.state})</strong><br/>
         1. <strong>Urban Dengue Assessment Clinics:</strong> Open dedicated Klinik Kesihatan dengue triage lanes across ${top1.state} and divert stable ambulances to cluster district hospitals.<br/>
         2. <strong>72-Hour COMBI &amp; Local Council Ops:</strong> Sweep high-density Aedes breeding zones immediately after monsoon rain alerts.<br/>
         3. <strong>6-Hourly Bed Command:</strong> Monitor live ICU/HDU headroom across every state cluster hospital.`,

    hospital: isBm
      ? `<strong>🏥 POV: Pengarah Hospital &amp; Ketua ED/ICU (${top1.hospital})</strong><br/>
         1. <strong>Tukar +20% Katil Elektif kepada Surge ICU/HDU:</strong> Tangguhkan pembedahan elektif bukan kecemasan untuk menyerap ${top1.newDengue.toLocaleString()} kes denggi dan menurunkan masa menunggu ED (${top1.newWaitMin} minit).<br/>
         2. <strong>Discharge Lounge Sebelum 11 Pagi:</strong> Selesaikan discaj wad awal bagi menghapuskan <em>access-block boarding</em> di Jabatan Kecemasan.<br/>
         3. <strong>Syif Bertindih Waktu Puncak (4ptg–11mlm):</strong> Tambah pasukan triage Zon Kuning semasa ketibaan pesakit memuncak.`
      : `<strong>🏥 POV: Hospital Director &amp; Head of ED/ICU (${top1.hospital})</strong><br/>
         1. <strong>Convert +20% Elective Beds to Surge ICU/HDU:</strong> Defer non-urgent electives to absorb ${top1.newDengue.toLocaleString()} monthly dengue cases and compress the ${top1.newWaitMin}-min ED wait.<br/>
         2. <strong>11am Morning Discharge Lounge:</strong> Clear ward discharges early to break ED access-block boarding.<br/>
         3. <strong>Staggered Peak Shifts (4pm–11pm):</strong> Reinforce Yellow-Zone triage clinicians during peak arrivals.`,

    clinical_private: isBm
      ? `<strong>📊 POV: Penganalisis Data Klinikal &amp; Rakan Swasta / Insurans (IHH · KPJ)</strong><br/>
         1. <strong>Isyarat Amaran Awal 3–4 Minggu:</strong> Korelasi hujan→denggi melonjak daripada <code>r = ${lag.lag0}</code> (bulan sama) kepada <strong><code>r = ${lag.lag1}</code> (+1 bulan)</strong> — sesuai dijadikan pencetus automatik perolehan katil limpahan.<br/>
         2. <strong>SLA Limpahan ICU Swasta &amp; Tuntutan Insurans:</strong> Hospital swasta (IHH/KPJ) boleh sediakan blok ICU berkadar tetap DRG untuk KKM sambil syarikat insurans melaras rizab tuntutan denggi bermusim.<br/>
         3. <strong>Kesan Tidak Linear Teori Giliran:</strong> Menurunkan ICU daripada &gt;95% ke ~80% memotong masa menunggu ED hampir <strong>50–80%</strong>.`
      : `<strong>📊 POV: Clinical Data Scientist &amp; Private/Insurer Partner (IHH · KPJ)</strong><br/>
         1. <strong>3–4 Week Predictive Lead Time:</strong> Rainfall→dengue correlation jumps from <code>r = ${lag.lag0}</code> (same month) to <strong><code>r = ${lag.lag1}</code> (+1 month)</strong> — ideal for automated surge triggers.<br/>
         2. <strong>DRG-Priced Private Overflow SLAs:</strong> IHH/KPJ groups can ring-fence standby ICU blocks while health insurers pre-reserve for monsoon dengue claims.<br/>
         3. <strong>Non-Linear Queueing Leverage:</strong> Dropping ICU load from &gt;95% down to ~80% slashes ED Yellow-Zone wait times by <strong>50–80%</strong>.`,
  };

  const actions = [
    { type: "integrated", label: "🏛️ Execute Full 5-POV Relief Plan (20% Private + 20% Surge ICU + 30% KK)" },
    { type: "decant", label: "🏥 Activate 20% Private Decanting (IHH/KPJ)" },
    { type: "kk", label: "🚑 Activate 30% Klinik Kesihatan Diversion" },
    { type: "surge_icu", label: "⚡ Convert +20% Elective → Surge ICU" },
  ];

  if (persona === "roundtable") {
    steps.push({
      tag: "TOOL",
      text: "convene_5_persona_roundtable(roles=['minister','dg','jkn','hospital','clinical_private'])",
    });
    const html = Object.entries(blocks)
      .map(([k, txt]) => `<div class="persona-block ${PERSONAS[k].accent}">${txt}</div>`)
      .join("");
    return { steps, html, actions };
  }

  steps.push({ tag: "TOOL", text: `draft_stakeholder_directive(role="${persona}")` });
  return {
    steps,
    html: `<div class="persona-block ${PERSONAS[persona].accent}">${blocks[persona]}</div>`,
    actions,
  };
}

export function initPersonaTab({ switchTab }) {
  const selector = document.getElementById("persona-selector");
  const heading = document.getElementById("active-persona-heading");
  const msgBox = document.getElementById("persona-messages");
  const form = document.getElementById("persona-form");
  const input = document.getElementById("persona-input");
  const chips = document.getElementById("persona-chips");
  const roundtableBtn = document.getElementById("btn-roundtable");
  const resetBtn = document.getElementById("btn-reset-persona");
  const ctxBox = document.getElementById("persona-live-context");
  const actionLog = document.getElementById("persona-action-log");

  let activePersona = "minister";
  let logCount = 0;

  function updateContextSidebar() {
    const sim = simulateWardCapacity(SCENARIO_STATE, 12);
    const worst = [...sim.hospitals].sort((a, b) => b.newIcuPct - a.newIcuPct)[0];
    ctxBox.innerHTML = `
      <div><strong>Alert:</strong> <span class="${sim.alertLevel.startsWith("CODE RED") ? "rose-txt" : sim.alertLevel.startsWith("CODE AMBER") ? "gold-txt" : "emerald-txt"}">${sim.alertLevel}</span></div>
      <div><strong>Avg ICU:</strong> ${sim.avgIcu}% · <strong>ED Wait:</strong> ${sim.avgWait} min</div>
      <div><strong>Hotspot:</strong> ${worst.hospital.split(" (")[0]} (${worst.newIcuPct}%)</div>
      <div><strong>Active Levers:</strong> Private ${SCENARIO_STATE.privateDecantPct}% · Surge ICU +${SCENARIO_STATE.surgeIcuPct}% · KK ${SCENARIO_STATE.kkDiversionPct}%</div>
    `;
  }

  function pushLog(msg) {
    if (logCount === 0) actionLog.innerHTML = "";
    logCount++;
    const el = document.createElement("div");
    el.className = "log-entry";
    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    el.textContent = `[${ts}] ${msg}`;
    actionLog.prepend(el);
  }

  function executeDirective(type) {
    if (type === "integrated") {
      SCENARIO_STATE.update({ privateDecantPct: 20, surgeIcuPct: 20, kkDiversionPct: 30 });
      pushLog("EXECUTED Full 5-POV Relief Plan -> Private 20% + Surge ICU +20% + KK 30%.");
      switchTab("ward");
    } else if (type === "decant") {
      SCENARIO_STATE.update({ privateDecantPct: Math.min(35, Math.max(20, SCENARIO_STATE.privateDecantPct + 10)) });
      pushLog(`EXECUTED Private Decanting -> ${SCENARIO_STATE.privateDecantPct}% (IHH/KPJ SLA).`);
    } else if (type === "kk") {
      SCENARIO_STATE.update({ kkDiversionPct: Math.min(40, Math.max(30, SCENARIO_STATE.kkDiversionPct + 10)) });
      pushLog(`EXECUTED Klinik Kesihatan Diversion -> ${SCENARIO_STATE.kkDiversionPct}%.`);
    } else if (type === "surge_icu") {
      SCENARIO_STATE.update({ surgeIcuPct: Math.min(35, Math.max(20, SCENARIO_STATE.surgeIcuPct + 10)) });
      pushLog(`EXECUTED Elective-to-ICU Conversion -> +${SCENARIO_STATE.surgeIcuPct}%.`);
    }
    const sim = simulateWardCapacity(SCENARIO_STATE, 12);
    appendAgent(
      {
        steps: [{ tag: "OBS", text: `Live Ward Simulator updated -> ${sim.alertLevel} | Avg ICU ${sim.avgIcu}% | Avg ED Wait ${sim.avgWait} min | Decant Cost RM ${sim.decantCostRmM}M/mo.` }],
        html: `<strong>✅ Arahan Dasar Dilaksanakan!</strong> Purata katil ICU kini <strong>${sim.avgIcu}%</strong> dan masa menunggu ED Zon Kuning turun ke <strong>${sim.avgWait} minit</strong> (${sim.alertLevel}).`,
        actions: [],
      }
    );
  }

  function appendUser(text) {
    const div = document.createElement("div");
    div.className = "msg msg-user";
    div.textContent = text;
    msgBox.appendChild(div);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function appendAgent(res) {
    const div = document.createElement("div");
    div.className = "msg msg-agent";
    const traceHtml = res.steps
      .map((s) => `<div class="trace-step"><span class="trace-tag ${s.tag.toLowerCase()}">${s.tag}</span>${s.text}</div>`)
      .join("");
    div.innerHTML = `<div class="trace-box mono">${traceHtml}</div>${res.html}`;

    if (res.actions && res.actions.length) {
      const bar = document.createElement("div");
      bar.className = "agent-actions-bar";
      for (const act of res.actions) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "agent-action-btn";
        b.textContent = act.label;
        b.addEventListener("click", () => executeDirective(act.type));
        bar.appendChild(b);
      }
      div.appendChild(bar);
    }

    msgBox.appendChild(div);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function ask(persona, text) {
    if (text) appendUser(text);
    const res = generatePersonaAdvice(persona, text || "");
    appendAgent(res);
  }

  selector.querySelectorAll(".persona-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      selector.querySelectorAll(".persona-card").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activePersona = btn.dataset.persona;
      const p = PERSONAS[activePersona];
      heading.textContent = `POV Aktif: ${p.icon} ${p.name}`;
      ask(activePersona, `Cadangkan solusi krisis ICU & denggi dari POV ${p.name}`);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    input.value = "";
    ask(activePersona, val);
  });

  chips.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => ask(activePersona, btn.dataset.prompt));
  });

  roundtableBtn.addEventListener("click", () => {
    heading.textContent = "POV Aktif: 🏛️ Sidang Krisis 5 Pihak Berkepentingan (Menteri · KPK · JKN · Hospital · Swasta)";
    ask("roundtable", "Sidang Krisis Kebangsaan: Cadangkan pelan tindakan bersepadu daripada semua 5 watak (Menteri, KPK, JKN, Hospital & Data/Swasta)");
  });

  resetBtn.addEventListener("click", () => {
    msgBox.innerHTML = "";
    ask(activePersona, "");
  });

  SCENARIO_STATE.onChange(updateContextSidebar);
  updateContextSidebar();
  ask("minister", "");
}
