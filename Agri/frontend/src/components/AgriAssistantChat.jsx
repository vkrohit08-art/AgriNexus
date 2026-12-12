import React, { useEffect, useRef, useState } from 'react';
import { Bot, Languages, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../i18n';
import { agriApi } from '../services/api';

const COPY = {
  en: {
    title: 'Agri Saathi', subtitle: 'Ask about the app or talk to a buyer', open: 'Ask Agri Saathi',
    greeting: 'Hello! Ask me how to use the app, understand market rates, or write a message to a buyer.',
    placeholder: 'Type your question in any language…', send: 'Send', appLanguage: 'App language',
    english: 'English', kannada: 'ಕನ್ನಡ', hindi: 'हिन्दी', thinking: 'Thinking…',
    explain: 'Explain this app', buyer: 'Write to a buyer',
    ready: 'Gemini is ready', noKey: 'To enable Gemini, add GEMINI_API_KEY to backend/.env and restart the API.',
    offline: 'Cannot reach the AI service. Start the backend and try again.',
  },
  kn: {
    title: 'ಅಗ್ರಿ ಸಾಥಿ', subtitle: 'ಆಪ್ ಬಗ್ಗೆ ಕೇಳಿ ಅಥವಾ ಖರೀದಿದಾರರಿಗೆ ಸಂದೇಶ ಬರೆಯಿರಿ', open: 'ಅಗ್ರಿ ಸಾಥಿಯನ್ನು ಕೇಳಿ',
    greeting: 'ನಮಸ್ಕಾರ! ಆಪ್ ಬಳಸುವುದು, ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವುದು ಅಥವಾ ಖರೀದಿದಾರರಿಗೆ ಸಂದೇಶ ಬರೆಯುವುದು—ಏನು ಬೇಕಾದರೂ ಕೇಳಿ.',
    placeholder: 'ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ…', send: 'ಕಳುಹಿಸಿ', appLanguage: 'ಆಪ್ ಭಾಷೆ',
    english: 'English', kannada: 'ಕನ್ನಡ', hindi: 'हिन्दी', thinking: 'ಯೋಚಿಸುತ್ತಿದೆ…',
    explain: 'ಈ ಆಪ್ ವಿವರಿಸಿ', buyer: 'ಖರೀದಿದಾರರಿಗೆ ಬರೆಯಿರಿ',
    ready: 'Gemini ಸಿದ್ಧವಾಗಿದೆ', noKey: 'Gemini ಬಳಸಲು backend/.env ನಲ್ಲಿ GEMINI_API_KEY ಸೇರಿಸಿ, ನಂತರ API ಮರುಪ್ರಾರಂಭಿಸಿ.',
    offline: 'AI ಸೇವೆಗೆ ಸಂಪರ್ಕವಾಗುತ್ತಿಲ್ಲ. Backend ಪ್ರಾರಂಭಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  },
  hi: {
    title: 'एग्री साथी', subtitle: 'ऐप के बारे में पूछें या खरीदार को संदेश लिखें', open: 'एग्री साथी से पूछें',
    greeting: 'नमस्ते! ऐप चलाने, मंडी भाव समझने या खरीदार को संदेश लिखने के बारे में पूछें।',
    placeholder: 'किसी भी भाषा में सवाल लिखें…', send: 'भेजें', appLanguage: 'ऐप की भाषा',
    english: 'English', kannada: 'ಕನ್ನಡ', hindi: 'हिन्दी', thinking: 'सोच रहा है…',
    explain: 'ऐप समझाएँ', buyer: 'खरीदार को संदेश लिखें',
    ready: 'Gemini तैयार है', noKey: 'Gemini चालू करने के लिए backend/.env में GEMINI_API_KEY जोड़ें और API फिर शुरू करें।',
    offline: 'AI सेवा से संपर्क नहीं हो रहा। Backend शुरू करके फिर कोशिश करें।',
  },
};

const PAGE_NAMES = {
  overview: 'Home', forecast: 'Market Prices', 'supply-demand': 'Compare Markets',
  'smart-sell': 'Best Place to Sell', buyers: 'Buyers',
};

export default function AgriAssistantChat({ currentPage, commodity, market }) {
  const { language } = useTranslation();
  const uiLanguage = ['kn', 'hi'].includes(language) ? language : 'en';
  const copy = COPY[uiLanguage];
  const [open, setOpen] = useState(false);
  const [replyLanguage, setReplyLanguage] = useState('app');
  const [serviceStatus, setServiceStatus] = useState('checking');
  const [messages, setMessages] = useState([{ role: 'assistant', text: copy.greeting }]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    setMessages((current) => current.length === 1 && current[0].role === 'assistant'
      ? [{ role: 'assistant', text: copy.greeting }]
      : current);
  }, [copy.greeting]);

  useEffect(() => {
    if (!open) return;
    setServiceStatus('checking');
    agriApi.assistantStatus()
      .then((status) => setServiceStatus(status.configured ? 'ready' : 'no-key'))
      .catch(() => setServiceStatus('offline'));
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending, open]);

  const sendMessage = async (event, preset) => {
    event?.preventDefault();
    const text = (preset || draft).trim();
    if (!text || sending) return;
    const previous = messages.filter((item) => !item.error).slice(-8).map(({ role, text: historyText }) => ({ role, text: historyText }));
    setMessages((current) => [...current, { role: 'user', text }]);
    setDraft('');
    setSending(true);
    try {
      const result = await agriApi.assistantChat({
        message: text,
        history: previous,
        preferred_language: replyLanguage,
        app_language: language,
        current_page: PAGE_NAMES[currentPage] || 'Agri Nexus app',
        commodity,
        market,
      });
      setMessages((current) => [...current, { role: 'assistant', text: result.answer }]);
    } catch (error) {
      const fallback = error.message || copy.offline;
      setMessages((current) => [...current, { role: 'assistant', text: fallback, error: true }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {open && (
        <section role="dialog" aria-label={copy.title} className="fixed bottom-20 right-4 z-[60] flex h-[min(650px,78vh)] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#d2e3ca] bg-white shadow-2xl">
          <header className="flex items-center justify-between bg-[#eaf5e4] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#29b982] text-white"><Bot size={21} /></div>
              <div><h2 className="font-extrabold text-[#21392c]">{copy.title}</h2><p className="text-xs text-slate-600">{copy.subtitle}</p></div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-lg p-2 text-slate-600 hover:bg-white"><X size={19} /></button>
          </header>

          <div className="flex items-center justify-between gap-2 border-b border-[#e5ecdf] px-4 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600"><Languages size={15} /> Reply in</span>
            <select aria-label="Choose reply language" value={replyLanguage} onChange={(event) => setReplyLanguage(event.target.value)} className="rounded-lg border border-[#d5e2ce] bg-white px-2 py-1.5 text-xs font-semibold text-[#26382d]">
              <option value="app">{copy.appLanguage}</option><option value="en">{copy.english}</option><option value="kn">{copy.kannada}</option><option value="hi">{copy.hindi}</option>
            </select>
          </div>

          <div ref={listRef} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-[#f8fbf5] p-3.5">
            {serviceStatus !== 'checking' && (
              <p className={`rounded-lg px-3 py-2 text-xs ${serviceStatus === 'ready' ? 'bg-emerald-50 text-emerald-800' : serviceStatus === 'no-key' ? 'bg-amber-50 text-amber-900' : 'bg-rose-50 text-rose-800'}`}>
                {serviceStatus === 'ready' ? copy.ready : serviceStatus === 'no-key' ? copy.noKey : copy.offline}
              </p>
            )}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={(event) => sendMessage(event, 'Please explain how to use this app page in simple words.')} className="rounded-full border border-[#d5e2ce] bg-white px-3 py-1.5 text-xs font-semibold text-[#28734e]">{copy.explain}</button>
                <button type="button" onClick={(event) => sendMessage(event, 'Help me write a polite message to a buyer. Ask me what crop and quantity if needed.')} className="rounded-full border border-[#d5e2ce] bg-white px-3 py-1.5 text-xs font-semibold text-[#28734e]">{copy.buyer}</button>
              </div>
            )}
            {messages.map((item, index) => (
              <div key={`${index}-${item.role}`} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <p className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${item.role === 'user' ? 'rounded-br-md bg-[#21875b] text-white' : item.error ? 'rounded-bl-md border border-rose-200 bg-rose-50 text-rose-800' : 'rounded-bl-md border border-[#e1eadb] bg-white text-[#26382d]'}`}>{item.text}</p>
              </div>
            ))}
            {sending && <div className="flex"><p className="rounded-2xl rounded-bl-md border border-[#e1eadb] bg-white px-3.5 py-2.5 text-sm text-slate-500">{copy.thinking}</p></div>}
          </div>

          <form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-[#e5ecdf] bg-white p-3">
            <textarea rows={2} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={copy.placeholder} className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600" />
            <button type="submit" disabled={!draft.trim() || sending} aria-label={copy.send} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#21875b] text-white hover:bg-[#176d49] disabled:cursor-not-allowed disabled:opacity-50"><Send size={18} /></button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen((current) => !current)} aria-label={open ? 'Close Agri Saathi chat' : copy.open} className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 rounded-full bg-[#21875b] px-4 py-3 font-bold text-white shadow-lg transition hover:bg-[#176d49] focus:outline-none focus:ring-4 focus:ring-emerald-200">
        {open ? <X size={19} /> : <><MessageCircle size={19} /><span>{copy.title}</span><Sparkles size={15} /></>}
      </button>
    </>
  );
}
