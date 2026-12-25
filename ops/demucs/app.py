from flask import Flask, request, jsonify
import os
import subprocess
import uuid
from pathlib import Path

app = Flask(__name__)

SHARED_TEMP = Path(os.environ.get("SHARED_TEMP", "/shared-temp"))
HOST_SHARED_TEMP = Path(os.environ.get("HOST_SHARED_TEMP", "/tmp"))
SCRIPT_PATH = Path(os.environ.get("DEMUCS_SCRIPT", "/app/demucs_separate.py"))
ALLOWED_ROOTS = [SHARED_TEMP.resolve()]
if HOST_SHARED_TEMP:
    try:
        host_root = HOST_SHARED_TEMP.resolve()
        if host_root not in ALLOWED_ROOTS:
            ALLOWED_ROOTS.append(host_root)
    except Exception:
        pass


def safe_resolve_shared(path_str: str) -> Path:
    p = Path(path_str)
    if not p.is_absolute():
        p = SHARED_TEMP / p
    p = p.resolve()
    for root in ALLOWED_ROOTS:
        if root in p.parents or p == root:
            return p
    raise ValueError("Path di luar shared temp tidak diizinkan")


@app.get("/health")
def health():
    return jsonify({"ok": True})


@app.post("/separate")
def separate():
    data = request.get_json(force=True, silent=False)
    input_path = safe_resolve_shared(data["input_path"])
    stem_type = data.get("stem_type", "no_vocals")

    if stem_type not in {"vocals", "no_vocals"}:
        return jsonify({"ok": False, "error": "stem_type tidak valid"}), 400

    if not input_path.exists():
        return jsonify({"ok": False, "error": f"input tidak ditemukan: {input_path}"}), 404

    job_id = str(uuid.uuid4())[:8]
    output_dir = SHARED_TEMP / f"demucs-job-{job_id}"
    output_dir.mkdir(parents=True, exist_ok=True)

    cmd = [
        "python3",
        str(SCRIPT_PATH),
        str(input_path),
        str(output_dir),
        stem_type,
    ]

    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    except subprocess.CalledProcessError as e:
        return jsonify({"ok": False, "error": "Demucs failed", "stdout": e.stdout, "stderr": e.stderr}), 500

    result_path = output_dir / f"{stem_type}.wav"
    if not result_path.exists():
        return jsonify({"ok": False, "error": f"output tidak ditemukan: {result_path}", "stdout": proc.stdout, "stderr": proc.stderr}), 500

    bot_visible_result_path = result_path
    try:
        if SHARED_TEMP.resolve() in result_path.resolve().parents or result_path.resolve() == SHARED_TEMP.resolve():
            bot_visible_result_path = HOST_SHARED_TEMP / result_path.relative_to(SHARED_TEMP)
    except Exception:
        pass

    return jsonify({"ok": True, "result_path": str(bot_visible_result_path), "stdout": proc.stdout, "stderr": proc.stderr})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8099)
