// Apercu page - FIXED STATISTICS
console.log('✅ apercu.js loaded successfully');

let allEmployees = [];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing apercu page...');
    loadOverviewData();
});

// Load all data for overview
async function loadOverviewData() {
    try {
        const response = await fetch('/api/employees');
        const data = await response.json();
        
        if (data.success) {
            allEmployees = data.data;
            updateStatistics(allEmployees);
            showExpiringEmployees(allEmployees);
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    } catch (error) {
        console.error('Error loading overview data:', error);
        showError('Erreur lors du chargement des données: ' + error.message);
    }
}

// Update statistics cards - FIXED
function updateStatistics(employees) {
    let totalHabilitations = 0;
    let htCount = 0;
    let stCount = 0;
    let expiringCount = 0;
    let expiredCount = 0;

    employees.forEach(emp => {
        if (emp.habilitations && emp.habilitations.length > 0) {
            emp.habilitations.forEach(habil => {
                totalHabilitations++;
                
                // Count HT vs ST
                const htTypes = ['H0V', 'B0V', 'H1V', 'B1V', 'H2V', 'B2V', 'HC', 'BR', 'BC'];
                if (htTypes.includes(habil.habilitation)) {
                    htCount++;
                } else {
                    stCount++;
                }
                
                // Count expiring and expired
                if (isExpired(habil.date_expiration)) {
                    expiredCount++;
                } else if (isExpiringSoon(habil.date_expiration)) {
                    expiringCount++;
                }
            });
        }
    });

    // Update DOM
    document.getElementById('totalEmployees').textContent = employees.length;
    document.getElementById('totalHabilitations').textContent = totalHabilitations;
    document.getElementById('htCount').textContent = htCount;
    document.getElementById('stCount').textContent = stCount;
    document.getElementById('expiringCount').textContent = expiringCount;
    document.getElementById('expiredCount').textContent = expiredCount;
}

// Show expiring employees
function showExpiringEmployees(employees) {
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(today.getDate() + 30);
    
    const expiringHabilitations = [];
    
    employees.forEach(emp => {
        if (emp.habilitations && emp.habilitations.length > 0) {
            emp.habilitations.forEach(habil => {
                const expDate = new Date(habil.date_expiration);
                if (expDate <= nextMonth && expDate >= today) {
                    expiringHabilitations.push({
                        employee: emp,
                        habilitation: habil
                    });
                }
            });
        }
    });
    
    // Sort by expiration date
    expiringHabilitations.sort((a, b) => new Date(a.habilitation.date_expiration) - new Date(b.habilitation.date_expiration));
    
    const tbody = document.getElementById('expiringTableBody');
    const noExpiringMessage = document.getElementById('noExpiringMessage');
    
    if (expiringHabilitations.length === 0) {
        tbody.innerHTML = '';
        noExpiringMessage.style.display = 'block';
        return;
    }
    
    noExpiringMessage.style.display = 'none';
    
    tbody.innerHTML = expiringHabilitations.map(item => {
        const emp = item.employee;
        const habil = item.habilitation;
        const daysRemaining = getDaysRemaining(habil.date_expiration);
        
        let statusClass = 'status-safe';
        let statusText = `${daysRemaining} jours`;
        
        if (daysRemaining <= 7) {
            statusClass = 'status-danger';
            statusText = `${daysRemaining} jours ⚠️`;
        } else if (daysRemaining <= 15) {
            statusClass = 'status-warning';
            statusText = `${daysRemaining} jours`;
        }
        
        return `
            <tr>
                <td>${emp.matricule}</td>
                <td>${emp.nom}</td>
                <td>${emp.prenom}</td>
                <td>${emp.division}</td>
                <td>${habil.habilitation}</td>
                <td>${formatDate(habil.date_expiration)}</td>
                <td>
                    <span class="status-indicator ${statusClass}">
                        <i class="fas fa-clock"></i> ${statusText}
                    </span>
                </td>
                <td>
                    <button class="btn-sm btn-view" onclick="viewEmployee(${emp.id})" title="Voir détails">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Utility functions
function getDaysRemaining(expirationDate) {
    const expDate = new Date(expirationDate);
    const today = new Date();
    const diffTime = expDate - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function viewEmployee(id) {
    window.location.href = `details.html?id=${id}`;
}

function refreshData() {
    loadOverviewData();
    showMessage('Données actualisées');
}

// Check if expired
function isExpired(expirationDate) {
    if (!expirationDate) return false;
    return new Date(expirationDate) < new Date();
}

// Check if expiring soon (30 days)
function isExpiringSoon(expirationDate) {
    if (!expirationDate) return false;
    const expDate = new Date(expirationDate);
    const today = new Date();
    const daysDiff = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
    return daysDiff <= 30 && daysDiff >= 0;
}