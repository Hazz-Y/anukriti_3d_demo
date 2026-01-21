
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Data ---
const DEVICE_DATA = {
    ventilator: {
        name: "RespiraPro V9",
        class: "Life Support",
        modelId: "VNT-2024-X",
        status: "Operational",
        subsystems: ["Pneumatic Module", "O2 Mixer", "Exhalation Valve", "Touch Interface"],
        color: 0xE0E7FF // Light Blue tint
    },
    ecg: {
        name: "CardioSense 360",
        class: "Monitoring",
        modelId: "ECG-M4",
        status: "Active Monitoring",
        subsystems: ["12-Lead Cable", "Bio-Amp Processor", "LCD Display", "Battery Unit"],
        color: 0xDCFCE7 // Light Green tint
    },
    dialysis: {
        name: "HemoPure Ultra",
        class: "Renal Therapy",
        modelId: "DLY-SYS-01",
        status: "Standby",
        subsystems: ["Blood Pump", "Dialyzer", "Heater Assembly", "Ultrafiltration Cell"],
        color: 0xFFEDD5 // Light Orange tint
    },
    infusion: {
        name: "FlowMate Precision",
        class: "Therapeutic Delivery",
        modelId: "INF-P-200",
        status: "Calibrating",
        subsystems: ["Peristaltic Motor", "Occlusion Sensor", "Drip Detector", "Clamp Mechanism"],
        color: 0xF3E8FF // Light Purple tint
    },
    mri: {
        name: "MagnaScan 3T",
        class: "Medical Imaging",
        modelId: "MRI-3000-X",
        status: "Cooling Down",
        subsystems: ["Superconducting Magnet", "Gradient Coils", "RF System", "Patient Table"],
        color: 0xE0E7FF // Light Blue tint
    },
    defib: {
        name: "ShockLife AED",
        class: "Emergency Resuscitation",
        modelId: "DEF-X1",
        status: "Ready",
        subsystems: ["Capacitor Bank", "ECG Analysis Module", "Electrode Pads", "Voice Unit"],
        color: 0xFFFBEB // Light Yellow tint
    }
};

const MOCK_TELEMETRY = {
    ventilator: [
        { label: "O2 Concentration", value: "21", unit: "%" },
        { label: "Tidal Volume", value: "450", unit: "mL" },
        { label: "Respiration Rate", value: "14", unit: "bpm" },
        { label: "Peak Pressure", value: "22", unit: "cmH2O" }
    ],
    ecg: [
        { label: "Heart Rate", value: "72", unit: "bpm" },
        { label: "QT Interval", value: "410", unit: "ms" },
        { label: "PR Interval", value: "160", unit: "ms" },
        { label: "QRS Duration", value: "88", unit: "ms" }
    ],
    dialysis: [
        { label: "Blood Flow", value: "300", unit: "mL/min" },
        { label: "Dialysate Flow", value: "500", unit: "mL/min" },
        { label: "Venous Pressure", value: "120", unit: "mmHg" },
        { label: "UF Rate", value: "0.5", unit: "L/hr" }
    ],
    infusion: [
        { label: "Flow Rate", value: "125", unit: "mL/hr" },
        { label: "Volume Infused", value: "450", unit: "mL" },
        { label: "Time Remaining", value: "1:20", unit: "hrs" },
        { label: "Pressure", value: "Low", unit: "" }
    ],
    defib: [
        { label: "Battery Level", value: "98", unit: "%" },
        { label: "Pad Impedance", value: "OK", unit: "" },
        { label: "Charge Time", value: "<5", unit: "s" },
        { label: "Last Self-Test", value: "Pass", unit: "" }
    ],
    mri: [
        { label: "Magnet Strength", value: "3.0", unit: "T" },
        { label: "Helium Low", value: "85", unit: "%" },
        { label: "Gradient Temp", value: "45", unit: "°C" },
        { label: "Scan Time", value: "00:00", unit: "min" }
    ]
};

const MOCK_LOGS = [
    { date: "2024-10-24 08:00", event: "System Startup", user: "Admin" },
    { date: "2024-10-24 08:05", event: "Self-Test Passed", user: "System" },
    { date: "2024-10-23 14:30", event: "Routine Maintenance", user: "Tech_01" },
    { date: "2024-10-20 09:15", event: "Calibration Updated", user: "Tech_02" }
];

