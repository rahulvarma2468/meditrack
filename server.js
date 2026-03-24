const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const app = express();

// ── Multer (prescription image uploads) ──────────────────────────────────────
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
        cb(null, `rx-${req.session?.mobile || 'anon'}-${Date.now()}${ext}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif|webp|pdf/;
        cb(null, allowed.test(file.mimetype));
    }
});


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: process.env.SESSION_SECRET || 'meditrack-secret-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const otpStore = {};

const patients = {
    "9876543210": {
        mobile: "9876543210", name: "Ravi Kumar", age: 35,
        bloodGroup: "O+", gender: "Male",
        emergency: "Sunita Kumar", emergencyPhone: "9123456780",
        currentVisit: {
            hospital: "AIIMS Delhi", location: "New Delhi, Delhi",
            doctor: "Dr. Priya Sharma", department: "Cardiology",
            date: "2026-03-20", opNumber: "OP-2026-4821",
            disease: "Stage 1 Hypertension",
            medicines: [
                { name: "Amlodipine 5mg", timing: "Once daily (morning)", duration: "1 month" },
                { name: "Losartan Potassium 50mg", timing: "Once daily (evening)", duration: "1 month" },
                { name: "Aspirin 75mg", timing: "Once daily (after food)", duration: "Ongoing" }
            ],
            notes: "Monitor BP daily. Reduce sodium intake. Follow up in 4 weeks.",
            nextVisit: "2026-04-20"
        },
        history: [
            {
                hospital: "Nalanda Medical College Hospital", location: "Patna, Bihar",
                doctor: "Dr. Arun Kumar Mishra", department: "General Medicine",
                date: "2025-11-10", opNumber: "OP-2025-9831",
                disease: "Viral Fever with Mild Cough",
                medicines: [
                    { name: "Paracetamol 650mg", timing: "Three times daily", duration: "5 days" },
                    { name: "Cetirizine 10mg", timing: "Once daily at night", duration: "5 days" },
                    { name: "Azithromycin 500mg", timing: "Once daily", duration: "3 days" }
                ],
                notes: "Rest for 5 days. Stay hydrated.", nextVisit: "2025-11-17"
            },
            {
                hospital: "PHC Muzaffarpur Urban", location: "Muzaffarpur, Bihar",
                doctor: "Dr. Sunita Devi", department: "General Medicine",
                date: "2025-06-22", opNumber: "OP-2025-3347",
                disease: "Acute Gastroenteritis",
                medicines: [
                    { name: "ORS Solution", timing: "After every loose motion (200ml)", duration: "3 days" },
                    { name: "Metronidazole 400mg", timing: "Twice daily after food", duration: "5 days" }
                ],
                notes: "Drink only boiled or purified water.", nextVisit: null
            },
            {
                hospital: "SSP Hospital", location: "Gurugram, Haryana",
                doctor: "Dr. Rajesh Bansal", department: "Orthopedics",
                date: "2024-08-05", opNumber: "OP-2024-7129",
                disease: "Right Knee Joint Pain (Grade 1 OA)",
                medicines: [
                    { name: "Diclofenac 50mg", timing: "Twice daily after food", duration: "2 weeks" },
                    { name: "Calcium + Vitamin D3", timing: "Once daily", duration: "3 months" }
                ],
                notes: "Knee physiotherapy 3x/week. Avoid squatting.", nextVisit: "2024-09-05"
            }
        ]
    },
    "8888888888": {
        mobile: "8888888888", name: "Anita Singh", age: 28,
        bloodGroup: "A+", gender: "Female",
        emergency: "Rajesh Singh", emergencyPhone: "8765432190",
        currentVisit: {
            hospital: "Safdarjung Hospital", location: "New Delhi, Delhi",
            doctor: "Dr. Rakesh Gupta", department: "Haematology",
            date: "2026-03-15", opNumber: "OP-2026-2214",
            disease: "Iron Deficiency Anaemia",
            medicines: [
                { name: "Ferrous Sulphate 200mg", timing: "Twice daily after food", duration: "3 months" },
                { name: "Folic Acid 5mg", timing: "Once daily", duration: "3 months" },
                { name: "Vitamin B12 1500mcg", timing: "Once daily", duration: "1 month" }
            ],
            notes: "Include iron-rich foods. Follow up with blood test in 6 weeks.",
            nextVisit: "2026-04-26"
        },
        history: [
            {
                hospital: "Community Health Centre", location: "Lucknow, Uttar Pradesh",
                doctor: "Dr. Meena Verma", department: "Medicine",
                date: "2025-09-05", opNumber: "OP-2025-6692",
                disease: "Plasmodium Vivax Malaria",
                medicines: [
                    { name: "Chloroquine 500mg", timing: "As per schedule", duration: "3 days" },
                    { name: "Primaquine 15mg", timing: "Once daily", duration: "14 days" }
                ],
                notes: "Use mosquito nets. Complete the full course.", nextVisit: "2025-09-19"
            }
        ]
    }
};

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

app.post('/api/send-otp', (req, res) => {
    const { mobile } = req.body;
    if (!mobile || !/^\d{10}$/.test(mobile)) {
        return res.json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }
    const otp = generateOTP();
    otpStore[mobile] = { otp, expiry: Date.now() + 5 * 60 * 1000, attempts: 0 };
    console.log(`\n📱 OTP for ${mobile}: ${otp}\n`);
    res.json({ success: true, message: 'OTP sent successfully.', demoOTP: otp });
});

app.post('/api/verify-otp', (req, res) => {
    const { mobile, otp } = req.body;
    const stored = otpStore[mobile];
    if (!stored) return res.json({ success: false, message: 'No OTP found. Please request a new one.' });
    if (Date.now() > stored.expiry) {
        delete otpStore[mobile];
        return res.json({ success: false, message: 'OTP expired. Please request a new one.' });
    }
    if (stored.attempts >= 3) {
        delete otpStore[mobile];
        return res.json({ success: false, message: 'Too many attempts. Please request a new OTP.' });
    }
    stored.attempts++;
    if (stored.otp !== otp) {
        return res.json({ success: false, message: `Invalid OTP. ${3 - stored.attempts} attempt(s) remaining.` });
    }
    delete otpStore[mobile];
    req.session.mobile = mobile;
    if (!patients[mobile]) {
        patients[mobile] = {
            mobile, name: 'New Patient', age: null,
            bloodGroup: 'Unknown', gender: 'Unknown',
            emergency: null, emergencyPhone: null,
            currentVisit: null, history: []
        };
    }
    res.json({ success: true, message: 'Login successful!' });
});

app.get('/api/patient', (req, res) => {
    if (!req.session.mobile) return res.status(401).json({ success: false, message: 'Not authenticated' });
    const patient = patients[req.session.mobile];
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
    res.json({ success: true, patient });
});

// ➕ Add new prescription (moves current → history)
app.post('/api/add-prescription', (req, res) => {
    if (!req.session.mobile) return res.status(401).json({ success: false, message: 'Not authenticated' });
    const patient = patients[req.session.mobile];
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });

    const { hospital, location, doctor, department, date, opNumber, disease, medicines, notes, nextVisit } = req.body;

    if (!hospital || !doctor || !disease) {
        return res.json({ success: false, message: 'Hospital, doctor and disease are required.' });
    }

    // Move current visit to history
    if (patient.currentVisit) {
        patient.history.unshift(patient.currentVisit);
    }

    // Set new current visit
    patient.currentVisit = {
        hospital, location, doctor, department,
        date: date || new Date().toISOString().split('T')[0],
        opNumber: opNumber || `OP-${Date.now()}`,
        disease,
        medicines: Array.isArray(medicines) ? medicines : (medicines ? [medicines] : []),
        notes: notes || '',
        nextVisit: nextVisit || null
    };

    res.json({ success: true, message: 'Prescription added successfully!', patient });
});

// ── Upload prescription image ─────────────────────────────────────────────────
app.post('/api/upload-prescription', upload.single('image'), (req, res) => {
    if (!req.session.mobile) return res.status(401).json({ success: false, message: 'Not authenticated' });
    if (!req.file) return res.json({ success: false, message: 'No image file received.' });

    const patient = patients[req.session.mobile];
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });

    const imageUrl = `/uploads/${req.file.filename}`;
    const { hospital, location, doctor, date, notes } = req.body;

    // Move current visit to history
    if (patient.currentVisit) {
        patient.history.unshift(patient.currentVisit);
    }

    // Create a prescription record tied to the image
    patient.currentVisit = {
        hospital: hospital || 'Uploaded Prescription',
        location: location || '',
        doctor: doctor || '—',
        department: '—',
        date: date || new Date().toISOString().split('T')[0],
        opNumber: `IMG-${Date.now()}`,
        disease: 'See attached prescription image',
        medicines: [],
        notes: notes || '',
        nextVisit: null,
        imageUrl  // ← the uploaded file's public URL
    };

    res.json({ success: true, message: 'Prescription image uploaded!', patient, imageUrl });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => res.json({ success: true }));
});


// ═══════════════════════════════════════
// PUBLIC MEDICARD ROUTES (No auth - Like Aadhaar scan)
// ═══════════════════════════════════════

// Public patient data — anyone with QR link can view
app.get('/api/public/:mobile', (req, res) => {
    const patient = patients[req.params.mobile];
    if (!patient) return res.status(404).json({ success: false, message: 'Patient record not found.' });
    res.json({ success: true, patient });
});

// Generate QR for logged-in patient
app.get('/api/qr', async (req, res) => {
    if (!req.session.mobile) return res.status(401).json({ success: false, message: 'Not authenticated' });
    const QRCode = require('qrcode');
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.headers['x-forwarded-host'] || req.get('host');
    const url = `${protocol}://${host}/patient-card/${req.session.mobile}`;
    const qr = await QRCode.toDataURL(url, {
        width: 300, margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' }
    });
    res.json({ success: true, qr, url });
});

// Patient card page (public — served for QR scans)
app.get('/patient-card/:mobile', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'patient-card.html'));
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/otp', (req, res) => res.sendFile(path.join(__dirname, 'public', 'otp.html')));
app.get('/home', (req, res) => res.sendFile(path.join(__dirname, 'public', 'home.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🏥 MediTrack running on port ${PORT}`);
    console.log('📱 Demo numbers: 9876543210 / 8888888888');
    console.log('🪪  Scan cards: /patient-card/:mobile');
});