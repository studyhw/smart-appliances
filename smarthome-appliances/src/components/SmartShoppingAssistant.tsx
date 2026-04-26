import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, X, Send, Loader2, ShoppingBag, ShoppingCart, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  buildAssistantResultAsync,
  extractRememberedBudget,
  type AssistantAction,
  type AssistantContextHints
} from '../lib/shoppingAssistantLogic';
import { isAssistantLlmConfigured } from '../services/assistantLlmService';
import { formatPrice } from '../lib/utils';
import { showToast } from '../lib/toast';
import { Product } from '../types';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  relatedProducts?: Product[];
};

function renderRichLine(text: string) {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-gray-900">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{seg}</span>;
  });
}

export function SmartShoppingAssistant() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { products, categories, loading } = useProducts();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        '您好！我是 **购物顾问**，可帮您选品、比价，并 **直接加购、跳转购物车结算**。\n\n' +
        (isAssistantLlmConfigured()
          ? '已启用 **智能模型**：复杂场景（如「新房除甲醛怎么选净化器」）会结合当前商品目录作答。\n\n'
          : '在 `.env` 中配置 `VITE_ASSISTANT_API_KEY` 可启用更自然的 **大模型回答**（可选）。\n\n') +
        '示例：「一键购买吸尘器」「把第一个加入购物车」「预算 2000 以内推荐」「再便宜点」。'
    }
  ]);
  const [pending, setPending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  /** 上一轮助手给出的商品列表，用于「第一个」「就这个」等指代 */
  const lastRelatedRef = useRef<Product[]>([]);
  /** 用户最近提到的预算数字，用于「再便宜点」等追问 */
  const lastBudgetRef = useRef<number | undefined>(undefined);

  const hidden = location.pathname.startsWith('/admin');

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, pending]);

  const runActions = useCallback(
    async (actions: AssistantAction[]) => {
      for (const action of actions) {
        if (action.type === 'add_to_cart') {
          try {
            await addToCart(action.productId, action.quantity);
            showToast('已加入购物车', 'success');
          } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : '加购失败';
            showToast(msg, 'error');
            return;
          }
        }
        if (action.type === 'navigate') {
          navigate(action.path);
          if (action.path === '/cart' || action.path === '/login') {
            setOpen(false);
          }
        }
      }
    },
    [addToCart, navigate]
  );

  const handleCardQuick = useCallback(
    async (p: Product, mode: 'add' | 'oneclick') => {
      if (!user) {
        showToast('请先登录后再加购', 'info');
        navigate('/login');
        setOpen(false);
        return;
      }
      if (p.stock <= 0) {
        showToast('该商品已售罄', 'error');
        return;
      }
      try {
        await addToCart(p.id, 1);
        showToast(mode === 'oneclick' ? '已加购，正在打开购物车…' : '已加入购物车', 'success');
        if (mode === 'oneclick') {
          navigate('/cart');
          setOpen(false);
        }
      } catch (e: unknown) {
        showToast(e instanceof Error ? e.message : '操作失败', 'error');
      }
    },
    [user, addToCart, navigate]
  );

  const runQuery = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || pending) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text
      };
      setMessages((m) => [...m, userMsg]);
      setInput('');
      setPending(true);

      const remembered = extractRememberedBudget(text);
      if (remembered !== undefined) {
        lastBudgetRef.current = remembered;
      }

      const hints: AssistantContextHints = { lastBudget: lastBudgetRef.current };

      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      await new Promise((r) => setTimeout(r, isAssistantLlmConfigured() ? 120 : 280));

      let result = await buildAssistantResultAsync(
        text,
        products,
        categories,
        lastRelatedRef.current,
        [...history, { role: 'user' as const, content: text }],
        hints
      );
      if (result.relatedProducts && result.relatedProducts.length > 0) {
        lastRelatedRef.current = result.relatedProducts;
      }

      const hasAdd = result.actions.some((a) => a.type === 'add_to_cart');
      if (hasAdd && !user) {
        result = {
          ...result,
          text: '使用加购或一键购买前，请先 **登录账号**（将为您打开登录页）。',
          actions: [{ type: 'navigate', path: '/login' }],
          relatedProducts: result.relatedProducts
        };
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.text,
        relatedProducts: result.relatedProducts
      };
      setMessages((m) => [...m, botMsg]);
      setPending(false);

      await runActions(result.actions);
    },
    [pending, messages, products, categories, user, runActions]
  );

  const send = useCallback(() => {
    void runQuery(input.trim());
  }, [input, runQuery]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  if (hidden) return null;

  return createPortal(
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed bottom-24 right-4 md:right-8 z-[100] w-[min(100vw-2rem,400px)] max-h-[min(72vh,560px)] flex flex-col bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-4 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Sparkles size={22} />
                </div>
                <div>
                  <div className="font-bold text-sm">智能购物顾问</div>
                  <div className="text-[11px] text-indigo-100 opacity-90">
                    选品 · 加购 · 跳转结算
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-xl hover:bg-white/15 transition-colors"
                aria-label="关闭"
              >
                <X size={20} />
              </button>
            </div>

            <div
              ref={listRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-gray-50/80 min-h-[200px]"
            >
              {loading && (
                <p className="text-xs text-gray-400 text-center">正在同步商品数据…</p>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-md'
                        : 'bg-white text-gray-700 border border-gray-100 rounded-bl-md'
                    }`}
                  >
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content.split('\n').map((line, li) => (
                        <React.Fragment key={li}>
                          {li > 0 && <br />}
                          {renderRichLine(line)}
                        </React.Fragment>
                      ))}
                    </div>
                    {msg.relatedProducts && msg.relatedProducts.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                        {msg.relatedProducts.slice(0, 5).map((p) => (
                          <div
                            key={p.id}
                            className="rounded-xl bg-gray-50 border border-gray-100 overflow-hidden"
                          >
                            <Link
                              to={`/product/${p.id}`}
                              onClick={() => setOpen(false)}
                              className="flex gap-3 p-2 hover:bg-indigo-50/50 transition-colors group"
                            >
                              <div className="w-14 h-14 rounded-xl bg-gray-200 overflow-hidden shrink-0">
                                {p.images?.[0] ? (
                                  <img
                                    src={p.images[0]}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                                    <ShoppingBag size={20} />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-bold text-gray-900 truncate group-hover:text-indigo-600 text-xs">
                                  {p.name}
                                </div>
                                <div className="text-indigo-600 font-bold text-sm mt-0.5">
                                  {formatPrice(p.price)}
                                </div>
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  库存 {p.stock}
                                </div>
                              </div>
                            </Link>
                            <div className="flex gap-2 px-2 pb-2">
                              <button
                                type="button"
                                onClick={() => void handleCardQuick(p, 'add')}
                                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
                              >
                                <ShoppingCart size={14} />
                                加购物车
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCardQuick(p, 'oneclick')}
                                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors"
                              >
                                <Zap size={14} />
                                一键买
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {pending && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm flex items-center gap-2 text-gray-500 text-sm">
                    <Loader2 size={16} className="animate-spin" />
                    {isAssistantLlmConfigured() ? '正在思考（含智能模型）…' : '正在处理…'}
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-gray-100 bg-white shrink-0">
              <div className="flex flex-wrap gap-1.5 mb-2">
                {[
                  '推荐几款有货的厨房电器',
                  '预算 2000 以内买什么好',
                  '新房除甲醛怎么选净化器',
                  '一键购买列表里第一个',
                  '去购物车'
                ].map((tip) => (
                  <button
                    key={tip}
                    type="button"
                    disabled={pending}
                    onClick={() => void runQuery(tip)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium hover:bg-indigo-100 transition-colors disabled:opacity-40"
                  >
                    {tip}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 items-end">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="例如：一键购买吸尘器、把第一个加入购物车、去购物车…"
                  className="flex-1 resize-none rounded-2xl bg-gray-50 border border-gray-100 px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent max-h-28 overflow-y-auto"
                />
                <button
                  type="button"
                  onClick={() => void send()}
                  disabled={pending || !input.trim()}
                  className="shrink-0 w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  aria-label="发送"
                >
                  <Send size={20} />
                </button>
              </div>
              <p className="text-[10px] text-gray-400 mt-2 text-center">
                加购与结算在站内完成；支付前请在购物车确认地址与金额
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        initial={false}
        animate={open ? { scale: 0.92, opacity: 0.9 } : { scale: 1, opacity: 1 }}
        onClick={() => setOpen((o) => !o)}
        className={`fixed bottom-6 right-4 md:right-8 z-[100] flex items-center gap-2 px-4 py-3 rounded-full shadow-xl text-white font-bold text-sm transition-all ${
          open
            ? 'bg-gray-700 hover:bg-gray-800'
            : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:shadow-indigo-300/50 hover:scale-[1.02]'
        }`}
        aria-expanded={open}
        aria-label={open ? '收起购物顾问' : '打开智能购物顾问'}
      >
        {open ? <X size={20} /> : <Sparkles size={20} />}
        <span className="hidden sm:inline">购物顾问</span>
      </motion.button>
    </>,
    document.body
  );
}
