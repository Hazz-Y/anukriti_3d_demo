# Anukriti3D – Medical Device Digital Twin Viewer

A lightweight digital twin concept viewer for medical devices.

## 🚀 Live Demo
**[https://anukriti3d.vercel.app](https://anukriti3d.vercel.app)**

## How to Run

Since this project uses ES Modules, it requires a local web server to run correctly.

### Option 1: Using Node.js (Recommended)
If you have Node.js installed, run:

```bash
npx serve .
```

Then open `http://localhost:3000` in your browser.

### Option 2: Using Python
If you have Python installed:

```bash
# Python 3
python -m http.server 8000
```
Then open `http://localhost:8000`.

### Option 3: VS Code Live Server
If you use VS Code, install the "Live Server" extension, right-click `index.html`, and select "Open with Live Server".

## Features
- **3D Viewer**: Interactive OrbitControls (rotate/zoom).
- **Procedural Models**: Generates unique geometric approximations for Ventilator, ECG, Dialysis, and Infusion Pump.
- **Responsive UI**: Professional medical-grade interface.
