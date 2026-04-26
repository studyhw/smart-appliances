import { Category, Product } from '../types';
import { fetchAssistantLlmReply, isAssistantLlmConfigured } from '../services/assistantLlmService';

export type AssistantReply = {
  text: string;
  /** 与回答相关的商品卡片（最多展示前几条由 UI 截断） */
  relatedProducts?: Product[];
};

/** 助手可触发的站内操作（由 UI 层执行） */
export type AssistantAction =
  | { type: 'navigate'; path: '/cart' | '/login' }
  | { type: 'add_to_cart'; productId: string; quantity: number };

export type AssistantResult = AssistantReply & {
  actions: AssistantAction[];
};

/** 多轮对话上下文（如用户上次提到的预算） */
export type AssistantContextHints = {
  lastBudget?: number;
};

const STOP_WORDS = new Set([
  '的', '了', '吗', '呢', '啊', '吧', '呀', '和', '与', '或', '有', '没', '不', '很', '最', '想', '要', '能', '可以', '怎么', '什么', '多少', '一下', '这个', '那个', '有没有', '是否'
]);

function tokenize(msg: string): string[] {
  return msg
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9\s]/gi, ' ')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !STOP_WORDS.has(s));
}

/** 常见家电同义扩展，提高关键词命中文案与标题不完全一致的情况 */
function expandTokens(tokens: string[]): string[] {
  const MAP: Record<string, string[]> = {
    吸尘: ['吸尘器', '手持', '无线', '除尘'],
    扫地: ['扫拖', '机器人', '扫地机', '拖地'],
    拖地: ['洗地', '扫拖'],
    净水: ['净水机', '直饮', '纯水', '反渗透'],
    厨房: ['料理', '厨电', '小家电', '锅'],
    取暖: ['电暖', '暖风机', '踢脚线'],
    空气: ['净化', '净化器', '新风', '除甲醛'],
    智能: ['智联', 'APP', '语音', '远程']
  };
  const out = new Set<string>();
  for (const t of tokens) {
    out.add(t);
    for (const [k, syns] of Object.entries(MAP)) {
      if (t.includes(k)) {
        syns.forEach((s) => out.add(s));
      }
    }
  }
  return [...out];
}

function scoreProduct(p: Product, tokens: string[]): number {
  const expanded = expandTokens(tokens);
  const hay = `${p.name} ${p.description || ''} ${JSON.stringify(p.specs || {})}`.toLowerCase();
  let score = 0;
  for (const t of expanded) {
    if (t.length < 2) continue;
    if (hay.includes(t)) score += 3;
  }
  for (const t of expanded) {
    if (t.length === 1) continue;
    if (p.name.toLowerCase().includes(t)) score += 2;
  }
  return score;
}

function parseBudget(text: string): number | null {
  const m = text.match(/(\d{2,6})\s*(?:元|块|￥|¥)?/);
  if (m) return parseInt(m[1], 10);
  const m2 = text.match(/预算\s*(\d{2,6})/);
  if (m2) return parseInt(m2[1], 10);
  const m3 = text.match(/(\d{2,6})\s*以内/);
  if (m3) return parseInt(m3[1], 10);
  return null;
}

function pickByCategory(products: Product[], categories: Category[], msg: string): Product[] | null {
  const lower = msg.toLowerCase();
  for (const c of categories) {
    if (c.name && lower.includes(c.name.toLowerCase())) {
      const list = products.filter((p) => p.categoryId === c.id && p.stock > 0);
      if (list.length) return list.sort((a, b) => b.stock - a.stock).slice(0, 6);
    }
  }
  return null;
}

