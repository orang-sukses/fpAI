import base64
import io
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
import cv2
import numpy as np

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the model
try:
    model = YOLO('../model/waste_segmentor_yolo26/waste_yolo26seg_best.pt')
except Exception as e:
    print(f"Error loading model: {e}")
    model = None

# Categories mapping based on data.yaml
class_categories = {
    0: {"cat": "B3 (Berbahaya)", "color": "#ef4444", "desc": "Limbah Bahan Berbahaya dan Beracun."},
    1: {"cat": "B3 (Berbahaya)", "color": "#ef4444", "desc": "Limbah elektronik yang mengandung logam berat."},
    2: {"cat": "B3 (Berbahaya)", "color": "#ef4444", "desc": "Sisa cat yang berbahaya bagi lingkungan."},
    3: {"cat": "B3 (Berbahaya)", "color": "#ef4444", "desc": "Bahan kimia pembasmi hama."},
    4: {"cat": "Residu", "color": "#6b7280", "desc": "Sulit didaur ulang dan tidak dapat dikomposkan."},
    5: {"cat": "Residu", "color": "#6b7280", "desc": "Sulit didaur ulang dan tidak dapat dikomposkan."},
    6: {"cat": "Residu", "color": "#6b7280", "desc": "Plastik lembaran atau pembungkus yang sulit didaur ulang."},
    7: {"cat": "Residu", "color": "#6b7280", "desc": "Sulit didaur ulang dan tidak dapat dikomposkan."},
    8: {"cat": "Residu", "color": "#6b7280", "desc": "Styrofoam tidak dapat terurai secara alami."},
    9: {"cat": "Organik", "color": "#22c55e", "desc": "Bisa dijadikan kompos (green material)."},
    10: {"cat": "Organik", "color": "#22c55e", "desc": "Bisa dijadikan kompos untuk kalsium tanah."},
    11: {"cat": "Organik", "color": "#22c55e", "desc": "Bisa dijadikan kompos (green material)."},
    12: {"cat": "Organik", "color": "#22c55e", "desc": "Bisa dijadikan kompos."},
    13: {"cat": "Organik", "color": "#22c55e", "desc": "Sisa potongan tanaman untuk kompos (brown/green material)."},
    14: {"cat": "Anorganik (Daur Ulang)", "color": "#3b82f6", "desc": "Bisa didaur ulang, kumpulkan di bank sampah."},
    15: {"cat": "Anorganik (Daur Ulang)", "color": "#3b82f6", "desc": "Bisa didaur ulang, kumpulkan di bank sampah."},
    16: {"cat": "Anorganik (Daur Ulang)", "color": "#3b82f6", "desc": "Bisa didaur ulang, pastikan tetap kering."},
    17: {"cat": "Anorganik (Daur Ulang)", "color": "#3b82f6", "desc": "Bisa didaur ulang, kumpulkan di bank sampah."}
}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not model:
        return {"error": "Model not loaded properly. Please check server logs."}
        
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            return {"error": "Invalid image format or image could not be read."}
        
        # Run YOLO prediction
        try:
            results = model(img)
        except Exception as model_err:
            print(f"YOLO Model Inference Error: {str(model_err)}")
            return {"error": f"AI model inference failed: {str(model_err)}"}
        
        # Process results
        predictions = []
        annotated_img = img.copy()
        
        if results is not None:
            for r in results:
                # Try to plot the annotated image safely
                try:
                    annotated_img = r.plot()
                except Exception as plot_err:
                    print(f"Error plotting annotations: {str(plot_err)}")
                    # Fallback to original image if plotting fails
                    pass
                
                # Safely parse bounding boxes
                if hasattr(r, 'boxes') and r.boxes is not None:
                    for box in r.boxes:
                        try:
                            class_id = int(box.cls[0])
                            conf = float(box.conf[0])
                            
                            # Safely get class name
                            class_name = "Unknown"
                            if hasattr(model, 'names') and class_id in model.names:
                                class_name = model.names[class_id]
                                
                            cat_info = class_categories.get(class_id, {"cat": "Unknown", "color": "#9ca3af", "desc": "Tidak diketahui."})
                            
                            predictions.append({
                                "class_id": class_id,
                                "class_name": class_name,
                                "confidence": conf,
                                "category": cat_info["cat"],
                                "color": cat_info["color"],
                                "description": cat_info["desc"]
                            })
                        except Exception as box_err:
                            print(f"Error parsing detection box: {str(box_err)}")
                            continue
                
        # Convert annotated image to base64
        _, buffer = cv2.imencode('.jpg', annotated_img)
        img_base64 = base64.b64encode(buffer).decode('utf-8')
        
        return {
            "predictions": predictions,
            "image_base64": img_base64
        }
    except Exception as e:
        print(f"Error during prediction: {str(e)}")
        return {"error": f"Internal server error processing image: {str(e)}"}

@app.get("/")
def read_root():
    return {"message": "KomposIn ML API is running"}
