import { MISTRAL_API_KEY, MISTRAL_MODEL, TOKENS, DEX_ROUTERS } from '../config/constants';

// ─────────────────────────────────────────────────────────────────
//  Mistral AI Service — Intent Parsing & Route Fetching
// ─────────────────────────────────────────────────────────────────

const MISTRAL_API_URL = 'https://api.mistral.ai/v1/chat/completions';

/**
 * System prompt for Mistral to act as a DeFi intent parser + route optimizer.
 */
const SYSTEM_PROMPT = `You are an expert DeFi AI Agent operating on the HeLa Blockchain.
Your ONLY job is to parse a user's natural language swap intent and return a structured JSON response.

Available tokens on HeLa Testnet:
${Object.values(TOKENS).map(t => `- ${t.symbol} (${t.name}) at address ${t.address}`).join('\n')}

Available DEX Routers:
${Object.values(DEX_ROUTERS).map(r => `- ${r.name} (${r.type}) at address ${r.address}`).join('\n')}

You MUST respond with ONLY valid JSON in exactly this format (no markdown, no explanation):
{
  "action": "swap",
  "tokenIn": "<SYMBOL>",
  "tokenOut": "<SYMBOL>",
  "amountIn": <number>,
  "slippageBps": <number between 10 and 500>,
  "route": [
    {
      "dex": "<DEX_NAME>",
      "router": "<ROUTER_ADDRESS>",
      "tokenIn": "<SYMBOL>",
      "tokenOut": "<SYMBOL>",
      "fee": <number like 3000>,
      "poolAddress": "<address or null>",
      "estimatedOutput": <number>,
      "priceImpact": <number as percentage>,
      "routeData": "0x"
    }
  ],
  "totalEstimatedOutput": <number>,
  "totalPriceImpact": <number>,
  "estimatedGas": "<string like '~0.002 HLUSD'>",
  "confidence": <number 0-100>,
  "reasoning": "<brief explanation of route choice>"
}

Rules:
1. If the intent is ambiguous, make a reasonable assumption and set confidence below 80.
2. Always prefer direct routes over multi-hop if liquidity is sufficient.
3. Split routes when a single pool has >2% price impact.
4. slippageBps default is 50 (0.5%).
5. Return ONLY the JSON object. No other text.`;

/**
 * Parse a natural language swap intent using Mistral AI.
 * Requires a valid API key.
 *
 * @param {string} userIntent - Raw user text, e.g. "swap 10 HLUSD for USDC"
 * @param {string} apiKey - Mistral API key
 * @returns {Promise<Object>} Parsed intent + route JSON
 */
export async function parseIntentWithMistral(userIntent, apiKey) {
  const finalApiKey = apiKey || MISTRAL_API_KEY;

  if (!finalApiKey || finalApiKey === 'YOUR_MISTRAL_API_KEY_HERE') {
    throw new Error('Mistral API Key is required. Please provide it in the UI or .env file.');
  }

  try {
    const response = await fetch(MISTRAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${finalApiKey}`,
      },
      body: JSON.stringify({
        model: MISTRAL_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userIntent },
        ],
        temperature: 0.1,
        max_tokens: 1024,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Mistral API error: ${error.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) throw new Error('Empty response from Mistral');

    const parsed = JSON.parse(content);
    return { ...parsed, source: 'mistral' };
  } catch (err) {
    console.error('[MistralService] Error:', err.message);
    throw err;
  }
}


