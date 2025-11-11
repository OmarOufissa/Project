// Gestion page - COMPLETE WITH ALL FEATURES
console.log('✅ gestion.js loaded successfully');

let employees = [];
let currentEditId = null;
let sortField = 'matricule';
let sortDirection = 'asc';

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing gestion page...');
    loadEmployees();
    setupEventListeners();
    initializeFilters();
});

function setupEventListeners() {
    // Search functionality
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', filterEmployees);
    }
    
    // Employee form
    const employeeForm = document.getElementById('employeeForm');
    if (employeeForm) {
        employeeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveEmployee();
        });
    }
    
    // Nouvel employé button
    const addButton = document.querySelector('button[onclick*="showAddEmployeeForm"]');
    if (addButton) {
        addButton.onclick = showAddEmployeeForm;
    }
    
    // Habilitation type change
    const habilitationType = document.getElementById('habilitationType');
    if (habilitationType) {
        habilitationType.addEventListener('change', toggleHabilitationDates);
    }
    
    // Date validation change
    const dateValidation = document.getElementById('dateValidation');
    if (dateValidation) {
        dateValidation.addEventListener('change', calculateExpiration);
    }
}

function initializeFilters() {
    // Division filter
    const divisionFilter = document.getElementById('divisionFilter');
    if (divisionFilter) {
        divisionFilter.innerHTML = `
            <option value="">Toutes les divisions</option>
            <option value="Division Exploitation Casa">Division Exploitation Casa</option>
            <option value="Division Exploitation El Jadida">Division Exploitation El Jadida</option>
            <option value="Division Technique">Division Technique</option>
            <option value="Division Exploitation Afourer">Division Exploitation Afourer</option>
        `;
        divisionFilter.addEventListener('change', filterEmployees);
    }
    
    // Service filter
    const serviceFilter = document.getElementById('serviceFilter');
    if (serviceFilter) {
        serviceFilter.innerHTML = `
            <option value="">Tous les services</option>
            <option value="Service Maintenance Casa">Service Maintenance Casa</option>
            <option value="Service Conduite et Exploitation Casa">Service Conduite et Exploitation Casa</option>
            <option value="Service Maintenance El Jadida">Service Maintenance El Jadida</option>
            <option value="Service Conduite et Exploitation El Jadida">Service Conduite et Exploitation El Jadida</option>
            <option value="Service Etude">Service Etude</option>
            <option value="Service Realisation">Service Realisation</option>
            <option value="Service Maintenance Afourer">Service Maintenance Afourer</option>
            <option value="Service Conduite et Exploitation Afourer">Service Conduite et Exploitation Afourer</option>
        `;
        serviceFilter.addEventListener('change', filterEmployees);
    }
    
    // Equipe filter
    const equipeFilter = document.getElementById('equipeFilter');
    if (equipeFilter) {
        equipeFilter.innerHTML = `
            <option value="">Toutes les équipes</option>
            <option value="Equipe Postes Casa">Equipe Postes Casa</option>
            <option value="Equipe Postes Settat">Equipe Postes Settat</option>
            <option value="Equipe Contrôle Commande et Télécom Casa">Equipe Contrôle Commande et Télécom Casa</option>
            <option value="Equipe TST Lignes Casa">Equipe TST Lignes Casa</option>
            <option value="Equipe Lignes Settat">Equipe Lignes Settat</option>
            <option value="Equipe Lignes Casa">Equipe Lignes Casa</option>
            <option value="Equipe Conduite Casa">Equipe Conduite Casa</option>
            <option value="Equipe TST Postes Casa">Equipe TST Postes Casa</option>
            <option value="Equipe Conduite Settat">Equipe Conduite Settat</option>
            <option value="Equipe Postes Safi">Equipe Postes Safi</option>
            <option value="Equipe Contrôle Commande et Télécom El Jadida">Equipe Contrôle Commande et Télécom El Jadida</option>
            <option value="Equipe Lignes El Jadida">Equipe Lignes El Jadida</option>
            <option value="Equipe Lignes Safi">Equipe Lignes Safi</option>
            <option value="Equipe Postes El Jadida">Equipe Postes El Jadida</option>
            <option value="Equipe Conduite Chemaia">Equipe Conduite Chemaia</option>
            <option value="Equipe Conduite Ghanem">Equipe Conduite Ghanem</option>
            <option value="Equipe Conduite Bouguedra">Equipe Conduite Bouguedra</option>
            <option value="Equipe Conduite Sidi Bennour">Equipe Conduite Sidi Bennour</option>
            <option value="Equipe Conduite Safi">Equipe Conduite Safi</option>
            <option value="Equipe Conduite Jorf Lasfer">Equipe Conduite Jorf Lasfer</option>
            <option value="Equipe TST Postes El Jadida">Equipe TST Postes El Jadida</option>
            <option value="Equipe Conduite El Jadida">Equipe Conduite El Jadida</option>
            <option value="Equipe Contrôle Commande et Télécom Afourer">Equipe Contrôle Commande et Télécom Afourer</option>
            <option value="Equipe Lignes Afourer">Equipe Lignes Afourer</option>
            <option value="Equipe Lignes Tadla">Equipe Lignes Tadla</option>
            <option value="Equipe Lignes Kalaa">Equipe Lignes Kalaa</option>
            <option value="Equipe TST Lignes Afourer">Equipe TST Lignes Afourer</option>
            <option value="Equipe Postes Afourer">Equipe Postes Afourer</option>
            <option value="Equipe Conduite KHOURIBGA">Equipe Conduite KHOURIBGA</option>
            <option value="Equipe Conduite Afourer">Equipe Conduite Afourer</option>
            <option value="Equipe Conduite BENGURIR">Equipe Conduite BENGURIR</option>
            <option value="Equipe Conduite KALAA">Equipe Conduite KALAA</option>
            <option value="Equipe TST Postes Afourer">Equipe TST Postes Afourer</option>
        `;
        equipeFilter.addEventListener('change', filterEmployees);
    }
}

