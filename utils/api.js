async function callAI({ provider, apiKey, model, systemPrompt, userText, history = [] }) {
  if (!apiKey) {
    throw new Error('No API key configured. Please add your API key in the extension settings.');
  }

  if (provider === 'gemini') {
    return callGemini({ apiKey, model, systemPrompt, userText, history });
  } else if (provider === 'chatgpt') {
    return callChatGPT({ apiKey, systemPrompt, userText, history });
  } else {
    throw new Error(`Unknown provider: ${provider}`);
  }
}

const GEMINI_API_VERSION = 'v1beta'; // all supported models use v1beta

async function callGemini({ apiKey, model = 'gemini-1.5-flash', systemPrompt, userText, history = [] }) {
  const url = `https://generativelanguage.googleapis.com/${GEMINI_API_VERSION}/models/${model}:generateContent?key=${apiKey}`;

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [
      ...history.map(({ role, content }) => ({
        role: role === 'model' ? 'model' : 'user',
        parts: [{ text: content }],
      })),
      { role: 'user', parts: [{ text: userText }] },
    ],
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = err?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Gemini API error: ${msg}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text.trim();
}

async function callChatGPT({ apiKey, systemPrompt, userText, history = [] }) {
  const url = 'https://api.openai.com/v1/chat/completions';

  const body = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      ...history.map(({ role, content }) => ({
        role: role === 'model' ? 'assistant' : 'user',
        content,
      })),
      { role: 'user', content: userText },
    ],
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = err?.error?.message || `HTTP ${response.status}`;
    throw new Error(`ChatGPT API error: ${msg}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('ChatGPT returned an empty response.');
  return text.trim();
}
