
import base64
import json
import os
import logging
from threading import Lock
from contextlib import asynccontextmanager
from io import BytesIO

import numpy as np
import torch

from PIL import Image, UnidentifiedImageError

from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool

from backend.model import load_model, CLASS_NAMES, MODEL_PATH
from backend.preprocessing import preprocess_image
from backend.gradcam import attention_mask, render_heatmap

from backend.reports import (
    generate_screening_report,
    generate_dual_eye_report
)


# ============================================================
# APPLICATION LIFESPAN
# ============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Loading RetinaScope EfficientNet-B0...")

    app.state.model = load_model()

    app.state.model_lock = Lock()
    app.state.cache = None
    if os.getenv("REDIS_URL"):
        try:
            from backend.inference_cache import open_cache
            app.state.cache = open_cache(MODEL_PATH)
        except ImportError:
            logging.getLogger("uvicorn.error").warning(
                "Install requirements-backend.txt to enable Redis. Using uncached inference."
            )
    try:
        yield
    finally:
        if app.state.cache is not None:
            app.state.cache.client.close()


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="RetinaScope API",
    description="AI-powered Diabetic Retinopathy Screening API",
    version="1.0.0",
    lifespan=lifespan
)


# ============================================================
# CORS CONFIGURATION
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://retina-scope-final.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ============================================================
# IMAGE PROCESSING
# ============================================================

def decode_eye(image_bytes):
    try:
        with Image.open(BytesIO(image_bytes)) as source:
            original = source.convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(400, "Invalid or corrupted image file.")
    return original, *preprocess_image(original)


async def process_eye_upload(uploaded_file: UploadFile):
    filename = uploaded_file.filename or ""
    if not filename.lower().endswith((".jpg", ".jpeg", ".png")):
        raise HTTPException(400, "Only JPG, JPEG and PNG images are supported.")
    limit = 20 * 1024 * 1024
    data = await uploaded_file.read(limit + 1)
    if not data:
        raise HTTPException(400, "Uploaded image is empty.")
    if len(data) > limit:
        raise HTTPException(413, "Choose an image no larger than 20 MB.")
    return await run_in_threadpool(decode_eye, data)


def screen_batch(eyes):
    """Predict and report share the same inference, with right eye first."""
    tensors = [item[2] for item in eyes]
    batch = torch.cat(tensors, dim=0) if len(eyes) > 1 else tensors[0]
    cache = app.state.cache
    key = cache.key(batch.numpy()) if cache else None
    output = cache.read(key, len(eyes)) if cache else None
    if output is None:
        model = app.state.model
        # Grad-CAM installs hooks on the shared model. Keep concurrent requests
        # out of those hooks, without blocking the FastAPI event loop.
        with app.state.model_lock:
            with torch.inference_mode():
                scores = torch.softmax(model(batch), dim=1).cpu().numpy()
            masks = np.stack([
                attention_mask(model, tensor, int(scores[i].argmax()))
                for i, tensor in enumerate(tensors)
            ])
        if cache:
            cache.write(key, scores, masks)
    else:
        scores, masks = output

    results = []
    for i, (original, rgb, _) in enumerate(eyes):
        grade = int(scores[i].argmax())
        results.append({
            "image": original,
            "heatmap": render_heatmap(rgb, masks[i]),
            "predicted_class": grade,
            "confidence": float(scores[i, grade]),
            "probabilities": scores[i:i + 1],
        })
    return results


async def screen(*uploads):
    eyes = [await process_eye_upload(upload) for upload in uploads]
    return await run_in_threadpool(screen_batch, eyes)


# ============================================================
# GRAD-CAM ENCODING
# ============================================================

def encode_heatmap(heatmap):

    buffer = BytesIO()

    Image.fromarray(
        heatmap.astype(np.uint8)
    ).save(
        buffer,
        format="PNG"
    )

    buffer.seek(0)

    return base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")


# ============================================================
# PREDICTION RESULT FORMATTER
# ============================================================

def create_prediction_result(filename, eye):
    grade = eye["predicted_class"]
    return {
        "filename": filename,
        "predicted_class": grade,
        "predicted_grade": CLASS_NAMES[grade],
        "confidence": round(eye["confidence"] * 100, 2),
        "referable_dr": grade >= 2,
        "probabilities": {
            CLASS_NAMES[i]: round(float(value) * 100, 2)
            for i, value in enumerate(eye["probabilities"][0])
        },
        "heatmap_base64": encode_heatmap(eye["heatmap"]),
    }


# ============================================================
# PATIENT DATA VALIDATION
# ============================================================

