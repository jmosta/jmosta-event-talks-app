// App State
let state = {
    updates: [],
    filteredUpdates: [],
    selectedUpdateId: null,
    filters: {
        search: '',
        type: 'all',
        sort: 'newest'
    },
    options: {
        includeLink: true,
        includeHashtags: true
    }
};

// DOM Elements
const DOM = {
    refreshBtn: document.getElementById('refresh-btn'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    refreshSpinner: document.getElementById('refresh-spinner'),
    lastUpdatedTime: document.getElementById('last-updated-time'),
    searchInput: document.getElementById('search-input'),
    typeFilterGroup: document.getElementById('type-filter-group'),
    statsShowingCount: document.getElementById('stats-showing-count'),
    statsTotalCount: document.getElementById('stats-total-count'),
    sortSelect: document.getElementById('sort-select'),
    updatesFeed: document.getElementById('updates-feed'),
    
    // Modal
    tweetModal: document.getElementById('tweet-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    modalUpdateDate: document.getElementById('modal-update-date'),
    modalUpdateBadge: document.getElementById('modal-update-badge'),
    modalUpdateText: document.getElementById('modal-update-text'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCounter: document.getElementById('char-counter'),
    charWarning: document.getElementById('char-warning'),
    includeLinkCheckbox: document.getElementById('include-link-checkbox'),
    includeHashtagsCheckbox: document.getElementById('include-hashtags-checkbox'),
    copyTweetBtn: document.getElementById('copy-tweet-btn'),
    publishTweetBtn: document.getElementById('publish-tweet-btn'),
    
    // Toast Container
    toastContainer: document.getElementById('toast-container')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setupEventListeners();
    fetchUpdates(false); // Initial load (loads cached data first)
});

// Event Listeners Setup
function setupEventListeners() {
    // Refresh Button
    DOM.refreshBtn.addEventListener('click', () => {
        fetchUpdates(true); // Force refresh
    });

    // Export CSV Button
    DOM.exportCsvBtn.addEventListener('click', exportToCSV);

    // Theme Toggle Button
    DOM.themeToggleBtn.addEventListener('click', toggleTheme);

    // Search Input
    DOM.searchInput.addEventListener('input', (e) => {
        state.filters.search = e.target.value;
        applyFiltersAndRender();
    });

    // Type Filter Pills
    DOM.typeFilterGroup.addEventListener('click', (e) => {
        const pill = e.target.closest('.pill-btn');
        if (!pill) return;

        // Toggle active class
        DOM.typeFilterGroup.querySelectorAll('.pill-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        pill.classList.add('active');

        state.filters.type = pill.dataset.type;
        applyFiltersAndRender();
    });

    // Sort Dropdown
    DOM.sortSelect.addEventListener('change', (e) => {
        state.filters.sort = e.target.value;
        applyFiltersAndRender();
    });

    // Modal Close
    DOM.closeModalBtn.addEventListener('click', hideTweetModal);
    DOM.tweetModal.addEventListener('click', (e) => {
        if (e.target === DOM.tweetModal) {
            hideTweetModal();
        }
    });

    // Textarea Character Count
    DOM.tweetTextarea.addEventListener('input', updateCharCount);

    // Modal Options Checkboxes
    DOM.includeLinkCheckbox.addEventListener('change', (e) => {
        state.options.includeLink = e.target.checked;
        regenerateTweetDraft();
    });

    DOM.includeHashtagsCheckbox.addEventListener('change', (e) => {
        state.options.includeHashtags = e.target.checked;
        regenerateTweetDraft();
    });

    // Modal Buttons
    DOM.copyTweetBtn.addEventListener('click', copyTweetToClipboard);
    DOM.publishTweetBtn.addEventListener('click', publishTweetToTwitter);
}

// Fetch Release Notes
async function fetchUpdates(forceRefresh = false) {
    showLoadingState();
    
    const url = `/api/updates${forceRefresh ? '?refresh=true' : ''}`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            state.updates = data.updates;
            DOM.lastUpdatedTime.textContent = data.cached_at;
            DOM.statsTotalCount.textContent = state.updates.length;
            
            applyFiltersAndRender();
            
            if (forceRefresh) {
                showToast('Release notes successfully refreshed!', 'success');
            }
        } else {
            showErrorState(data.error || 'Failed to fetch release notes.');
            showToast('Error fetching updates.', 'error');
        }
    } catch (err) {
        console.error('Error fetching updates:', err);
        showErrorState('Network error occurred. Please try again.');
        showToast('Network error, please check connection.', 'error');
    } finally {
        hideLoadingState();
    }
}

// Loading States
function showLoadingState() {
    DOM.refreshSpinner.classList.add('spinning');
    DOM.refreshBtn.disabled = true;
    
    // Clear feed and show skeleton loaders
    DOM.updatesFeed.innerHTML = `
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
    `;
}

function hideLoadingState() {
    DOM.refreshSpinner.classList.remove('spinning');
    DOM.refreshBtn.disabled = false;
}

// Error State
function showErrorState(msg) {
    DOM.updatesFeed.innerHTML = `
        <div class="empty-state">
            <i class="fa-solid fa-triangle-exclamation empty-icon" style="color: var(--issue-color)"></i>
            <h3>Error Loading Feed</h3>
            <p>${msg}</p>
            <button class="btn btn-secondary" onclick="fetchUpdates(true)">Try Again</button>
        </div>
    `;
    DOM.statsShowingCount.textContent = '0';
}

// Filtering & Sorting Core Logic
function applyFiltersAndRender() {
    let result = [...state.updates];

    // 1. Filter by Search Query
    const query = state.filters.search.toLowerCase().trim();
    if (query) {
        result = result.filter(u => 
            u.text.toLowerCase().includes(query) || 
            u.type.toLowerCase().includes(query) || 
            u.date.toLowerCase().includes(query)
        );
    }

    // 2. Filter by Type
    const filterType = state.filters.type;
    if (filterType !== 'all') {
        result = result.filter(u => {
            const ut = u.type.toLowerCase();
            // Handle variations in text names
            if (filterType === 'deprecation') {
                return ut.includes('deprecat'); // Matches "Deprecated" or "Deprecations"
            }
            return ut.includes(filterType);
        });
    }

    // 3. Sort
    if (state.filters.sort === 'newest') {
        // Feed is already newest first, but sorting by updated timestamp is more explicit
        result.sort((a, b) => new Date(b.updated) - new Date(a.updated));
    } else if (state.filters.sort === 'oldest') {
        result.sort((a, b) => new Date(a.updated) - new Date(b.updated));
    }

    state.filteredUpdates = result;
    DOM.statsShowingCount.textContent = result.length;

    renderFeed();
}

// Render Feed to UI
function renderFeed() {
    if (state.filteredUpdates.length === 0) {
        DOM.updatesFeed.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-magnifying-glass-minus empty-icon"></i>
                <h3>No updates found</h3>
                <p>Try modifying your search or changing the filter type.</p>
            </div>
        `;
        return;
    }

    DOM.updatesFeed.innerHTML = '';
    
    state.filteredUpdates.forEach(update => {
        const card = document.createElement('div');
        card.className = `update-card type-${getNormalizedTypeClass(update.type)}`;
        card.dataset.id = update.id;
        
        if (state.selectedUpdateId === update.id) {
            card.classList.add('selected');
        }

        // Event listener to select card when clicked
        card.addEventListener('click', (e) => {
            // If the user clicked the action buttons, don't trigger normal card select
            if (e.target.closest('.btn-card-action') || e.target.closest('.card-content a')) {
                return;
            }
            selectCard(update.id);
        });

        // Set up badge class
        const badgeClass = `badge-${getNormalizedTypeClass(update.type)}`;

        card.innerHTML = `
            <div class="card-top">
                <div class="card-meta">
                    <span class="card-date">
                        <i class="fa-regular fa-calendar-days card-date-icon"></i>
                        ${update.date}
                    </span>
                </div>
                <span class="badge ${badgeClass}">${update.type}</span>
            </div>
            <div class="card-content">
                ${update.html}
            </div>
            <div class="card-actions">
                <button class="btn btn-secondary btn-card-action btn-copy-text" title="Copy release note text to clipboard">
                    <i class="fa-regular fa-copy"></i> Copy Text
                </button>
                <button class="btn btn-secondary btn-card-action btn-copy-link" title="Copy link to this specific update">
                    <i class="fa-solid fa-link"></i> Copy Link
                </button>
                <button class="btn btn-twitter btn-card-action btn-tweet" title="Draft post to X/Twitter about this update">
                    <i class="fa-brands fa-x-twitter"></i> Tweet
                </button>
            </div>
        `;

        // Action button event handlers
        card.querySelector('.btn-copy-text').addEventListener('click', (e) => {
            e.stopPropagation();
            copyTextToClipboard(update.text);
        });

        card.querySelector('.btn-copy-link').addEventListener('click', (e) => {
            e.stopPropagation();
            copyLinkToClipboard(update.link);
        });

        card.querySelector('.btn-tweet').addEventListener('click', (e) => {
            e.stopPropagation();
            showTweetModal(update);
        });

        DOM.updatesFeed.appendChild(card);
    });
}

// Select a specific card
function selectCard(id) {
    state.selectedUpdateId = id;
    
    // Toggle class list
    DOM.updatesFeed.querySelectorAll('.update-card').forEach(card => {
        if (card.dataset.id === id) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });
}

// Helpers for normalizations
function getNormalizedTypeClass(type) {
    const t = type.toLowerCase();
    if (t.includes('feature')) return 'feature';
    if (t.includes('issue')) return 'issue';
    if (t.includes('deprecat')) return 'deprecation';
    if (t.includes('change')) return 'changed';
    return 'default';
}

// Copy URL to Clipboard
function copyLinkToClipboard(url) {
    navigator.clipboard.writeText(url)
        .then(() => showToast('Update reference link copied to clipboard!', 'success'))
        .catch(err => {
            console.error('Could not copy link:', err);
            showToast('Failed to copy link.', 'error');
        });
}

// Toast Notifications System
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-circle-exclamation';

    toast.innerHTML = `
        <i class="fa-solid ${icon} toast-icon"></i>
        <span>${message}</span>
    `;

    DOM.toastContainer.appendChild(toast);

    // Fade and remove
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

// Modal functions
function showTweetModal(update) {
    state.selectedUpdateId = update.id;
    
    // Update selected card state in feed
    selectCard(update.id);
    
    // Populate modal preview fields
    DOM.modalUpdateDate.textContent = update.date;
    DOM.modalUpdateBadge.textContent = update.type;
    
    // Set badge classes
    DOM.modalUpdateBadge.className = 'badge'; // Reset
    DOM.modalUpdateBadge.classList.add(`badge-${getNormalizedTypeClass(update.type)}`);
    
    DOM.modalUpdateText.textContent = update.text;
    
    // Set checkboxes to default state
    DOM.includeLinkCheckbox.checked = state.options.includeLink;
    DOM.includeHashtagsCheckbox.checked = state.options.includeHashtags;
    
    // Generate draft
    regenerateTweetDraft();
    
    // Show Modal
    DOM.tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Stop scrolling background
}

function hideTweetModal() {
    DOM.tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Resume scrolling
}

// Smart Tweet Draft Generator
function regenerateTweetDraft() {
    const update = state.updates.find(u => u.id === state.selectedUpdateId);
    if (!update) return;

    const prefix = `Google BigQuery (${update.date} - ${update.type}):\n`;
    const hashtags = state.options.includeHashtags ? `\n\n#BigQuery #GoogleCloud` : ``;
    
    // Note: Twitter treats all URLs as exactly 23 characters using its t.co shortener.
    // In our character limit validator, we can estimate or use actual string size.
    // However, when checking for max character length, we should simulate the URL shortener behavior:
    const linkStr = state.options.includeLink ? `\n\nLink: ${update.link}` : ``;
    
    // Build draft text:
    // We want the text content to be truncated if it's too long.
    // Length calculation for Twitter:
    // Twitter has a 280 character limit.
    const urlLengthForTwitter = 23; 
    const linkLengthToUse = state.options.includeLink ? 9 + urlLengthForTwitter : 0; // "\n\nLink: " is 9 chars + 23 for URL
    const hashtagsLength = hashtags.length;
    const prefixLength = prefix.length;
    
    const availableTextChars = 280 - prefixLength - linkLengthToUse - hashtagsLength;
    
    let bodyText = update.text;
    if (bodyText.length > availableTextChars) {
        bodyText = bodyText.substring(0, availableTextChars - 4) + '...';
    }
    
    const draftText = `${prefix}${bodyText}${linkStr}${hashtags}`;
    DOM.tweetTextarea.value = draftText;
    updateCharCount();
}

// Character counter and UI warning
function updateCharCount() {
    const text = DOM.tweetTextarea.value;
    
    // To give a precise count, we should compute it considering Twitter's URL shortening:
    // If the text contains any URL matching http/https, we treat it as 23 characters.
    const urlRegex = /https?:\/\/[^\s]+/g;
    let twitterLength = text.length;
    
    const urls = text.match(urlRegex) || [];
    urls.forEach(url => {
        // Subtract actual length, add 23
        twitterLength = twitterLength - url.length + 23;
    });

    DOM.charCounter.textContent = `${twitterLength} / 280`;

    // Visual indicators based on size
    DOM.charCounter.className = 'char-counter';
    DOM.charWarning.classList.add('hidden');
    DOM.publishTweetBtn.disabled = false;

    if (twitterLength > 280) {
        DOM.charCounter.classList.add('danger');
        DOM.charWarning.classList.remove('hidden');
    } else if (twitterLength >= 250) {
        DOM.charCounter.classList.add('warning');
    }
}

// Copy Tweet Content to Clipboard
function copyTweetToClipboard() {
    const tweetText = DOM.tweetTextarea.value;
    navigator.clipboard.writeText(tweetText)
        .then(() => showToast('Tweet draft copied to clipboard!', 'success'))
        .catch(err => {
            console.error('Could not copy text:', err);
            showToast('Failed to copy text.', 'error');
        });
}

// Launch Twitter Web Intent
function publishTweetToTwitter() {
    const tweetText = DOM.tweetTextarea.value;
    const encodedText = encodeURIComponent(tweetText);
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
    
    // Open in a new tab
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
    showToast('Opening Twitter composer...', 'info');
    hideTweetModal();
}

// Copy Text to Clipboard
function copyTextToClipboard(text) {
    navigator.clipboard.writeText(text)
        .then(() => showToast('Release note text copied to clipboard!', 'success'))
        .catch(err => {
            console.error('Could not copy text:', err);
            showToast('Failed to copy text.', 'error');
        });
}

// Export currently displayed release notes to CSV
function exportToCSV() {
    if (state.filteredUpdates.length === 0) {
        showToast('No updates to export.', 'error');
        return;
    }

    const headers = ['ID', 'Date', 'Updated Timestamp', 'Type', 'Link', 'Content'];
    const rows = state.filteredUpdates.map(u => [
        u.id,
        u.date,
        u.updated,
        u.type,
        u.link,
        u.text
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(val => `"${(val || '').replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const dateStr = new Date().toISOString().slice(0, 10);
    link.setAttribute('href', url);
    link.setAttribute('download', `bigquery_release_notes_${dateStr}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Successfully exported ${state.filteredUpdates.length} updates to CSV!`, 'success');
}

// Initialize theme from localStorage
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.documentElement.classList.add('light-theme');
    } else {
        document.documentElement.classList.remove('light-theme');
    }
}

// Toggle between light and dark themes
function toggleTheme() {
    const isLight = document.documentElement.classList.toggle('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    showToast(`${isLight ? 'Light' : 'Dark'} mode activated!`, 'success');
}