// --- 3D Viewer Class ---
class DigitalTwinViewer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xfcfcfc); // Almost white

        // Camera
        this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
        this.camera.position.set(4, 3, 5);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.autoRotate = true;
        this.controls.autoRotateSpeed = 1.5;

        // Lighting
        this.setupLighting();

        // State component
        this.currentModel = null;

        // Window Resize
        window.addEventListener('resize', () => this.onResize());

        // Start Loop
        this.animate();
    }

    setupLighting() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
        dirLight.position.set(8, 12, 8);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 1024;
        dirLight.shadow.mapSize.height = 1024;
        this.scene.add(dirLight);

        const fillLight = new THREE.DirectionalLight(0xE0F2FE, 0.4);
        fillLight.position.set(-5, 4, -5);
        this.scene.add(fillLight);

        // Grid helper for floor reference
        const grid = new THREE.GridHelper(12, 24, 0xE5E7EB, 0xF3F4F6);
        this.scene.add(grid);
    }

    clearScene() {
        if (this.currentModel) {
            this.scene.remove(this.currentModel);
            // Traverse and dispose geometries/materials to prevent leaks
            this.currentModel.traverse((child) => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
            this.currentModel = null;
        }
    }

    loadDeviceModel(type) {
        this.clearScene();
        const modelGroup = new THREE.Group();

        // Common Materials
        const matBody = new THREE.MeshStandardMaterial({
            color: DEVICE_DATA[type].color,
            roughness: 0.15,
            metalness: 0.1
        });
        const matDark = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });
        const matChrome = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.05, metalness: 0.9 });
        const matScreen = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 });
        const matAccent = new THREE.MeshStandardMaterial({ color: 0x00B4D8 });
        const matTransparent = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.3,
            roughness: 0,
            transmission: 1.0
        });

        if (type === 'ventilator') {
            // -- Cart Base --
            const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.8), matDark);
            base.position.y = 0.1;
            modelGroup.add(base);

            // Wheels
            [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].forEach(([x, z]) => {
                const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16), matDark);
                wheel.rotation.z = Math.PI / 2;
                wheel.position.set(x, 0.08, z);
                modelGroup.add(wheel);
            });

            // Pole
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 16), matChrome);
            pole.position.set(0, 0.7, -0.2);
            modelGroup.add(pole);

            // -- Main Unit --
            const unit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.5), matBody);
            unit.position.set(0, 1.4, -0.1);
            unit.castShadow = true;
            modelGroup.add(unit);

            // Screen
            const screen = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.02), matScreen);
            screen.position.set(0, 1.45, 0.16);
            modelGroup.add(screen);

            // Knobs
            const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), matDark);
            knob.rotation.x = Math.PI / 2;
            knob.position.set(0.2, 1.2, 0.16);
            modelGroup.add(knob);

            // Breathing Circuit (Cylinder + Hose representation)
            const humid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3), matTransparent);
            humid.position.set(-0.4, 1.2, -0.1);
            modelGroup.add(humid);

            const hose = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 20, 2.5), matAccent);
            hose.position.set(-0.5, 1.2, 0.1);
            hose.rotation.y = Math.PI / 2;
            modelGroup.add(hose);
        }
        else if (type === 'ecg') {
            // -- Rolling Stand --
            // 5-star base style
            for (let i = 0; i < 5; i++) {
                const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), matChrome);
                leg.rotation.y = (i * Math.PI * 2) / 5;
                leg.position.y = 0.1;
                modelGroup.add(leg);
            }
            const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 16), matDark);
            standPole.position.y = 0.65;
            modelGroup.add(standPole);

            const platform = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.5), matBody);
            platform.position.y = 1.2;
            modelGroup.add(platform);

            // -- Monitor --
            const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.15), matBody);
            monitor.position.set(0, 1.5, 0);
            monitor.castShadow = true;
            modelGroup.add(monitor);

            const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), matScreen);
            screen.position.set(0, 1.5, 0.08);
            modelGroup.add(screen);

            // ECG Leads Hub
            const hub = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.2), matAccent);
            hub.position.set(0.2, 1.25, 0.15);
            modelGroup.add(hub);

            // Wires clutter
            const wireGeo = new THREE.TorusKnotGeometry(0.15, 0.02, 64, 8, 3, 5);
            const wires = new THREE.Mesh(wireGeo, matDark);
            wires.position.set(0.25, 1.25, 0.35);
            wires.scale.set(0.5, 0.5, 0.5);
            modelGroup.add(wires);
        }
        else if (type === 'dialysis') {
            // -- Tower Cabinet --
            const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.6, 0.65), matBody);
            cabinet.position.y = 0.9;
            cabinet.castShadow = true;
            modelGroup.add(cabinet);

            // Wheels at bottom
            const basePlat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.7), matDark);
            basePlat.position.y = 0.1;
            modelGroup.add(basePlat);

            // Screen/Control Module at Top
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.2), matDark);
            head.position.set(0, 1.75, 0.35);
            head.rotation.x = -0.2;
            modelGroup.add(head);

            const display = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.25), matScreen);
            display.position.set(0, 1.75, 0.455);
            display.rotation.x = -0.2;
            modelGroup.add(display);

            // Dialyzer (Side)
            const holder = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), matChrome);
            holder.position.set(0.38, 1.1, 0.1);
            modelGroup.add(holder);

            const dialyzer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 16), matTransparent);
            dialyzer.rotation.z = 0.1;
            dialyzer.position.set(0.42, 1.1, 0.1);
            modelGroup.add(dialyzer);

            // Blood Pump (Rotary)
            const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 32), matAccent);
            pump.rotation.x = Math.PI / 2;
            pump.position.set(0, 1.2, 0.33);
            modelGroup.add(pump);
        }
        else if (type === 'infusion') {
            // -- Standing Pole --
            const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.1, 0.2, 6), matDark);
            poleBase.position.y = 0.1;
            modelGroup.add(poleBase);

            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8), matChrome);
            pole.position.y = 1.0;
            modelGroup.add(pole);

            // Top Hooks
            const hook = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 16, Math.PI), matChrome);
            hook.position.set(0, 1.9, 0);
            modelGroup.add(hook);

            // -- Pump Unit 1 --
            const pump1 = this.createInfusionUnit(matBody, matScreen);
            pump1.position.set(0, 1.5, 0);
            modelGroup.add(pump1);

            // -- Pump Unit 2 --
            const pump2 = this.createInfusionUnit(matBody, matScreen);
            pump2.position.set(0, 1.1, 0);
            modelGroup.add(pump2);
        }
        else if (type === 'mri') {
            // Main Donut (Gantry)
            const gantryOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 32), matBody);
            gantryOuter.rotation.z = Math.PI / 2;
            gantryOuter.position.y = 1.3;
            gantryOuter.castShadow = true;
            modelGroup.add(gantryOuter);

            // Bore (hole) - visually simulated with a black cylinder end
            const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.81, 32), matDark);
            bore.rotation.z = Math.PI / 2;
            bore.position.y = 1.3;
            modelGroup.add(bore);

            // Base for Gantry
            const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), matBody);
            base.position.y = 0.25;
            modelGroup.add(base);

            // Patient Table
            const tableBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.4), matBody);
            tableBase.position.set(-1.5, 0.4, 0);
            modelGroup.add(tableBase);

            const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.5), matChrome);
            tableTop.position.set(-0.8, 0.85, 0);
            modelGroup.add(tableTop);
        }
        else if (type === 'defib') {
            // Main Unit (Portable Box)
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.3), new THREE.MeshStandardMaterial({ color: 0xFF3333 })); // Red/Orange standard
            body.position.y = 0.3;
            body.castShadow = true;
            modelGroup.add(body);

            // Handle
            const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI), matDark);
            handle.position.set(0, 0.6, 0);
            modelGroup.add(handle);

            // Screen
            const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.25), matScreen);
            screen.position.set(0, 0.4, 0.155);
            modelGroup.add(screen);

            // Paddles
            const paddle1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.05), matChrome);
            paddle1.position.set(0.25, 0.3, 0.2);
            modelGroup.add(paddle1);

            const paddle2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.05), matChrome);
            paddle2.position.set(-0.25, 0.3, 0.2);
            modelGroup.add(paddle2);
        }

        this.currentModel = modelGroup;
        this.scene.add(modelGroup);
    }

    createInfusionUnit(matBody, matScreen) {
        const group = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.3), matBody);
        group.add(box);

        // Face
        const face = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: 0x333333 }));
        face.position.set(0, 0, 0.15);
        group.add(face);

        // Screen
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), matScreen);
        screen.position.set(0, 0.08, 0.18);
        group.add(screen);

        return group;
    }

    onResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.width, this.height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    resetView() {
        this.controls.reset();
        this.camera.position.set(4, 3, 5);
    }
}

