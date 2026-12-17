"""Zero-dependency HTTP, SQLite Clinical Operations & Multi-Persona LLM API server for MedPulse MY.

Run:
    python app.py
Then open http://127.0.0.1:8089 in your browser.
"""

from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import urllib.parse

from med_lab.analytics import (
    compute_dengue_lag_correlation,
    load_kkm_data,
    run_persona_advisor,
    run_sql_query,
    simulate_ward_capacity,
)

WEB_DIR = Path(__file__).resolve().parent / "web"


class MedPulseHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _send_json(self, payload: dict, status: int = 200) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json({"status": "ok", "engine": "sqlite-persona-llm-medpulse-my"})
            return
        if parsed.path == "/api/overview":
            rows = load_kkm_data()
            self._send_json({"rows": rows, "lag": compute_dengue_lag_correlation(rows=rows)})
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length) if length > 0 else b"{}"
        try:
            data = json.loads(body.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json({"error": "Invalid JSON body"}, status=400)
            return

        try:
            if parsed.path == "/api/simulate":
                res = simulate_ward_capacity(
                    dengue_surge_pct=float(data.get("dengue_surge_pct", 40.0)),
                    rainfall_anomaly_pct=float(data.get("rainfall_anomaly_pct", 25.0)),
                    private_decant_pct=float(data.get("private_decant_pct", 0.0)),
                    surge_icu_beds_pct=float(data.get("surge_icu_beds_pct", 0.0)),
                    kk_diversion_pct=float(data.get("kk_diversion_pct", 0.0)),
                    month=int(data.get("month", 12)),
                )
                self._send_json(res)
                return

            if parsed.path == "/api/persona":
                res = run_persona_advisor(
                    persona=str(data.get("persona", "roundtable")),
                    prompt=str(data.get("prompt", "")),
                    scenario=data.get("scenario"),
                )
                self._send_json(res)
                return

            if parsed.path == "/api/sql":
                self._send_json(run_sql_query(str(data.get("sql", ""))))
                return

            self._send_json({"error": "Not found"}, status=404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=400)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run MedPulse MY web server.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address")
    parser.add_argument("--port", type=int, default=8089, help="Port number")
    args = parser.parse_args()

    os.chdir(str(Path(__file__).resolve().parent))
    server = ThreadingHTTPServer((args.host, args.port), MedPulseHandler)
    print(f"MedPulse MY running at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down MedPulse MY.")
        server.server_close()


if __name__ == "__main__":
    main()
