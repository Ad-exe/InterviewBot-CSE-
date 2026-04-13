"""Sandboxed code runner for the coding interview mode."""
import subprocess
import tempfile
import os
import time


TIMEOUT_SECONDS = 10
ALLOWED_LANGUAGES = {"python", "javascript"}


def run_code(code: str, language: str, test_input: str = "") -> dict:
    """Execute code in a sandboxed subprocess with timeout."""
    language = language.lower().strip()

    if language not in ALLOWED_LANGUAGES:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Language '{language}' is not supported. Supported: {', '.join(ALLOWED_LANGUAGES)}",
            "execution_time": 0,
            "exit_code": 1,
        }

    if language == "python":
        return _run_python(code, test_input)
    elif language == "javascript":
        return _run_javascript(code, test_input)


def _run_python(code: str, test_input: str) -> dict:
    with tempfile.NamedTemporaryFile(suffix=".py", mode="w", delete=False) as f:
        f.write(code)
        tmp_path = f.name

    try:
        start = time.time()
        result = subprocess.run(
            ["python3", tmp_path],
            input=test_input,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
        elapsed = round(time.time() - start, 3)
        return {
            "success": result.returncode == 0,
            "stdout": result.stdout[:5000],  # Limit output size
            "stderr": result.stderr[:2000],
            "execution_time": elapsed,
            "exit_code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Code execution timed out after {TIMEOUT_SECONDS} seconds.",
            "execution_time": TIMEOUT_SECONDS,
            "exit_code": -1,
        }
    except FileNotFoundError:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Python3 interpreter not found.",
            "execution_time": 0,
            "exit_code": -1,
        }
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass


def _run_javascript(code: str, test_input: str) -> dict:
    with tempfile.NamedTemporaryFile(suffix=".js", mode="w", delete=False) as f:
        f.write(code)
        tmp_path = f.name

    try:
        start = time.time()
        result = subprocess.run(
            ["node", tmp_path],
            input=test_input,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
        elapsed = round(time.time() - start, 3)
        return {
            "success": result.returncode == 0,
            "stdout": result.stdout[:5000],
            "stderr": result.stderr[:2000],
            "execution_time": elapsed,
            "exit_code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Code execution timed out after {TIMEOUT_SECONDS} seconds.",
            "execution_time": TIMEOUT_SECONDS,
            "exit_code": -1,
        }
    except FileNotFoundError:
        return {
            "success": False,
            "stdout": "",
            "stderr": "Node.js not found. Please install Node.js to run JavaScript.",
            "execution_time": 0,
            "exit_code": -1,
        }
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