// --- Application Logic ---
class App {
    constructor() {
        this.viewer = new DigitalTwinViewer('canvas-container');
        this.loader = document.getElementById('loader');
        this.currentDeviceType = 'ventilator';

        this.initEventListeners();

        // Load default
        this.selectDevice('ventilator');
    }

    initEventListeners() {
        // Sidebar buttons
        document.querySelectorAll('.device-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const deviceType = e.currentTarget.dataset.device;
                this.selectDevice(deviceType);

                // Update UI state
                document.querySelectorAll('.device-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        // Header Controls
        document.getElementById('reset-view-btn').addEventListener('click', () => {
            this.viewer.resetView();
        });

        // Feature Buttons
        document.getElementById('btn-telemetry').addEventListener('click', () => this.showTelemetry());
        document.getElementById('btn-maintenance').addEventListener('click', () => this.showMaintenance());

        // Analyze Data Button (in header)
        document.querySelector('.primary-btn').addEventListener('click', () => this.showAnalysis());

        // Modal Close
        document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-backdrop').addEventListener('click', (e) => {
            if (e.target.id === 'modal-backdrop') this.closeModal();
        });
    }

    async selectDevice(type) {
        this.currentDeviceType = type;
        // Show loader
        this.loader.classList.add('visible');

        // Simulate network delay for "loading" effect
        await new Promise(r => setTimeout(r, 600));

        // Load 3D Model
        this.viewer.loadDeviceModel(type);

        // Update Info Panel
        this.updateInfoPanel(type);

        // Hide loader
        this.loader.classList.remove('visible');
    }

