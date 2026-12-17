'use client';
import { useState, useRef, useEffect } from 'react';
import { api } from '@/lib/api';

interface Message { role: 'user' | 'assistant'; text: string; matches?: any[]; }

export default function AIWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'أهلاً بيك! أنا Mazen. اكتب محتاج إيه وأنا أساعدك.' },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    const msg = input.trim();
    if (!msg || busy) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: msg }]);
    setBusy(true);
    try {
      const res = await api.chat(msg);
      setMessages((m) => [...m, {
        role: 'assistant',
        text: res.answer + (res.clarifying_question ? '\n\n' + res.clarifying_question : ''),
        matches: res.matches,
      }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: 'assistant', text: `تعذر الاتصال بالمساعد: ${e.message}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(!open)}
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2 bg-primary-900 text-white px-4 py-3 rounded-full shadow-2xl">
        <span className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-600 grid place-items-center font-black">M</span>
        <span className="font-bold text-sm hidden sm:inline">Mazen AI</span>
      </button>

      {open && (
        <div className="fixed bottom-20 left-4 z-50 w-[400px] max-w-[calc(100vw-2rem)] h-[600px] bg-white dark:bg-[#102321] rounded-2xl shadow-2xl flex flex-col overflow-hidden border">
          <header className="bg-primary-900 text-white p-4 flex justify-between items-center">
            <div>
              <div className="font-black">🤖 Mazen AI</div>
              <div className="text-xs opacity-80">مساعدك الذكي</div>
            </div>
            <button onClick={() => setOpen(false)} className="text-2xl leading-none">×</button>
          </header>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50 dark:bg-[#172f2c]">
            {messages.map((m, i) => (
              <div key={i}>
                <div className={`max-w-[90%] p-3 rounded-2xl text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ms-auto bg-primary-900 text-white'
                    : 'bg-white dark:bg-[#102321] border'
                }`}>
                  {m.text}
                </div>
                {m.matches?.map((s: any) => (
                  <div key={s.id} className="mt-2 bg-white dark:bg-[#102321] border rounded-xl p-3">
                    <div className="font-black text-sm">{s.title}</div>
                    <div className="text-xs text-gray-500">{s.providerName} · {s.city}</div>
                    <a href={`/orders/new?service=${s.id}`}
                      className="mt-2 inline-block bg-primary-500 text-white px-3 py-1 rounded-lg text-xs font-bold">
                      اطلب الخدمة
                    </a>
                  </div>
                ))}
              </div>
            ))}
            {busy && <div className="text-xs text-gray-500">Mazen يفكر...</div>}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(); }}
            className="p-3 border-t flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب رسالتك..."
              className="flex-1 px-3 py-2 rounded-xl border dark:bg-[#172f2c] outline-none" />
            <button type="submit" className="bg-primary-500 text-white px-4 rounded-xl font-bold">إرسال</button>
          </form>
        </div>
      )}
    </>
  );
                          }
