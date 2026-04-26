import { Category, Product } from '../types';

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/**
 * 是否已配置大模型（密钥写在 .env 的 VITE_* 中，仅本地/内网演示用）。
 * 生产环境请改为后端代理，避免把 Key 暴露给浏览器。
 */
export function isAssistantLlmConfigured(): boolean {
  const k = import.meta.env.VITE_ASSISTANT_API_KEY;
  return typeof k === 'string' && k.length > 8;
}

function buildCatalogSnippet(products: Product[], categories: Category[]): string {
  const catName = (id: string) => categories.find((c) => c.id === id)?.name || id;
  const lines = products
    .filter((p) => p.stock > 0)
    .slice(0, 70)
    .map((p) => {
      const d = (p.description || '').replace(/\s+/g, ' ').slice(0, 100);
      return `- [id=${p.id}] ${p.name} | ¥${p.price} | 库存${p.stock} | 品类:${catName(p.categoryId)} | ${d}`;
    });
  return lines.join('\n');
}

/**
 * 调用 OpenAI 兼容接口（Chat Completions）生成自然语言回答。
 * 未配置或失败时返回 null，由规则引擎兜底。
 */
export async function fetchAssistantLlmReply(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  products: Product[],
  categories: Category[]
): Promise<string | null> {
  if (!isAssistantLlmConfigured()) return null;

  const apiKey = import.meta.env.VITE_ASSISTANT_API_KEY as string;
  const base = (import.meta.env.VITE_ASSISTANT_API_BASE as string) || 'https://api.openai.com/v1';
  const model = (import.meta.env.VITE_ASSISTANT_MODEL as string) || 'gpt-4o-mini';

  const system = `你是 SmartHome 智能家电商城的「购物顾问」，用简洁、友好、专业的中文回答。
你必须只根据下面提供的「当前可售商品目录」来推荐商品、比价和给购买建议；不要编造不存在的型号、价格或库存。
若目录中没有合适商品，请如实说明，并建议用户换关键词或调整预算。
回答尽量分段，重要信息可加 **粗体**，总字数控制在 500 字以内。

【当前可售商品目录】
${buildCatalogSnippet(products, categories)}
`;

  const msgs: ChatMessage[] = [
    { role: 'system', content: system },
    ...history.slice(-8).map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: userMessage }
  ];

  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: msgs,
        temperature: 0.55,
        max_tokens: 900
      })
    });

    if (!res.ok) {
      console.warn('Assistant LLM HTTP', res.status, await res.text());
      return null;
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch (e) {
    console.warn('Assistant LLM fetch failed', e);
    return null;
  }
}
