from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import shutil, os
import numpy as np
import io
from PIL import Image

# Import Prediction Modules
from predict import predict_image  # X-ray (ResNet18)
from predict_ecg import predict_ecg  # ECG (Vision ResNet18)
from predict_brain import predict_brain  # Brain MRI (ResNet18)

# Import Cloudinary configuration
from cloudinary_config import upload_to_cloudinary, delete_from_cloudinary

app = FastAPI()

# ---- CORS FIX ----
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Allow all for deployment, can be narrowed later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Upload Folder ----
UPLOAD_FOLDER = "uploaded_images"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ---- Serve Static Files (Locally) ----
app.mount("/uploaded_images", StaticFiles(directory=UPLOAD_FOLDER), name="uploaded_images")

# ---- Root Endpoint ----
@app.get("/")
def home():
    return {"message": "Integrated Healthcare System AI Backend Running"}

# ---- X-RAY PREDICTION ENDPOINT ----
import gc

@app.post("/predict")
async def predict_xray_endpoint(file: UploadFile = File(...), symptoms: str = Form(None)):
    try:
        # Save file locally
        file_path = os.path.join(UPLOAD_FOLDER, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Run AI prediction
        print(f"Analyzing X-ray: {file.filename}")
        result = predict_image(file_path, symptoms)
        
        # Upload X-ray image to Cloudinary
        print("Uploading X-ray to Cloudinary...")
        xray_upload = upload_to_cloudinary(file_path, folder="healthcare/xrays")
        
        if not xray_upload.get("success"):
            print(f"Cloudinary upload failed: {xray_upload.get('error')}")
        else:
            result["file_url"] = xray_upload["url"]
            result["cloudinary_public_id"] = xray_upload["public_id"]
        
        if result.get("heatmap_path"):
            heatmap_local_path = result["heatmap_path"]
            if os.path.exists(heatmap_local_path):
                print("Uploading Heatmap to Cloudinary...")
                heatmap_upload = upload_to_cloudinary(heatmap_local_path, folder="healthcare/heatmaps")
                if heatmap_upload.get("success"):
                    result["heatmap_url"] = heatmap_upload["url"]
        
        # Cleanup local files aggressively after upload or fail
        try:
           if os.path.exists(file_path):
               os.remove(file_path)
           if result.get("heatmap_path") and os.path.exists(result["heatmap_path"]):
               os.remove(result["heatmap_path"])
        except:
           pass
           
        return result
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        gc.collect() # Force cleanup RAM

# ---- BONE FRACTURE PREDICTION ENDPOINT ----
@app.post("/predict_fracture")
async def predict_fracture_endpoint(file: UploadFile = File(...)):
    try:
        # Save file locally
        file_path = os.path.join(UPLOAD_FOLDER, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Run AI prediction with FORCE FRACTURE mode
        print(f"Analyzing Bone X-ray (Fracture Mode): {file.filename}")
        result = predict_image(file_path, symptoms=None, force_fracture=True)
        
        # Upload to Cloudinary
        print("Uploading Bone Scan to Cloudinary...")
        upload_res = upload_to_cloudinary(file_path, folder="healthcare/fractures")
        
        if upload_res.get("success"):
            result["file_url"] = upload_res["url"]
            result["cloudinary_public_id"] = upload_res["public_id"]
        
        if result.get("heatmap_path"):
            heatmap_local_path = result["heatmap_path"]
            if os.path.exists(heatmap_local_path):
                heatmap_upload = upload_to_cloudinary(heatmap_local_path, folder="healthcare/heatmaps")
                if heatmap_upload.get("success"):
                    result["heatmap_url"] = heatmap_upload["url"]
        
        # Cleanup
        try:
           if os.path.exists(file_path): os.remove(file_path)
           if result.get("heatmap_path") and os.path.exists(result["heatmap_path"]): os.remove(result["heatmap_path"])
        except: pass
           
        return result
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        gc.collect()

# ---- ECG PREDICTION ENDPOINT (VISION BASED) ----
@app.post("/predict_ecg")
async def predict_ecg_endpoint(file: UploadFile = File(...)):
    try:
        # Save file locally
        file_path = os.path.join(UPLOAD_FOLDER, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Run AI prediction
        print(f"Analyzing ECG: {file.filename}")
        result = predict_ecg(file_path)
        
        if "error" in result:
             pass

        # Upload ECG image to Cloudinary
        print("Uploading ECG to Cloudinary...")
        ecg_upload = upload_to_cloudinary(file_path, folder="healthcare/ecgs")
        
        response_data = result.copy()
        
        if ecg_upload.get("success"):
            response_data["file_url"] = ecg_upload["url"]
            response_data["cloudinary_public_id"] = ecg_upload["public_id"]
        else:
            response_data["file_url"] = f"http://localhost:8000/uploaded_images/{file.filename}"
            
        if result.get("heatmap_path"):
            heatmap_local_path = result["heatmap_path"]
            if os.path.exists(heatmap_local_path):
                print("Uploading ECG Heatmap to Cloudinary...")
                heatmap_upload = upload_to_cloudinary(heatmap_local_path, folder="healthcare/ecg_heatmaps")
                if heatmap_upload.get("success"):
                    response_data["heatmap_url"] = heatmap_upload["url"]
        
        # Cleanup local files aggressively
        try:
           if os.path.exists(file_path):
               os.remove(file_path)
           if result.get("heatmap_path") and os.path.exists(result["heatmap_path"]):
               os.remove(result["heatmap_path"])
        except:
           pass
        
        return response_data

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        gc.collect() # Force cleanup RAM

# ---- BRAIN MRI PREDICTION ENDPOINT ----
@app.post("/predict_brain")
async def predict_brain_endpoint(file: UploadFile = File(...)):
    try:
        file_path = os.path.join(UPLOAD_FOLDER, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        print(f"Analyzing Brain MRI: {file.filename}")
        result = predict_brain(file_path)

        # Upload to Cloudinary
        print("Uploading Brain MRI to Cloudinary...")
        brain_upload = upload_to_cloudinary(file_path, folder="healthcare/brain_mri")

        response_data = result.copy()

        if brain_upload.get("success"):
            response_data["file_url"] = brain_upload["url"]
            response_data["cloudinary_public_id"] = brain_upload["public_id"]
        else:
            response_data["file_url"] = f"http://localhost:8000/uploaded_images/{file.filename}"

        if result.get("heatmap_path"):
            heatmap_local_path = result["heatmap_path"]
            if os.path.exists(heatmap_local_path):
                print("Uploading Brain Heatmap to Cloudinary...")
                heatmap_upload = upload_to_cloudinary(heatmap_local_path, folder="healthcare/brain_heatmaps")
                if heatmap_upload.get("success"):
                    response_data["heatmap_url"] = heatmap_upload["url"]

        # Cleanup
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
            if result.get("heatmap_path") and os.path.exists(result["heatmap_path"]):
                os.remove(result["heatmap_path"])
        except:
            pass

        return response_data

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        gc.collect()

# ---- SYMPTOM ANALYSIS ENDPOINT (Required by Health Tracker) ----
@app.post("/analyze_symptoms")
async def analyze_symptoms_endpoint(symptom_text: str = Form(...)):
    """
    Analyze free-text symptoms and return a risk classification.
    Called by the Patient Health Tracker tab.
    """
    try:
        from predict import analyze_symptoms
        result = analyze_symptoms(symptom_text)
        
        # Map internal risk_category to frontend-expected symptomRisk field
        risk_map = {"High": "High", "Moderate": "Moderate", "Low": "Low", "Minimal": "Low"}
        symptom_risk = risk_map.get(result.get("risk_category", "Low"), "Low")
        
        suggestions = {
            "High": "Seek immediate medical attention. Your symptoms indicate a potentially serious condition.",
            "Moderate": "Monitor your symptoms closely. Consider scheduling an appointment with your doctor soon.",
            "Low": "Your symptoms appear mild. Rest, stay hydrated, and monitor for any changes.",
        }
        
        return {
            "symptomText": symptom_text,
            "symptomRisk": symptom_risk,
            "riskScore": result.get("risk_score", 0.0),
            "matchedSymptoms": result.get("matched_symptoms", []),
            "basicSuggestion": suggestions.get(symptom_risk, "Consult a doctor if symptoms persist."),
            "urgency": "High" if symptom_risk == "High" else "Routine"
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ---- HEALTH CHECK ENDPOINT ----
@app.get("/health")
def health_check():
    """Real-time backend health check endpoint for frontend status monitoring."""
    return {"status": "ok", "message": "MediXpert Backend is running"}


if __name__ == "__main__":
    import uvicorn
    # Use PORT from environment variable or default to 7860 (HF Spaces default)
    port = int(os.environ.get("PORT", 7860))
    uvicorn.run(app, host="0.0.0.0", port=port)
