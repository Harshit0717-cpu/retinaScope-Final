<div align="center">

# RetinaScope AI

**Explainable retinal screening intelligence**

AI-powered diabetic retinopathy screening and district-level healthcare resource planning.

A research and demonstration platform by **Team Shadow**.

[**Live Platform**](https://retina-scope-final.vercel.app/) · [Research Methodology](https://retina-scope-final.vercel.app/methodology) · [Report an Issue](https://github.com/Harshit0717-cpu/retinaScope-Final/issues)

![Research](https://img.shields.io/badge/Status-Research%20Prototype-245B50?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.11-245B50?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-16-245B50?style=flat-square)
![Inference](https://img.shields.io/badge/Inference-EfficientNet--B0-245B50?style=flat-square)
![API](https://img.shields.io/badge/API-FastAPI-245B50?style=flat-square)

</div>

---

## Overview

RetinaScope AI brings retinal image classification, visual model explanations and screening resource planning into a single web-based research workspace. It explores how machine learning can support the review of retinal fundus photographs while keeping model limitations and professional oversight visible.

The application pairs a Next.js interface with a FastAPI inference service and an EfficientNet-B0 model. Beyond individual image analysis, the platform includes a district-level planning layer for exploring screening demand, estimated capacity and potential resource gaps.

> [!IMPORTANT]
> RetinaScope AI is a research and demonstration prototype. It is not a medical device, a validated clinical diagnostic system or a replacement for professional eye examination. Do not upload identifiable patient data to the public demonstration.

## Live deployment

| Resource | Access |
| :--- | :--- |
| Screening workspace | [retina-scope-final.vercel.app](https://retina-scope-final.vercel.app/) |
| Research methodology and limitations | [Read the methodology](https://retina-scope-final.vercel.app/methodology) |
| Source repository | [GitHub](https://github.com/Harshit0717-cpu/retinaScope-Final) |
| Frontend hosting | Vercel |
| Inference service hosting | Railway |

## Core capabilities

| Capability | Description |
| :--- | :--- |
| **Retinal image classification** | EfficientNet-B0 predicts one of five diabetic retinopathy severity classes from a fundus image. |
| **Dual-eye analysis** | Supports independent review and comparison of left-eye and right-eye images. |
| **Explainable AI** | Grad-CAM highlights image regions that contributed to the model prediction. |
| **Referable DR flag** | The inference service flags predicted grades 2–4 for research workflow demonstration. |
| **Screening reports** | Backend endpoints generate single-eye and dual-eye PDF reports from supplied case details and screening outputs. |
| **District-level planning** | Explores estimated screening demand, capacity, gaps and priority categories using project data. |
| **Interactive interface** | Responsive research workspace with light/dark themes and accessible methodology documentation. |

## System architecture

```mermaid
flowchart LR
    U[Research user] --> F[Next.js web interface]
    F --> A[FastAPI inference service]
    A --> P[Image preprocessing]
    P --> M[EfficientNet-B0]
    M --> C[Five-class prediction]
    M --> G[Grad-CAM explanation]
    C --> R[Screening output]
    G --> R
    R --> F
    F --> D[District planning interface]
    A --> PDF[PDF report endpoints]
```

The frontend is deployed separately from the CPU-based inference service. Model weights remain on the backend; image analysis is performed through API requests.

## Machine learning methodology

| Component | Implementation |
| :--- | :--- |
| Input | Retinal fundus photographs (JPG, JPEG, PNG) |
| Preprocessing | Resize to 224 × 224, CLAHE, light denoising and normalization |
| Model | EfficientNet-B0, implemented using PyTorch and timm |
| Output | Five-class DR classification, class scores and referable DR flag |
| Explainability | Gradient-weighted Class Activation Mapping (Grad-CAM) |
| Runtime | CPU inference with the saved model checkpoint |

### Severity classification

| Grade | Model output |
| :---: | :--- |
| 0 | No DR |
| 1 | Mild DR |
| 2 | Moderate DR |
| 3 | Severe DR |
| 4 | Proliferative DR |

### Internal validation

| Metric | Project-reported result |
| :--- | ---: |
| Validation accuracy | 80.08% |
| Macro F1 | 0.6486 |

These values are reported in the project's [research methodology](https://retina-scope-final.vercel.app/methodology). They describe internal validation, not independent clinical performance. External testing, calibration, image-quality evaluation and prospective clinical assessment remain necessary. Model confidence is not a calibrated probability of disease; Grad-CAM is not a verified lesion annotation.

## Technology stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, Motion, Lenis |
| Backend | Python 3.11, FastAPI, Uvicorn |
| Machine learning | PyTorch, torchvision, timm, OpenCV, NumPy, Pillow |
| Explainability | Grad-CAM |
| Reporting | ReportLab |
| Infrastructure | Docker, Vercel, Railway |

## Repository layout

```text
retinaScope-Final/
├── frontend/                  Next.js application
│   ├── app/                   Pages, styles and SEO metadata
│   ├── lib/                   Frontend API integration
│   └── public/                Static assets and planning data
├── backend/                   FastAPI application
│   ├── main.py                API routes
│   ├── model.py               Model loading and inference setup
│   ├── preprocessing.py       Image preprocessing
│   ├── gradcam.py             Model explanations
│   ├── reports.py             PDF report generation
│   └── district_planning.py   Planning utilities
├── models/                    Saved checkpoints (separate rights review)
├── district_shapes/           Geospatial assets (separate rights review)
├── planning_data.csv          Planning inputs
├── train.py                   Training script
├── train_full.py              Full-training script
├── app.py                     Earlier Streamlit interface
├── Start%20RetinaScope.bat     One-click Windows launcher
├── Dockerfile                 CPU backend container
├── requirements-backend.txt   Backend dependencies
└── requirements.txt           Additional research dependencies
```

## Quick start (Windows)

**Prerequisites:** Git, Python 3.11 and a Node.js version supported by Next.js 16. Use authorized model assets and de-identified demonstration images only. The launcher requires `models/efficientnet_b0_best.pth`; see [third-party notices](THIRD_PARTY_NOTICES.md).

```powershell
git clone https://github.com/Harshit0717-cpu/retinaScope-Final.git
cd retinaScope-Final
```

Double-click `Start%20RetinaScope.bat` in the repository root, or run:

```powershell
.\Start%20RetinaScope.bat
```

The launcher creates `venv` if needed, installs missing Python and Node.js dependencies, starts FastAPI and Next.js, and opens the browser. The first run may take longer while dependencies download. Keep both server windows open; if the browser opens before setup completes, refresh once both servers are running.

**Local workspace:** [http://127.0.0.1:3000](http://127.0.0.1:3000) · **API docs:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

> The launcher is for Windows local development. Vercel and Railway retain their own deployment configurations.

## Optional Redis acceleration

Set the backend environment variable `REDIS_URL` to a private Redis connection
string and restart FastAPI. On Railway, reference the Redis service variable
from the backend service. Use TLS (`rediss://`) across untrusted networks.
Keep credentials and key material out of git and all `NEXT_PUBLIC_*` settings.
For a local Redis instance, use `redis://127.0.0.1:6379/0`. In an existing
Windows environment, install the two new packages with
`python -m pip install redis==8.2.1 cryptography==50.0.0`.

- One worker can use the default random secret. It rotates at restart.
  To share cache entries across workers, set the same secret
  `RETINASCOPE_CACHE_KEY` on each backend. Generate one with
  `python -c "import secrets; print(secrets.token_hex(32))"`.
- Each entry expires after 10 minutes. It contains encrypted class scores
  and Grad-CAM activation masks. Treat these derivatives as sensitive.
  Use a dedicated private Redis instance with persistence disabled and bounded
  memory. No uploaded image, filename, RGB overlay, patient field or PDF is cached.
- An HMAC over the ordered preprocessed inputs is scoped to the model checkpoint.
  A matching prediction and PDF request share the inference step. Each PDF
  is rendered afresh. Bump the key prefix if model or Grad-CAM semantics change.
- Without Redis, on an expired or invalid entry, or during an outage, the same
  prediction path runs locally. Redis failures trigger a 15-second cooldown.

Run `python -m unittest backend.test_inference_cache` from the repository root.
For the frontend, run `npm ci`, `npm run lint` and `npm run build` in
`frontend/`. Configure `NEXT_PUBLIC_RETINASCOPE_PREDICT_URL` with the full
`/api/predict` URL before building for live screens. Without this setting,
the single-eye sample remains available. Use only authorized demonstration
images. The district data loads as the planning section approaches the viewport.

## API reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/api/health` | Service and model status |
| POST | `/api/predict` | Single-eye inference |
| POST | `/api/predict/dual` | Dual-eye inference |
| POST | `/api/report` | Single-eye PDF report |
| POST | `/api/report/dual` | Dual-eye PDF report |

Request schemas and supported fields are available through the FastAPI `/docs` interface when the backend is running.

## Responsible use and data provenance

- Use authorized, de-identified demonstration images. The live interface sends images to the hosted inference service.
- Treat all predictions and explanations as research outputs requiring professional review.
- District-level planning estimates are illustrative project inputs, not independently verified clinical service inventories.
- The training script references the [APTOS 2019 Blindness Detection](https://www.kaggle.com/competitions/aptos2019-blindness-detection) dataset. Its competition data is governed by separate terms; this repository does not grant redistribution or commercial-use rights to that data.
- Model checkpoints, geospatial files, planning inputs and external assets require separate provenance and rights verification. See [Third-party notices](THIRD_PARTY_NOTICES.md).

## Contributing

Technical feedback and contributions are welcome. Open an issue describing the proposed change, reproducible bug or research limitation before submitting substantial changes. Keep patient information, credentials, restricted datasets and model artifacts without verified redistribution rights out of issues and pull requests.

## License

The original source code and associated original documentation that the copyright holders are authorized to license are offered under the [MIT License](LICENSE). The license does not grant rights to third-party software, datasets, pretrained or trained model weights, geospatial assets, planning data, or other materials whose rights are governed separately. See [Third-party notices](THIRD_PARTY_NOTICES.md). Contributor authorization and artifact-specific redistribution rights should be confirmed before an open-source release announcement.

## Research references

- Tan, M. and Le, Q. V. [EfficientNet: Rethinking Model Scaling for Convolutional Neural Networks](https://proceedings.mlr.press/v97/tan19a.html), ICML 2019.
- Selvaraju, R. R. et al. [Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization](https://arxiv.org/abs/1610.02391).
- [APTOS 2019 Blindness Detection — competition and data access](https://www.kaggle.com/competitions/aptos2019-blindness-detection).

---

<div align="center">

**RetinaScope AI · Team Shadow**

Research in explainable retinal intelligence and responsible healthcare technology.

[Explore the platform](https://retina-scope-final.vercel.app/) · [Read the methodology](https://retina-scope-final.vercel.app/methodology)

</div>
