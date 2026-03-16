"""
ENHANCED X-RAY PREDICTION SYSTEM
Uses ResNet18 transfer learning model for high accuracy pneumonia detection
"""

import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image, ImageStat
import numpy as np
import cv2
import os
import gc

# ============================================================
# LOAD RESNET18 MODEL (LAZY LOADING)
# ============================================================

device = torch.device("cpu")
model = None

def get_model():
    global model
    if model is None:
        # Force garbage collection before loading
        gc.collect()
        
        print("Loading X-Ray ResNet18 model...")
        # Load pre-trained ResNet18 and modify for our task
        model = models.resnet18(pretrained=False)
        num_features = model.fc.in_features
        model.fc = nn.Sequential(
            nn.Dropout(0.5),
            nn.Linear(num_features, 256),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(256, 5) # Expanded to 5 classes (Normal, Pneumonia, COVID-19, TB, Fracture)
        )

        # Load trained weights
        model_path = os.path.join(os.path.dirname(__file__), "xray_pneumonia_model.pth")
        if os.path.exists(model_path):
            state_dict = torch.load(model_path, map_location=device)
            # Handle graceful upgrade from old 2-class weights
            if 'fc.4.weight' in state_dict and state_dict['fc.4.weight'].shape[0] in [2, 4]:
                print(f"⚠ Found {state_dict['fc.4.weight'].shape[0]}-class weights. Upgrading to 5-class mode. FC layers randomized.")
                state_dict.pop('fc.4.weight', None)
                state_dict.pop('fc.4.bias', None)
            model.load_state_dict(state_dict, strict=False)
        model.eval()
        
        # QUANTIZE MODEL (Reduce RAM usage by ~4x)
        print("Quantizing X-Ray model for lower memory usage...")
        model = torch.quantization.quantize_dynamic(
            model, {nn.Linear, nn.Conv2d}, dtype=torch.qint8
        )
        
        model.to(device)
        
        # Register GradCAM hooks on layer4 (Conv2d is NOT affected by dynamic quantization)
        model.layer4[1].conv2.register_forward_hook(forward_hook)
        model.layer4[1].conv2.register_full_backward_hook(backward_hook)
        
        print("✓ X-Ray model loaded & quantized!")
    return model

# ============================================================
# GRADCAM FOR VISUALIZATION
# ============================================================

gradients = None
activations = None

def backward_hook(module, grad_in, grad_out):
    global gradients
    gradients = grad_out[0]

def forward_hook(module, input, output):
    global activations
    activations = output

# ============================================================
# MEDICAL KNOWLEDGE BASE
# ============================================================

