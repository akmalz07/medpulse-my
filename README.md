# MedPulse MY 🇲🇾 — KKM Hospital ICU Load, Rainfall–Dengue Lag Forecast & Multi-Persona Healthcare LLM

An end-to-end **Healthcare Operations & Clinical Data Analytics Case Study** for Malaysia (**KKM, IHH, KPJ & Health Insurers**), analyzing ICU saturation and ED Yellow-Zone wait times across **6 major state hospitals** (**HKL, Hospital Shah Alam, HSA Johor Bahru, Hospital Pulau Pinang, HQE Sabah & HUS Sarawak**), proving the **1-month rainfall-to-dengue epidemiologic lag** (`r = 0.943`), and featuring a **5-Persona Agentic Healthcare Command LLM** (YB Menteri Kesihatan, Ketua Pengarah Kesihatan, Pengarah Kesihatan Negeri, Pengarah Hospital/Ketua ED, and Clinical Data / IHH-KPJ Private Lead).

**Live Interactive Dashboard:** https://akmalz07.github.io/medpulse-my/

## Key Analytical Findings

1. **Rainfall Gives KKM a 3–4 Week Predictive Lead (`r = 0.943`)**: Pooled temporal correlation between monsoon rainfall and hospital dengue surges climbs from `r = 0.572` (same month) to **`r = 0.943` at +1 month lag**, mirroring the Aedes larval-to-adult transmission cycle.
2. **Non-Linear ED Queueing Above 85% ICU**: Once KKM state hospital ICU occupancy breaches 85–92%, Yellow-Zone emergency waiting times surge sharply past **180–350+ minutes** due to inpatient boarding access-block.
3. **Coordinated 5-POV Multi-Tier Relief**: Combining **20% IHH/KPJ Private Decanting (~RM 8.06M/mo)** + **20% Elective-to-ICU Conversion** + **30% Klinik Kesihatan Extended-Hour Diversion** pulls a Code Red crisis (`111.8%` ICU, `356 min` ED wait) safely back to **Code Green (`80.2%` ICU, `58 min` ED wait)**.

## Quickstart

```bash
# Run CLI healthcare operations & Multi-Persona advisory demo
python -m med_lab.cli

# Launch local dashboard + SQLite & Multi-Persona LLM API (http://127.0.0.1:8089)
python app.py

# Run full unit, SQL, Multi-Persona LLM & server integration tests
python -m unittest discover -s tests -v
```
