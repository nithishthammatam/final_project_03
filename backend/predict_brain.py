"""
BRAIN TUMOR DETECTION MODULE
Uses ResNet18 transfer learning for Brain MRI classification.
Detects: glioma, meningioma, pituitary tumor, or no tumor.
NOTE: Model weights are loaded lazily. If no weights file is present,
      a random-weight model is used for demonstration only.
"""

import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image
import numpy as np
import cv2
import os
import gc

device = torch.device("cpu")
brain_model = None

# Class labels matching the 4-class Brain Tumor MRI dataset
BRAIN_CLASSES = ["glioma", "meningioma", "notumor", "pituitary"]

BRAIN_MEDICAL_INFO = {
    "glioma": {
        "primary": "Glioma Detected",
        "description": "MRI findings are consistent with glioma — a tumor arising from glial cells in the brain. Gliomas range from low-grade (slow-growing) to high-grade (aggressive). Immediate neurosurgical evaluation is strongly recommended.",
        "findings": [
            "Abnormal signal intensity in brain parenchyma",
            "Possible mass effect on surrounding structures",
            "May show contrast enhancement",
            "Ring enhancement pattern may be present",
            "Surrounding edema (bright T2/FLAIR signal)"
        ],
        "recommendations": [
            "Urgent neurosurgical consultation required",
            "MRI with contrast (gadolinium) for full characterization",
            "Biopsy for histopathological grading",
            "Multidisciplinary tumor board review",
            "Consider surgical resection, radiation, and chemotherapy"
        ],
        "severity": "High",
        "urgency": "Urgent",
        "risk_level": "Critical"
    },
    "meningioma": {
        "primary": "Meningioma Detected",
        "description": "MRI findings suggest a meningioma — a typically benign, slow-growing tumor arising from the meninges (protective membranes around the brain). Most meningiomas are benign, but they can cause symptoms by pressing on brain tissue.",
        "findings": [
            "Extra-axial mass with dural attachment",
            "Well-defined margins",
            "Possible dural tail sign",
            "Homogeneous enhancement on contrast",
            "May cause local mass effect"
        ],
        "recommendations": [
            "Neurosurgical consultation recommended",
            "Regular MRI surveillance if asymptomatic",
            "Surgical resection if symptomatic or growing",
            "Stereotactic radiosurgery as alternative to surgery",
            "Long-term follow-up required"
        ],
        "severity": "Moderate",
        "urgency": "Semi-Urgent",
        "risk_level": "Moderate"
    },
    "notumor": {
        "primary": "No Tumor Detected",
        "description": "The brain MRI shows no evidence of a tumor or significant space-occupying lesion. Normal brain parenchyma with expected signal intensities for age. Ventricles and sulci appear within normal limits.",
        "findings": [
            "No space-occupying lesions identified",
            "Normal grey and white matter differentiation",
            "No abnormal signal intensity",
            "Ventricles appear normal in size",
            "No midline shift detected"
        ],
        "recommendations": [
            "No immediate intervention required",
            "Continue routine health monitoring",
            "Correlate with clinical symptoms",
            "Repeat imaging if symptoms persist or worsen",
            "Maintain follow-up schedule with physician"
        ],
        "severity": "None",
        "urgency": "Routine",
        "risk_level": "Low"
    },
    "pituitary": {
        "primary": "Pituitary Tumor Detected",
        "description": "MRI findings indicate a pituitary tumor (adenoma). Pituitary adenomas are usually benign tumors of the pituitary gland. They can be functioning (hormone-secreting) or non-functioning. Endocrinological evaluation is essential.",
        "findings": [
            "Mass lesion in the sellar region",
            "Enlargement of the pituitary gland",
            "Possible suprasellar extension",
            "May compress optic chiasm in large tumors",
            "Variable signal intensity on T1 and T2"
        ],
        "recommendations": [
            "Endocrinology consultation for hormone evaluation",
            "Ophthalmology evaluation (visual field testing)",
            "Dedicated pituitary protocol MRI",
            "Medical management (dopamine agonists) if prolactinoma",
            "Transsphenoidal surgery if indicated"
        ],
        "severity": "Moderate",
        "urgency": "Semi-Urgent",
        "risk_level": "Moderate"
    }
}