MEDICAL_DESCRIPTIONS = {
    "NORMAL": {
        "primary": "Normal Chest X-Ray",
        "description": "The chest X-ray shows clear lung fields with no signs of pneumonia, consolidation, or other abnormalities. The cardiac silhouette appears normal in size and shape. No pleural effusion or pneumothorax detected.",
        "findings": [
            "Clear bilateral lung fields",
            "Normal cardiac silhouette",
            "No pleural effusion detected",
            "No signs of consolidation or infiltrates",
            "Normal pulmonary vasculature",
            "No evidence of pneumothorax"
        ],
        "recommendations": [
            "No immediate medical intervention required",
            "Continue routine health monitoring",
            "Maintain healthy lifestyle practices",
            "Follow up as per routine schedule"
        ],
        "severity": "None",
        "urgency": "Routine",
        "risk_level": "Low"
    },
    "PNEUMONIA": {
        "primary": "Pneumonia Detected",
        "description": "The chest X-ray shows radiographic evidence consistent with pneumonia. Areas of consolidation or infiltrates are visible in the lung fields, indicating possible bacterial or viral infection. Immediate medical attention is recommended.",
        "findings": [
            "Consolidation in lung fields detected",
            "Infiltrates present in affected areas",
            "Increased opacity indicating infection",
            "Air bronchograms may be visible",
            "Possible pleural involvement",
            "Abnormal lung parenchyma density"
        ],
        "recommendations": [
            "Immediate medical consultation required",
            "Clinical correlation with symptoms essential",
            "Consider antibiotic therapy if bacterial origin",
            "Follow-up chest X-ray recommended in 4-6 weeks",
            "Monitor for complications (pleural effusion, abscess)",
            "Supportive care and rest advised"
        ],
        "severity": "Moderate to High",
        "urgency": "Urgent",
        "risk_level": "High"
    },
    "COVID19": {
        "primary": "COVID-19 Detected",
        "description": "The chest X-ray exhibits bilateral, peripheral ground-glass opacities and/or consolidation, which are typical radiographic hallmarks of COVID-19 pneumonia. Immediate isolation and medical evaluation are strongly required.",
        "findings": [
            "Bilateral lung field involvement",
            "Peripheral ground-glass opacities (GGOs)",
            "Multilobar consolidation",
            "Vascular thickening or hazy margins",
            "Lower lobe predominance commonly observed"
        ],
        "recommendations": [
            "Immediate medical consultation and targeted COVID-19 testing (RT-PCR)",
            "Strict isolation and quarantine measures",
            "Monitor oxygen saturation (SpO2) frequently",
            "Follow regional public health guidelines",
            "Administer supportive or antiviral therapy based on medical advice",
            "Urgent hospitalization if breathing difficulties or low SpO2 occur"
        ],
        "severity": "High",
        "urgency": "Emergency",
        "risk_level": "Critical"
    },
    "TUBERCULOSIS": {
        "primary": "Tuberculosis (TB) Detected",
        "description": "The chest X-ray indicates structural abnormalities frequently associated with active or previous Pulmonary Tuberculosis. Findings such as apical infiltrates, cavitations, or nodular opacities are present. Specialized clinical evaluation is required.",
        "findings": [
            "Upper lobe infiltrates or cavitation",
            "Nodule formations or calcified granulomas (Ghon complex)",
            "Hilar or paratracheal lymphadenopathy",
            "Possible pleural effusion or scarring",
            "Loss of lung volume in affected regions"
        ],
        "recommendations": [
            "Urgent consultation with an infectious disease specialist or pulmonologist",
            "Confirm diagnosis with sputum AFB smear and culture (or GeneXpert)",
            "Initiate airborne infection isolation precautions",
            "Commence strict anti-tubercular therapy (ATT) course upon confirmation",
            "Contact tracing and screening for family members recommended",
            "Routine monitoring of liver function during ATT"
        ],
        "severity": "High",
        "urgency": "Urgent",
        "risk_level": "High"
    },
    "FRACTURE": {
        "primary": "Bone Fracture Detected",
        "description": "The X-ray reveals a clear disruption in the structural integrity of the bone, indicating a fracture. This may range from a simple hairline crack to a complete break or displacement. Immediate orthopedic evaluation occurs.",
        "findings": [
            "Discontinuity in bone cortex",
            "Visible fracture line or lucency",
            "Possible bone fragment displacement",
            "Soft tissue swelling in the vicinity",
            "Angulation or shortening of the bone segment"
        ],
        "recommendations": [
            "Immobilize the affected area immediately",
            "Apply ice and elevate to reduce swelling",
            "Consult an orthopedic surgeon for stabilization or casting",
            "Pain management as prescribed (NSAIDs or analgesics)",
            "Follow-up X-rays to monitor bone healing progress",
            "Avoid weight-bearing or heavy use until cleared by a doctor"
        ],
        "severity": "Moderate to High",
        "urgency": "Urgent",
        "risk_level": "Moderate"
    }
}

# ============================================================
# SYMPTOM ANALYSIS
# ============================================================

def analyze_symptoms(symptom_text):
    """Enhanced symptom analysis with risk assessment"""
    if not symptom_text:
        return {
            "risk_category": "Unknown",
            "risk_score": 0.0,
            "matched_symptoms": [],
            "additional_concerns": []
        }
    
    text = symptom_text.lower()
    
    # Symptom keywords with severity weights
    symptom_keywords = {
        "severe": ["severe", "intense", "extreme", "unbearable", "acute"],
        "respiratory": ["cough", "breath", "breathing", "shortness", "wheez", "dyspnea"],
        "fever": ["fever", "temperature", "hot", "chills", "sweating"],
        "pain": ["pain", "chest pain", "ache", "discomfort", "hurt"],
        "fatigue": ["tired", "fatigue", "weak", "exhausted", "lethargy"],
        "mucus": ["mucus", "phlegm", "sputum", "discharge"],
        "emergency": ["blood", "hemoptysis", "confusion", "unconscious", "severe pain"],
        "bone": ["break", "fracture", "broken", "crack", "deformity", "snap", "fall", "injury"]
    }
    
    matched = []
    risk_score = 0.0
    
    for category, keywords in symptom_keywords.items():
        for keyword in keywords:
            if keyword in text:
                matched.append(category)
                if category == "emergency":
                    risk_score += 0.4
                elif category == "severe":
                    risk_score += 0.3
                elif category in ["respiratory", "fever", "pain", "bone"]:
                    risk_score += 0.2
                else:
                    risk_score += 0.1
                break
    
    risk_score = min(risk_score, 1.0)
    
    if risk_score >= 0.7:
        risk_category = "High"
    elif risk_score >= 0.4:
        risk_category = "Moderate"
    elif risk_score >= 0.1:
        risk_category = "Low"
    else:
        risk_category = "Minimal"
    
    return {
        "risk_category": risk_category,
        "risk_score": risk_score,
        "matched_symptoms": list(set(matched)),
        "additional_concerns": ["Seek immediate medical attention" if risk_score >= 0.7 else "Monitor symptoms closely"]
    }