// Load employees from server
async function loadEmployees() {
    try {
        console.log('📡 Loading employees from server...');
        const response = await fetch('/api/employees');
        
        if (!response.ok) {
            throw new Error('Server error: ' + response.status);
        }
        
        const data = await response.json();
        
        if (data.success) {
            employees = data.data || [];
            console.log('✅ Loaded', employees.length, 'employees');
            
            // Hide loading state
            const loadingState = document.getElementById('loadingState');
            if (loadingState) loadingState.style.display = 'none';
            
            sortEmployees();
            displayEmployees(employees);
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    } catch (error) {
        console.error('❌ Error loading employees:', error);
        
        // Hide loading state
        const loadingState = document.getElementById('loadingState');
        if (loadingState) loadingState.style.display = 'none';
        
        showError('Erreur de chargement: ' + error.message);
    }
}

// Sort employees
function sortEmployees() {
    employees.sort((a, b) => {
        let aValue, bValue;
        
        if (sortField === 'expiration') {
            // Get earliest expiration date
            aValue = a.habilitations && a.habilitations.length > 0 
                ? Math.min(...a.habilitations.map(h => new Date(h.date_expiration || '9999-12-31')))
                : new Date('9999-12-31');
            bValue = b.habilitations && b.habilitations.length > 0 
                ? Math.min(...b.habilitations.map(h => new Date(h.date_expiration || '9999-12-31')))
                : new Date('9999-12-31');
        } else {
            aValue = a[sortField] || '';
            bValue = b[sortField] || '';
        }
        
        if (sortDirection === 'asc') {
            return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        } else {
            return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        }
    });
}

// Set sort field
function setSort(field) {
    if (sortField === field) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortField = field;
        sortDirection = 'asc';
    }
    sortEmployees();
    displayEmployees(employees);
}

