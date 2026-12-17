/**
 * MedPulse MY — Shared 72-row KKM Hospital dataset + Rainfall-Dengue Lag & Ward Surge Engine.
 * Synchronized 1:1 with data/malaysia_kkm_hospitals.csv and med_lab/analytics.py.
 */

const RAW_CSV = `hospital,state,month,month_name,rainfall_mm,avg_temp_c,dengue_cases,icu_beds_total,icu_beds_occupied,icu_occupancy_pct,bed_occupancy_rate_pct,er_daily_arrivals,er_wait_yellow_min,er_wait_green_min,doctors_per_100_beds
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,1,Jan,240.0,28.4,629,78,72,92.3,95.1,571,170,277,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,2,Feb,165.0,28.6,574,78,70,89.7,94.6,551,149,246,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,3,Mar,225.0,28.6,463,78,66,84.6,90.0,512,103,177,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,4,Apr,295.0,29.7,630,78,72,92.3,94.6,565,173,281,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,5,May,215.0,29.4,677,78,73,93.6,98.7,591,186,300,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,6,Jun,130.0,29.4,570,78,71,91.0,94.3,543,159,260,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,7,Jul,125.0,29.6,472,78,67,85.9,88.3,507,115,195,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,8,Aug,155.0,29.6,450,78,66,84.6,89.8,492,100,173,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,9,Sep,210.0,28.7,457,78,67,85.9,89.7,490,110,188,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,10,Oct,310.0,28.6,505,78,67,85.9,90.4,528,109,186,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,11,Nov,345.0,28.7,663,78,73,93.6,97.3,575,188,303,14.2
Hospital Kuala Lumpur (HKL),W.P. Kuala Lumpur,12,Dec,285.0,28.7,718,78,75,96.2,99.8,612,215,343,14.2
Hospital Shah Alam (HSAS),Selangor,1,Jan,255.0,28.6,878,36,35,97.2,100.8,491,221,352,11.4
Hospital Shah Alam (HSAS),Selangor,2,Feb,170.0,28.6,793,36,34,94.4,98.1,469,196,315,11.4
Hospital Shah Alam (HSAS),Selangor,3,Mar,235.0,28.6,656,36,33,91.7,96.9,442,165,269,11.4
Hospital Shah Alam (HSAS),Selangor,4,Apr,315.0,29.5,835,36,34,94.4,98.8,486,193,311,11.4
Hospital Shah Alam (HSAS),Selangor,5,May,230.0,29.7,984,36,35,97.2,102.6,524,221,352,11.4
Hospital Shah Alam (HSAS),Selangor,6,Jun,135.0,29.6,818,36,34,94.4,98.1,466,195,314,11.4
Hospital Shah Alam (HSAS),Selangor,7,Jul,120.0,29.5,628,36,33,91.7,93.7,417,167,272,11.4
Hospital Shah Alam (HSAS),Selangor,8,Aug,160.0,29.7,612,36,32,88.9,93.7,418,141,234,11.4
Hospital Shah Alam (HSAS),Selangor,9,Sep,225.0,28.5,592,36,33,91.7,96.0,422,164,268,11.4
Hospital Shah Alam (HSAS),Selangor,10,Oct,330.0,28.4,693,36,33,91.7,96.4,454,167,272,11.4
Hospital Shah Alam (HSAS),Selangor,11,Nov,365.0,28.4,890,36,35,97.2,100.0,495,225,358,11.4
Hospital Shah Alam (HSAS),Selangor,12,Dec,295.0,28.3,953,36,35,97.2,99.5,513,225,358,11.4
Hospital Sultanah Aminah (HSA JB),Johor,1,Jan,275.0,28.0,599,54,50,92.6,94.7,510,174,283,12.1
Hospital Sultanah Aminah (HSA JB),Johor,2,Feb,175.0,28.1,528,54,48,88.9,91.3,493,141,234,12.1
Hospital Sultanah Aminah (HSA JB),Johor,3,Mar,215.0,27.8,432,54,45,83.3,87.1,445,88,155,12.1
Hospital Sultanah Aminah (HSA JB),Johor,4,Apr,265.0,28.8,502,54,48,88.9,91.1,471,138,229,12.1
Hospital Sultanah Aminah (HSA JB),Johor,5,May,210.0,29.0,584,54,49,90.7,94.6,511,157,257,12.1
Hospital Sultanah Aminah (HSA JB),Johor,6,Jun,155.0,28.9,513,54,47,87.0,91.5,485,120,203,12.1
Hospital Sultanah Aminah (HSA JB),Johor,7,Jul,145.0,28.7,421,54,46,85.2,89.0,453,104,179,12.1
Hospital Sultanah Aminah (HSA JB),Johor,8,Aug,165.0,28.6,407,54,45,83.3,86.8,435,86,152,12.1
Hospital Sultanah Aminah (HSA JB),Johor,9,Sep,195.0,27.7,379,54,44,81.5,84.4,427,77,139,12.1
Hospital Sultanah Aminah (HSA JB),Johor,10,Oct,280.0,28.0,425,54,46,85.2,88.3,444,103,177,12.1
Hospital Sultanah Aminah (HSA JB),Johor,11,Nov,350.0,27.6,536,54,49,90.7,95.6,493,155,254,12.1
Hospital Sultanah Aminah (HSA JB),Johor,12,Dec,340.0,27.8,625,54,51,94.4,98.7,517,196,315,12.1
Hospital Pulau Pinang (HPP),Pulau Pinang,1,Jan,140.0,28.0,282,46,37,80.4,83.3,341,62,117,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,2,Feb,115.0,27.9,252,46,37,80.4,83.0,332,68,126,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,3,Mar,175.0,28.1,255,46,36,78.3,82.5,329,48,96,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,4,Apr,240.0,28.8,333,46,38,82.6,85.7,355,80,143,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,5,May,225.0,28.7,373,46,40,87.0,91.7,375,119,201,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,6,Jun,160.0,28.9,363,46,39,84.8,87.2,377,103,177,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,7,Jul,170.0,28.9,339,46,38,82.6,87.3,365,85,151,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,8,Aug,220.0,28.9,330,46,39,84.8,87.9,353,102,176,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,9,Sep,310.0,27.7,351,46,39,84.8,89.2,376,104,179,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,10,Oct,355.0,28.0,424,46,41,89.1,94.4,394,144,238,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,11,Nov,260.0,27.9,444,46,41,89.1,93.5,401,146,241,13.5
Hospital Pulau Pinang (HPP),Pulau Pinang,12,Dec,165.0,27.9,387,46,39,84.8,89.5,378,106,182,13.5
Hospital Queen Elizabeth (HQE),Sabah,1,Jan,210.0,27.9,329,42,35,83.3,86.6,347,89,157,10.6
Hospital Queen Elizabeth (HQE),Sabah,2,Feb,130.0,27.8,270,42,34,81.0,84.9,330,74,135,10.6
Hospital Queen Elizabeth (HQE),Sabah,3,Mar,145.0,27.9,231,42,33,78.6,81.5,302,48,96,10.6
Hospital Queen Elizabeth (HQE),Sabah,4,Apr,175.0,29.0,250,42,33,78.6,81.5,314,56,108,10.6
Hospital Queen Elizabeth (HQE),Sabah,5,May,235.0,28.7,279,42,34,81.0,84.9,334,74,135,10.6
Hospital Queen Elizabeth (HQE),Sabah,6,Jun,275.0,28.9,332,42,35,83.3,87.5,360,88,155,10.6
Hospital Queen Elizabeth (HQE),Sabah,7,Jul,240.0,28.7,361,42,36,85.7,91.1,366,115,195,10.6
Hospital Queen Elizabeth (HQE),Sabah,8,Aug,225.0,28.7,342,42,36,85.7,90.9,367,110,188,10.6
Hospital Queen Elizabeth (HQE),Sabah,9,Sep,265.0,27.8,312,42,36,85.7,88.5,353,110,188,10.6
Hospital Queen Elizabeth (HQE),Sabah,10,Oct,315.0,27.9,311,42,35,83.3,87.5,346,89,157,10.6
Hospital Queen Elizabeth (HQE),Sabah,11,Nov,325.0,27.9,368,42,37,88.1,90.8,373,130,217,10.6
Hospital Queen Elizabeth (HQE),Sabah,12,Dec,265.0,27.6,380,42,37,88.1,92.9,382,134,223,10.6
Hospital Umum Sarawak (HUS),Sarawak,1,Jan,385.0,28.0,361,44,40,90.9,94.2,391,159,260,11.2
Hospital Umum Sarawak (HUS),Sarawak,2,Feb,295.0,27.9,360,44,39,88.6,92.4,371,139,231,11.2
Hospital Umum Sarawak (HUS),Sarawak,3,Mar,250.0,27.6,297,44,37,84.1,86.2,351,99,172,11.2
Hospital Umum Sarawak (HUS),Sarawak,4,Apr,220.0,28.8,287,44,37,84.1,88.0,341,100,173,11.2
Hospital Umum Sarawak (HUS),Sarawak,5,May,205.0,29.0,271,44,36,81.8,83.8,338,77,139,11.2
Hospital Umum Sarawak (HUS),Sarawak,6,Jun,175.0,28.7,255,44,36,81.8,87.0,339,81,145,11.2
Hospital Umum Sarawak (HUS),Sarawak,7,Jul,165.0,29.0,236,44,35,79.5,82.1,320,56,108,11.2
Hospital Umum Sarawak (HUS),Sarawak,8,Aug,190.0,29.1,257,44,36,81.8,86.9,332,73,133,11.2
Hospital Umum Sarawak (HUS),Sarawak,9,Sep,230.0,27.6,220,44,34,77.3,80.1,303,49,98,11.2
Hospital Umum Sarawak (HUS),Sarawak,10,Oct,275.0,27.7,238,44,36,81.8,85.5,328,79,142,11.2
Hospital Umum Sarawak (HUS),Sarawak,11,Nov,325.0,28.0,278,44,37,84.1,88.4,336,100,173,11.2
Hospital Umum Sarawak (HUS),Sarawak,12,Dec,395.0,27.9,303,44,37,84.1,89.0,356,96,167,11.2`;

