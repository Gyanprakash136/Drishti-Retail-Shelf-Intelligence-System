import torch
from ultralytics import YOLO
import cv2
import numpy as np

print("Loading YOLOv8n model...")
model = YOLO('yolov8n.pt')

TILE_SIZE    = 640
TILE_OVERLAP = 0.25
CONF_THRESH  = 0.18
NMS_IOU      = 0.40


def _iou(boxA, boxB):
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2])
    yB = min(boxA[3], boxB[3])
    inter = max(0, xB - xA) * max(0, yB - yA)
    if inter == 0:
        return 0.0
    areaA = (boxA[2]-boxA[0]) * (boxA[3]-boxA[1])
    areaB = (boxB[2]-boxB[0]) * (boxB[3]-boxB[1])
    return inter / (areaA + areaB - inter)


def _nms(detections, iou_threshold=NMS_IOU):
    if not detections:
        return []
    detections = sorted(detections, key=lambda d: d['confidence'], reverse=True)
    kept = []
    for det in detections:
        if not any(_iou(det['bbox'], k['bbox']) > iou_threshold for k in kept):
            kept.append(det)
    return kept


def _generate_tiles(h, w):
    stride = int(TILE_SIZE * (1 - TILE_OVERLAP))
    tiles = []
    y = 0
    while y < h:
        x = 0
        while x < w:
            x2 = min(x + TILE_SIZE, w)
            y2 = min(y + TILE_SIZE, h)
            x1 = max(0, x2 - TILE_SIZE)
            y1 = max(0, y2 - TILE_SIZE)
            tiles.append((x1, y1, x2, y2))
            if x2 == w:
                break
            x += stride
        if y2 == h:
            break
        y += stride
    return tiles


def detect_products(image_path):
    image = cv2.imread(image_path)
    if image is None:
        raise ValueError(f"Could not read image at path: {image_path}")

    h, w = image.shape[:2]

    if h <= TILE_SIZE and w <= TILE_SIZE:
        results = model(image, verbose=False, conf=CONF_THRESH, iou=NMS_IOU, agnostic_nms=True)
        detections = []
        for result in results:
            for box in result.boxes:
                b = box.xyxy[0].tolist()
                detections.append({"bbox": [int(x) for x in b], "confidence": float(box.conf[0].item())})
        return image, detections

    tiles = _generate_tiles(h, w)
    all_detections = []

    for (tx1, ty1, tx2, ty2) in tiles:
        tile = image[ty1:ty2, tx1:tx2]
        results = model(tile, verbose=False, conf=CONF_THRESH, iou=NMS_IOU, agnostic_nms=True)
        for result in results:
            for box in result.boxes:
                bx1, by1, bx2, by2 = box.xyxy[0].tolist()
                all_detections.append({
                    "bbox": [int(bx1+tx1), int(by1+ty1), int(bx2+tx1), int(by2+ty1)],
                    "confidence": float(box.conf[0].item())
                })

    return image, _nms(all_detections)
