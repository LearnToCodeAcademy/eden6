const BEDROCK_BASE_URL = 'https://bedrock-mantle.us-east-1.api.aws/v1';

export interface BedrockModel {
  id: string;
  name: string;
  group: string;
  badge?: string;
}

export const BEDROCK_MODELS: BedrockModel[] = [
  // ── Qwen ─────────────────────────────────────────────────────────────────
  { id: 'qwen.qwen3-32b-v1:0',                   name: 'Qwen3 32B',              group: 'Qwen', badge: 'recommended' },
  { id: 'qwen.qwen3-coder-30b-a3b-v1:0',         name: 'Qwen3 Coder 30B',        group: 'Qwen' },
  { id: 'qwen.qwen3-next-80b-a3b-instruct',       name: 'Qwen3 Next 80B',         group: 'Qwen' },
  { id: 'qwen.qwen3-235b-a22b-2507',              name: 'Qwen3 235B (Jul 25)',     group: 'Qwen' },
  { id: 'qwen.qwen3-vl-235b-a22b-instruct',       name: 'Qwen3 VL 235B',          group: 'Qwen' },
  { id: 'qwen.qwen3-coder-next',                  name: 'Qwen3 Coder Next',        group: 'Qwen' },
  { id: 'qwen.qwen3-coder-480b-a35b-instruct',    name: 'Qwen3 Coder 480B',        group: 'Qwen' },

  // ── Mistral ───────────────────────────────────────────────────────────────
  { id: 'mistral.ministral-3-3b-instruct',         name: 'Ministral 3B',           group: 'Mistral' },
  { id: 'mistral.ministral-3-8b-instruct',         name: 'Ministral 8B',           group: 'Mistral' },
  { id: 'mistral.ministral-3-14b-instruct',        name: 'Ministral 14B',          group: 'Mistral' },
  { id: 'mistral.mistral-large-3-675b-instruct',   name: 'Mistral Large 3 (675B)', group: 'Mistral' },
  { id: 'mistral.devstral-2-123b',                 name: 'Devstral 2 (123B)',       group: 'Mistral' },
  { id: 'mistral.magistral-small-2509',            name: 'Magistral Small',         group: 'Mistral' },
  { id: 'mistral.voxtral-small-24b-2507',          name: 'Voxtral Small 24B',       group: 'Mistral' },
  { id: 'mistral.voxtral-mini-3b-2507',            name: 'Voxtral Mini 3B',         group: 'Mistral' },

  // ── DeepSeek ──────────────────────────────────────────────────────────────
  { id: 'deepseek.v3.1',                           name: 'DeepSeek V3.1',          group: 'DeepSeek' },
  { id: 'deepseek.v3.2',                           name: 'DeepSeek V3.2',          group: 'DeepSeek' },

  // ── Moonshot ──────────────────────────────────────────────────────────────
  { id: 'moonshotai.kimi-k2-thinking',             name: 'Kimi K2 Thinking',       group: 'Moonshot' },
  { id: 'moonshotai.kimi-k2.5',                    name: 'Kimi K2.5',              group: 'Moonshot' },

  // ── NVIDIA ────────────────────────────────────────────────────────────────
  { id: 'nvidia.nemotron-nano-9b-v2',              name: 'Nemotron Nano 9B v2',    group: 'NVIDIA' },
  { id: 'nvidia.nemotron-super-3-120b',            name: 'Nemotron Super 120B',    group: 'NVIDIA' },
  { id: 'nvidia.nemotron-nano-3-30b',              name: 'Nemotron Nano 30B',      group: 'NVIDIA' },
  { id: 'nvidia.nemotron-nano-12b-v2',             name: 'Nemotron Nano 12B v2',   group: 'NVIDIA' },

  // ── GLM ───────────────────────────────────────────────────────────────────
  { id: 'zai.glm-4.7',                            name: 'GLM-4.7',                group: 'GLM' },
  { id: 'zai.glm-5',                              name: 'GLM-5',                  group: 'GLM' },
  { id: 'zai.glm-4.7-flash',                      name: 'GLM-4.7 Flash',          group: 'GLM' },
  { id: 'zai.glm-4.6',                            name: 'GLM-4.6',                group: 'GLM' },

  // ── MiniMax ───────────────────────────────────────────────────────────────
  { id: 'minimax.minimax-m2.1',                    name: 'MiniMax M2.1',           group: 'MiniMax' },
  { id: 'minimax.minimax-m2.5',                    name: 'MiniMax M2.5',           group: 'MiniMax' },

  // ── Google Gemma ─────────────────────────────────────────────────────────
  { id: 'google.gemma-3-4b-it',                    name: 'Gemma 3 4B',             group: 'Gemma' },
  { id: 'google.gemma-3-12b-it',                   name: 'Gemma 3 12B',            group: 'Gemma' },
  { id: 'google.gemma-3-27b-it',                   name: 'Gemma 3 27B',            group: 'Gemma' },

  // ── Writer ────────────────────────────────────────────────────────────────
  { id: 'writer.palmyra-vision-7b',                name: 'Palmyra Vision 7B',      group: 'Writer' },

  // ── OpenAI OSS ───────────────────────────────────────────────────────────
  { id: 'openai.gpt-oss-120b',                     name: 'GPT OSS 120B',           group: 'OpenAI OSS' },
];