const STR_COLS = new Set(["hospital", "state", "month_name"]);

export const KKM_DATA = (() => {
  const lines = RAW_CSV.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const vals = line.split(",");
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = STR_COLS.has(h) ? vals[i] : Number(vals[i]);
    });
    return obj;
  });
})();

export const HOSPITALS = [...new Set(KKM_DATA.map((r) => r.hospital))];

export const SCENARIO_STATE = {
  dengueSurgePct: 80,
  rainfallAnomalyPct: 45,
  privateDecantPct: 0,
  surgeIcuPct: 0,
  kkDiversionPct: 0,
  listeners: [],
  onChange(fn) {
    this.listeners.push(fn);
  },
  update(patch) {
    Object.assign(this, patch);
    for (const fn of this.listeners) fn();
  },
};

function pearson(xs, ys) {
  const n = xs.length;
  if (n < 3) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx, b = ys[i] - my;
    num += a * b; dx += a * a; dy += b * b;
  }
  return Number((num / Math.max(1e-9, Math.sqrt(dx * dy))).toFixed(3));
}

export function computeLagCorrelation(hospital = null) {
  const list = hospital ? [hospital] : HOSPITALS;
  const l0x = [], l0y = [], l1x = [], l1y = [], l2x = [], l2y = [];
  for (const h of list) {
    const ser = KKM_DATA.filter((r) => r.hospital === h).sort((a, b) => a.month - b.month);
    const rains = ser.map((s) => s.rainfall_mm);
    const cases = ser.map((s) => s.dengue_cases);
    const rm = rains.reduce((a, b) => a + b, 0) / 12;
    const cm = cases.reduce((a, b) => a + b, 0) / 12;
    const rs = Math.sqrt(rains.reduce((s, v) => s + (v - rm) ** 2, 0) / 12) || 1;
    const cs = Math.sqrt(cases.reduce((s, v) => s + (v - cm) ** 2, 0) / 12) || 1;
    const rz = rains.map((v) => (v - rm) / rs);
    const cz = cases.map((v) => (v - cm) / cs);
    for (let i = 0; i < 12; i++) {
      l0x.push(rz[i]); l0y.push(cz[i]);
      l1x.push(rz[(i + 11) % 12]); l1y.push(cz[i]);
      l2x.push(rz[(i + 10) % 12]); l2y.push(cz[i]);
    }
  }
  return {
    lag0: pearson(l0x, l0y),
    lag1: pearson(l1x, l1y),
    lag2: pearson(l2x, l2y),
  };
}