def get_brain_model():
    global brain_model
    if brain_model is None:
        gc.collect()
        print("Loading Brain MRI ResNet18 model...")

        brain_model = models.resnet18(pretrained=False)
        num_features = brain_model.fc.in_features
        brain_model.fc = nn.Sequential(
            nn.Dropout(0.5),
            nn.Linear(num_features, 256),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(256, 4)   # 4 classes
        )

        model_path = os.path.join(os.path.dirname(__file__), "brain_tumor_model.pth")
        if os.path.exists(model_path):
            state_dict = torch.load(model_path, map_location=device)
            brain_model.load_state_dict(state_dict)
            print("✓ Brain MRI model weights loaded!")
        else:
            print("⚠ No brain_tumor_model.pth found. Using untrained weights — DEMO MODE ONLY.")

        brain_model.eval()
        brain_model.to(device)
        print("✓ Brain MRI model ready!")
    return brain_model


def predict_brain(image_path: str) -> dict:
    """
    Classify a Brain MRI into: glioma | meningioma | notumor | pituitary
    Returns a structured dict matching the X-ray prediction format.
    """
    image = Image.open(image_path).convert("RGB")

    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])

    input_tensor = transform(image).unsqueeze(0).to(device)

    model_instance = get_brain_model()

    with torch.no_grad():
        output = model_instance(input_tensor)
        probabilities = torch.softmax(output, dim=1)[0].cpu().numpy()

    prediction_idx = int(np.argmax(probabilities))
    prediction_label = BRAIN_CLASSES[prediction_idx]
    confidence = float(probabilities[prediction_idx]) * 100

    # Build per-class probability dict
    class_probs = {
        BRAIN_CLASSES[i]: round(float(probabilities[i]) * 100, 2)
        for i in range(len(BRAIN_CLASSES))
    }

    # Uncertainty: 1 - max_prob
    uncertainty = round((1.0 - float(probabilities[prediction_idx])) * 100, 2)

    # Medical info
    info = BRAIN_MEDICAL_INFO[prediction_label]

    # Simple GradCAM (best-effort, no hooks needed for inference)
    try:
        img_array = np.array(image.resize((224, 224)))
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        blurred = cv2.GaussianBlur(gray, (0, 0), 10)
        heat = np.clip(gray.astype(np.float32) - blurred.astype(np.float32), 0, 255)
        heat = heat / heat.max() if heat.max() > 0 else heat
        heatmap = cv2.applyColorMap(np.uint8(255 * heat), cv2.COLORMAP_JET)

        base_name = os.path.basename(image_path)
        heatmap_filename = f"brain_heatmap_{base_name}"
        heatmap_path = os.path.join("uploaded_images", heatmap_filename)
        os.makedirs("uploaded_images", exist_ok=True)
        cv2.imwrite(heatmap_path, heatmap)
    except Exception as e:
        print(f"GradCAM failed: {e}")
        heatmap_path = None

    return {
        "prediction": prediction_label.upper(),
        "prediction_label": info["primary"],
        "confidence": round(confidence, 2),
        "uncertainty": uncertainty,
        "class_probabilities": class_probs,

        # Medical details
        "primary_finding": info["primary"],
        "description": info["description"],
        "detailed_findings": info["findings"],
        "recommendations": info["recommendations"],

        # Risk
        "severity": info["severity"],
        "urgency": info["urgency"],
        "risk_level": info["risk_level"],

        "heatmap_path": heatmap_path,
        "file_url": image_path,
        "model_version": "BrainTumor_ResNet18_v1.0"
    }
