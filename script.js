// COMPLETE POPUP SYSTEM WITH FLATICON ICONS - FIXED OK BUTTON
console.log('✅ script.js loaded successfully');

let currentPopupCallback = null;

function showPopup(title, message, type = 'alert', confirmCallback = null) {
    let popupContainer = document.getElementById('customPopupContainer');
    if (!popupContainer) {
        popupContainer = document.createElement('div');
        popupContainer.id = 'customPopupContainer';
        popupContainer.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        `;
        document.body.appendChild(popupContainer);
    }

    // Flaticon icons
    const icons = {
        alert: '<i class="fas fa-check-circle" style="color: #38a169;"></i>',
        error: '<i class="fas fa-exclamation-circle" style="color: #e53e3e;"></i>',
        confirm: '<i class="fas fa-question-circle" style="color: #dd6b20;"></i>'
    };
    
    let buttons = '';
    if (type === 'alert' || type === 'error') {
        buttons = `<button class="popup-btn popup-ok" onclick="closePopup()">OK</button>`;
    } else if (type === 'confirm') {
        buttons = `
            <button class="popup-btn popup-cancel" onclick="closePopup()">Annuler</button>
            <button class="popup-btn popup-confirm" onclick="confirmPopup()">Confirmer</button>
        `;
    }

    popupContainer.innerHTML = `
        <div class="popup-content" style="
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            padding: 30px;
            border-radius: 15px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.2);
            max-width: 400px;
            width: 90%;
            text-align: center;
            border: 1px solid rgba(255, 255, 255, 0.2);
        ">
            <div class="popup-icon" style="
                font-size: 48px;
                margin-bottom: 15px;
            ">${icons[type]}</div>
            <h3 style="margin: 0 0 10px 0; color: #2d3748; font-size: 1.3rem;">${title}</h3>
            <p style="margin: 0 0 20px 0; color: #718096; line-height: 1.5;">${message}</p>
            <div style="display: flex; gap: 10px; justify-content: center;">
                ${buttons}
            </div>
        </div>
    `;

    // Add CSS for buttons
    const style = document.createElement('style');
    if (!document.querySelector('#popupStyles')) {
        style.id = 'popupStyles';
        style.textContent = `
            .popup-btn {
                padding: 12px 24px;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-size: 14px;
                font-weight: 600;
                transition: all 0.3s ease;
                min-width: 80px;
            }
            .popup-ok, .popup-confirm {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
            }
            .popup-cancel {
                background: #6c757d;
                color: white;
            }
            .popup-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            }
        `;
        document.head.appendChild(style);
    }

    popupContainer.style.display = 'flex';
    currentPopupCallback = confirmCallback;
}

function closePopup() {
    const popup = document.getElementById('customPopupContainer');
    if (popup) popup.style.display = 'none';
    currentPopupCallback = null;
}

function confirmPopup() {
    if (currentPopupCallback) currentPopupCallback();
    closePopup();
}

// Utility functions
function showMessage(message) {
    showPopup('Succès', message, 'alert');
}

function showError(message) {
    showPopup('Erreur', message, 'error');
}

function showConfirm(message, confirmCallback) {
    showPopup('Confirmation', message, 'confirm', confirmCallback);
}

function navigateTo(page) {
    window.location.href = page;
}

function formatDate(dateString) {
    if (!dateString) return '-';
    try {
        return new Date(dateString).toLocaleDateString('fr-FR');
    } catch (error) {
        return dateString;
    }
}

// Check if expired
function isExpired(expirationDate) {
    if (!expirationDate) return false;
    try {
        return new Date(expirationDate) < new Date();
    } catch (error) {
        return false;
    }
}

// Check if expiring soon (30 days)
function isExpiringSoon(expirationDate) {
    if (!expirationDate) return false;
    try {
        const expDate = new Date(expirationDate);
        const today = new Date();
        const daysDiff = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));
        return daysDiff <= 30 && daysDiff >= 0;
    } catch (error) {
        return false;
    }
}

// Add Font Awesome for Flaticon icons
function loadFlaticonIcons() {
    if (!document.querySelector('#flaticon-css')) {
        const link = document.createElement('link');
        link.id = 'flaticon-css';
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
        document.head.appendChild(link);
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Page loaded successfully');
    loadFlaticonIcons();
});