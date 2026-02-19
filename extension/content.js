/**
 * PubMed to n8n Ingest - Content Script
 * Refined with decoupled ScraperEngine and UI state transitions.
 */

// 1. Scraper Engine - Isolated PubMed DOM Logic
class PubMedScraper {
    static extract() {
        const getMeta = (name) => document.querySelector(`meta[name="${name}"]`)?.content || '';
        const getText = (sel) => document.querySelector(sel)?.innerText?.trim() || '';

        // Prioritize Meta Tags (standard metadata)
        const pmid = getMeta('citation_pmid') || getText('.current-id');
        const doi = getMeta('citation_doi') || getText('.doi-link')?.replace('doi: ', '');
        const journal = getMeta('citation_journal_title') || getText('.journal-actions-trigger');
        const dateRaw = getMeta('citation_date') || getText('.cit')?.split(';')[0]?.trim();
        const title = getMeta('citation_title') || getText('h1.heading-title');

        // Detailed Author Extraction
        const authors = Array.from(document.querySelectorAll('.authors-list .authors-list-item .full-name'))
            .map(el => el.innerText.trim())
            .join(', ') || getMeta('citation_authors') || getText('.authors-list');

        // Abstract Extraction
        const abstractElems = document.querySelectorAll('.abstract-content p');
        const abstract = abstractElems.length > 0
            ? Array.from(abstractElems).map(p => p.innerText.trim()).join('\n\n')
            : getText('.abstract-content');

        return {
            uid: pmid || `TEMP_${Date.now()}`, // Use PMID as UID
            pmid: pmid,
            title: title,
            authors: authors,
            publication_date: dateRaw,
            journal: journal,
            url: window.location.href,
            doi: doi,
            content: abstract
        };
    }
}

// 2. UI Controller - Manages Injected Elements
class IngestUI {
    constructor() {
        this.btn = null;
        this.init();
    }

    init() {
        // Only inject on abstract pages
        if (!document.querySelector('.abstract')) return;

        this.btn = document.createElement('button');
        this.btn.className = 'n8n-ingest-btn';
        this.updateState('idle');

        // Find injection target (usually near the title or actions)
        const target = document.querySelector('.article-source') || document.querySelector('h1.heading-title');
        if (target) {
            target.parentNode.insertBefore(this.btn, target.nextSibling);
            this.btn.addEventListener('click', () => this.handleIngest());
        }
    }

    updateState(state, message = '') {
        const icons = {
            idle: '🚀',
            loading: '⏳',
            success: '✅',
            error: '❌'
        };

        this.btn.className = `n8n-ingest-btn ${state}`;

        let text = 'Send to n8n';
        if (state === 'loading') text = 'Sending...';
        if (state === 'success') text = 'Sent Successfully!';
        if (state === 'error') text = message || 'Failed to Send';

        this.btn.innerHTML = `<span>${icons[state]}</span> ${text}`;
    }

    async handleIngest() {
        if (this.btn.classList.contains('loading')) return;

        // Load Settings
        const settings = await chrome.storage.local.get(['webhookUrl', 'webhookSecret']);
        if (!settings.webhookUrl) {
            this.updateState('error', 'Set URL in Extension');
            return;
        }

        this.updateState('loading');

        try {
            const data = PubMedScraper.extract();

            // Delegate to background script to bypass Mixed Content (HTTPS -> HTTP) and CORS
            chrome.runtime.sendMessage({
                type: 'INGEST_DATA',
                url: settings.webhookUrl,
                secret: settings.webhookSecret || '',
                payload: data
            }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error('[n8n-ingest] Runtime Error:', chrome.runtime.lastError);
                    this.updateState('error', 'Extension Error');
                    return;
                }

                if (response && response.success) {
                    this.updateState('success');
                } else {
                    this.updateState('error', response?.error || 'Server Error');
                }
            });

        } catch (err) {
            console.error('[n8n-ingest]', err);
            this.updateState('error', 'Execution Failed');
        }

        // Reset after 3 seconds
        setTimeout(() => this.updateState('idle'), 3000);
    }
}

// Initialize
new IngestUI();
