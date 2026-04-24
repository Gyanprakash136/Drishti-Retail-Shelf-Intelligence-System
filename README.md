# Drishti — Retail Shelf Intelligence System

Drishti is an end-to-end retail shelf analysis pipeline that detects products from shelf images, clusters them into brand groups, and surfaces shelf distribution analytics through a structured API and a web interface.

The name *Drishti* (दृष्टि) is Hindi for *vision*, reflecting the system's purpose: applying computer vision to extract structured insight from retail environments.

---

## System Overview

```
Shelf Image
    │
    ▼
YOLOv8n — Tiled Detection (640×640 sliding window, 25% overlap)
    │
    ▼
MobileNetV3-Small — 576-dim semantic feature extraction (batched, CPU)
    │
    ▼
KMeans + Silhouette Scoring — Optimal brand group discovery
    │
    ▼
OpenCV Visualization + PostgreSQL Metadata Storage
    │
    ▼
REST API (Flask) + React Web Interface
```

The system is designed to run entirely on CPU with no GPU dependency, making it suitable for edge deployment in retail environments.

---

## Architecture

![System Architecture](docs/image.png)

| Layer | Component | Technology |
|---|---|---|
| Detection | Tiled object detection | YOLOv8n (Ultralytics) |
| Feature Extraction | Per-product visual embeddings | MobileNetV3-Small (PyTorch) |
| Clustering | Brand group assignment | KMeans + Silhouette Score (scikit-learn) |
| Visualization | Annotated output image | OpenCV |
| API | REST endpoints | Flask + Flask-CORS |
| Storage | Detection metadata | PostgreSQL |
| Frontend | Web dashboard | React + Vite |
| Containerization | Multi-service orchestration | Docker Compose |

---

## Detection Pipeline

### Tiled Inference

Standard single-pass inference on wide shelf images causes significant downscaling due to YOLOv8's internal 640×640 letterboxing. To preserve full spatial resolution across the entire image:

- The input image is divided into overlapping 640×640 tiles with a 25% stride overlap.
- YOLOv8n runs at native resolution on each tile independently.
- Bounding box coordinates are translated back to the original image space.
- A greedy NMS pass deduplicates boxes that span tile boundaries.

This approach recovers products in corners and bottom shelf rows that are otherwise missed by single-pass inference.

### Neural Grouping

Product crops are passed through the MobileNetV3-Small backbone (classification head removed) to extract 576-dimensional visual embeddings. All crops are processed in a single batched forward pass.

Feature vector per detection:

```
[cx * 0.10, cy * 0.10, embedding(576)]
```

Spatial position is weighted to 10% of its normalized value, serving as a soft tie-breaker. Visual identity dominates the clustering space.

The optimal number of clusters is determined via Silhouette Score evaluated across the range `[2, n/2.5]`, with a mild K-bias of `+0.004 * k` to counteract the natural tendency of Silhouette to prefer under-counted solutions. Singleton clusters are post-processed by reassignment to their nearest non-singleton centroid.

---

## API Reference

### POST /detect

Accepts a shelf image and returns detection results.

**Request**

```
Content-Type: multipart/form-data
Body: image=<file>
```

**Response**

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

### GET /analytics

Returns aggregated detection statistics across all processed images.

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

## Database Schema

Detection metadata is stored in PostgreSQL. Raw images and processed output images are stored on the filesystem.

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

## Running Locally

### Prerequisites

- Python 3.10+
- Node.js 18+
- PostgreSQL 14+

### Database Setup

```bash
psql postgres
CREATE DATABASE shop_ai;
\q
```

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

The server starts on `http://localhost:5000`.

On startup, the YOLOv8n weights are downloaded automatically (~6 MB) and the MobileNetV3-Small weights are loaded from the local PyTorch cache (~10 MB).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The interface is served at `http://localhost:5173`.

---

## Running with Docker

The entire stack — frontend, backend, and database — can be started with a single command.

```bash
docker-compose up --build
```

| Service | Exposed Port |
|---|---|
| React frontend (Nginx) | 5173 |
| Flask API | 5000 |
| PostgreSQL | 5432 |

The backend Dockerfile precaches YOLOv8n weights during the image build step, preventing redundant downloads on container restart.

---

## Performance

All benchmarks measured on Apple M-series CPU, no GPU.

| Stage | Time |
|---|---|
| Tiled YOLOv8n detection (4 tiles) | ~950ms |
| MobileNetV3 batch embedding (40 crops) | ~400ms |
| Silhouette K-selection | ~50ms |
| Total pipeline | ~1,200ms |

---

## Project Structure

```
.
├── backend/
│   ├── app.py              # Flask API
│   ├── detector.py         # Tiled YOLOv8n detection
│   ├── grouping.py         # MobileNetV3 + KMeans grouping
│   ├── visualizer.py       # OpenCV annotation
│   ├── database.py         # PostgreSQL interface
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LandingPage.jsx
│   │   │   └── ServicesPage.jsx
│   │   ├── services/
│   │   │   └── ApiService.js
│   │   └── index.css
│   └── Dockerfile
└── docker-compose.yml
```

---

## Design Decisions

**Why YOLOv8n over larger models?**
For shelf detection tasks, inference speed matters more than marginal accuracy gains. YOLOv8n delivers adequate recall at significantly lower latency than YOLOv8m or YOLOv8l, and its 6 MB weight footprint is compatible with edge devices.

**Why tiled inference instead of full-image inference?**
Single-pass inference compresses wide shelf images to 640×640, causing products at image boundaries to be represented by too few pixels. Tiling solves this without requiring a larger model.

**Why MobileNetV3 over HSV color histograms?**
Color histograms cannot distinguish two bottles with different branding but similar dominant color. MobileNetV3 embeddings encode packaging texture, shape, and label patterns, making grouping semantically meaningful rather than purely chromatic.

**Why KMeans over DBSCAN or hierarchical clustering?**
KMeans is deterministic, predictable in runtime, and well-suited to the compact embedding space produced by MobileNetV3. Silhouette-based K selection eliminates the need for a manually tuned cluster count.

---

## Future Work

- Export YOLOv8n to ONNX or OpenVINO for accelerated CPU inference.
- Replace KMeans with HDBSCAN for density-aware cluster discovery on unstructured shelves.
- Add lightweight object tracking (SORT) for video shelf monitoring.
- Support batch image ingestion via a background task queue.
