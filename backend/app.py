import logging
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import time
import uuid

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

from detector import detect_products
from grouping import group_products
from visualizer import visualize_and_save
import database

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = os.path.join(os.getcwd(), 'uploads')
OUTPUT_FOLDER = os.path.join(os.getcwd(), 'outputs')

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

database.initialize_db()

@app.route('/detect', methods=['POST'])
def run_detection():
    start_time = time.time()
    try:
        if 'image' not in request.files:
            return jsonify({"status": "error", "message": "No image provided"}), 400

        file = request.files['image']
        if file.filename == '':
            return jsonify({"status": "error", "message": "No selected file"}), 400

        logger.info(f"Image upload received: {file.filename}")

        ext = os.path.splitext(file.filename)[1] or ".jpg"
        unique_filename = f"{uuid.uuid4()}{ext}"
        input_path = os.path.join(UPLOAD_FOLDER, unique_filename)
        file.save(input_path)

        image_cv2, raw_detections = detect_products(input_path)
        logger.info("Detection completed")

        grouped_detections = group_products(image_cv2, raw_detections)
        logger.info("Grouping completed")

        brand_summary = {}
        for det in grouped_detections:
            g_key = f"group_{det.get('group_id')}"
            brand_summary[g_key] = brand_summary.get(g_key, 0) + 1

        out_filename = f"result_{unique_filename}"
        visualize_and_save(image_cv2, grouped_detections, out_filename, OUTPUT_FOLDER)
        logger.info("Visualization saved")

        image_db_id = database.save_image_metadata(out_filename)
        if image_db_id:
            database.save_detections(image_db_id, grouped_detections)
            logger.info("Database write successful")

        processing_time_ms = int((time.time() - start_time) * 1000)
        host_url = request.host_url.rstrip('/')
        visualized_image_url = f"{host_url}/output/{out_filename}"

        return jsonify({
            "status": "success",
            "num_detections": len(grouped_detections),
            "detections": grouped_detections,
            "brand_summary": brand_summary,
            "visualized_image_url": visualized_image_url,
            "processing_time_ms": processing_time_ms
        }), 200

    except Exception as e:
        logger.error(f"Pipeline failure: {str(e)}", exc_info=True)
        return jsonify({"status": "error", "message": "Internal server error during processing."}), 500


@app.route('/output/<path:filename>', methods=['GET'])
def serve_output_image(filename):
    return send_from_directory(OUTPUT_FOLDER, filename)


@app.route('/analytics', methods=['GET'])
def get_analytics_route():
    try:
        data = database.get_analytics()
        return jsonify(data), 200
    except Exception as e:
        logger.error(f"Analytics failure: {str(e)}", exc_info=True)
        return jsonify({"status": "error", "message": "Failed to fetch analytics."}), 500


if __name__ == '__main__':
    logger.info("Starting Flask server on port 5000...")
    app.run(host='0.0.0.0', port=5000, debug=False)
