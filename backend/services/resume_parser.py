"""Resume parser: extract text from uploaded PDF files."""
import io


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using PyPDF2."""
    try:
        import PyPDF2
        reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        text_parts = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text.strip())
        return "\n".join(text_parts)
    except ImportError:
        return _extract_text_fallback(file_bytes)
    except Exception as e:
        return f"Error extracting PDF: {str(e)}"


def _extract_text_fallback(file_bytes: bytes) -> str:
    """Try to extract raw text from PDF bytes as fallback."""
    try:
        text = file_bytes.decode("latin-1", errors="ignore")
        # Extract printable ASCII content
        import re
        words = re.findall(r"[A-Za-z][A-Za-z\s,.\-:()]{4,}", text)
        return " ".join(words[:500])
    except Exception:
        return ""