export function simulateWardCapacity(params = SCENARIO_STATE, month = 12) {
  const snap = KKM_DATA.filter((r) => r.month === month);
  const effSurge = Math.max(-0.15, params.dengueSurgePct / 100 + (params.rainfallAnomalyPct / 100) * 0.42);
  const decant = params.privateDecantPct / 100;
  const icuExp = params.surgeIcuPct / 100;
  const kkDiv = params.kkDiversionPct / 100;

  let decantCostRmM = 0;
  const hospitals = snap.map((r) => {
    const newCap = Math.max(r.icu_beds_total, Math.round(r.icu_beds_total * (1 + icuExp)));
    const addedIcu = r.icu_beds_occupied * (effSurge * 0.24);
    const decantedBeds = (r.icu_beds_occupied + addedIcu) * (decant * 0.72);
    const newOcc = Math.max(1, r.icu_beds_occupied + addedIcu - decantedBeds);
    const newIcuPct = Number(Math.min(118, (newOcc / newCap) * 100).toFixed(1));

    const over = Math.max(0, newIcuPct - 78);
    const rawWait = 46 + over * 5.6 + over ** 1.32 * 1.15;
    const newWait = Math.round(Math.max(28, rawWait * (1 - kkDiv * 0.52) * (1 - decant * 0.18)));
    const newDengue = Math.round(r.dengue_cases * (1 + effSurge));
    decantCostRmM += decantedBeds * 0.165;

    return {
      hospital: r.hospital,
      state: r.state,
      baseIcuPct: r.icu_occupancy_pct,
      newIcuPct,
      baseWaitMin: r.er_wait_yellow_min,
      newWaitMin: newWait,
      newDengue,
      icuCapAfter: newCap,
    };
  });

  const avgIcu = Number((hospitals.reduce((s, h) => s + h.newIcuPct, 0) / hospitals.length).toFixed(1));
  const avgWait = Math.round(hospitals.reduce((s, h) => s + h.newWaitMin, 0) / hospitals.length);
  const codeRed = hospitals.filter((h) => h.newIcuPct >= 92).length;
  const totalDengue = hospitals.reduce((s, h) => s + h.newDengue, 0);
  const alertLevel =
    codeRed >= 3 || avgIcu >= 93
      ? "CODE RED: NATIONAL SURGE CRISIS"
      : codeRed >= 1 || avgIcu >= 85
      ? "CODE AMBER: ELEVATED PRESSURE"
      : "CODE GREEN: CAPACITY STABILIZED";

  return {
    alertLevel,
    avgIcu,
    avgWait,
    codeRed,
    totalDengue,
    decantCostRmM: Number(decantCostRmM.toFixed(2)),
    hospitals,
  };
}
