/**
 * M-Pesa AI Assistant - Upload Page
 * Drag-and-drop PDF upload with progress and results.
 * @module upload
 */

const UploadPage = (() => {
    'use strict';

    /**
     * Render the upload page.
     * @param {HTMLElement} container - Main content container.
     */
    function render(container) {
        container.innerHTML = `
            <div class="upload-page">
                <div class="page-header">
                    <h1 class="page-header__title">📤 Upload M-Pesa Statement</h1>
                    <p class="page-header__description">Upload your M-Pesa PDF statement to analyze your transactions with AI</p>
                </div>

                <!-- Drop Zone -->
                <div class="upload-dropzone" id="dropZone">
                    <input type="file" id="fileInput" accept=".pdf">
                    <div class="upload-dropzone__icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="17 8 12 3 7 8"></polyline>
                            <line x1="12" y1="3" x2="12" y2="15"></line>
                        </svg>
                    </div>
                    <h3 class="upload-dropzone__title">Drag & drop your M-Pesa statement here</h3>
                    <p class="upload-dropzone__subtitle">or click to browse files</p>
                    <div class="upload-dropzone__browse">Browse Files</div>
                    <p class="upload-dropzone__info">PDF files only • Maximum 20MB</p>
                </div>

                <!-- Upload Progress -->
                <div class="upload-progress" id="uploadProgress">
                    <div class="upload-progress__header">
                        <div class="upload-progress__spinner"></div>
                        <span class="upload-progress__text" id="progressText">Uploading and parsing...</span>
                    </div>
                    <div class="upload-progress__bar-container">
                        <div class="upload-progress__bar" id="progressBar"></div>
                    </div>
                </div>

                <!-- Upload Result -->
                <div class="upload-result" id="uploadResult">
                </div>

                <!-- Sample Data Section -->
                <div class="upload-sample">
                    <div class="upload-sample__divider">
                        <span>OR</span>
                    </div>
                    <p class="upload-sample__text">
                        Don't have an M-Pesa statement? Try the app with sample data.
                    </p>
                    <button class="btn btn--secondary" id="loadSampleBtn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>
                        </svg>
                        Load Sample Data (50 transactions)
                    </button>
                </div>
            </div>
        `;

        setupUploadListeners();
    }

    /**
     * Set up upload event listeners.
     */
    function setupUploadListeners() {
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');
        const sampleBtn = document.getElementById('loadSampleBtn');

        // Click to browse
        dropZone.addEventListener('click', () => fileInput.click());

        // File selected
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFileUpload(e.target.files[0]);
            }
        });

        // Drag events
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) {
                handleFileUpload(e.dataTransfer.files[0]);
            }
        });

        // Sample data button
        sampleBtn.addEventListener('click', handleLoadSample);
    }

    /**
     * Handle PDF file upload.
     * @param {File} file - The selected file.
     */
    async function handleFileUpload(file) {
        // Validate file type
        if (!file.name.toLowerCase().endsWith('.pdf')) {
            Utils.showToast('Please upload a PDF file.', 'error');
            return;
        }

        // Validate file size (20MB)
        if (file.size > 20 * 1024 * 1024) {
            Utils.showToast('File is too large. Maximum size is 20MB.', 'error');
            return;
        }

        showProgress('Uploading and analyzing your M-Pesa statement...');

        try {
            // Simulate progress
            animateProgress(0, 60, 2000);

            const result = await API.uploadStatement(file);

            animateProgress(60, 100, 500);

            setTimeout(() => {
                hideProgress();

                if (result.success) {
                    showResult(true,
                        `${result.transaction_count} Transactions Found!`,
                        result.message
                    );
                    Utils.showToast(`Loaded ${result.transaction_count} transactions`, 'success');
                    App.updateStatus();
                } else {
                    showResult(false, 'Upload Failed', result.message);
                    Utils.showToast(result.message, 'error');
                }
            }, 600);

        } catch (err) {
            hideProgress();
            showResult(false, 'Upload Failed', err.message);
            Utils.showToast(err.message, 'error');
        }
    }

    /**
     * Handle loading sample data.
     */
    async function handleLoadSample() {
        const btn = document.getElementById('loadSampleBtn');
        btn.disabled = true;
        btn.innerHTML = '<div class="page-loader__spinner" style="width:16px;height:16px;border-width:2px;margin:0"></div> Loading...';

        try {
            const result = await API.loadSampleData();

            if (result.success) {
                showResult(true,
                    `${result.transaction_count} Sample Transactions Loaded!`,
                    'You can now explore the dashboard and chat with the AI about these transactions.'
                );
                Utils.showToast('Sample data loaded!', 'success');
                App.updateStatus();
            } else {
                showResult(false, 'Failed', result.message);
                Utils.showToast(result.message, 'error');
            }
        } catch (err) {
            Utils.showToast(err.message, 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>
                </svg>
                Load Sample Data (50 transactions)
            `;
        }
    }

    /**
     * Show upload progress.
     * @param {string} text - Progress text.
     */
    function showProgress(text) {
        const el = document.getElementById('uploadProgress');
        const textEl = document.getElementById('progressText');
        const barEl = document.getElementById('progressBar');
        const resultEl = document.getElementById('uploadResult');

        if (resultEl) { resultEl.classList.remove('active'); resultEl.className = 'upload-result'; }
        if (barEl) barEl.style.width = '0%';
        if (textEl) textEl.textContent = text;
        if (el) el.classList.add('active');
    }

    /**
     * Hide upload progress.
     */
    function hideProgress() {
        const el = document.getElementById('uploadProgress');
        if (el) el.classList.remove('active');
    }

    /**
     * Animate progress bar.
     * @param {number} from - Start percentage.
     * @param {number} to - End percentage.
     * @param {number} duration - Duration in ms.
     */
    function animateProgress(from, to, duration) {
        const bar = document.getElementById('progressBar');
        if (!bar) return;

        const startTime = Date.now();
        const tick = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const current = from + (to - from) * progress;
            bar.style.width = current + '%';
            if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    /**
     * Show upload result.
     * @param {boolean} success - Whether upload was successful.
     * @param {string} title - Result title.
     * @param {string} message - Result message.
     */
    function showResult(success, title, message) {
        const el = document.getElementById('uploadResult');
        if (!el) return;

        const statusClass = success ? 'upload-result--success' : 'upload-result--error';
        const iconSVG = success
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';

        el.className = `upload-result ${statusClass} active`;
        el.innerHTML = `
            <div class="upload-result__icon">${iconSVG}</div>
            <h3 class="upload-result__title">${Utils.escapeHtml(title)}</h3>
            <p class="upload-result__message">${Utils.escapeHtml(message)}</p>
            <div class="upload-result__actions">
                ${success ? `
                    <a href="#!/dashboard" class="btn btn--primary">View Dashboard</a>
                    <a href="#!/chat" class="btn btn--secondary">Chat with AI</a>
                ` : `
                    <button class="btn btn--secondary" onclick="document.getElementById('fileInput').click()">Try Again</button>
                `}
            </div>
        `;
    }

    return { render };
})();