// Display employees in table - MULTIPLE ROWS FOR MULTIPLE HABILITATIONS
function displayEmployees(employeesList) {
    const tableBody = document.getElementById('employeesTableBody');
    if (!tableBody) {
        console.error('❌ employeesTableBody not found');
        return;
    }
    
    if (employeesList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="11" style="text-align: center; padding: 20px;">Aucun employé trouvé</td></tr>';
        return;
    }
    
    let html = '';
    
    employeesList.forEach(employee => {
        if (employee.habilitations && employee.habilitations.length > 0) {
            // Multiple rows for multiple habilitations
            employee.habilitations.forEach((habilitation, index) => {
                const isFirstRow = index === 0;
                html += `
                    <tr>
                        ${isFirstRow ? `
                            <td rowspan="${employee.habilitations.length}">${employee.matricule || '-'}</td>
                            <td rowspan="${employee.habilitations.length}">${employee.nom || '-'}</td>
                            <td rowspan="${employee.habilitations.length}">${employee.prenom || '-'}</td>
                            <td rowspan="${employee.habilitations.length}">${employee.division || '-'}</td>
                            <td rowspan="${employee.habilitations.length}">${employee.service || '-'}</td>
                            <td rowspan="${employee.habilitations.length}">${employee.equipe || '-'}</td>
                            <td rowspan="${employee.habilitations.length}">${employee.fonction || '-'}</td>
                        ` : ''}
                        <td>${habilitation.habilitation || '-'}</td>
                        <td>${habilitation.numero_titre || '-'}</td>
                        <td>${formatDate(habilitation.date_delivrance)}</td>
                        <td>${formatDate(habilitation.date_expiration)}</td>
                        ${isFirstRow ? `
                            <td rowspan="${employee.habilitations.length}">
                                <button class="btn btn-primary" onclick="viewEmployee(${employee.id})">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="btn btn-warning" onclick="editEmployee(${employee.id})">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-danger" onclick="deleteEmployee(${employee.id})">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        ` : ''}
                    </tr>
                `;
            });
        } else {
            // No habilitations - single row
            html += `
                <tr>
                    <td>${employee.matricule || '-'}</td>
                    <td>${employee.nom || '-'}</td>
                    <td>${employee.prenom || '-'}</td>
                    <td>${employee.division || '-'}</td>
                    <td>${employee.service || '-'}</td>
                    <td>${employee.equipe || '-'}</td>
                    <td>${employee.fonction || '-'}</td>
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                    <td>
                        <button class="btn btn-primary" onclick="viewEmployee(${employee.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-warning" onclick="editEmployee(${employee.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger" onclick="deleteEmployee(${employee.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }
    });
    
    tableBody.innerHTML = html;
}

// Filter employees
function filterEmployees() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const division = document.getElementById('divisionFilter').value;
    const service = document.getElementById('serviceFilter').value;
    const equipe = document.getElementById('equipeFilter').value;
    
    const filtered = employees.filter(employee => {
        const matchesSearch = !searchTerm || 
            (employee.matricule && employee.matricule.toLowerCase().includes(searchTerm)) ||
            (employee.nom && employee.nom.toLowerCase().includes(searchTerm)) ||
            (employee.prenom && employee.prenom.toLowerCase().includes(searchTerm));
            
        const matchesDivision = !division || employee.division === division;
        const matchesService = !service || employee.service === service;
        const matchesEquipe = !equipe || employee.equipe === equipe;
        
        return matchesSearch && matchesDivision && matchesService && matchesEquipe;
    });
    
    displayEmployees(filtered);
}

// Show add employee form - YOUR ORIGINAL FORM
function showAddEmployeeForm() {
    currentEditId = null;
    document.getElementById('formTitle').textContent = 'Nouvel Employé';
    document.getElementById('employeeForm').reset();
    
    // Reset habilitation sections
    document.getElementById('htSection').style.display = 'none';
    document.getElementById('stSection').style.display = 'none';
    document.getElementById('pdfSection').style.display = 'none';
    
    document.getElementById('employeeFormPopup').style.display = 'flex';
}

// Toggle habilitation dates based on type
function toggleHabilitationDates() {
    const type = document.getElementById('habilitationType').value;
    const htSection = document.getElementById('htSection');
    const stSection = document.getElementById('stSection');
    const pdfSection = document.getElementById('pdfSection');
    
    htSection.style.display = type.includes('HT') ? 'block' : 'none';
    stSection.style.display = type.includes('ST') ? 'block' : 'none';
    pdfSection.style.display = 'block';
}

// Calculate expiration date
function calculateExpiration() {
    const type = document.getElementById('habilitationType').value;
    const dateValidation = document.getElementById('dateValidation').value;
    
    if (dateValidation) {
        const date = new Date(dateValidation);
        
        if (type.includes('HT')) {
            date.setFullYear(date.getFullYear() + 3);
            document.getElementById('dateExpirationHT').value = date.toISOString().split('T')[0];
        }
        
        if (type.includes('ST')) {
            const stDate = new Date(dateValidation);
            stDate.setFullYear(stDate.getFullYear() + 1);
            document.getElementById('dateExpirationST').value = stDate.toISOString().split('T')[0];
        }
    }
}

// Save employee with multiple habilitations
async function saveEmployee() {
    const matricule = document.getElementById('matricule').value;
    const nom = document.getElementById('nom').value;
    const prenom = document.getElementById('prenom').value;
    const fonction = document.getElementById('fonction').value;
    const division = document.getElementById('division').value;
    const service = document.getElementById('service').value;
    const equipe = document.getElementById('equipe').value;
    const habilitationType = document.getElementById('habilitationType').value;
    
    if (!matricule || !nom || !prenom || !habilitationType) {
        showError('Matricule, nom, prénom et type d\'habilitation sont obligatoires');
        return;
    }
    
    // Collect habilitations
    const habilitations = [];
    
    if (habilitationType.includes('HT')) {
        const htHabilitation = document.getElementById('htHabilitation').value;
        const numeroTitreHT = document.getElementById('numeroTitreHT').value;
        const dateValidationHT = document.getElementById('dateValidationHT').value;
        
        if (htHabilitation && dateValidationHT) {
            habilitations.push({
                habilitation: htHabilitation,
                numero_titre: numeroTitreHT,
                date_delivrance: dateValidationHT,
                type_habilitation: 'HT'
            });
        }
    }
    
    if (habilitationType.includes('ST')) {
        const stHabilitation = document.getElementById('stHabilitation').value;
        const numeroTitreST = document.getElementById('numeroTitreST').value;
        const dateValidationST = document.getElementById('dateValidationST').value;
        
        if (stHabilitation && dateValidationST) {
            habilitations.push({
                habilitation: stHabilitation,
                numero_titre: numeroTitreST,
                date_delivrance: dateValidationST,
                type_habilitation: 'ST'
            });
        }
    }
    
    if (habilitations.length === 0) {
        showError('Au moins une habilitation avec date de validation est requise');
        return;
    }
    
    // Handle PDF upload
    const pdfFile = document.getElementById('pdfFile').files[0];
    const pdfType = document.getElementById('pdfType').value;
    
    try {
        const employeeData = {
            matricule: matricule,
            nom: nom,
            prenom: prenom,
            fonction: fonction,
            division: division,
            service: service,
            equipe: equipe,
            habilitations: habilitations
        };
        
        const url = currentEditId ? `/api/employees/${currentEditId}` : '/api/employees';
        const method = currentEditId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(employeeData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            const employeeId = currentEditId || data.id;
            
            // Upload PDF if selected
            if (pdfFile && pdfType) {
                await uploadPDF(pdfFile, employeeId, pdfType);
            }
            
            showMessage(currentEditId ? 'Employé modifié avec succès!' : 'Employé ajouté avec succès!');
            closeEmployeeForm();
            loadEmployees();
        } else {
            throw new Error(data.error || 'Erreur inconnue');
        }
    } catch (error) {
        showError('Erreur: ' + error.message);
    }
}

// Upload PDF
async function uploadPDF(file, employeeId, type) {
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('employeeId', employeeId);
    formData.append('type_habilitation', type);
    
    try {
        const response = await fetch('/upload-pdf', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (!data.success) {
            console.error('PDF upload failed:', data.error);
        }
    } catch (error) {
        console.error('PDF upload error:', error);
    }
}

// Close employee form
function closeEmployeeForm() {
    document.getElementById('employeeFormPopup').style.display = 'none';
    currentEditId = null;
}

// View employee details
function viewEmployee(id) {
    window.location.href = `details.html?id=${id}`;
}

// Edit employee
function editEmployee(id) {
    const employee = employees.find(emp => emp.id === id);
    if (!employee) return;
    
    currentEditId = id;
    document.getElementById('formTitle').textContent = 'Modifier Employé';
    
    // Fill basic info
    document.getElementById('matricule').value = employee.matricule || '';
    document.getElementById('nom').value = employee.nom || '';
    document.getElementById('prenom').value = employee.prenom || '';
    document.getElementById('fonction').value = employee.fonction || '';
    document.getElementById('division').value = employee.division || '';
    document.getElementById('service').value = employee.service || '';
    document.getElementById('equipe').value = employee.equipe || '';
    
    // TODO: Fill habilitations (complex - would need to handle multiple)
    
    document.getElementById('employeeFormPopup').style.display = 'flex';
}

// Delete employee
function deleteEmployee(id) {
    const employee = employees.find(emp => emp.id === id);
    if (!employee) return;
    
    showConfirm(
        `Supprimer l'employé ${employee.prenom} ${employee.nom} (${employee.matricule}) ?`,
        function() {
            fetch(`/api/employees/${id}`, { method: 'DELETE' })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        showMessage('Employé supprimé avec succès');
                        loadEmployees();
                    } else {
                        throw new Error(data.error);
                    }
                })
                .catch(error => {
                    showError('Erreur: ' + error.message);
                });
        }
    );
}