    updateInfoPanel(type) {
        const data = DEVICE_DATA[type];
        if (!data) return;

        document.getElementById('info-name').textContent = data.name;
        document.getElementById('info-class').textContent = data.class;
        document.getElementById('info-model').textContent = data.modelId;
        document.getElementById('info-status').textContent = data.status;

        const subsList = document.getElementById('info-subsystems');
        subsList.innerHTML = '';
        data.subsystems.forEach(sub => {
            const li = document.createElement('li');
            li.textContent = sub;
            subsList.appendChild(li);
        });
    }

    // Modal Helpers
    showModal(title, contentHtml) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = contentHtml;
        document.getElementById('modal-backdrop').classList.add('visible');
    }

    closeModal() {
        document.getElementById('modal-backdrop').classList.remove('visible');
    }

    // Feature Implementations
    showTelemetry() {
        const data = MOCK_TELEMETRY[this.currentDeviceType] || [];
        let html = '<div class="telemetry-grid">';
        data.forEach(item => {
            html += `
                <div class="telemetry-item">
                    <span class="tele-label">${item.label}</span>
                    <span class="tele-value">${item.value}<small style="font-size:0.5em; margin-left:4px;">${item.unit}</small></span>
                </div>
            `;
        });
        html += '</div>';

        this.showModal(`Live Telemetry - ${DEVICE_DATA[this.currentDeviceType].name}`, html);

        // Simulate live data update
        this.telemetryInterval = setInterval(() => {
            if (!document.getElementById('modal-backdrop').classList.contains('visible')) {
                clearInterval(this.telemetryInterval);
                return;
            }
            // Randomize slightly
            document.querySelectorAll('.tele-value').forEach(el => {
                if (Math.random() > 0.7) {
                    el.style.color = '#00B4D8';
                    setTimeout(() => el.style.color = '', 300);
                }
            });
        }, 1000);
    }

    showMaintenance() {
        let html = `
            <table class="log-table">
                <thead>
                    <tr>
                        <th>Timestamp</th>
                        <th>Event Type</th>
                        <th>User</th>
                    </tr>
                </thead>
                <tbody>
        `;
        MOCK_LOGS.forEach(log => {
            html += `
                <tr>
                    <td>${log.date}</td>
                    <td>${log.event}</td>
                    <td>${log.user}</td>
                </tr>
            `;
        });
        html += '</tbody></table>';
        this.showModal('Maintenance Logs', html);
    }

    showAnalysis() {
        let html = `
            <div style="text-align: center;">
                <p>Running AI Diagnostics on ${DEVICE_DATA[this.currentDeviceType].modelId}...</p>
                <div class="spinner-large"></div>
                <p id="analysis-status" style="color: grey; margin-top: 10px;">Aggregating sensor data...</p>
            </div>
        `;
        this.showModal('Deep Learning Analysis', html);

        // Sequence
        setTimeout(() => {
            const status = document.getElementById('analysis-status');
            if (status) status.textContent = "Comparing with digital twin baseline...";
        }, 1500);

        setTimeout(() => {
            const body = document.getElementById('modal-body');
            if (body) {
                body.innerHTML = `
                    <div class="analysis-result">
                        <h4>System Health Score</h4>
                        <div class="analysis-score">98%</div>
                        <p>No anomalies detected in the last 24 hours.</p>
                        <div style="margin-top: 1rem; padding: 1rem; background: #ecfdf5; border-radius: 8px; color: #065f46;">
                            <strong>Recommendation:</strong> optimal performance. Routine maintenance scheduled in 14 days.
                        </div>
                    </div>
                `;
            }
        }, 3000);
    }
}

// Initialize on load
window.addEventListener('DOMContentLoaded', () => {
    new App();
});
