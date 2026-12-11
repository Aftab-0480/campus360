import { offlineGuidance } from '../directory.js';

export async function guidance(category, useAI, env = process.env, fetcher = fetch) {
  const offline = offlineGuidance(category);
  if (!useAI || !env.OPENAI_API_KEY || !env.OPENAI_MODEL) return offline;

  try {
    const response = await fetcher('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        store: false,
        max_completion_tokens: 80,
        messages: [
          { role: 'system', content: 'Choose a routing category for a fictional campus demo. Respond with exactly one word: academic, wellbeing, financial, housing, or accessibility.' },
          { role: 'user', content: category }
        ]
      })
    });
    if (!response.ok) return offline;
    const result = (await response.json()).choices?.[0]?.message?.content?.trim();
    return result === category ? { ...offline, source: 'ai' } : offline;
  } catch {
    return offline;
  }
}
