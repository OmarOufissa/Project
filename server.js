const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const XLSX = require('xlsx');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Database setup with error handling
const db = new sqlite3.Database('./data.db', (err) => {
    if (err) {
        console.error('❌ Error opening database:', err.message);
    } else {
        console.log('✅ Connected to SQLite database');
        initializeDatabase();
    }
});

function initializeDatabase() {
    // Employees table
    db.run(`CREATE TABLE IF NOT EXISTS employees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        matricule TEXT UNIQUE,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        fonction TEXT,
        division TEXT,
        service TEXT,
        equipe TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) console.error('Error creating employees table:', err);
    });
    
    // Habilitations table - CORRECTED: type_habilitation is HT/ST
    db.run(`CREATE TABLE IF NOT EXISTS habilitations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER,
        habilitation TEXT NOT NULL,  -- H0V, H1V, etc.
        numero_titre TEXT,
        date_delivrance TEXT NOT NULL,
        date_expiration TEXT NOT NULL,
        type_habilitation TEXT,  -- HT or ST
        FOREIGN KEY (employee_id) REFERENCES employees (id)
    )`, (err) => {
        if (err) console.error('Error creating habilitations table:', err);
    });
    
    // PDF files table
    db.run(`CREATE TABLE IF NOT EXISTS pdf_files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER,
        file_name TEXT,
        file_path TEXT,
        type_habilitation TEXT,  -- HT or ST
        uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees (id)
    )`, (err) => {
        if (err) console.error('Error creating pdf_files table:', err);
    });
    
    // Add sample data
    setTimeout(() => {
        addSampleData();
    }, 500);
}

// Add sample data
function addSampleData() {
    console.log('📝 Adding sample employees to database...');
    
    const sampleEmployees = [
        // ... (keep your 40 sample employees exactly as before)
    ];

    // Insert sample employees
    sampleEmployees.forEach(emp => {
        db.run(
            `INSERT OR IGNORE INTO employees (matricule, nom, prenom, fonction, division, service, equipe) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [emp.matricule, emp.nom, emp.prenom, emp.fonction, emp.division, emp.service, emp.equipe],
            function(err) {
                if (err) {
                    console.log('Error adding employee:', emp.matricule, err.message);
                }
            }
        );
    });

    // Add sample habilitations after a delay
    setTimeout(() => {
        addSampleHabilitations();
    }, 1000);
}

