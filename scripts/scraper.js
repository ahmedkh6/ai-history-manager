/**
 * AI History Manager - Scraper Logic
 * Extracts chat messages from ChatGPT, Claude, and Gemini.
 */

const Scraper = {
  getPlatform() {
    const host = window.location.hostname;
    if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) return 'chatgpt';
    if (host.includes('claude.ai')) return 'claude';
    if (host.includes('gemini.google.com')) return 'gemini';
    return null;
  },

  extractMessages() {
    const platform = this.getPlatform();
    if (!platform) return [];

    switch (platform) {
      case 'chatgpt':
        return this.scrapeChatGPT();
      case 'claude':
        return this.scrapeClaude();
      case 'gemini':
        return this.scrapeGemini();
      default:
        return [];
    }
  },

  scrapeChatGPT() {
    const messages = [];
    const turns = document.querySelectorAll('[data-testid^="conversation-turn-"]');
    
    turns.forEach(turn => {
      const userMsg = turn.querySelector('[data-testid="user-message"]');
      const assistantMsg = turn.querySelector('.agent-turn, .markdown'); // ChatGPT changes this often

      if (userMsg) {
        messages.push({
          role: 'user',
          content: userMsg.innerText.trim()
        });
      }
      
      if (assistantMsg && !userMsg) { // Only if it's the assistant part of the turn
          messages.push({
            role: 'assistant',
            content: assistantMsg.innerText.trim()
          });
      } else if (assistantMsg) {
          // If both are in the same turn, the assistant part is usually the one with the markdown
          messages.push({
            role: 'assistant',
            content: assistantMsg.innerText.trim()
          });
      }
    });

    return messages;
  },

  scrapeClaude() {
    const messages = [];
    // Claude often uses aria labels or specific data-testids
    const messageElements = document.querySelectorAll('[data-testid="chat-message-user"], [data-testid="chat-message-assistant"], .font-claude-message');
    
    messageElements.forEach(el => {
      const isUser = el.getAttribute('data-testid')?.includes('user') || el.classList.contains('user-message'); // fallback
      const content = el.innerText.trim();
      
      if (content) {
        messages.push({
          role: isUser ? 'user' : 'assistant',
          content: content
        });
      }
    });

    return messages;
  },

  scrapeGemini() {
    const messages = [];
    const queries = document.querySelectorAll('user-query');
    const responses = document.querySelectorAll('model-response');

    // Gemini items are often pairs but can be out of order in DOM
    // For a simple version, we'll try to interleve or find the main container
    const all = document.querySelectorAll('user-query, model-response');
    all.forEach(el => {
       const role = el.tagName.toLowerCase() === 'user-query' ? 'user' : 'assistant';
       const content = el.innerText.trim();
       if (content) {
         messages.push({ role, content });
       }
    });

    return messages;
  }
};

// Listen for messages from popup
window.addEventListener('message', (event) => {
    // Basic security check could go here if needed
});

// Using chrome runtime messaging
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scrape_history') {
    const history = Scraper.extractMessages();
    const platform = Scraper.getPlatform();
    sendResponse({ history, platform });
  }
});
