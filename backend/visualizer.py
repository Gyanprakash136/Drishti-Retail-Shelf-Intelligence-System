import cv2
import os

# Define some pleasant colors for different groups (B, G, R)
COLORS = [
    (255, 105, 180), # Hot Pink
    (0, 215, 255),   # Gold
    (50, 205, 50),   # Lime Green
    (255, 69, 0),    # Orange Red
    (138, 43, 226),  # Blue Violet
    (0, 191, 255),   # Deep Sky Blue
    (255, 20, 147),  # Deep Pink
    (32, 178, 170),  # Light Sea Green
]

def visualize_and_save(image, detections, output_filename, output_dir="outputs"):
    """
    Draws bounding boxes and group labels on the image.
    Uses different colors for each group_id.
    Saves the image to the outputs directory.
    Returns the path to the saved image.
    """
    os.makedirs(output_dir, exist_ok=True)
    out_path = os.path.join(output_dir, output_filename)
    
    # Copy image to avoid modifying original array if used elsewhere
    vis_img = image.copy()
    
    for det in detections:
        x1, y1, x2, y2 = det['bbox']
        group_id = det.get('group_id', 0)
        conf = det.get('confidence', 0.0)
        
        # Pick color based on group_id (cycle if too many groups)
        color = COLORS[group_id % len(COLORS)]
        
        # Draw bounding box
        cv2.rectangle(vis_img, (x1, y1), (x2, y2), color, 2)
        
        # Draw label
        label = f"Group {group_id}"
        
        # Calculate text size for background box
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
        cv2.rectangle(vis_img, (x1, y1 - 20), (x1 + tw, y1), color, -1)
        
        # Draw text
        cv2.putText(vis_img, label, (x1, y1 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        
    # Save the visualized image
    cv2.imwrite(out_path, vis_img)
    return out_path
