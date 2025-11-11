// Import/Export page - COMPLETELY FIXED
console.log('✅ impexp.js loaded successfully');

let importData = [];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing import/export page...');
    setupExcelUpload();
});

function setupExcelUpload() {
    const uploadArea = document.getElementById('excelUploadArea');
    const fileInput = document.getElementById('excelFile');

    if (uploadArea && fileInput) {
        // Click to select file
        uploadArea.addEventListener('click', () => {
            fileInput.click();
        });

        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleExcelFile(files[0]);
            }
        });

        // File input change - FIXED
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleExcelFile(e.target.files[0]);
            }
        });
    }
}

async function handleExcelFile(file) {
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        showError('Veuillez sélectionner un fichier Excel (.xlsx ou .xls)');
        return;
    }

    try {
        showPopup('Chargement', 'Lecture du fichier Excel...', 'alert');
        
        // Read Excel file
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (data.length <= 1) {
            throw new Error('Le fichier Excel est vide');
        }

        const headers = data[0].map(h => h ? h.toString().toLowerCase().trim() : '');
        const rows = data.slice(1);
        
        console.log('Headers found:', headers);
        
        // Smart mapping - find columns by common names
        const findColumn = (possibleNames) => {
            for (const name of possibleNames) {
                const index = headers.indexOf(name);
                if (index !== -1) return index;
            }
            return -1;
        };

        const matriculeIndex = findColumn(['matricule', 'matricule', 'matricule', 'id']);
        const nomIndex = findColumn(['nom', 'name', 'lastname', 'last name']);
        const prenomIndex = findColumn(['prenom', 'prenom', 'firstname', 'first name', 'prenom']);
        const fonctionIndex = findColumn(['fonction', 'function', 'job', 'poste']);
        const divisionIndex = findColumn(['division', 'division', 'departement']);
        const serviceIndex = findColumn(['service', 'service', 'department']);
        const equipeIndex = findColumn(['equipe', 'equipe', 'team', 'groupe']);
        const habilitationIndex = findColumn(['habilitation', 'habilitation', 'type', 'certification']);
        const numeroTitreIndex = findColumn(['numero_titre', 'numero titre', 'n° titre', 'num_titre', 'titre']);
        const dateValidationIndex = findColumn(['date_validation', 'date validation', 'date_delivrance', 'date delivrance', 'validation_date']);

        console.log('Column indices:', {
            matriculeIndex, nomIndex, prenomIndex, fonctionIndex, 
            divisionIndex, serviceIndex, equipeIndex, habilitationIndex,
            numeroTitreIndex, dateValidationIndex
        });

        // Process data with smart mapping
        importData = rows.map((row, index) => {
            const record = {
                matricule: matriculeIndex !== -1 ? (row[matriculeIndex] || '').toString().trim() : '',
                nom: nomIndex !== -1 ? (row[nomIndex] || '').toString().trim().toUpperCase() : '',
                prenom: prenomIndex !== -1 ? (row[prenomIndex] || '').toString().trim() : '',
                fonction: fonctionIndex !== -1 ? (row[fonctionIndex] || '').toString().trim() : '',
                division: divisionIndex !== -1 ? (row[divisionIndex] || '').toString().trim() : '',
                service: serviceIndex !== -1 ? (row[serviceIndex] || '').toString().trim() : '',
                equipe: equipeIndex !== -1 ? (row[equipeIndex] || '').toString().trim() : '',
                habilitation: habilitationIndex !== -1 ? (row[habilitationIndex] || '').toString().trim().toUpperCase() : '',
                numero_titre: numeroTitreIndex !== -1 ? (row[numeroTitreIndex] || '').toString().trim() : '',
                date_delivrance: dateValidationIndex !== -1 ? (row[dateValidationIndex] || '').toString().trim() : ''
            };

            record._rowNumber = index + 2;
            return record;
        }).filter(record => record.matricule && record.nom && record.prenom && record.habilitation && record.date_delivrance);

        if (importData.length === 0) {
            throw new Error('Aucune donnée valide trouvée. Vérifiez les colonnes: matricule, nom, prénom, habilitation, date_validation');
        }

        closePopup();
        
        showConfirm(
            `Importer ${importData.length} habilitations ?`,
            function() {
                importExcelData(importData);
            }
        );

    } catch (error) {
        closePopup();
        showError('Erreur: ' + error.message);
    }
}

function importExcelData(data) {
    showPopup('Import', 'Importation en cours...', 'alert');
    
    fetch('/api/import-excel-smart', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: data })
    })
    .then(response => response.json())
    .then(result => {
        closePopup();
        if (result.success) {
            let message = result.message;
            if (result.errors && result.errors.length > 0) {
                message += `<br><br>Erreurs:<br>${result.errors.slice(0, 5).join('<br>')}`;
                if (result.errors.length > 5) {
                    message += `<br>... et ${result.errors.length - 5} autres erreurs`;
                }
            }
            showMessage(message);
        } else {
            throw new Error(result.error);
        }
    })
    .catch(error => {
        closePopup();
        showError('Erreur: ' + error.message);
    });
}

// Export data - FIXED
function exportData() {
    showPopup('Export', 'Préparation de l\'export...', 'alert');
    
    fetch('/api/export-data')
    .then(response => {
        if (!response.ok) {
            throw new Error('Server error: ' + response.status);
        }
        return response.json();
    })
    .then(data => {
        closePopup();
        if (data.success && data.data && data.data.length > 0) {
            downloadCSV(data.data, 'habilitations_export.csv');
            showMessage(`${data.data.length} enregistrements exportés`);
        } else {
            showError('Aucune donnée à exporter');
        }
    })
    .catch(error => {
        closePopup();
        showError('Erreur d\'export: ' + error.message);
    });
}

function downloadCSV(data, filename) {
    if (!data || data.length === 0) return;
    
    const headers = ['matricule', 'nom', 'prenom', 'division', 'service', 'equipe', 'fonction', 'habilitation', 'numero_titre', 'date_delivrance', 'date_expiration'];
    
    const csvContent = [
        headers.join(','),
        ...data.map(row => 
            headers.map(header => {
                const value = row[header] || '';
                // Escape quotes and wrap in quotes if contains comma
                const escapedValue = String(value).replace(/"/g, '""');
                return `"${escapedValue}"`;
            }).join(',')
        )
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}