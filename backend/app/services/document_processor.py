import os
import io
import csv
import uuid
import base64
import logging
from pathlib import Path
from typing import Dict, Any, Optional, List, Tuple
from PIL import Image

logger = logging.getLogger(__name__)

# Supported file categories & MIME types
ALLOWED_EXTENSIONS = {
    # Images
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    # Documents
    ".pdf": "application/pdf",
    ".txt": "text/plain",
    ".csv": "text/csv",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    # Videos
    ".mp4": "video/mp4",
    ".mov": "video/quicktime",
    ".webm": "video/webm"
}

MAX_FILE_SIZES = {
    "image": 25 * 1024 * 1024,      # 25 MB
    "document": 30 * 1024 * 1024,   # 30 MB
    "video": 50 * 1024 * 1024       # 50 MB
}

STORAGE_DIR = Path(__file__).resolve().parent.parent.parent / "storage" / "attachments"
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

class DocumentProcessor:
    """
    Multimodal Document, Image, and Video Processor for LAVENORA.
    Extracts text, processes vision bytes, samples video frames, and enforces security.
    """

    @staticmethod
    def classify_file(filename: str) -> Tuple[str, str]:
        """Returns (file_type, mime_type) based on extension."""
        ext = Path(filename).suffix.lower()
        mime = ALLOWED_EXTENSIONS.get(ext)
        if not mime:
            raise ValueError(f"File type '{ext}' is not supported. Supported: JPG, PNG, WEBP, PDF, TXT, DOCX, CSV, XLSX, MP4, MOV, WEBM.")

        if mime.startswith("image/"):
            return "image", mime
        elif mime.startswith("video/"):
            return "video", mime
        else:
            return "document", mime

    @classmethod
    def process_file_bytes(
        cls,
        file_bytes: bytes,
        filename: str,
        conversation_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Validates, saves, extracts content, and prepares multimodal payloads.
        """
        file_type, mime_type = cls.classify_file(filename)
        file_size = len(file_bytes)

        # Validate file size
        max_size = MAX_FILE_SIZES.get(file_type, 25 * 1024 * 1024)
        if file_size > max_size:
            max_mb = max_size // (1024 * 1024)
            raise ValueError(f"File exceeds maximum allowed size of {max_mb}MB for {file_type}s.")

        # Save to storage
        unique_id = str(uuid.uuid4())
        ext = Path(filename).suffix.lower()
        safe_filename = f"{unique_id}_{Path(filename).stem[:32]}{ext}"
        save_path = STORAGE_DIR / safe_filename
        with open(save_path, "wb") as f:
            f.write(file_bytes)

        result: Dict[str, Any] = {
            "id": unique_id,
            "file_name": filename,
            "file_type": file_type,
            "mime_type": mime_type,
            "storage_path": str(save_path),
            "url": f"/api/v1/attachments/{safe_filename}",
            "file_size": file_size,
            "base64": None,
            "extracted_text": None,
            "frames": []
        }

        # 1. Image Processing
        if file_type == "image":
            try:
                img = Image.open(io.BytesIO(file_bytes))
                # Auto-orient and optimize if oversized for API vision
                if img.width > 2048 or img.height > 2048:
                    img.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
                    buf = io.BytesIO()
                    fmt = "JPEG" if mime_type == "image/jpeg" else ("PNG" if mime_type == "image/png" else "WEBP")
                    img.save(buf, format=fmt, quality=85)
                    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
                else:
                    b64 = base64.b64encode(file_bytes).decode("utf-8")

                result["base64"] = b64
                result["extracted_text"] = f"[IMAGE ATTACHMENT: {filename} ({img.width}x{img.height})]"
            except Exception as e:
                logger.warning(f"Error processing image {filename}: {e}")
                result["base64"] = base64.b64encode(file_bytes).decode("utf-8")

        # 2. Document Processing
        elif file_type == "document":
            extracted = cls._extract_document_text(file_bytes, ext, filename)
            result["extracted_text"] = extracted
            # If PDF, also attach base64 for native Gemini PDF ingestion
            if ext == ".pdf":
                result["base64"] = base64.b64encode(file_bytes).decode("utf-8")

        # 3. Video Processing
        elif file_type == "video":
            frames, summary = cls._extract_video_frames(str(save_path), filename)
            result["frames"] = frames
            result["extracted_text"] = summary
            # Also attach primary poster frame as base64 image if available
            if frames:
                result["base64"] = frames[0]

        return result

    @classmethod
    def _extract_document_text(cls, file_bytes: bytes, ext: str, filename: str) -> str:
        """Extracts readable text from PDF, DOCX, XLSX, CSV, or TXT."""
        lines = [f"--- [DOCUMENT CONTENT: {filename}] ---"]

        try:
            # PDF
            if ext == ".pdf":
                from pypdf import PdfReader
                reader = PdfReader(io.BytesIO(file_bytes))
                num_pages = len(reader.pages)
                lines.append(f"Total Pages: {num_pages}")
                for idx, page in enumerate(reader.pages[:25]):  # Up to 25 pages
                    text = page.extract_text()
                    if text and text.strip():
                        lines.append(f"\n[Page {idx + 1}]:\n{text.strip()}")

            # DOCX
            elif ext == ".docx":
                import docx
                doc = docx.Document(io.BytesIO(file_bytes))
                for p in doc.paragraphs:
                    if p.text.strip():
                        lines.append(p.text.strip())
                for table in doc.tables:
                    lines.append("\n[Table Data]:")
                    for row in table.rows:
                        row_text = " | ".join(cell.text.strip() for cell in row.cells)
                        lines.append(row_text)

            # XLSX
            elif ext == ".xlsx":
                import openpyxl
                wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
                for sheetname in wb.sheetnames[:4]:
                    sheet = wb[sheetname]
                    lines.append(f"\n[Sheet: {sheetname}] (Max 50 rows)")
                    for row in list(sheet.iter_rows(values_only=True))[:50]:
                        if any(row):
                            clean_row = [str(c) if c is not None else "" for c in row]
                            lines.append(" | ".join(clean_row))

            # CSV
            elif ext == ".csv":
                text_content = file_bytes.decode("utf-8", errors="replace")
                reader = csv.reader(io.StringIO(text_content))
                rows = list(reader)
                lines.append(f"Total Rows: {len(rows)}")
                for r in rows[:60]:
                    lines.append(" | ".join(r))

            # TXT / Code
            else:
                text_content = file_bytes.decode("utf-8", errors="replace")
                lines.append(text_content[:25000])  # Up to 25,000 characters

        except Exception as e:
            lines.append(f"[Notice: Error extracting text from {filename}: {str(e)}]")

        lines.append("--- [END DOCUMENT CONTENT] ---")
        return "\n".join(lines)

    @classmethod
    def _extract_video_frames(cls, video_path: str, filename: str) -> Tuple[List[str], str]:
        """
        Extracts sample keyframes from video using OpenCV and formats metadata summary.
        """
        frames: List[str] = []
        summary = f"[VIDEO ATTACHMENT: {filename}]"

        try:
            import cv2
            cap = cv2.VideoCapture(video_path)
            if not cap.isOpened():
                return [], f"[Notice: Video '{filename}' uploaded. Direct frame sampling unavailable.]"

            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
            duration = total_frames / fps if fps > 0 else 0
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

            summary = f"[VIDEO ATTACHMENT: {filename} ({width}x{height}, {duration:.1f}s, {total_frames} frames)]"

            # Sample 3 keyframes: 15%, 50%, 85%
            sample_points = [
                int(total_frames * 0.15),
                int(total_frames * 0.50),
                int(total_frames * 0.85)
            ]

            for frame_idx in sample_points:
                cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
                ret, frame = cap.read()
                if ret:
                    # Resize frame for API vision efficiency
                    h, w = frame.shape[:2]
                    scale = min(1.0, 720 / max(h, w))
                    if scale < 1.0:
                        frame = cv2.resize(frame, (int(w * scale), int(h * scale)))

                    _, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
                    b64 = base64.b64encode(buffer).decode("utf-8")
                    frames.append(b64)

            cap.release()
        except Exception as e:
            logger.warning(f"Error sampling video {filename}: {e}")

        return frames, summary

document_processor = DocumentProcessor()