// Update services based on division
function updateServices() {
    const division = document.getElementById('division').value;
    const serviceSelect = document.getElementById('service');
    
    serviceSelect.innerHTML = '<option value="">Sélectionner un service</option>';
    
    const services = {
        'Division Exploitation Casa': ['Service Maintenance Casa', 'Service Conduite et Exploitation Casa'],
        'Division Exploitation El Jadida': ['Service Maintenance El Jadida', 'Service Conduite et Exploitation El Jadida'],
        'Division Technique': ['Service Etude', 'Service Realisation'],
        'Division Exploitation Afourer': ['Service Maintenance Afourer', 'Service Conduite et Exploitation Afourer']
    };
    
    if (division && services[division]) {
        services[division].forEach(service => {
            const option = document.createElement('option');
            option.value = service;
            option.textContent = service;
            serviceSelect.appendChild(option);
        });
    }
}

// Update equipes based on service
function updateEquipes() {
    const service = document.getElementById('service').value;
    const equipeSelect = document.getElementById('equipe');
    
    equipeSelect.innerHTML = '<option value="">Sélectionner une équipe</option>';
    
    const equipes = {
        'Service Maintenance Casa': [
            'Equipe Postes Casa', 'Equipe Postes Settat', 'Equipe Contrôle Commande et Télécom Casa',
            'Equipe TST Lignes Casa', 'Equipe Lignes Settat', 'Equipe Lignes Casa'
        ],
        'Service Conduite et Exploitation Casa': [
            'Equipe Conduite Casa', 'Equipe Postes Casa', 'Equipe TST Postes Casa',
            'Equipe Contrôle Commande et Télécom Casa', 'Equipe Conduite Settat'
        ],
        'Service Maintenance El Jadida': [
            'Equipe Postes Safi', 'Equipe Contrôle Commande et Télécom El Jadida', 'Equipe Lignes El Jadida',
            'Equipe Lignes Safi', 'Equipe Postes El Jadida'
        ],
        'Service Conduite et Exploitation El Jadida': [
            'Equipe Conduite Chemaia', 'Equipe Conduite Ghanem', 'Equipe Conduite Bouguedra',
            'Equipe Conduite Sidi Bennour', 'Equipe Conduite Safi', 'Equipe Conduite Jorf Lasfer',
            'Equipe TST Postes El Jadida', 'Equipe Conduite El Jadida'
        ],
        'Service Etude': ['Service Etude'],
        'Service Realisation': ['Service Realisation'],
        'Service Maintenance Afourer': [
            'Equipe Contrôle Commande et Télécom Afourer', 'Equipe Lignes Afourer', 'Equipe Lignes Tadla',
            'Equipe Lignes Kalaa', 'Equipe TST Lignes Afourer', 'Equipe Postes Afourer'
        ],
        'Service Conduite et Exploitation Afourer': [
            'Equipe Conduite KHOURIBGA', 'Equipe Conduite Afourer', 'Equipe Conduite BENGURIR',
            'Equipe Conduite KALAA', 'Equipe TST Postes Afourer'
        ]
    };
    
    if (service && equipes[service]) {
        equipes[service].forEach(equipe => {
            const option = document.createElement('option');
            option.value = equipe;
            option.textContent = equipe;
            equipeSelect.appendChild(option);
        });
    }
}