# ============================================================
# PREDICTION FUNCTION
# ============================================================

def predict_image(image_path, symptoms=None, force_fracture=False):
    """
    High-accuracy prediction using ResNet18 transfer learning
    
    Args:
        image_path: Path to chest X-ray image
        symptoms: Optional symptom description
        force_fracture: Force analysis to favor bone detection (for limb scans)
        
    Returns:
        dict: Comprehensive analysis results
    """
    
    # Load and validate image
    image = Image.open(image_path).convert("RGB")
    
    # Check if image is valid scan (reduced saturation check for limbs)
    hsv_img = image.convert("HSV")
    stat = ImageStat.Stat(hsv_img)
    avg_saturation = stat.mean[1]
    
    # Limb scans might have slightly more color if background is included, let's relax this for fracture mode
    max_sat = 65 if force_fracture else 45
    if avg_saturation > max_sat:
        raise ValueError(f"Invalid Image. High Color Saturation ({avg_saturation:.1f}). Please upload a grayscale X-Ray.")
    
    std_dev_brightness = stat.stddev[2]
    if std_dev_brightness < 10:
        raise ValueError("Invalid Image. Image is too flat or blank. Please upload a valid scan.")
    
    # Transform image (Optimized for low RAM)
    transform = transforms.Compose([
        transforms.Resize((160, 160)), # Downsize to save RAM
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    input_tensor = transform(image).unsqueeze(0).to(device)
    
    # Load model
    model_instance = get_model()
    
    # Forward pass
    output = model_instance(input_tensor)
    probabilities = torch.softmax(output, dim=1)[0]
    
    # 5 Classes mapping
    CLASSES = ["NORMAL", "PNEUMONIA", "COVID19", "TUBERCULOSIS", "FRACTURE"]
    
    # Get predictions
    confidences = probabilities.detach().cpu().numpy()
    normal_confidence = confidences[0]
    pneumonia_confidence = confidences[1]
    covid_confidence = confidences[2]
    tb_confidence = confidences[3]
    fracture_confidence = confidences[4]
    
    prediction_idx = torch.argmax(output, dim=1).item()
    primary_confidence = float(confidences[prediction_idx])
    
    # Determine prediction label
    prediction_label = CLASSES[prediction_idx]
    
    # Calculate uncertainty (margin between top 2)
    sorted_confs = np.sort(confidences)[::-1]
    uncertainty = float(1.0 - (sorted_confs[0] - sorted_confs[1]))
    
    # Generate GradCAM heatmap
    model_instance.zero_grad()
    output[0][prediction_idx].backward()
    
    # Check if gradients were captured
    if gradients is None or activations is None:
        # Fallback empty heatmap if something failed
        cam = np.zeros((224, 224), dtype=np.float32)
    else:
        grads = gradients.detach().cpu().numpy()[0]
        acts = activations.detach().cpu().numpy()[0]
        
        weights = grads.mean(axis=(1,2))
        cam = np.zeros(acts.shape[1:], dtype=np.float32)
        
        for i, w in enumerate(weights):
            cam += w * acts[i]
        
        cam = np.maximum(cam, 0)
        cam = cv2.resize(cam, (224, 224))
        if cam.max() != 0:
            cam = cam / cam.max()
    
    # Create heatmap overlay
    heatmap = cv2.applyColorMap(np.uint8(255 * cam), cv2.COLORMAP_JET)
    
    # Save heatmap
    base_name = os.path.basename(image_path)
    heatmap_filename = f"heatmap_{base_name}"
    heatmap_path = os.path.join("uploaded_images", heatmap_filename)
    
    os.makedirs("uploaded_images", exist_ok=True)
    cv2.imwrite(heatmap_path, heatmap)
    
    # Get medical information
    medical_info = MEDICAL_DESCRIPTIONS[prediction_label]
    
    # Analyze symptoms
    symptom_analysis = analyze_symptoms(symptoms) if symptoms else None
    
    # 🧪 INTELLIGENT OVERRIDE: Specialized Orthopedic Mode
    if force_fracture:
        # For Orthopedic scans, respiratory diseases are impossible (noise).
        # We redistribute all respiratory probabilities into Normal and Fracture.
        respiratory_sum = pneumonia_confidence + covid_confidence + tb_confidence
        
        # Suppress respiratory classes
        pneumonia_confidence = 0.001
        covid_confidence = 0.001
        tb_confidence = 0.001
        
        # Redistribute the respiratory noise into Normal and Fracture based on their relative strength
        total_ortho = normal_confidence + fracture_confidence
        if total_ortho > 0:
            normal_weight = normal_confidence / total_ortho
            fracture_weight = fracture_confidence / total_ortho
            
            normal_confidence += (respiratory_sum * normal_weight)
            fracture_confidence += (respiratory_sum * fracture_weight)
        else:
            # Fallback if both are zero
            normal_confidence = 0.5
            fracture_confidence = 0.5

        # Final array for prediction
        confidences = np.array([normal_confidence, pneumonia_confidence, covid_confidence, tb_confidence, fracture_confidence])
        
        # Ensure normalization
        confidences = confidences / np.sum(confidences)
        
        # Recalculate primary prediction
        prediction_idx = np.argmax(confidences)
        prediction_label = CLASSES[prediction_idx]
        primary_confidence = float(confidences[prediction_idx])
            
    elif symptom_analysis and "bone" in symptom_analysis["matched_symptoms"]:
        # Standard symptom-based override for the general X-ray tab
        if prediction_label in ["PNEUMONIA", "COVID19", "TUBERCULOSIS"]:
            shift_amount = pneumonia_confidence * 0.75
            pneumonia_confidence -= shift_amount
            fracture_confidence += shift_amount
            
            new_confs = [normal_confidence, pneumonia_confidence, covid_confidence, tb_confidence, fracture_confidence]
            confidences = np.array(new_confs) / np.sum(new_confs)
            prediction_idx = np.argmax(confidences)
            prediction_label = CLASSES[prediction_idx]
            primary_confidence = float(confidences[prediction_idx])
    
    # Determine overall severity
    if prediction_label in ["PNEUMONIA", "COVID19", "TUBERCULOSIS", "FRACTURE"]:
        if symptom_analysis and symptom_analysis["risk_score"] >= 0.7:
            overall_severity = "High"
            overall_risk = "Critical"
        elif primary_confidence >= 0.85 and prediction_label == "COVID19":
            overall_severity = "High"
            overall_risk = "Critical"
        elif primary_confidence >= 0.85:
            overall_severity = "Moderate-High"
            overall_risk = "High"
        else:
            overall_severity = "Moderate"
            overall_risk = "Moderate"
    else:
        if symptom_analysis and symptom_analysis["risk_score"] >= 0.5:
            overall_severity = "Low-Moderate"
            overall_risk = "Moderate"
        else:
            overall_severity = "None"
            overall_risk = "Low"
    
    # Compile result
    result = {
        "prediction": prediction_label,
        "confidence": round(primary_confidence * 100, 2),
        "normal_probability": round(float(normal_confidence) * 100, 2),
        "pneumonia_probability": round(float(pneumonia_confidence) * 100, 2),
        "covid_probability": round(float(covid_confidence) * 100, 2),
        "tb_probability": round(float(tb_confidence) * 100, 2),
        "fracture_probability": round(float(fracture_confidence) * 100, 2),
        "uncertainty": round(uncertainty * 100, 2),
        
        # Medical information
        "primary_finding": medical_info["primary"],
        "description": medical_info["description"],
        "detailed_findings": medical_info["findings"],
        "recommendations": medical_info["recommendations"],
        
        # Risk assessment
        "severity": overall_severity,
        "urgency": medical_info["urgency"],
        "risk_level": overall_risk,
        
        # Technical details
        "heatmap_path": heatmap_path,
        "file_url": image_path,
        "model_version": "ResNet18_TransferLearning_v1.0",
        
        # Symptom analysis
        "symptom_analysis": symptom_analysis,
        "symptom_risk": symptom_analysis["risk_category"] if symptom_analysis else "Not Provided"
    }
    
    return result

# ============================================================
# TEST FUNCTION
# ============================================================

if __name__ == "__main__":
    print("\n" + "="*60)
    print("TESTING RESNET18 MODEL")
    print("="*60)
    
    # Test with pneumonia image
    test_img = os.path.join("..", "chest_xray", "test", "PNEUMONIA", "person100_bacteria_475.jpeg")
    
    if os.path.exists(test_img):
        result = predict_image(test_img, symptoms="severe cough with fever and chest pain")
        
        print("\n" + "="*60)
        print("CHEST X-RAY ANALYSIS REPORT")
        print("="*60)
        print(f"\nPrimary Finding: {result['primary_finding']}")
        print(f"Prediction: {result['prediction']}")
        print(f"Confidence: {result['confidence']}%")
        print(f"\nNormal Probability: {result['normal_probability']}%")
        print(f"Pneumonia Probability: {result['pneumonia_probability']}%")
        print(f"\nSeverity: {result['severity']}")
        print(f"Risk Level: {result['risk_level']}")
        print("="*60)
    else:
        print(f"Test image not found: {test_img}")
