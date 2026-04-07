/**
 * AI History Manager - Injector Logic
 * Finds the prompt input and injects formatted context.
 */

const Injector = {
  getPlatform() {
    const host = window.location.hostname;
    if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) return 'chatgpt';
    if (host.includes('claude.ai')) return 'claude';
    if (host.includes('gemini.google.com')) return 'gemini';
    return null;
  },

  findInput() {
    const platform = this.getPlatform();
    let input = null;

    if (platform === 'chatgpt') {
      input = document.querySelector('#prompt-textarea') || 
              document.querySelector('[data-testid$="textarea"]') ||
              document.querySelector('div[contenteditable="true"]');
    } else if (platform === 'claude') {
      input = document.querySelector('[contenteditable="true"]') ||
              document.querySelector('.ProseMirror') ||
              document.querySelector('textarea');
    } else if (platform === 'gemini') {
      input = document.querySelector('textarea') || 
              document.querySelector('.input-area textarea') ||
              document.querySelector('[role="combobox"][contenteditable="true"]') ||
              document.querySelector('.ql-editor');
    }

    // Generic Fallback: Look for anything looks like a chat input if platform search fails
    if (!input) {
      const potentials = document.querySelectorAll('textarea, [contenteditable="true"]');
      for (const p of potentials) {
          const text = (p.id + p.className + (p.getAttribute('aria-label') || '')).toLowerCase();
          if (text.includes('prompt') || text.includes('chat') || text.includes('message') || text.includes('input')) {
              return p;
          }
      }
      // Last resort: the largest textarea
      if (potentials.length > 0) return potentials[0];
    }

    return input;
  },

  inject(data, type) {
    const input = this.findInput();
    if (!input) return false;

    let fullPrompt = '';
    
    if (type === 'history') {
        const formattedHistory = this.formatHistory(data);
        fullPrompt = `[CONVERSATION HISTORY RESUME]\n\n${formattedHistory}\n\n---\n\nPlease review the history above and proceed with the latest context.`;
    } else if (type === 'summary') {
        fullPrompt = `Please provide a concise, exact summary of our conversation so far, focusing on the main points and key decisions made. Format it professionally.`;
    }

    // Modern injection strategy: Focus + execCommand
    input.focus();
    try {
        if (!document.execCommand('insertText', false, fullPrompt)) {
            throw new Error('execCommand failed');
        }
    } catch (e) {
        // Fallback for legacy textareas or restricted environments
        if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') {
            input.value = fullPrompt;
        } else {
            input.innerText = fullPrompt;
        }
    }

    // Trigger all possible events for the site's state manager to detect the change
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));

    return true;
  },

  formatHistory(history) {
    return history.map(item => {
      const role = item.role === 'user' ? 'USER' : 'ASSISTANT';
      return `${role}: ${item.content}`;
    }).join('\n\n');
  }
};

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'inject_history') {
    const success = Injector.inject(request.history, 'history');
    sendResponse({ success });
  } else if (request.action === 'inject_summary_prompt') {
    const success = Injector.inject(null, 'summary');
    sendResponse({ success });
  }
});