def validate_patient_data(patient, required_fields):

    if not isinstance(patient, dict):

        raise HTTPException(
            status_code=400,
            detail="Patient information must be a JSON object."
        )

    missing_fields = [
        field
        for field in required_fields
        if field not in patient
    ]

    if missing_fields:

        raise HTTPException(
            status_code=400,
            detail={
                "message": "Missing patient information.",
                "missing_fields": missing_fields
            }
        )

    return patient


def parse_patient_data(patient_json):

    try:

        patient = json.loads(patient_json)

    except (json.JSONDecodeError, TypeError):

        raise HTTPException(
            status_code=400,
            detail="Patient field must contain valid JSON."
        )

    if not isinstance(patient, dict):

        raise HTTPException(
            status_code=400,
            detail="Patient information must be a JSON object."
        )

    return patient


# ============================================================
# PDF RESPONSE
# ============================================================

def pdf_response(pdf_bytes, filename):

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Cache-Control": "private, no-store",
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            )
        }
    )


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/api/health")
async def health_check():

    return {
        "status": "healthy",
        "application": "RetinaScope",
        "model_loaded": hasattr(app.state, "model")
    }


# ============================================================
# SINGLE-EYE PREDICTION
# ============================================================

@app.post("/api/predict")
async def predict_single_eye(
    response: Response,
    file: UploadFile = File(...)
):

    response.headers["Cache-Control"] = "private, no-store"
    eye, = await screen(file)
    result = await run_in_threadpool(create_prediction_result, file.filename, eye)

    return {
        "status": "success",
        "mode": "single_eye",
        "result": result
    }


# ============================================================
# DUAL-EYE PREDICTION
# ============================================================

@app.post("/api/predict/dual")
async def predict_dual_eye(
    response: Response,
    right_file: UploadFile = File(...),
    left_file: UploadFile = File(...)
):

    response.headers["Cache-Control"] = "private, no-store"
    right, left = await screen(right_file, left_file)
    right_result = await run_in_threadpool(create_prediction_result, right_file.filename, right)
    left_result = await run_in_threadpool(create_prediction_result, left_file.filename, left)
    right_pred = right["predicted_class"]
    left_pred = left["predicted_class"]

    grade_difference = abs(
        right_pred - left_pred
    )

    return {
        "status": "success",
        "mode": "dual_eye",

        "right_eye": right_result,

        "left_eye": left_result,

        "comparison": {
            "grade_difference": grade_difference,

            "same_grade": grade_difference == 0,

            "higher_severity_eye": (
                "Right Eye"
                if right_pred > left_pred
                else "Left Eye"
                if left_pred > right_pred
                else "Same"
            )
        }
    }


# ============================================================
# SINGLE-EYE PDF REPORT
# ============================================================

@app.post("/api/report")
async def create_single_eye_report(
    file: UploadFile = File(...),
    patient: str = Form(...)
):

    patient_data = parse_patient_data(patient)

    required_fields = [
        "Case ID",
        "Screening Date",
        "Patient Name",
        "Age",
        "Sex",
        "Screening Centre",
        "Eye Examined",
        "Image ID",
        "Diabetes Type",
        "Diabetes Duration",
        "Previous DR",
        "Previous Eye Exam"
    ]

    validate_patient_data(
        patient_data,
        required_fields
    )

    eye, = await screen(file)
    pdf_bytes = await run_in_threadpool(
        generate_screening_report, patient=patient_data, original_image=eye["image"],
        heatmap=eye["heatmap"], probabilities=eye["probabilities"],
        predicted_class=eye["predicted_class"], confidence=eye["confidence"],
    )

    return pdf_response(
        pdf_bytes,
        "RetinaScope_Single_Eye_Report.pdf"
    )


# ============================================================
# DUAL-EYE PDF REPORT
# ============================================================

@app.post("/api/report/dual")
async def create_dual_eye_report(
    right_file: UploadFile = File(...),
    left_file: UploadFile = File(...),
    patient: str = Form(...)
):

    patient_data = parse_patient_data(patient)

    required_fields = [
        "Case ID",
        "Screening Date",
        "Patient Name",
        "Age",
        "Sex",
        "Screening Centre",
        "Right Image ID",
        "Left Image ID",
        "Diabetes Type",
        "Diabetes Duration",
        "Previous DR",
        "Previous Eye Exam"
    ]

    validate_patient_data(
        patient_data,
        required_fields
    )

    right, left = await screen(right_file, left_file)
    pdf_bytes = await run_in_threadpool(
        generate_dual_eye_report, patient=patient_data, right_data=right, left_data=left,
    )

    return pdf_response(
        pdf_bytes,
        "RetinaScope_Dual_Eye_Report.pdf"
    )


# ============================================================
# END OF RETINASCOPE API
# ============================================================
