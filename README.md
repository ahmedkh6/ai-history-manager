# AI History Manager 🧠✨

A premium Chrome Extension for power-users of **ChatGPT**, **Claude**, and **Gemini**. Effortlessly export your chat history, generate high-fidelity AI summaries, and inject context into new chat sessions to maintain continuity across different models.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Manifest](https://img.shields.io/badge/manifest-v3-green.svg)
![License](https://img.shields.io/badge/license-MIT-lightgrey.svg)

---

## 🚀 Key Features

### 1. Multi-Platform History Export
*   **Support**: One-click extraction from ChatGPT, Claude, and Gemini.
*   **Format**: Clean, structured JSON and Markdown exports.
*   **Smart Scraping**: Platform-aware selectors that handle dynamic DOM updates.

### 2. High-Fidelity "Brain Transfer" Summaries
*   **Context Architect**: Goes beyond simple summaries to capture your personal "vibe," technical progress, and context gaps.
*   **Personal Notes**: Add off-the-record thoughts before exporting to guide the next AI.
*   **Internal AI Service**: Integrated with OpenAI and Google Gemini APIs (supports custom Model IDs like Gemini 2.5/3.0).

### 3. Smart Context Injector
*   **Seamless Transfer**: Automated injection of previous conversation history into new chat sessions.
*   **UI/UX**: Robust detection of chat input boxes across complex AI interfaces.

### 4. Premium Design
*   **Glassmorphism**: A stunning dark-theme UI with modern typography and smooth animations.
*   **Feedback Loops**: Live status badges and smart cooldown timers for API rate limits.

---

## 🛠️ Installation (Developer Mode)

1.  **Clone the Repo**:
    ```bash
    git clone https://github.com/your-username/ai-history-manager.git
    ```
2.  **Open Chrome Extensions**:
    - Navigate to `chrome://extensions/`
    - Enable **Developer Mode** (top right toggle).
3.  **Load Unpacked**:
    - Click **Load unpacked** and select the extension folder.
4.  **Configure**:
    - Open the extension popup, click the ⚙️ icon, and add your OpenAI or Gemini API key.

---

## 🔒 Privacy & Security

*   **Local Processing**: All scraping and injection happens locally on your machine.
*   **Zero Data Tracking**: We do not store your chat history or API keys on external servers. Everything is saved in your browser's secure local storage.
*   **Direct API**: AI summaries connect directly from your browser to the AI provider.

---

## 📄 License

This project is licensed under the MIT License.