/** 用于与大模型回答搭配展示商品卡，或与用户问题对齐 */
export function searchRelatedProducts(
  userMessage: string,
  products: Product[],
  categories: Category[],
  max: number
): Product[] {
  const inStock = products.filter((p) => p.stock > 0);
  const raw = userMessage.trim();
  if (!raw) return inStock.slice(0, max);

  const lower = raw.toLowerCase();
  const budget = parseBudget(raw);
  if (budget !== null && /预算|元|以下|以内|不超过|最多|便宜|划算|块|左右/.test(lower)) {
    return inStock
      .filter((p) => p.price <= budget)
      .sort((a, b) => b.price - a.price)
      .slice(0, max);
  }

  const catPick = pickByCategory(inStock, categories, raw);
  if (catPick?.length) return catPick.slice(0, max);

  const tokens = tokenize(raw);
  const scored = inStock
    .map((p) => ({ p, s: scoreProduct(p, tokens) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  if (scored.length) return scored.slice(0, max).map((x) => x.p);
  return inStock.sort((a, b) => b.stock - a.stock).slice(0, max);
}

/** 用户明确提到预算时写入上下文，供「再便宜点」等追问使用 */
export function extractRememberedBudget(raw: string): number | undefined {
  const t = raw.trim();
  if (!/预算|元|以内|以下|不超过|最多|块|左右|块钱|￥|¥/.test(t)) return undefined;
  const b = parseBudget(t);
  return b === null ? undefined : b;
}

function tryBudgetFollowup(
  raw: string,
  hints: AssistantContextHints | undefined,
  products: Product[],
  categories: Category[]
): AssistantResult | null {
  if (!hints?.lastBudget || hints.lastBudget <= 0) return null;
  if (!/更便宜|再便宜|便宜点|再低|省一点|再实惠|降预算|收紧预算|再省/.test(raw.trim())) return null;
  const cap = Math.max(99, Math.floor(hints.lastBudget * 0.88));
  const inStock = products.filter((p) => p.stock > 0 && p.price <= cap);
  if (!inStock.length) {
    return {
      text: `在比上次预算（约 ${hints.lastBudget} 元）更低的范围内，暂时没有合适现货。可以适当提高预算或换个关键词试试。`,
      actions: []
    };
  }
  const top = inStock.sort((a, b) => b.price - a.price).slice(0, 6);
  return {
    text: `已把预算收紧到约 **${cap} 元以内**（相对您上次的 ${hints.lastBudget} 元），下面这些仍有库存：`,
    relatedProducts: top,
    actions: []
  };
}

function prefersLlmConsultation(raw: string): boolean {
  const t = raw.trim();
  if (t.length < 10) return false;
  if (/^(你好|您好|谢谢|感谢|嗨|hi|hello|在吗)[！!。.\s]*$/i.test(t)) return false;
  if (/[？?]/.test(t)) return true;
  if (/为什么|怎么样|优缺点|区别在哪|适合我吗|值得吗|划算吗|推荐吗|好不好|有用吗|怎么选|哪个更|该不该/.test(t)) return true;
  if (/家里|新房|面积|平米|宝宝|宠物|过敏|灰尘|甲醛|老人|孕妇|小户型/.test(t)) return true;
  return t.length >= 38;
}

/**
 * 根据用户输入与当前商品库生成购物顾问回复（前端规则引擎，可后续替换为真实大模型 API）
 */
export function buildAssistantReply(
  userMessage: string,
  products: Product[],
  categories: Category[]
): AssistantReply {
  const raw = userMessage.trim();
  if (!raw) {
    return {
      text: '请告诉我您想了解的商品、预算或使用场景，例如「预算 2000 以内的吸尘器」或「推荐几款有货的智能灯」。'
    };
  }

  const lower = raw.toLowerCase();
  const inStock = products.filter((p) => p.stock > 0);

  // 问候与能力说明
  if (/^(你好|您好|嗨|hello|hi|在吗|帮忙|帮助)/i.test(lower) || lower === '谢谢' || lower === '感谢') {
    return {
      text:
        '您好，我是 **SmartHome 购物顾问**，可以帮您：\n\n' +
        '• 按关键词或品类找商品、看库存与价格\n' +
        '• 结合预算给出选购方向\n' +
        '• 简要对比与下单前注意事项\n\n' +
        '直接描述需求即可，例如「千元内空气净化器」或「厨房用小家电推荐」。',
      relatedProducts: inStock.slice(0, 3)
    };
  }

  // 购买流程 / 支付 / 配送（引导到站内行为）
  if (/支付|付款|配送|物流|退换|售后|发票|保修/.test(lower)) {
    return {
      text:
        '下单与支付：将商品加入购物车 → 结算填写收货信息 → 选择支付方式完成付款。\n' +
        '配送与售后政策可在页面底部「购物指南」「售后服务」中查看；订单进度请在「个人中心 → 订单」中跟踪。\n\n' +
        '若需要具体商品，也可以告诉我品类或预算，我帮您从当前在售商品里筛选。'
    };
  }

  // 推荐 / 建议 / 买什么
  if (/推荐|建议|买什么|选哪个|哪款好|值得买/.test(lower)) {
    const byCat = pickByCategory(inStock, categories, raw);
    const pool = byCat || inStock;
    const sorted = [...pool].sort((a, b) => b.stock - a.stock);
    const top = sorted.slice(0, 5);
    if (top.length === 0) {
      return {
        text:
          '当前暂无可推荐的现货商品。请稍后再试，或联系客服确认补货时间；您也可以直接描述想买的品类与预算，我帮您留意关键词。'
      };
    }
    const hint = byCat
      ? '结合您提到的品类，下面这些当前有货，可作为优先考虑：'
      : '根据当前库存与热度，为您挑选了以下商品供参考（可按预算再缩小范围）：';
    return {
      text:
        `${hint}\n\n` +
        '**小建议**：先看「库存」与「规格」是否匹配安装空间；再对比能耗与保修条款。需要更精准推荐可补充预算与使用场景。',
      relatedProducts: top
    };
  }

  // 预算
  const budget = parseBudget(raw);
  if (budget !== null && /预算|元|以下|以内|不超过|最多|便宜|划算/.test(lower)) {
    const fit = inStock.filter((p) => p.price <= budget).sort((a, b) => b.price - a.price);
    const top = fit.slice(0, 6);
    if (top.length === 0) {
      return {
        text: `目前在 **${budget} 元以内** 的现货商品较少。可以适当提高预算，或告诉我具体品类（如「台灯」「扫地机」），我再帮您筛一轮。`
      };
    }
    return {
      text: `在 **不超过 ${budget} 元** 且仍有库存的商品中，为您列出以下选择（价高者优先，通常功能更全）：\n\n若希望「尽量省钱」，可从列表中挑价格较低且评价好的款。`,
      relatedProducts: top
    };
  }

  // 库存 / 现货
  if (/库存|现货|有货|断货|售罄/.test(lower)) {
    const low = inStock.filter((p) => p.stock <= 5);
    const ok = inStock.filter((p) => p.stock > 5);
    return {
      text:
        `当前商城共有 **${inStock.length}** 件商品有现货。\n` +
        (low.length
          ? `其中 **${low.length}** 件库存较紧（≤5），若心仪建议尽快下单。\n`
          : '多数商品库存充足。\n') +
        '\n需要我按某个关键词帮您列出可买清单吗？',
      relatedProducts: ok.slice(0, 5)
    };
  }

  // 品类优先
  const catPick = pickByCategory(inStock, categories, raw);
  if (catPick && catPick.length) {
    return {
      text: '在相关品类下，这些商品目前有货，可点开查看详情与规格：',
      relatedProducts: catPick.slice(0, 6)
    };
  }

  // 关键词检索
  const tokens = tokenize(raw);
  if (tokens.length === 0) {
    return {
      text: '可以用更具体的关键词描述一下吗？例如商品类型、品牌倾向或预算区间。',
      relatedProducts: inStock.slice(0, 3)
    };
  }

  const scored = inStock
    .map((p) => ({ p, s: scoreProduct(p, tokens) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);

  if (scored.length === 0) {
    return {
      text:
        '没有在商品名称与简介中匹配到强相关结果。您可以换几个关键词（如「扫地」「净水」「取暖」），或说明预算与房间面积，我再帮您缩小范围。',
      relatedProducts: inStock.slice(0, 3)
    };
  }

  const top = scored.slice(0, 6).map((x) => x.p);
  return {
    text:
      '根据您的描述，从当前商品库中为您找到以下可能相关的商品（按相关度排序）。点开可查看详细参数与用户评价：\n\n' +
      '（若结果不理想，可补充使用场景或预算，获取更准建议。）',
    relatedProducts: top
  };
}

function parseQuantityFromMessage(raw: string): number {
  const m = raw.match(/(\d+)\s*(?:件|个|台|套|只|瓶)/);
  if (m) return Math.max(1, Math.min(99, parseInt(m[1], 10)));
  const m2 = raw.match(/(?:买|来|加)\s*(\d+)/);
  if (m2) return Math.max(1, Math.min(99, parseInt(m2[1], 10)));
  return 1;
}

function resolveTargetProduct(
  raw: string,
  products: Product[],
  lastRelated: Product[]
): Product | null {
  const inStock = products.filter((p) => p.stock > 0);
  if (inStock.length === 0) return null;

  const ordNum = raw.match(/第\s*([0-9]+)\s*(?:个|款)/);
  if (ordNum && lastRelated.length > 0) {
    const idx = parseInt(ordNum[1], 10) - 1;
    if (idx >= 0 && idx < lastRelated.length) return lastRelated[idx];
  }
  if (/第一个|首选|第一款|就这个|要这个|买它|选它|就它/.test(raw) && lastRelated[0]) return lastRelated[0];
  if (/第二个|第二款/.test(raw) && lastRelated[1]) return lastRelated[1];
  if (/第三个|第三款/.test(raw) && lastRelated[2]) return lastRelated[2];

  for (let i = 0; i < '一二三四五六七八九'.length; i++) {
    const c = '一二三四五六七八九'[i];
    if (new RegExp(`第${c}个|第${c}款`).test(raw) && lastRelated[i]) return lastRelated[i];
  }

  let cleaned = raw
    .replace(
      /一键购买|全程购买|自动购买|自动下单|全程下单|帮我买|加入购物车|加购|拍下|并.*购物车|去结算|打开购物车|进入购物车|的|一下|我要|给我|来个|来一件|下单|全程|自动|就|要|并去|再去/g,
      ' '
    )
    .replace(/\d+\s*(?:件|个|台|套|只)/g, ' ')
    .trim();

  const tokens = tokenize(cleaned);
  if (tokens.length === 0) return lastRelated[0] ?? null;
  const scored = inStock
    .map((p) => ({ p, s: scoreProduct(p, tokens) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  return scored[0]?.p ?? (lastRelated[0] ?? null);
}

function tryParsePurchaseIntent(
  raw: string,
  products: Product[],
  _categories: Category[],
  lastRelated: Product[]
): AssistantResult | null {
  const t = raw.trim();
  const lower = t.toLowerCase();

  const navOnly =
    /^(去购物车|打开购物车|进入购物车|查看购物车|去结算|结算|结账)$/.test(t) ||
    (/购物车/.test(t) && /^(去|打开|进入|查看)/.test(t) && t.length <= 16 && !/买|加购|推荐/.test(t));

  if (navOnly) {
    return {
      text: '已为您 **打开购物车页面**。请确认商品与数量后点击「立即结算」，填写收货信息并完成支付。',
      actions: [{ type: 'navigate', path: '/cart' }]
    };
  }

  const wantsOneClick =
    /一键购买|全程购买|自动购买|自动下单|全程下单/.test(lower) ||
    (/帮我买/.test(lower) && /买/.test(lower) && !/买什么|买啥/.test(lower)) ||
    /(买|加购).{0,12}(并|再).{0,10}(去|打开).{0,6}(购物车|结算)/.test(lower);

  const wantsAddOnly =
    /加入购物车|加购|拍下|放进购物车|加进购物车/.test(lower) ||
    /买\s*\d+\s*件/.test(t) ||
    (/^买/.test(t) && !/^买什么|买啥|怎么买|买好/.test(t) && t.replace(/买/g, '').trim().length >= 2);

  if (!wantsOneClick && !wantsAddOnly) return null;

  const qty = parseQuantityFromMessage(t);
  const target = resolveTargetProduct(t, products, lastRelated);

  if (!target) {
    return {
      text: '请先 **说出具体商品名**，或先让我为您推荐商品，再说「把第一个加入购物车」即可。',
      actions: [],
      relatedProducts: products.filter((p) => p.stock > 0).slice(0, 4)
    };
  }

  if (target.stock < qty) {
    return {
      text: `「${target.name}」当前库存仅 **${target.stock}** 件，无法一次购买 ${qty} 件。请减少数量或选择其它商品。`,
      actions: [],
      relatedProducts: [target]
    };
  }

  if (wantsOneClick) {
    return {
      text:
        `已为您将 **${target.name}**（${qty} 件）加入购物车，并即将跳转到购物车。\n\n` +
        `**接下来**：请核对收货地址后点击「**立即结算**」，完成支付即下单成功。`,
      relatedProducts: [target],
      actions: [
        { type: 'add_to_cart', productId: target.id, quantity: qty },
        { type: 'navigate', path: '/cart' }
      ]
    };
  }

  return {
    text: `已将 **${target.name}** ×${qty} 加入购物车。说「去购物车」可前往结算。`,
    relatedProducts: [target],
    actions: [{ type: 'add_to_cart', productId: target.id, quantity: qty }]
  };
}

/**
 * 咨询 + 购买意图统一入口（含加购、跳转购物车、一键购买流程）
 */
export function buildAssistantResult(
  userMessage: string,
  products: Product[],
  categories: Category[],
  lastRelatedProducts: Product[],
  hints?: AssistantContextHints
): AssistantResult {
  const purchase = tryParsePurchaseIntent(userMessage, products, categories, lastRelatedProducts);
  if (purchase) return purchase;

  const budgetFu = tryBudgetFollowup(userMessage, hints, products, categories);
  if (budgetFu) return budgetFu;

  const reply = buildAssistantReply(userMessage, products, categories);
  return { ...reply, actions: [] };
}

/**
 * 异步版：在规则与加购逻辑之后，若配置了 OpenAI 兼容 API，则对「开放式咨询」调用大模型润色回答（更自然、更懂场景）。
 */
export async function buildAssistantResultAsync(
  userMessage: string,
  products: Product[],
  categories: Category[],
  lastRelatedProducts: Product[],
  history: { role: 'user' | 'assistant'; content: string }[],
  hints?: AssistantContextHints
): Promise<AssistantResult> {
  const sync = buildAssistantResult(userMessage, products, categories, lastRelatedProducts, hints);
  if (sync.actions.length > 0) return sync;

  if (isAssistantLlmConfigured() && prefersLlmConsultation(userMessage)) {
    const llmText = await fetchAssistantLlmReply(userMessage, history, products, categories);
    if (llmText) {
      const related = searchRelatedProducts(userMessage, products, categories, 6);
      return {
        text: llmText,
        relatedProducts: related.length ? related : sync.relatedProducts,
        actions: []
      };
    }
  }

  return sync;
}
