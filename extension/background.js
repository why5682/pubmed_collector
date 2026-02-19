/**
 * PubMed to n8n Ingest - Background Script
 * Acts as a proxy for fetch requests to bypass Mixed Content (HTTPS -> HTTP) 
 * and CORS issues.
 */

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'INGEST_DATA') {
        const { url, secret, payload } = request;

        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-webhook-secret': secret || ''
            },
            body: JSON.stringify(payload)
        })
            .then(async (response) => {
                if (response.ok) {
                    sendResponse({ success: true });
                } else {
                    const errorText = await response.text();
                    sendResponse({ success: false, error: `Server returned ${response.status}: ${errorText}` });
                }
            })
            .catch((error) => {
                console.error('[Background Fetch Error]', error);
                sendResponse({ success: false, error: error.message });
            });

        return true; // Keep message channel open for async response
    }
});
