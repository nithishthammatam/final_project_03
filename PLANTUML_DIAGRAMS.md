# Integrated Healthcare System - PlantUML Diagrams (for ChatUML)

These diagrams use the **PlantUML** syntax, which is the native code format for **ChatUML**. You can copy these blocks directly into [ChatUML](https://chatuml.com/) or any PlantUML editor.

## 1. Use Case Diagram
Describes the system boundaries and user interactions.

@startuml
left to right direction
actor Patient
actor Doctor
rectangle "Integrated Healthcare System" {
    usecase "Login / Register" as UC1
    usecase "Upload X-Ray / ECG" as UC2
    usecase "View AI Diagnosis & Heatmap" as UC3
    usecase "View Medical History" as UC4
    usecase "Review Patient Queue" as UC5
    usecase "Clinical Validation & Notes" as UC6
 }

Patient --> UC1
Patient --> UC2
Patient --> UC3
Patient --> UC4

Doctor --> UC1
Doctor --> UC5
Doctor --> UC6
Doctor --> UC4
@enduml
```

## 2. Class Diagram
Represents the software architecture and component relationships.

```plantuml
@startuml
package "Backend (FastAPI)" {
    class FastAPI_App {
        +predict_xray_endpoint()
        +predict_ecg_endpoint()
        +home()
    }
    
    class AI_Engine {
        +ResNet18_Model
        +predict_image(path)
        +generate_grad_cam()
    }
    
    class Firebase_Utils {
        +initialize_firebase()
        +store_record(data)
        +fetch_cases()
    }
    
    class Cloudinary_Service {
        +upload_image(file)
        +get_secure_url()
    }
}

package "Frontend / Mobile" {
    class App_UI {
        +UploadScreen
        +ResultDashboard
        +HistoryView
    }
    
    class API_Client {
        +post_scan()
        +get_history()
    }
}

FastAPI_App --> AI_Engine : calls for inference
FastAPI_App --> Cloudinary_Service : uploads media
FastAPI_App --> Firebase_Utils : saves metadata
App_UI --> API_Client : interacts
API_Client --> FastAPI_App : HTTP Requests
@enduml
```

## 3. Activity Diagram (Scan Processing Pipeline)
Visualizes the step-by-step logic from upload to storage.

```plantuml
@startuml
|Patient|
start
:Select X-Ray/ECG Image;
:Input Symptoms (Optional);
:Submit to System;

|Backend API|
:Receive Multipart Request;
:Save Temporary Local Image;

|AI Engine|
:Pre-process Image (Resize/Normalize);
:Run ResNet18 Inference;
:Calculate Grad-CAM Heatmap;

|Cloudinary|
:Upload Original Image;
:Upload Heatmap Image;

|Firebase|
:Save Metadata & URLs to Firestore;

|Backend API|
:Return AI Prediction;

|Patient|
:View Preliminary AI Result;

|Doctor|
:Login to Doctor Dashboard;
:Select Patient Case from Queue;
:Review AI Analysis & Visuals;
:Input Clinical Notes & Final Diagnosis;
:Submit Verification;

|Firebase|
:Update Record (Status: Reviewed);

|Patient|
:Get Notification/Update;
:View Doctor-Verified Diagnosis;
stop
@enduml
```

## 4. Sequence Diagram (Scan & Review Flow)
Dynamic interaction between components over time.

```plantuml
@startuml
autonumber
actor Patient
boundary "Mobile/Web UI" as UI
control "FastAPI Backend" as BE
entity "AI ResNet Model" as AI
database "Cloudinary" as CL
database "Firestore" as DB
actor Doctor

== Upload and AI Processing ==
Patient -> UI : Upload X-Ray
UI -> BE : POST /predict
BE -> AI : analyze(image)
AI -> AI : Generate Heatmap
AI --> BE : Prediction Result
BE -> CL : upload(images)
CL --> BE : image_urls
BE -> DB : save_record(metadata, urls)
BE --> UI : display_result(result)
UI --> Patient : Show AI Output

== Doctor Review ==
Doctor -> UI : Open Dashboard
UI -> DB : get_pending_cases()
DB --> UI : items[]
Doctor -> UI : Review Case & Add Notes
UI -> DB : update_record(status=reviewed)
DB --> UI : success
UI --> Doctor : Confirmation
@enduml
```

## 5. System Architecture
A high-level view of the integrated components and data flow.

```plantuml
@startuml
!define RECTANGLE rectangle

node "Client Side" {
    package "Web Application" {
        [Next.js Frontend] as NEXT
    }
    package "Mobile Application" {
        [Flutter App] as FLUTTER
    }
}

node "Server Side" {
    package "FastAPI Backend" {
        [REST API Endpoints] as API
        [Processing Logic] as LOGIC
    }
    
    package "AI Engine" {
        [PyTorch Models] as PYTORCH
        [Grad-CAM Heatmap Gen] as HEATMAP
    }
}

database "External Services" {
    [Cloudinary (Image Hosting)] as CLOUDINARY
    [Firebase (Auth & Firestore)] as FIREBASE
}

' Interactions
NEXT --> API : JSON / Multipart
FLUTTER --> API : JSON / Multipart

API --> LOGIC
LOGIC --> PYTORCH : Inference
PYTORCH --> HEATMAP : Visualization

LOGIC --> CLOUDINARY : Image Uploads
LOGIC --> FIREBASE : Data Persistence
NEXT ..> FIREBASE : Real-time Updates (Optional)
@enduml
```

## 6. Frontend Architecture
Detailed structure of the Next.js and Flutter client applications.

```plantuml
@startuml
package "Frontend Application (Next.js)" {
    [App Router] as ROUTER
    package "Pages" {
        [Doctor Dashboard] as DD
        [Patient Dashboard] as PD
        [Login/Auth Page] as LP
    }
    package "Components" {
        [Upload Widget] as UW
        [Results Viewer] as RV
        [Heatmap Display] as HD
    }
    [API Service Handler] as API_H
}

package "Mobile Application (Flutter)" {
    [Navigator] as NAV
    [UI Screens] as SCREENS
    [Mobile API Service] as MOB_API
}

ROUTER --> DD
ROUTER --> PD
ROUTER --> LP

PD --> UW
PD --> RV
RV --> HD

DD --> RV

API_H <-down-> DD : Fetch/Update Cases
API_H -down-> PD : Submit Scans

SCREENS --> MOB_API
@enduml
```

## 7. Backend Architecture
Detailed structure of the FastAPI server and AI processing pipeline.

```plantuml
@startuml
node "FastAPI Server" {
    [main.py (API Routes)] as MAIN
    [predict.py (X-Ray Logic)] as XRAY_P
    [predict_ecg.py (ECG Logic)] as ECG_P
    
    package "Core Services" {
        [cloudinary_config.py] as CLOUD_S
        [firebase_utils.py] as FIRE_S
    }
}

node "AI Model Container" {
    [xray_pneumonia_model.pth] <<ResNet18>> as X_MOD
    [ecg_resnet_model.pth] <<ResNet18>> as E_MOD
}

database "Persistent Storage" {
    [Firestore DB] as DB
    [Cloudinary Storage] as STORAGE
}

' Flow
MAIN --> XRAY_P : process_xray()
MAIN --> ECG_P : process_ecg()

XRAY_P --> X_MOD : tensor inference
ECG_P --> E_MOD : tensor inference

XRAY_P --> CLOUD_S : upload images
ECG_P --> CLOUD_S : upload images

XRAY_P --> FIRE_S : store metadata
ECG_P --> FIRE_S : store metadata

CLOUD_S --> STORAGE : HTTPS Upload
FIRE_S --> DB : Firestore Sync
@enduml
```