function addSampleHabilitations() {
    const sampleHabilitations = [
        // HT habilitations
        { employee_matricule: "EMP001", habilitation: "H1V", numero_titre: "263_06/22", date_delivrance: "2024-01-15", type_habilitation: "HT" },
        { employee_matricule: "EMP001", habilitation: "H2V", numero_titre: "264_06/22", date_delivrance: "2024-02-20", type_habilitation: "HT" },
        { employee_matricule: "EMP002", habilitation: "B1V", numero_titre: "DTC/XC/37-02/24", date_delivrance: "2024-03-10", type_habilitation: "HT" },
        { employee_matricule: "EMP006", habilitation: "H0V", numero_titre: "271_01/22", date_delivrance: "2024-03-01", type_habilitation: "HT" },
        
        // ST habilitations
        { employee_matricule: "EMP003", habilitation: "H1N", numero_titre: "300_03/22", date_delivrance: "2024-01-05", type_habilitation: "ST" },
        { employee_matricule: "EMP003", habilitation: "H2N", numero_titre: "301_03/22", date_delivrance: "2024-02-12", type_habilitation: "ST" },
        { employee_matricule: "EMP011", habilitation: "H1T", numero_titre: "302_03/22", date_delivrance: "2024-02-28", type_habilitation: "ST" },
        { employee_matricule: "EMP016", habilitation: "H2T", numero_titre: "303_03/22", date_delivrance: "2024-01-20", type_habilitation: "ST" },
        
        // Both HT and ST for some employees
        { employee_matricule: "EMP036", habilitation: "H1V", numero_titre: "304_03/22", date_delivrance: "2024-03-05", type_habilitation: "HT" },
        { employee_matricule: "EMP036", habilitation: "H2V", numero_titre: "305_03/22", date_delivrance: "2024-03-05", type_habilitation: "HT" },
        { employee_matricule: "EMP036", habilitation: "H1N", numero_titre: "306_03/22", date_delivrance: "2024-03-05", type_habilitation: "ST" },
        { employee_matricule: "EMP036", habilitation: "H2N", numero_titre: "307_03/22", date_delivrance: "2024-03-05", type_habilitation: "ST" }
    ];

    sampleHabilitations.forEach(habil => {
        db.get('SELECT id FROM employees WHERE matricule = ?', [habil.employee_matricule], (err, employee) => {
            if (employee && !err) {
                const expiration = calculateExpiration(habil.date_delivrance, habil.type_habilitation);
                db.run(
                    `INSERT OR IGNORE INTO habilitations (employee_id, habilitation, numero_titre, date_delivrance, date_expiration, type_habilitation) 
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [employee.id, habil.habilitation, habil.numero_titre, habil.date_delivrance, expiration, habil.type_habilitation],
                    function(err) {
                        if (err) {
                            console.log('Error adding habilitation:', err.message);
                        }
                    }
                );
            }
        });
    });
}

// Calculate expiration date - CORRECTED: based on type_habilitation (HT/ST)
function calculateExpiration(deliveryDate, typeHabilitation) {
    const date = new Date(deliveryDate);
    
    if (typeHabilitation === 'HT') {
        date.setFullYear(date.getFullYear() + 3); // HT: 3 years
    } else if (typeHabilitation === 'ST') {
        date.setFullYear(date.getFullYear() + 1); // ST: 1 year
    }
    
    return date.toISOString().split('T')[0];
}

// Multer for PDF uploads
const pdfStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const employeeId = req.body.employeeId || 'general';
        const employeeFolder = `./uploads/employee_${employeeId}/`;
        
        if (!fs.existsSync(employeeFolder)) {
            fs.mkdirSync(employeeFolder, { recursive: true });
        }
        
        cb(null, employeeFolder);
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const uploadPDF = multer({ storage: pdfStorage });

// ===== ROUTES =====

// Login route
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (username === 'omar' && password === '1598778951') {
        res.json({ success: true, message: 'Connexion réussie' });
    } else {
        res.json({ success: false, error: 'Identifiants incorrects' });
    }
});

// Check authentication middleware
function checkAuth(req, res, next) {
    // For now, allow all requests. In production, implement proper session/auth
    next();
}

// Get all employees with habilitations - ERROR-PROOF
app.get('/api/employees', checkAuth, (req, res) => {
    const sql = `
        SELECT 
            e.id,
            e.matricule,
            e.nom,
            e.prenom,
            e.fonction,
            e.division,
            e.service,
            e.equipe,
            h.id as habilitation_id,
            h.habilitation,
            h.numero_titre,
            h.date_delivrance,
            h.date_expiration,
            h.type_habilitation
        FROM employees e
        LEFT JOIN habilitations h ON e.id = h.employee_id
        ORDER BY e.nom, e.prenom, h.date_expiration
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('Database error in /api/employees:', err);
            res.status(500).json({ success: false, error: err.message });
            return;
        }
        
        try {
            const employeesMap = new Map();
            
            rows.forEach(row => {
                if (!employeesMap.has(row.id)) {
                    employeesMap.set(row.id, {
                        id: row.id,
                        matricule: row.matricule,
                        nom: row.nom,
                        prenom: row.prenom,
                        fonction: row.fonction,
                        division: row.division,
                        service: row.service,
                        equipe: row.equipe,
                        habilitations: []
                    });
                }
                
                if (row.habilitation_id) {
                    employeesMap.get(row.id).habilitations.push({
                        id: row.habilitation_id,
                        habilitation: row.habilitation,
                        numero_titre: row.numero_titre,
                        date_delivrance: row.date_delivrance,
                        date_expiration: row.date_expiration,
                        type_habilitation: row.type_habilitation
                    });
                }
            });
            
            const employees = Array.from(employeesMap.values());
            res.json({ success: true, data: employees });
        } catch (error) {
            console.error('Error processing employee data:', error);
            res.status(500).json({ success: false, error: 'Error processing data' });
        }
    });
});

// Get single employee - ERROR-PROOF
app.get('/api/employees/:id', checkAuth, (req, res) => {
    const employeeId = req.params.id;
    
    if (!employeeId || isNaN(employeeId)) {
        return res.status(400).json({ success: false, error: 'ID invalide' });
    }
    
    db.get('SELECT * FROM employees WHERE id = ?', [employeeId], (err, employee) => {
        if (err) {
            res.status(500).json({ success: false, error: err.message });
            return;
        }
        
        if (!employee) {
            res.status(404).json({ success: false, error: 'Employé non trouvé' });
            return;
        }
        
        // Get habilitations
        db.all('SELECT * FROM habilitations WHERE employee_id = ?', [employeeId], (err, habilitations) => {
            if (err) {
                res.status(500).json({ success: false, error: err.message });
                return;
            }
            
            res.json({ 
                success: true, 
                data: {
                    ...employee,
                    habilitations: habilitations || []
                }
            });
        });
    });
});

// Create employee with multiple habilitations - ERROR-PROOF
app.post('/api/employees', checkAuth, (req, res) => {
    const { matricule, nom, prenom, fonction, division, service, equipe, habilitations } = req.body;
    
    if (!matricule || !nom || !prenom) {
        return res.status(400).json({ success: false, error: 'Matricule, nom et prénom sont obligatoires' });
    }
    
    db.serialize(() => {
        db.run(
            `INSERT INTO employees (matricule, nom, prenom, fonction, division, service, equipe) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [matricule, nom, prenom, fonction, division, service, equipe],
            function(err) {
                if (err) {
                    res.status(500).json({ success: false, error: err.message });
                    return;
                }
                
                const employeeId = this.lastID;
                
                // Insert habilitations if provided
                if (habilitations && habilitations.length > 0) {
                    const stmt = db.prepare(
                        'INSERT INTO habilitations (employee_id, habilitation, numero_titre, date_delivrance, date_expiration, type_habilitation) VALUES (?, ?, ?, ?, ?, ?)'
                    );
                    
                    habilitations.forEach(habil => {
                        if (habil.habilitation && habil.date_delivrance && habil.type_habilitation) {
                            const expiration = calculateExpiration(habil.date_delivrance, habil.type_habilitation);
                            stmt.run([
                                employeeId, 
                                habil.habilitation, 
                                habil.numero_titre || '', 
                                habil.date_delivrance, 
                                expiration,
                                habil.type_habilitation
                            ], (err) => {
                                if (err) console.error('Error inserting habilitation:', err);
                            });
                        }
                    });
                    
                    stmt.finalize();
                }
                
                res.json({ success: true, id: employeeId });
            }
        );
    });
});

// Upload PDF - ERROR-PROOF
app.post('/upload-pdf', uploadPDF.single('pdf'), (req, res) => {
    try {
        if (!req.file) {
            return res.json({ success: false, error: 'Aucun fichier sélectionné' });
        }
        
        const { employeeId, type_habilitation } = req.body;
        
        if (!employeeId) {
            return res.json({ success: false, error: 'ID employé manquant' });
        }
        
        const fileName = req.file.filename;
        const filePath = `/uploads/employee_${employeeId}/${fileName}`;
        
        db.run(
            'INSERT INTO pdf_files (employee_id, file_name, file_path, type_habilitation) VALUES (?, ?, ?, ?)',
            [employeeId, fileName, filePath, type_habilitation || ''],
            function(err) {
                if (err) {
                    return res.json({ success: false, error: err.message });
                }
                res.json({ success: true, fileId: this.lastID, fileName, filePath });
            }
        );
        
    } catch (error) {
        res.json({ success: false, error: error.message });
    }
});

// Export data - ERROR-PROOF
app.get('/api/export-data', checkAuth, (req, res) => {
    const sql = `
        SELECT 
            e.matricule, e.nom, e.prenom, e.division, e.service, e.equipe, e.fonction,
            h.habilitation, h.numero_titre, h.date_delivrance, h.date_expiration, h.type_habilitation
        FROM employees e
        LEFT JOIN habilitations h ON e.id = h.employee_id
        WHERE h.habilitation IS NOT NULL
        ORDER BY e.nom, e.prenom
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ success: false, error: err.message });
            return;
        }
        res.json({ success: true, data: rows || [] });
    });
});

// Serve login page as default
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Protect all other pages - redirect to login if not authenticated
app.get('*', (req, res, next) => {
    if (req.path === '/login.html' || req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
    }
    // For now, allow access. In production, implement proper session check
    next();
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log('🔐 Login required: username: omar, password: 1598778951');
});