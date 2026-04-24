import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import normalize
from sklearn.metrics import silhouette_score
from collections import Counter
import cv2
import torch
import torchvision.models as models
import torchvision.transforms as transforms

_device = torch.device('cpu')

_mobilenet = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.IMAGENET1K_V1)
_feature_extractor = torch.nn.Sequential(*list(_mobilenet.children())[:-1])
_feature_extractor.eval()
_feature_extractor.to(_device)

_transform = transforms.Compose([
    transforms.ToPILImage(),
    transforms.Resize((112, 112)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])


def group_products(image, detections, num_clusters=None):
    if not detections:
        return []

    h_img, w_img = image.shape[:2]
    spatial_features = []
    crop_tensors = []

    for det in detections:
        x1, y1, x2, y2 = det['bbox']
        cx = ((x1 + x2) / 2) / w_img
        cy = ((y1 + y2) / 2) / h_img
        spatial_features.append([cx * 0.10, cy * 0.10])

        bx1, by1 = max(0, int(x1)), max(0, int(y1))
        bx2, by2 = min(w_img, int(x2)), min(h_img, int(y2))

        if bx2 > bx1 and by2 > by1 and (bx2 - bx1) >= 8 and (by2 - by1) >= 8:
            roi = image[by1:by2, bx1:bx2]
            rgb = cv2.cvtColor(roi, cv2.COLOR_BGR2RGB)
            crop_tensors.append(_transform(rgb))
        else:
            crop_tensors.append(torch.zeros(3, 112, 112))

    batch = torch.stack(crop_tensors).to(_device)
    with torch.no_grad():
        embeddings = _feature_extractor(batch)
    embeddings = embeddings.squeeze(-1).squeeze(-1).numpy()

    norms = np.linalg.norm(embeddings, axis=1, keepdims=True) + 1e-8
    embeddings = embeddings / norms

    spatial_arr = np.array(spatial_features)
    features = np.concatenate([spatial_arr, embeddings], axis=1)
    n_samples = len(features)

    if n_samples == 0:
        return detections

    features = normalize(features)

    if num_clusters is None:
        if n_samples <= 2:
            k = 1
        elif n_samples <= 4:
            k = 2
        else:
            best_k = 2
            best_score = -1
            max_k = min(n_samples - 1, max(int(n_samples / 2.5), 4), 20)

            for test_k in range(2, max_k + 1):
                km = KMeans(n_clusters=test_k, random_state=42, n_init=5)
                lbls = km.fit_predict(features)
                if len(set(lbls)) < 2:
                    continue
                sil = silhouette_score(features, lbls, sample_size=min(n_samples, 150))
                biased = sil + test_k * 0.004
                if biased > best_score:
                    best_score = biased
                    best_k = test_k

            k = best_k
    else:
        k = max(1, min(num_clusters, n_samples))

    if k == 1:
        for det in detections:
            det['group_id'] = 0
        return detections

    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = kmeans.fit_predict(features)

    label_counts = Counter(labels.tolist())
    centroids = kmeans.cluster_centers_

    final_labels = labels.copy()
    for i, label in enumerate(labels):
        if label_counts[label] == 1:
            distances = np.linalg.norm(centroids - features[i], axis=1)
            for nearest in np.argsort(distances):
                if label_counts[int(nearest)] > 1:
                    final_labels[i] = int(nearest)
                    break

    for i, det in enumerate(detections):
        det['group_id'] = int(final_labels[i])

    return detections
