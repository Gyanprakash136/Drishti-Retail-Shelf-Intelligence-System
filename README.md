<div align="center">

<h1>🔍 Drishti — Retail Shelf Intelligence System</h1>

<p><em>दृष्टि · Hindi for <strong>Vision</strong></em></p>

<p>An end-to-end computer vision pipeline that transforms raw retail shelf photographs into structured brand-group analytics — entirely on CPU.</p>

<br/>

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.0-000000?style=for-the-badge&logo=flask&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![YOLOv8](https://img.shields.io/badge/YOLOv8n-Ultralytics-FF6B00?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)

</div>

---

## Table of Contents

- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Detection Pipeline](#detection-pipeline)
  - [Tiled Inference](#tiled-inference)
  - [Neural Grouping](#neural-grouping)
- [Tech Stack](#tech-stack)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Local Setup](#local-setup)
  - [Docker (Recommended)](#docker-recommended)
- [Performance](#performance)
- [Design Decisions](#design-decisions)
- [Future Roadmap](#future-roadmap)

---

## Overview

**Drishti** is a production-grade retail shelf analysis system built for edge deployment. It accepts a shelf photograph as input and returns:

- A **count and bounding box** for every detected product
- An **automated brand-group label** assigned via semantic visual clustering
- A **colour-annotated output image** highlighting each product and its group
- **Persisted analytics** queryable through a REST API

The pipeline runs entirely on CPU with no GPU dependency, making it compatible with standard retail hardware and edge compute nodes.

---

## System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                        Input                             │
│                    Shelf Image (JPG/PNG/AVIF)            │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│                  Detection Layer                         │
│    YOLOv8n — Tiled Inference (640×640, 25% overlap)     │
│    → Bounding box coordinates mapped to full resolution  │
│    → Greedy NMS to deduplicate cross-tile boxes          │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│                Feature Extraction Layer                  │
│    MobileNetV3-Small — 576-dim visual embeddings         │
│    → All crops processed in a single batched pass        │
│    → Spatial position encoded at 10% soft weight         │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│                  Clustering Layer                        │
│    KMeans + Silhouette Scoring                           │
│    → Optimal K discovered automatically                  │
│    → Singletons reassigned to nearest centroid           │
└───────────────────────────┬──────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────┐
│              Output & Persistence Layer                  │
│    OpenCV — Annotated image rendering                    │
│    PostgreSQL — Detection metadata storage               │
│    Flask REST API + React Web Dashboard                  │
└──────────────────────────────────────────────────────────┘
```

![System Architecture Diagram](docs/image.png)

---

## Detection Pipeline

### Tiled Inference

Standard single-pass YOLOv8 inference compresses wide shelf images to a fixed 640×640 input via letterboxing. This causes severe resolution loss at image boundaries, causing products in corners and bottom shelf rows to be missed.

Drishti addresses this with a **sliding-window tiling strategy**:

| Step | Detail |
|------|--------|
| **Tile generation** | Image divided into 640×640 tiles with 25% stride overlap |
| **Per-tile inference** | YOLOv8n runs at native resolution on each tile independently |
| **Coordinate remapping** | Bounding boxes translated from tile-local space to full image space |
| **Deduplication** | Greedy Non-Maximum Suppression (NMS) removes duplicate boxes spanning tile boundaries |

This approach recovers detections that single-pass inference consistently misses, with no increase in model size.

### Neural Grouping

Each detected product crop is forwarded through **MobileNetV3-Small** (classification head removed) to extract a 576-dimensional visual embedding, capturing texture, shape, and packaging patterns.

**Feature vector construction per detection:**

```
f = [cx × 0.10,  cy × 0.10,  embedding(576)]
```

Spatial position is weighted at 10% of its normalised value, acting as a soft tie-breaker between products at different shelf positions. Visual identity dominates the embedding space.

**Cluster count selection:**

- Silhouette Score evaluated over the range `[2, n / 2.5]`
- A mild K-bias of `+0.004 × k` is applied to counteract Silhouette's natural tendency to favour under-counted solutions
- Singleton clusters (size = 1) are post-processed by reassignment to their nearest non-singleton centroid

---

## Tech Stack

| Layer | Component | Technology |
|-------|-----------|------------|
| **Object Detection** | Tiled product detection | YOLOv8n (Ultralytics) |
| **Feature Extraction** | Per-product visual embeddings | MobileNetV3-Small (PyTorch) |
| **Clustering** | Automated brand group discovery | KMeans + Silhouette Score (scikit-learn) |
| **Visualisation** | Annotated output image | OpenCV |
| **API** | REST endpoints | Flask 3.0 + Flask-CORS |
| **Database** | Detection metadata storage | PostgreSQL 15 |
| **Frontend** | Interactive web dashboard | React 18 + Vite |
| **Containerisation** | Multi-service orchestration | Docker Compose |

---

## API Reference

### `POST /detect`

Accepts a shelf image and runs the full detection pipeline.

**Request**

```http
POST /detect
Content-Type: multipart/form-data

image=<file>
```

**Response `200 OK`**

```json
{
  "status": "success",
  "num_detections": 115,
  "detections": [
    {
      "bbox": [120, 80, 240, 360],
      "confidence": 0.84,
      "group_id": 3
    }
  ],
  "brand_summary": {
    "group_0": 15,
    "group_1": 12
  },
  "visualized_image_url": "http://localhost:5000/output/result_<uuid>.jpg",
  "processing_time_ms": 1207
}
```

**Error Responses**

| Status | Reason |
|--------|--------|
| `400 Bad Request` | No image provided or empty filename |
| `500 Internal Server Error` | Pipeline failure during processing |

---

### `GET /analytics`

Returns aggregated detection statistics across all images processed since deployment.

**Response `200 OK`**

```json
{
  "total_images_processed": 24,
  "total_detections": 2760,
  "group_distribution": {
    "group_0": 840,
    "group_1": 1020
  }
}
```

---

### `GET /output/<filename>`

Serves a processed, annotated output image by filename.

---

## Database Schema

Detection metadata is persisted in PostgreSQL. Raw uploads and annotated output images are stored on the filesystem under `uploads/` and `outputs/` respectively.

```sql
CREATE TABLE images (
    image_id   UUID PRIMARY KEY,
    file_path  TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE detections (
    id         SERIAL PRIMARY KEY,
    image_id   UUID REFERENCES images(image_id),
    bbox       INTEGER[],
    confidence FLOAT,
    group_id   INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Project Structure

```
drishti/
├── backend/
│   ├── app.py              # Flask application & API route definitions
│   ├── detector.py         # Tiled YOLOv8n inference engine
│   ├── grouping.py         # MobileNetV3 embedding + KMeans clustering
│   ├── visualizer.py       # OpenCV bounding box annotation & image export
│   ├── database.py         # PostgreSQL connection & query helpers
│   ├── requirements.txt    # Python dependencies
│   ├── Dockerfile          # Backend container (weights pre-cached at build)
│   ├── uploads/            # Incoming shelf images (runtime, gitignored)
│   └── outputs/            # Annotated result images (runtime, gitignored)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── ServicesPage.jsx
│   │   │   ├── UploadPanel.jsx
│   │   │   ├── CameraPanel.jsx
│   │   │   └── ResultPanel.jsx
│   │   ├── services/
│   │   │   └── ApiService.js   # Axios wrappers for all backend calls
│   │   └── index.css
│   ├── Dockerfile              # Nginx-based production container
│   └── vite.config.js
├── docs/
│   └── image.png               # Architecture diagram
├── docker-compose.yml          # Full-stack orchestration
└── README.md
```

---

## Getting Started

### Prerequisites

| Tool | Minimum Version |
|------|----------------|
| Python | 3.10 |
| Node.js | 18 |
| PostgreSQL | 14 |
| Docker + Compose | Latest stable |

---

### Local Setup

#### 1. Database

```bash
psql postgres
```
```sql
CREATE DATABASE shop_ai;
\q
```

#### 2. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

> The server starts on **`http://localhost:5000`**.  
> On first run, YOLOv8n weights (~6 MB) are downloaded automatically and MobileNetV3-Small weights (~10 MB) are fetched from the PyTorch cache.

#### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

> The web interface is served at **`http://localhost:5173`**.

---

### Docker (Recommended)

Launch the entire stack — frontend, backend, and database — with a single command:

```bash
docker-compose up --build
```

| Service | URL |
|---------|-----|
| React frontend (Nginx) | http://localhost:5173 |
| Flask REST API | http://localhost:5000 |
| PostgreSQL | localhost:5432 |

> **Note:** The backend Dockerfile pre-caches YOLOv8n weights during the image build step, eliminating redundant downloads on every container restart.

To stop and remove all containers:

```bash
docker-compose down
```

To also remove persisted volumes (database + uploaded images):

```bash
docker-compose down -v
```

---

## Performance

All benchmarks measured on **Apple M-series CPU** with no GPU acceleration.

| Pipeline Stage | Typical Latency |
|----------------|-----------------|
| Tiled YOLOv8n detection (4 tiles, ~40 products) | ~950 ms |
| MobileNetV3-Small batch embedding (40 crops) | ~400 ms |
| Silhouette K-selection | ~50 ms |
| **Total end-to-end** | **~1,200 ms** |

---

## Design Decisions

<details>
<summary><strong>Why YOLOv8n over YOLOv8m / YOLOv8l?</strong></summary>

For retail shelf detection, inference throughput matters more than marginal accuracy improvements. YOLOv8n delivers adequate recall at significantly lower latency, and its 6 MB weight footprint is compatible with edge devices and constrained environments. Larger variants provide diminishing returns for this domain.

</details>

<details>
<summary><strong>Why tiled inference instead of full-image inference?</strong></summary>

Single-pass inference compresses wide shelf images to 640×640, causing products at image boundaries to occupy too few pixels for reliable detection. Tiling preserves the full native resolution across the entire shelf without requiring a larger or more expensive model.

</details>

<details>
<summary><strong>Why MobileNetV3 over colour histograms?</strong></summary>

Colour histograms cannot distinguish two products with different branding but a similar dominant colour (e.g., two beverages with red labels). MobileNetV3 embeddings encode packaging texture, label typography, shape, and structural patterns, making grouping semantically meaningful rather than purely chromatic.

</details>

<details>
<summary><strong>Why KMeans over DBSCAN or hierarchical clustering?</strong></summary>

KMeans is deterministic, bounded in runtime complexity, and well-suited to the compact, roughly spherical cluster geometry produced by the MobileNetV3 embedding space. Silhouette-based K selection eliminates the need for any manually tuned hyperparameter, while remaining computationally cheap.

</details>

---

## Future Roadmap

- [ ] Export YOLOv8n to **ONNX / OpenVINO** for accelerated CPU inference on Intel hardware
- [ ] Replace KMeans with **HDBSCAN** for density-aware cluster discovery on irregular or sparse shelves
- [ ] Integrate lightweight object tracking (**SORT / ByteTrack**) to enable real-time video shelf monitoring
- [ ] Add a **background task queue** (Celery + Redis) for batch image ingestion and async processing
- [ ] Build a **planogram compliance checker** to flag missing or misplaced product facings against a reference layout
- [ ] Expose **Prometheus metrics** endpoint for production observability

---

<div align="center">

Built with ❤️ · **Drishti** · Retail Shelf Intelligence

</div>
