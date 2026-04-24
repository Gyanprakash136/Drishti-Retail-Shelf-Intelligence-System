import psycopg2
import psycopg2.extras
import json
import os
import getpass

# Connection settings (customize as necessary or use env variables)
DB_HOST = os.environ.get("DB_HOST", "localhost")
DB_NAME = os.environ.get("DB_NAME", "shop_ai")
DB_USER = os.environ.get("DB_USER", getpass.getuser())
DB_PASS = os.environ.get("DB_PASS", "")
DB_PORT = os.environ.get("DB_PORT", "5432")

def get_connection():
    """Establishes and returns a connection to the PostgreSQL database."""
    try:
        conn = psycopg2.connect(
            host=DB_HOST,
            dbname=DB_NAME,
            user=DB_USER,
            password=DB_PASS,
            port=DB_PORT
        )
        return conn
    except psycopg2.Error as e:
        print(f"Error connecting to PostgreSQL database: {e}")
        # Note: Depending on the environment, you might just want this to fail gracefully
        return None

def initialize_db():
    """Initializes the required tables if they do not exist."""
    conn = get_connection()
    if conn is None:
        print("Skipping DB initialization due to connection error.")
        return

    try:
        cursor = conn.cursor()
        
        # Create images table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS images (
                image_id SERIAL PRIMARY KEY,
                file_path VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Create detections table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS detections (
                id SERIAL PRIMARY KEY,
                image_id INTEGER REFERENCES images(image_id) ON DELETE CASCADE,
                bbox JSONB NOT NULL,
                confidence FLOAT NOT NULL,
                group_id INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Add index for faster query lookups
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_detections_image_id ON detections(image_id);
        """)
        
        conn.commit()
    except psycopg2.Error as e:
        print(f"Error creating tables: {e}")
        conn.rollback()
    finally:
        if cursor:
            cursor.close()
        conn.close()

def save_image_metadata(file_path):
    """
    Saves image metadata to the database and returns the generated image_id.
    """
    conn = get_connection()
    if conn is None: return None
    
    image_id = None
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO images (file_path) VALUES (%s) RETURNING image_id",
            (file_path,)
        )
        image_id = cursor.fetchone()[0]
        conn.commit()
    except psycopg2.Error as e:
        print(f"Error saving image metadata: {e}")
        conn.rollback()
    finally:
        if cursor: cursor.close()
        conn.close()
        
    return image_id

def save_detections(image_id, detections):
    """
    Saves a list of detection records linked to an image_id.
    detections: list of dicts with 'bbox', 'confidence', 'group_id'
    """
    if not image_id or not detections:
        return
        
    conn = get_connection()
    if conn is None: return
    
    try:
        cursor = conn.cursor()
        
        # Use execute_values for efficient batch insert
        insert_query = """
            INSERT INTO detections (image_id, bbox, confidence, group_id) 
            VALUES %s
        """
        
        data_tuples = [
            (
                image_id, 
                json.dumps(det.get('bbox', [])), 
                det.get('confidence', 0.0), 
                det.get('group_id', 1)
            )
            for det in detections
        ]
        
        psycopg2.extras.execute_values(
            cursor, insert_query, data_tuples, template=None, page_size=100
        )
        
        conn.commit()
    except psycopg2.Error as e:
        print(f"Error saving detections: {e}")
        conn.rollback()
    finally:
        if cursor: cursor.close()
        conn.close()

def get_analytics():
    """
    Queries PostgreSQL to return a lightweight shelf analytics payload.
    Returns total images, total detections, and grouping distribution metrics.
    """
    conn = get_connection()
    if conn is None:
        return {}
        
    analytics = {
        "total_images_processed": 0,
        "total_detections": 0,
        "group_distribution": {}
    }
    
    try:
        cursor = conn.cursor()
        
        # Count total images
        cursor.execute("SELECT COUNT(*) FROM images")
        img_res = cursor.fetchone()
        if img_res: analytics["total_images_processed"] = img_res[0]
        
        # Count total detections
        cursor.execute("SELECT COUNT(*) FROM detections")
        det_res = cursor.fetchone()
        if det_res: analytics["total_detections"] = det_res[0]
        
        # Calculate group distribution mapping
        cursor.execute("SELECT group_id, COUNT(*) FROM detections GROUP BY group_id ORDER BY group_id")
        rows = cursor.fetchall()
        for row in rows:
            group_id = row[0]
            count = row[1]
            analytics["group_distribution"][f"group_{group_id}"] = count
            
    except psycopg2.Error as e:
        print(f"Error fetching retail analytics: {e}")
    finally:
        if cursor: cursor.close()
        conn.close()
        
    return analytics
