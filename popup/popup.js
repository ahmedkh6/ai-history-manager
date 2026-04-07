/**
 * AI History Manager - Popup Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Initialize Lucide icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    const platformBadge = document.getElementById('platform-badge');
    const detectedPlatformText = document.getElementById('detected-platform');
    const exportJsonBtn = document.getElementById('export-json');
    const copySummaryBtn = document.getElementById('copy-summary');
    const requestAiSummaryBtn = document.getElementById('request-ai-summary');
    const injectContextBtn = document.getElementById('inject-context');
    const statusMessage = document.getElementById('status-message');
    const settingsToggle = document.getElementById('settings-toggle');
    const settingsPanel = document.getElementById('settings-panel');
    const aiProviderSelect = document.getElementById('ai-provider');
    const apiKeyInput = document.getElementById('api-key');
    const modelIdInput = document.getElementById('model-id');
    const highFidelityCheckbox = document.getElementById('high-fidelity');
    const personalNotesInput = document.getElementById('personal-notes');
    const saveSettingsBtn = document.getElementById('save-settings');
    const settingsStatus = document.getElementById('settings-status');

    let currentHistory = [];
    let currentPlatform = null;

    // Load initial settings
    chrome.storage.local.get(['aiProvider', 'apiKey', 'modelId', 'highFidelity'], (result) => {
        if (result.aiProvider) aiProviderSelect.value = result.aiProvider;
        if (result.apiKey) apiKeyInput.value = result.apiKey;
        if (result.modelId) modelIdInput.value = result.modelId;
        if (result.highFidelity !== undefined) highFidelityCheckbox.checked = result.highFidelity;
    });

    // Auto-fill Model ID based on provider change
    aiProviderSelect.addEventListener('change', () => {
        if (aiProviderSelect.value === 'openai') modelIdInput.value = 'gpt-4o-mini';
        if (aiProviderSelect.value === 'gemini') modelIdInput.value = 'gemini-2.5-flash';
    });

    // Toggle Settings Panel
    settingsToggle.addEventListener('click', () => {
        settingsPanel.classList.toggle('hidden');
    });

    // Save Settings
    saveSettingsBtn.addEventListener('click', () => {
        const provider = aiProviderSelect.value;
        const key = apiKeyInput.value.trim();
        const model = modelIdInput.value.trim();
        const hiFi = highFidelityCheckbox.checked;
        
        chrome.storage.local.set({ aiProvider: provider, apiKey: key, modelId: model, highFidelity: hiFi }, () => {
            settingsStatus.innerText = "Config saved!";
            setTimeout(() => {
                settingsStatus.innerText = "";
                settingsPanel.classList.add('hidden');
            }, 1500);
        });
    });

    // Detect platform and scrape history on load
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && tab.url) {
            chrome.tabs.sendMessage(tab.id, { action: 'scrape_history' }, (response) => {
                if (chrome.runtime.lastError) {
                    console.warn("Script connection error:", chrome.runtime.lastError.message);
                    statusMessage.innerHTML = "⚠️ Please <a href='#' id='refresh-link'>refresh your chat page</a> to link the manager.";
                    document.getElementById('refresh-link').addEventListener('click', (e) => {
                        e.preventDefault();
                        chrome.tabs.reload(tab.id);
                        window.close();
                    });
                    return;
                }

                if (response && response.platform) {
                    currentPlatform = response.platform;
                    currentHistory = response.history;

                    detectedPlatformText.innerText = capitalize(currentPlatform);
                    platformBadge.querySelector('.dot').classList.add('active-dot');
                    statusMessage.innerText = `Detected ${currentHistory.length} messages.`;
                    
                    if (currentHistory.length > 0) {
                        injectContextBtn.disabled = false;
                        injectContextBtn.classList.remove('special');
                        injectContextBtn.classList.add('primary'); // Make it look active
                    }
                } else {
                    statusMessage.innerText = "No AI chat detected on this page.";
                }
            });
        }
    } catch (err) {
        console.error("Popup init error:", err);
    }

    // Export JSON
    exportJsonBtn.addEventListener('click', () => {
        if (!currentHistory.length) return;
        const blob = new Blob([JSON.stringify(currentHistory, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-chat-history-${currentPlatform || 'generic'}-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        statusMessage.innerText = "History exported successfully!";
    });

    // Copy Summary (Exact Summary - Structured Brief)
    copySummaryBtn.addEventListener('click', async () => {
        if (!currentHistory.length) return;
        
        const date = new Date().toLocaleString();
        const platformName = capitalize(currentPlatform || 'Unknown AI');
        const userMessages = currentHistory.filter(m => m.role === 'user').length;
        const aiMessages = currentHistory.filter(m => m.role === 'assistant').length;

        let summary = `╔══════════════════════════════════════════╗\n`;
        summary += `║        CONVERSATION SUMMARY BRIEF        ║\n`;
        summary += `╠══════════════════════════════════════════╣\n`;
        summary += `  Platform:  ${platformName}\n`;
        summary += `  Date:      ${date}\n`;
        summary += `  Metrics:   ${userMessages} User / ${aiMessages} AI Messages\n`;
        summary += `╚══════════════════════════════════════════╝\n\n`;

        summary += `### DETAILED TRANSCRIPT\n\n`;
        summary += currentHistory.map(m => {
            const roleStr = m.role === 'user' ? '👤 USER' : '🤖 ASSISTANT';
            return `--- ${roleStr} ---\n${m.content}`;
        }).join('\n\n');
        
        try {
            await navigator.clipboard.writeText(summary);
            statusMessage.innerText = "Exact summary copied!";
            copySummaryBtn.innerHTML = '<i data-lucide="check"></i><span>Copied!</span>';
            setTimeout(() => {
                copySummaryBtn.innerHTML = '<i data-lucide="copy"></i><span>Copy Summary</span>';
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }, 2000);
        } catch (err) {
            statusMessage.innerText = "Failed to copy to clipboard.";
        }
    });

    // Request AI Summary
    requestAiSummaryBtn.addEventListener('click', async () => {
        const { apiKey, aiProvider, modelId, highFidelity } = await chrome.storage.local.get(['apiKey', 'aiProvider', 'modelId', 'highFidelity']);
        const personalNotes = personalNotesInput.value.trim();
        
        if (!apiKey) {
            // Fallback to injection if no API key is set
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            chrome.tabs.sendMessage(tab.id, { action: 'inject_summary_prompt' }, (response) => {
                if (response && response.success) {
                    statusMessage.innerText = "Summary prompt injected!";
                    window.close();
                } else {
                    statusMessage.innerText = "Failed to find input box.";
                }
            });
            return;
        }

        // Internal AI Generation
        if (!currentHistory.length) return;
        
        const originalContent = requestAiSummaryBtn.innerHTML;
        requestAiSummaryBtn.disabled = true;
        requestAiSummaryBtn.innerHTML = '<i data-lucide="loader" class="spinning"></i><span>Generating...</span>';
        if (typeof lucide !== 'undefined') lucide.createIcons();
        statusMessage.innerText = "Context Architect is thinking...";

        try {
            const hiFiMode = highFidelity !== false; // Default to true
            const summary = await AIService.generateSummary(currentHistory, aiProvider || 'openai', apiKey, modelId, personalNotes, hiFiMode);
            
            let finalOutput = `[BRAIN TRANSFER SUMMARY]\n\n${summary}`;
            if (personalNotes) {
                finalOutput += `\n\n---\n**👤 USER'S RAW NOTES:**\n${personalNotes}`;
            }
            
            await navigator.clipboard.writeText(finalOutput);
            
            statusMessage.innerText = "High-Fidelity Context Copied!";
            requestAiSummaryBtn.innerHTML = '<i data-lucide="check"></i><span>Ready!</span>';
            if (typeof lucide !== 'undefined') lucide.createIcons();
            
            // Clear notes after successful generation to prevent double-notes next time
            personalNotesInput.value = '';
            
            setTimeout(() => {
                requestAiSummaryBtn.disabled = false;
                requestAiSummaryBtn.innerHTML = originalContent;
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }, 3000);
        } catch (err) {
            console.error("AI Generation error:", err.message || err);
            
            const errMsg = err.message || (typeof err === 'object' ? JSON.stringify(err) : String(err));
            
            if (errMsg.includes('quota') || errMsg.includes('Rate limit')) {
                // Parse wait time if available (e.g., "55.7s")
                const waitMatch = errMsg.match(/retry in ([\d.]+)s/);
                const waitSeconds = waitMatch ? Math.ceil(parseFloat(waitMatch[1])) : 60;
                
                statusMessage.innerHTML = `⚠️ <b>Rate Limited:</b> Please wait before retrying.`;
                startCooldown(waitSeconds);
            } else if (errMsg.includes('API key')) {
                statusMessage.innerText = "❌ Invalid API Key. Please check settings.";
                requestAiSummaryBtn.disabled = false;
                requestAiSummaryBtn.innerHTML = originalContent;
            } else {
                statusMessage.innerText = `Error: ${err.message.substring(0, 50)}...`;
                requestAiSummaryBtn.disabled = false;
                requestAiSummaryBtn.innerHTML = originalContent;
            }
            
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    });

    function startCooldown(seconds) {
        const originalContent = '<i data-lucide="sparkles"></i><span>✨ Request AI Summary</span>';
        let timeLeft = seconds;
        
        requestAiSummaryBtn.disabled = true;
        
        const timer = setInterval(() => {
            requestAiSummaryBtn.innerHTML = `<i data-lucide="clock"></i><span>Retry in ${timeLeft}s</span>`;
            if (typeof lucide !== 'undefined') lucide.createIcons();
            
            timeLeft--;
            
            if (timeLeft < 0) {
                clearInterval(timer);
                requestAiSummaryBtn.disabled = false;
                requestAiSummaryBtn.innerHTML = originalContent;
                if (typeof lucide !== 'undefined') lucide.createIcons();
                statusMessage.innerText = "Cooldown finished. Ready.";
            }
        }, 1000);
    }

    // Inject Context
    injectContextBtn.addEventListener('click', async () => {
        if (!currentHistory.length) return;
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        chrome.tabs.sendMessage(tab.id, { action: 'inject_history', history: currentHistory }, (response) => {
            if (response && response.success) {
                statusMessage.innerText = "Context injected into prompt!";
                window.close(); // Close popup after injection
            } else {
                statusMessage.innerText = "Failed to find input box.";
            }
        });
    });

    function capitalize(s) {
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
});
