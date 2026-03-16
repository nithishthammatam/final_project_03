# Integrated Healthcare System - System Diagrams

This document contains Mermaid.js code for the project's architectural diagrams. You can view these using a Mermaid extension in VS Code or by copying the code to [Mermaid Live Editor](https://mermaid.live/).

## 1. Use Case Diagram
Describes the interactions between users (Patient, Doctor, Admin) and the system features.

```mermaid
usecaseDiagram
    actor "Patient" as P
    actor "Doctor" as D
    
    package "Integrated Healthcare System" {
        usecase "Register/Login" as UC1
        usecase "Upload Medical Scan" as UC2
        usecase "View AI Analysis" as UC3
        usecase "Book Appointment" as UC4
        usecase "View Patient Queue" as UC5
        usecase "Review & Validate Scan" as UC6
        usecase "Manage Schedule" as UC7
    }

    P --> UC1
    P --> UC2
    P --> UC3
    P --> UC4
    
    D --> UC1
    D --> UC5
    D --> UC6
    D --> UC7
```

## 2. Class Diagram
Illustrates the structural components and relationships within the backend and frontend.

```mermaid
classDiagram
    class FastAPI_Backend {
        +predict_xray_endpoint(file, symptoms)
        +predict_ecg_endpoint(file)
        +home()
    }
    
    class PredictorModule {
        +predict_image(path, symptoms)
        +predict_ecg(path)
        +generate_heatmap(model, input)
    }
    
    class CloudinaryService {
        +upload_to_cloudinary(file, folder)
        +delete_from_cloudinary(public_id)
    }
    
    class FirebaseService {
        +initialize_firebase()
        +get_db()
        +get_bucket()
    }
    
    class Frontend_PatientApp {
        +UploadComponent
        +ResultView
        +HistoryList
    }
    
    class Frontend_DoctorApp {
        +Dashboard
        +PatientQueue
        +ReviewForm
    }
    
    FastAPI_Backend --> PredictorModule : uses
    FastAPI_Backend --> CloudinaryService : uploads images
    FastAPI_Backend --> FirebaseService : stores metadata
    Frontend_PatientApp --> FastAPI_Backend : API Calls
    Frontend_DoctorApp --> FirebaseService : fetches cases
```

## 3. Activity Diagram
Visualizes the workflow for medical scan processing and diagnosis.

```mermaid
stateDiagram-v2
    [*] --> Start
    Start --> UploadImage: Patient selects X-Ray/ECG
    UploadImage --> APICall: Send to Backend
    state APICall {
        [*] --> SaveLocal: Temporary storage
        SaveLocal --> AIInference: Pass to ResNet18
        AIInference --> HeatmapGen: Generate Grad-CAM
        HeatmapGen --> CloudinaryUpload: Upload Original & Heatmap
        CloudinaryUpload --> FirestoreSave: Store Record
        FirestoreSave --> [*]
    }
    APICall --> DisplayResults: Show to Patient
    DisplayResults --> DoctorReview: Case listed in Queue
    DoctorReview --> ValidateDiagnosis: Doctor adds notes
    ValidateDiagnosis --> UpdateRecord: Mark as Reviewed
    UpdateRecord --> [*]: Process Complete
```

## 4. Sequence Diagram
Detailed step-by-step interaction between system components during a scan upload.

```mermaid
sequenceDiagram
    participant P as Patient
    participant FE as Frontend/Mobile
    participant BE as FastAPI Backend
    participant AI as AI Model (PyTorch)
    participant CL as Cloudinary
    participant DB as Firestore
    participant D as Doctor

    P->>FE: Selects Image & Symptoms
    FE->>BE: POST /predict (Image, Data)
    BE->>BE: Save file locally (temp)
    BE->>AI: analyze(image)
    AI-->>BE: Labels, Confidence, Heatmap
    BE->>CL: upload(original + heatmap)
    CL-->>BE: URLs (secure)
    BE->>DB: create_record(patient_id, URLs, results)
    BE-->>FE: Return AI Result (JSON)
    FE-->>P: Show Diagnosis & Visuals
    
    Note over D, DB: Later...
    D->>FE: Access Doctor Dashboard
    FE->>DB: get_pending_cases()
    DB-->>FE: Case List
    D->>FE: Open Case & Review
    FE->>DB: update_record(status=reviewed, notes=...)
    DB-->>FE: Success
    FE-->>D: Dashboard Updated
```
