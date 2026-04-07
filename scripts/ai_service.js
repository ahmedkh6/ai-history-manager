/**
 * AI History Manager - AI Service
 * Handles direct API calls to LLM providers.
 */

const AIService = {
  async generateSummary(history, provider, apiKey, modelId, personalNotes = '', highFidelity = true) {
    const formattedHistory = this.formatHistory(history);
    
    let systemPrompt = "You are a helpful assistant that provides exact, professional summaries of chat conversations. Focus on key decisions, main points, and overall context.";
    let userPrompt = `Please summarize this chat history:\n\n${formattedHistory}`;

    if (highFidelity) {
        systemPrompt = `You are an AI Context Architect. Your job is to transform a raw chat history into a "Brain Transfer" summary for another AI assistant.
Focus on:
1. USER PREFERENCES & VIBE: How did the user react? What is their aesthetic or philosophical goal?
2. TECHNICAL PROGRESS: What code was actually written? What is the current state of implementation?
3. REMAINING GAPS: What specific project details (clients, results, data) are still missing to finish the job?
4. SUGGESTIONS vs ACTIONS: Distinguish clearly between what the assistant suggested and what the user confirmed as completed.

Format your response in Markdown with clear sections.`;
        
        if (personalNotes) {
            userPrompt = `User's Additional Context & Personal Notes:\n"${personalNotes}"\n\n---\n\nChat History:\n${formattedHistory}`;
        }
    }

    if (provider === 'openai') {
      return this.callOpenAI(systemPrompt, userPrompt, apiKey, modelId || 'gpt-4o-mini');
    } else if (provider === 'gemini') {
      // Gemini often works best with a combined prompt in this simple generation setup
      const combinedPrompt = `${systemPrompt}\n\n${userPrompt}`;
      return this.callGemini(combinedPrompt, apiKey, modelId || 'gemini-2.5-flash');
    }
    throw new Error('Unsupported provider');
  },

  async callOpenAI(systemPrompt, userPrompt, apiKey, modelId) {
    const messages = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelId,
        messages: messages,
        temperature: 0.7
      })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'OpenAI API call failed');
    }

    const data = await response.json();
    return data.choices[0].message.content;
  },

  async callGemini(fullPrompt, apiKey, modelId) {
    // Using v1 stable endpoint and user-provided modelId
    const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/${modelId}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }]
      })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Gemini API call failed');
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  },

  formatHistory(history) {
    return history.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n');
  }
};
