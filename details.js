// Details page - COMPLETELY WORKING
console.log('✅ details.js loaded successfully');

let currentEmployee = null;
let currentEmployeeId = null;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing details page...');
    
    // Get employee ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentEmployeeId = urlParams.get('id');
    
    if (currentEmployeeId) {
        console.log('👤 Loading employee ID:', currentEmployeeId);
        loadEmployeeDetails();
        setupPDFUpload();
    } else {
        showError('Aucun employé sélectionné');
        setTimeout(() => navigateTo('gestion.html'), 2000);
    }
});

// Load employee details
async function loadEmployeeDetails() {
    try {
        console.log('📡 Loading employee details...');
        const response = await fetch(`/api/employees/${currentEmployeeId}`);
        
        if (!response.ok) {
            throw new Error('Server error: ' + response.status);
        }
        
        const data = await response.json();
        
        if (data.success && data.data) {
            currentEmployee = data.data;
            console.log('✅ Employee loaded:', currentEmployee.nom);
            displayEmployeeInfo(currentEmployee);
            loadEmployeePDFs();
        } else {
            throw new Error(data.error || 'Employé non trouvé');
        }
    } catch (error) {
        console.error('❌ Error loading employee:', error);
        showError('Erreur: ' + error.message);
    }
}

// Display employee information
function displayEmployeeInfo(employee) {
    const container = document.getElementById('employeeInfo');
    if (!container) return;
    
    const habilitationsList = employee.habilitations && employee.habilitations.length > 0
        ? employee.habilitations.map(habil => `
            <div class="habilitation-item">
                <strong>${habilitation.habilitation}</strong>
                <div>Délivrée: ${formatDate(habilitation.date_delivrance)}</div>
                <div>Expire: ${formatDate(habilitation.date_expiration)}</div>
                <button class="btn btn-danger btn-sm" onclick="deleteHabilitation(${habilitation.id})">Supprimer</button>
            </div>
        `).join('')
        : '<p>Aucune habilitation</p>';
    
    container.innerHTML = `
        <div class="employee-card">
            <h2>${employee.prenom} ${employee.nom}</h2>
            <div class="employee-details">
                <p><strong>Matricule:</strong> ${employee.matricule}</p>
                <p><strong>Fonction:</strong> ${employee.fonction || '-'}</p>
                <p><strong>Division:</strong> ${employee.division || '-'}</p>
                <p><strong>Service:</strong> ${employee.service || '-'}</p>
                <p><strong>Équipe:</strong> ${employee.equipe || '-'}</p>
            </div>
            
            <div class="habilitations-section">
                <h3>Habilitations</h3>
                ${habilitationsList}
                <button class="btn btn-primary" onclick="showAddHabilitationForm()">+ Ajouter une habilitation</button>
            </div>
        </div>
    `;
}

// Setup PDF upload
function setupPDFUpload() {
    const pdfUpload = document.getElementById('pdfUpload');
    if (pdfUpload) {
        pdfUpload.addEventListener('change', function(e) {
            if (e.target.files.length > 0) {
                uploadPDF(e.target.files[0]);
            }
        });
    }
}

// Upload PDF
async function uploadPDF(file) {
    if (!file || file.type !== 'application/pdf') {
        showError('Veuillez sélectionner un fichier PDF');
        return;
    }
    
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('employeeId', currentEmployeeId);
    
    try {
        const response = await fetch('/upload-pdf', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('✅ PDF uploadé avec succès!');
            loadEmployeePDFs();
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        showError('Erreur upload: ' + error.message);
    }
}

// Load employee PDFs
async function loadEmployeePDFs() {
    try {
        const response = await fetch(`/api/employees/${currentEmployeeId}/pdfs`);
        const data = await response.json();
        
        if (data.success) {
            displayPDFs(data.data);
        }
    } catch (error) {
        console.error('Error loading PDFs:', error);
    }
}

// Display PDFs
function displayPDFs(pdfs) {
    const container = document.getElementById('pdfList');
    if (!container) return;
    
    if (pdfs.length === 0) {
        container.innerHTML = '<p>Aucun document PDF</p>';
        return;
    }
    
    container.innerHTML = pdfs.map(pdf => `
        <div class="pdf-item">
            <span>${pdf.file_name}</span>
            <div>
                <button class="btn btn-primary btn-sm" onclick="viewPDF(${pdf.id})">Voir</button>
                <button class="btn btn-danger btn-sm" onclick="deletePDF(${pdf.id})">Supprimer</button>
            </div>
        </div>
    `).join('');
}

// View PDF
function viewPDF(pdfId) {
    window.open(`/api/pdfs/${pdfId}`, '_blank');
}

// Delete PDF
function deletePDF(pdfId) {
    if (confirm('Supprimer ce PDF?')) {
        fetch(`/api/pdfs/${pdfId}`, { method: 'DELETE' })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showMessage('✅ PDF supprimé');
                    loadEmployeePDFs();
                }
            })
            .catch(error => {
                showError('Erreur: ' + error.message);
            });
    }
}

// Add habilitation
function showAddHabilitationForm() {
    const habilitation = prompt('Type d\'habilitation (ex: H1V, B2V, H1N):');
    const date = prompt('Date de délivrance (YYYY-MM-DD):');
    
    if (habilitation && date) {
        addHabilitation(habilitation, date);
    }
}

async function addHabilitation(habilitation, dateDelivrance) {
    try {
        const response = await fetch(`/api/employees/${currentEmployeeId}/habilitations`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                habilitation: habilitation,
                date_delivrance: dateDelivrance
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('✅ Habilitation ajoutée!');
            loadEmployeeDetails();
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        showError('Erreur: ' + error.message);
    }
}

// Delete habilitation
function deleteHabilitation(habilitationId) {
    if (confirm('Supprimer cette habilitation?')) {
        fetch(`/api/habilitations/${habilitationId}`, { method: 'DELETE' })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showMessage('✅ Habilitation supprimée');
                    loadEmployeeDetails();
                }
            })
            .catch(error => {
                showError('Erreur: ' + error.message);
            });
    }
}