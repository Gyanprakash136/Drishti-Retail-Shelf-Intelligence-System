FROM python:3.10-slim

WORKDIR /app

# Install system dependencies for OpenCV and PostgreSQL
# Note: libgl1-mesa-glx is obsolete on Debian trixie. Using libgl1 instead.
# opencv-python-headless does not require display/GL libraries.
RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Run a quick script to precache YOLOv8 weights (avoids download on first request)
RUN python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"

COPY . .

# Environment Variables configured for Docker Compose overrides
ENV DB_HOST=db
ENV DB_NAME=shop_ai
ENV DB_USER=postgres
ENV DB_PASS=postgres

EXPOSE 5000

CMD ["python", "app.py"]
