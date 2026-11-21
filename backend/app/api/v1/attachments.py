import os
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import FileResponse
from app.services.document_processor import document_processor, STORAGE_DIR
from app.schemas.chat import AttachmentMetadata
from app.db.session import AsyncSessionLocal
from app.db.models import Attachment

router = APIRouter(prefix="/attachments", tags=["Attachments"])

@router.post("/upload", response_model=AttachmentMetadata)
async def upload_attachment(
    file: UploadFile = File(...),
    conversation_id: Optional[str] = Form(None),
    user_id: Optional[str] = Form("default_user")
):
    """
    Uploads and processes an image, document, or video attachment.
    Performs security validation, text/frame extraction, and returns metadata.
    """
    try:
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        processed = document_processor.process_file_bytes(
            file_bytes=content,
            filename=file.filename or "uploaded_asset",
            conversation_id=conversation_id
        )

        # If conversation_id is provided, save record to database
        if conversation_id:
            try:
                async with AsyncSessionLocal() as session:
                    db_att = Attachment(
                        id=processed["id"],
                        conversation_id=conversation_id,
                        user_id=user_id or "default_user",
                        file_name=processed["file_name"],
                        file_type=processed["file_type"],
                        mime_type=processed["mime_type"],
                        storage_path=processed["storage_path"],
                        file_size=processed["file_size"]
                    )
                    session.add(db_att)
                    await session.commit()
            except Exception as e:
                # Non-fatal if DB is initializing; the file is still saved and processed
                pass

        return AttachmentMetadata(**processed)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process attachment: {str(e)}")

@router.get("/{filename}")
async def get_attachment_file(filename: str):
    """
    Serves stored attachments with security path checking.
    """
    safe_name = Path(filename).name
    file_path = STORAGE_DIR / safe_name
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Attachment file not found.")

    ext = file_path.suffix.lower()
    from app.services.document_processor import ALLOWED_EXTENSIONS
    mime = ALLOWED_EXTENSIONS.get(ext, "application/octet-stream")

    return FileResponse(
        path=str(file_path),
        media_type=mime,
        filename=safe_name
    )