export const BEDROCK_DEFAULT_MODEL = 'qwen.qwen3-32b-v1:0';

export const BEDROCK_GROUPS = [...new Set(BEDROCK_MODELS.map(m => m.group))];

function buildMessages(systemPrompt: string, userPrompt: string) {
  const msgs: { role: string; content: string }[] = [];
  if (systemPrompt) msgs.push({ role: 'system', content: systemPrompt });
  msgs.push({ role: 'user', content: userPrompt });
  return msgs;
}

export async function* bedrockStream(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  options: { maxTokens?: number; temperature?: number } = {}
): AsyncGenerator<string> {
  const { maxTokens = 1000, temperature = 0.7 } = options;

  console.log('[MODEL REQUEST]', model);

  const res = await fetch(`${BEDROCK_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: buildMessages(systemPrompt, userPrompt),
      max_tokens: maxTokens,
      temperature,
      stream: true,
    }),
  });

  if (res.status === 401) throw new Error('Invalid Bedrock API key. Check your ABSK key.');
  if (res.status === 429) throw new Error('Bedrock rate limit reached. Please wait a moment.');
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error('[MODEL ERROR]', res.status, body.slice(0, 200));
    throw new Error(`Bedrock API error ${res.status}: ${body.slice(0, 200)}`);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const data = JSON.parse(jsonStr) as { choices?: { delta?: { content?: string } }[] };
          const content = data.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {}
      }
    }
  }
}

export async function bedrockGenerateText(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  options: { maxTokens?: number; temperature?: number } = {}
): Promise<string> {
  const { maxTokens = 400, temperature = 0.7 } = options;

  console.log('[MODEL REQUEST]', model);

  const res = await fetch(`${BEDROCK_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: buildMessages(systemPrompt, userPrompt),
      max_tokens: maxTokens,
      temperature,
      stream: false,
    }),
  });

  if (res.status === 401) throw new Error('Invalid Bedrock API key.');
  if (res.status === 429) throw new Error('Bedrock rate limit. Please wait.');
  if (!res.ok) {
    console.error('[MODEL ERROR]', res.status);
    throw new Error(`Bedrock API error: ${res.status}`);
  }

  const data = await res.json() as { choices?: { message?: { content?: string } }[] };
  console.log('[MODEL RESPONSE]', data.choices?.[0]?.message?.content?.slice(0, 80));
  return data.choices?.[0]?.message?.content || '';
}

export async function bedrockTestConnection(
  apiKey: string,
  model: string
): Promise<{ success: boolean; error?: string; latencyMs?: number }> {
  const start = Date.now();
  try {
    const text = await bedrockGenerateText(
      apiKey,
      model,
      '',
      'Reply with only the word: OK',
      { maxTokens: 10, temperature: 0 }
    );
    if (!text) throw new Error('Empty response from Bedrock.');
    return { success: true, latencyMs: Date.now() - start };
  } catch (e) {
    console.error('[MODEL ERROR]', (e as Error).message);
    return { success: false, error: (e as Error).message };
  }
}
