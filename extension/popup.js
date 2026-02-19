document.addEventListener('DOMContentLoaded', () => {
    const webhookUrlInput = document.getElementById('webhookUrl');
    const webhookSecretInput = document.getElementById('webhookSecret');
    const saveBtn = document.getElementById('saveBtn');
    const statusMsg = document.getElementById('statusMsg');

    // Load existing settings
    chrome.storage.local.get(['webhookUrl', 'webhookSecret'], (result) => {
        if (result.webhookUrl) webhookUrlInput.value = result.webhookUrl;
        if (result.webhookSecret) webhookSecretInput.value = result.webhookSecret;
    });

    // Save settings
    saveBtn.addEventListener('click', () => {
        const webhookUrl = webhookUrlInput.value.trim();
        const webhookSecret = webhookSecretInput.value.trim();

        if (!webhookUrl) {
            showStatus('Please enter a Webhook URL', 'error');
            return;
        }

        chrome.storage.local.set({ webhookUrl, webhookSecret }, () => {
            showStatus('Settings saved successfully!', 'success');
            setTimeout(() => { window.close(); }, 1000);
        });
    });

    function showStatus(msg, type) {
        statusMsg.textContent = msg;
        statusMsg.style.color = type === 'error' ? '#ef4444' : '#10b981';
    }
});
