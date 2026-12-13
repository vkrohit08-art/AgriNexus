import React, { Fragment, useEffect, useRef, useState } from 'react';
import {
  Bot, ChevronDown, Copy, MessageCircle, RotateCcw,
  Send, Sparkles, Trash2, X,
} from 'lucide-react';
import { agriApi } from '../services/api';
import { useTranslation } from '../i18n';

const UI_TEXT = {
  en: {
    ask: 'Ask AI', subtitle: 'Your agricultural assistant', online: 'Online', offline: 'Offline',
    setup: 'Setup needed', replyIn: 'Reply in', auto: 'Auto detect', app: 'App language',
    input: 'Ask about crops, markets, or farming…', clear: 'Clear conversation',
    copied: 'Copied', copy: 'Copy answer', regenerate: 'Try again', suggestions: 'Try asking',
    prompts: ["Today's crop prices", 'Onion market trends', 'Best crops for my soil', 'How can I improve soil health?', 'How do I manage crop disease?', 'Government schemes for farmers'],
    welcome: 'Hello! I am AI, your agricultural assistant.\n\nನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಕೃಷಿ ಸಹಾಯಕ AI.\n\nनमस्ते! मैं आपका कृषि सहायक AI हूँ।\n\nAsk me anything about agriculture in Kannada, Hindi, or English!',
    needSetup: 'The AI service is not configured on the backend yet. Please add its Gemini key to the backend environment to enable answers.',
    unavailable: 'The AI service could not answer right now. Please try again shortly.',
    dataSource: 'AGRI NEXUS market records', provenance: 'Bundled market data may be simulated and is not guaranteed to be live.',
    clearConfirm: 'Clear this conversation?', sending: 'AI is thinking',
  },
  kn: {
    ask: 'AI ಅನ್ನು ಕೇಳಿ', subtitle: 'ನಿಮ್ಮ ಕೃಷಿ ಸಹಾಯಕ', online: 'ಆನ್‌ಲೈನ್', offline: 'ಆಫ್‌ಲೈನ್',
    setup: 'ಸೆಟಪ್ ಅಗತ್ಯ', replyIn: 'ಉತ್ತರದ ಭಾಷೆ', auto: 'ಭಾಷೆ ಗುರುತಿಸಿ', app: 'ಆ್ಯಪ್ ಭಾಷೆ',
    input: 'ಬೆಳೆ, ಮಾರುಕಟ್ಟೆ ಅಥವಾ ಕೃಷಿ ಬಗ್ಗೆ ಕೇಳಿ…', clear: 'ಸಂಭಾಷಣೆ ಅಳಿಸಿ',
    copied: 'ನಕಲಿಸಲಾಗಿದೆ', copy: 'ಉತ್ತರ ನಕಲಿಸಿ', regenerate: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', suggestions: 'ಇದನ್ನು ಕೇಳಿ',
    prompts: ['ಇಂದಿನ ಬೆಳೆ ಬೆಲೆಗಳು', 'ಈರುಳ್ಳಿ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ', 'ನನ್ನ ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ ಉತ್ತಮ?', 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಹೇಗೆ ಸುಧಾರಿಸಲಿ?', 'ಬೆಳೆ ರೋಗವನ್ನು ಹೇಗೆ ನಿರ್ವಹಿಸಲಿ?', 'ರೈತರ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು'],
    welcome: 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಕೃಷಿ ಸಹಾಯಕ AI. ಬೆಳೆ, ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಕೃಷಿ ಬಗ್ಗೆ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ.',
    needSetup: 'AI ಸೇವೆ ಇನ್ನೂ ಬ್ಯಾಕೆಂಡ್‌ನಲ್ಲಿ ಸಿದ್ಧವಾಗಿಲ್ಲ. ಉತ್ತರಗಳನ್ನು ಪಡೆಯಲು ಬ್ಯಾಕೆಂಡ್‌ನಲ್ಲಿ Gemini ಕೀ ಸೇರಿಸಿ.',
    unavailable: 'ಈಗ AI ಸೇವೆಯಿಂದ ಉತ್ತರ ಸಿಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ಬಳಿಕ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    dataSource: 'AGRI NEXUS ಮಾರುಕಟ್ಟೆ ದಾಖಲೆಗಳು', provenance: 'ಒಳಗೊಂಡಿರುವ ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಸಿಮ್ಯುಲೇಟೆಡ್ ಆಗಿರಬಹುದು; ಇದು ಲೈವ್ ಬೆಲೆಗಳ ಖಾತರಿ ಅಲ್ಲ.',
    clearConfirm: 'ಈ ಸಂಭಾಷಣೆಯನ್ನು ಅಳಿಸಬೇಕೇ?', sending: 'AI ಯೋಚಿಸುತ್ತಿದೆ',
  },
  hi: {
    ask: 'AI से पूछें', subtitle: 'आपका कृषि सहायक', online: 'ऑनलाइन', offline: 'ऑफ़लाइन',
    setup: 'सेटअप ज़रूरी', replyIn: 'जवाब की भाषा', auto: 'भाषा पहचानें', app: 'ऐप की भाषा',
    input: 'फसल, मंडी या खेती के बारे में पूछें…', clear: 'बातचीत मिटाएँ',
    copied: 'कॉपी हुआ', copy: 'जवाब कॉपी करें', regenerate: 'फिर कोशिश करें', suggestions: 'यह पूछें',
    prompts: ['आज के फसल भाव', 'प्याज़ मंडी के भाव', 'मेरी मिट्टी के लिए अच्छी फसल', 'मिट्टी की सेहत कैसे सुधारें?', 'फसल की बीमारी कैसे रोकें?', 'किसानों के लिए सरकारी योजनाएँ'],
    welcome: 'नमस्ते! मैं आपका कृषि सहायक AI हूँ। फसल, मंडी और खेती के बारे में हिंदी, कन्नड़ या अंग्रेज़ी में पूछें।',
    needSetup: 'AI सेवा अभी बैकएंड पर सेट नहीं है। जवाब पाने के लिए बैकएंड में Gemini key जोड़ें।',
    unavailable: 'अभी AI सेवा जवाब नहीं दे पाई। थोड़ी देर बाद फिर कोशिश करें।',
    dataSource: 'AGRI NEXUS बाज़ार रिकॉर्ड', provenance: 'बंडल किया गया बाज़ार डेटा अनुमानित हो सकता है; यह लाइव भाव की गारंटी नहीं है।',
    clearConfirm: 'क्या यह बातचीत मिटानी है?', sending: 'AI जवाब तैयार कर रहा है',
  },
};

const LANGUAGE_OPTIONS = [
  { value: 'auto', label: 'Auto detect / ಭಾಷೆ ಗುರುತಿಸಿ / भाषा पहचानें' },
  { value: 'en', label: 'English' },
  { value: 'kn', label: 'ಕನ್ನಡ' },
  { value: 'hi', label: 'हिन्दी' },
];

function newWelcome() {
  return [{
    id: 'welcome', role: 'assistant',
    text: 'Hello! I am AI, your agricultural assistant.\n\nನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಕೃಷಿ ಸಹಾಯಕ AI.\n\nनमस्ते! मैं आपका कृषि सहायक AI हूँ।\n\nAsk me anything about agriculture in Kannada, Hindi, or English!',
    isWelcome: true,
  }];
}

function readSessionMessages(appLanguage) {
  try {
    const stored = JSON.parse(sessionStorage.getItem('agri-ai-chat') || 'null');
    if (Array.isArray(stored) && stored.length) return stored;
  } catch {
    // Use the welcome message when session storage is unavailable or invalid.
  }
  return newWelcome();
}

function InlineMarkdown({ text }) {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g);
  return tokens.map((token, index) => {
    if (token.startsWith('**') && token.endsWith('**')) return <strong key={index}>{token.slice(2, -2)}</strong>;
    if (token.startsWith('*') && token.endsWith('*')) return <em key={index}>{token.slice(1, -1)}</em>;
    if (token.startsWith('`') && token.endsWith('`')) return <code key={index} className="rounded bg-black/5 px-1 py-0.5">{token.slice(1, -1)}</code>;
    const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (link) return <a key={index} href={link[2]} target="_blank" rel="noreferrer" className="font-semibold text-emerald-800 underline">{link[1]}</a>;
    return <Fragment key={index}>{token}</Fragment>;
  });
}

function MarkdownAnswer({ text }) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = [];
  let listType = '';
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join(' ') });
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ type: listType, items: list });
    list = [];
    listType = '';
  };

  lines.forEach((line) => {
    const trimmed = line.trim();
    const bullet = trimmed.match(/^[-*]\s+(.+)/);
    const numbered = trimmed.match(/^\d+[.)]\s+(.+)/);
    const heading = trimmed.match(/^#{1,3}\s+(.+)/);
    if (!trimmed) {
      flushParagraph();
      flushList();
    } else if (bullet || numbered) {
      flushParagraph();
      const nextType = bullet ? 'ul' : 'ol';
      if (list.length && listType !== nextType) flushList();
      listType = nextType;
      list.push((bullet || numbered)[1]);
    } else {
      flushList();
      if (heading) {
        flushParagraph();
        blocks.push({ type: 'h', text: heading[1] });
      } else paragraph.push(trimmed);
    }
  });
  flushParagraph();
  flushList();

  return (
    <div className="space-y-2 break-words text-sm leading-6">
      {blocks.map((block, index) => {
        if (block.type === 'h') return <h4 key={index} className="font-bold"><InlineMarkdown text={block.text} /></h4>;
        if (block.type === 'ul' || block.type === 'ol') {
          const ListTag = block.type;
          return <ListTag key={index} className={block.type === 'ul' ? 'list-disc space-y-1 pl-5' : 'list-decimal space-y-1 pl-5'}>{block.items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item} /></li>)}</ListTag>;
        }
        return <p key={index}><InlineMarkdown text={block.text} /></p>;
      })}
    </div>
  );
}

function ChatSources({ sources, provenance, labels }) {
  const refs = Array.isArray(sources) ? sources : [];
  if (!refs.length && !provenance) return null;
  return (
    <div className="mt-3 border-t border-[#e5ecdf] pt-2 text-xs text-slate-500">
      {provenance && <p className="mb-1">{provenance?.type === 'market_dataset' ? labels.provenance : typeof provenance === 'string' ? provenance : JSON.stringify(provenance)}</p>}
      {refs.map((source, index) => {
        const url = typeof source === 'string' ? '' : (source.url || source.link || '');
        const title = typeof source === 'string'
          ? source
          : source.type === 'market_dataset'
          ? `${labels.dataSource} — ${source.crop} / ${source.market}${source.date ? ` (${source.date})` : ''}`
          : (source.title || source.name || source.source || `Source ${index + 1}`);
        return url && /^https?:\/\//i.test(url)
          ? <a key={`${title}-${index}`} href={url} target="_blank" rel="noreferrer" className="mr-2 inline-block text-emerald-800 underline">{title}</a>
          : <span key={`${title}-${index}`} className="mr-2 inline-block">{title}</span>;
      })}
    </div>
  );
}

export default function AIChatbot({ currentPage, commodity, market }) {
  const { language: appLanguage } = useTranslation();
  const [open, setOpen] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState(() => sessionStorage.getItem('agri-ai-language') || 'auto');
  const [messages, setMessages] = useState(() => readSessionMessages(appLanguage));
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [serviceStatus, setServiceStatus] = useState('checking');
  const [copiedId, setCopiedId] = useState('');
  const [expandedSuggestions, setExpandedSuggestions] = useState(true);
  const scrollRef = useRef(null);
  const sendingRef = useRef(false);
  const t = UI_TEXT[preferredLanguage === 'auto' ? appLanguage : preferredLanguage] || UI_TEXT.en;

  useEffect(() => {
    agriApi.assistantStatus()
      .then((status) => setServiceStatus(status.configured ? 'ready' : 'setup'))
      .catch(() => setServiceStatus('offline'));
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem('agri-ai-chat', JSON.stringify(messages.slice(-80)));
    } catch {
      // Keep the active conversation in memory if session storage is full.
    }
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending, open]);

  const setLanguage = (value) => {
    setPreferredLanguage(value);
    try { sessionStorage.setItem('agri-ai-language', value); } catch { /* optional preference */ }
  };

  const sendMessage = async (rawText, historyMessages = messages, reuseExistingUser = false) => {
    const question = rawText.trim();
    if (!question || sendingRef.current || question.length > 2000) return;
    sendingRef.current = true;
    setSending(true);
    if (!reuseExistingUser) {
      const userMessage = { id: `${Date.now()}-user`, role: 'user', text: question };
      setMessages((current) => [...current, userMessage]);
    }
    setDraft('');
    setExpandedSuggestions(false);
    const history = historyMessages
      .filter((message) => !message.isWelcome && (message.role === 'user' || message.role === 'assistant'))
      .filter((message) => !message.isError)
      .slice(-8)
      .map(({ role, text }) => ({ role, text: String(text).slice(0, 2000) }));

    try {
      const response = await agriApi.assistantChat({
        message: question,
        history,
        preferred_language: preferredLanguage,
        app_language: appLanguage,
        current_page: currentPage || 'home',
        commodity: commodity || '',
        market: market || '',
      });
      if (!response?.answer) throw new Error(t.unavailable);
      setServiceStatus('ready');
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`, role: 'assistant', text: response.answer,
        language: response.language,
        sources: response.sources || response.references || [], provenance: response.provenance,
      }]);
    } catch (error) {
      const errorMessage = String(error?.message || '');
      const lowerError = errorMessage.toLowerCase();
      const friendlyMessage = lowerError.includes('gemini is not configured')
        ? t.needSetup
        : lowerError.includes('cannot connect') || lowerError.includes('could not reach') || lowerError.includes('gemini could not answer')
        ? t.unavailable
        : errorMessage || t.unavailable;
      if (lowerError.includes('cannot connect') || lowerError.includes('could not reach') || lowerError.includes('gemini could not answer')) {
        setServiceStatus('offline');
      }
      setMessages((current) => [...current, {
        id: `${Date.now()}-error`, role: 'assistant', text: friendlyMessage, isError: true,
      }]);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const clearConversation = () => {
    if (sendingRef.current || !window.confirm(t.clearConfirm)) return;
    setMessages(newWelcome());
    setExpandedSuggestions(true);
  };

  const copyAnswer = async (message) => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(''), 1400);
    } catch {
      setCopiedId('');
    }
  };

  const regenerate = (message) => {
    const index = messages.findIndex((item) => item.id === message.id);
    const precedingUserIndex = messages.slice(0, index).map((item) => item.role).lastIndexOf('user');
    if (precedingUserIndex < 0 || sendingRef.current) return;
    const question = messages[precedingUserIndex];
    const priorMessages = messages.slice(0, precedingUserIndex);
    setMessages(messages.slice(0, precedingUserIndex + 1));
    sendMessage(question.text, priorMessages, true);
  };

  const statusLabel = serviceStatus === 'ready' ? t.online : serviceStatus === 'setup' ? t.setup : serviceStatus === 'offline' ? t.offline : '…';

  return (
    <>
      <div
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-2 z-[80] flex origin-bottom-right flex-col overflow-hidden rounded-3xl border border-[#d9e7d1] bg-[#fbfdf8] shadow-[0_20px_70px_rgba(35,65,42,0.24)] transition duration-200 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(700px,calc(100dvh-8rem))] sm:w-[min(430px,calc(100vw-3rem))] ${open ? 'scale-100 opacity-100' : 'pointer-events-none scale-95 opacity-0'}`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e0e9da] bg-[#edf5e7] px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#25bd85] text-[#073c2a] shadow-sm"><Bot className="h-6 w-6" /></div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-extrabold text-[#26382d]">AI <span className="flex items-center gap-1 text-[10px] font-semibold text-[#35794f]"><span className={`h-2 w-2 rounded-full ${serviceStatus === 'ready' ? 'bg-emerald-500' : serviceStatus === 'offline' ? 'bg-rose-500' : 'bg-amber-400'}`} />{statusLabel}</span></div>
              <p className="truncate text-xs text-slate-500">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={clearConversation} disabled={sending} title={t.clear} aria-label={t.clear} className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-rose-700 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
            <button type="button" onClick={() => setOpen(false)} title="Close AI chat" aria-label="Close AI chat" className="rounded-lg p-2 text-slate-500 hover:bg-white"><X className="h-5 w-5" /></button>
          </div>
        </header>

        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#e7eee1] bg-white px-4 py-2.5">
          <span className="text-xs font-semibold text-slate-600">{t.replyIn}</span>
          <div className="relative flex items-center">
            <select aria-label={t.replyIn} value={preferredLanguage} onChange={(event) => setLanguage(event.target.value)} className="max-w-[230px] appearance-none rounded-xl border border-[#d6e4cd] bg-[#fbfdf8] py-2 pl-3 pr-8 text-xs font-semibold text-[#314a38] outline-none focus:border-emerald-500">
              {LANGUAGE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500" />
          </div>
        </div>

        <div ref={scrollRef} role="log" aria-live="polite" aria-label="AI conversation" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-4">
          {serviceStatus === 'setup' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900">{t.needSetup}</div>
          )}
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <article style={message.role === 'user' ? { color: '#ffffff' } : undefined} className={`max-w-[88%] rounded-2xl px-3.5 py-3 shadow-sm ${message.role === 'user' ? 'rounded-br-md bg-[#21875b]' : message.isError ? 'rounded-bl-md border border-rose-200 bg-rose-50 text-rose-800' : 'rounded-bl-md border border-[#e1eadb] bg-white text-[#2b3d30]'}`}>
                <MarkdownAnswer text={message.text} />
                {message.isError && (
                  <button type="button" onClick={() => regenerate(message)} disabled={sending} className="mt-2 inline-flex items-center gap-1 border-t border-rose-200 pt-2 text-xs font-semibold text-rose-700 hover:text-rose-900 disabled:opacity-40">
                    <RotateCcw className="h-3 w-3" />{t.regenerate}
                  </button>
                )}
                {!message.isWelcome && !message.isError && message.role === 'assistant' && (
                  <>
                    <ChatSources sources={message.sources} provenance={message.provenance} labels={UI_TEXT[message.language] || t} />
                    <div className="mt-2 flex items-center gap-3 border-t border-[#e5ecdf] pt-1.5 text-[11px] text-slate-500">
                      <button type="button" onClick={() => copyAnswer(message)} className="inline-flex items-center gap-1 hover:text-emerald-800"><Copy className="h-3 w-3" />{copiedId === message.id ? t.copied : t.copy}</button>
                      <button type="button" onClick={() => regenerate(message)} disabled={sending} className="inline-flex items-center gap-1 hover:text-emerald-800 disabled:opacity-40"><RotateCcw className="h-3 w-3" />{t.regenerate}</button>
                    </div>
                  </>
                )}
              </article>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#e1eadb] bg-white px-4 py-3 text-xs text-slate-600">
                <span className="sr-only">{t.sending}</span>
                <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:120ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-500 [animation-delay:240ms]" />
              </div>
            </div>
          )}
          {expandedSuggestions && !sending && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#45634b]"><Sparkles className="h-3.5 w-3.5" />{t.suggestions}</p>
              <div className="flex flex-wrap gap-2">
                {t.prompts.map((prompt) => <button key={prompt} type="button" onClick={() => sendMessage(prompt)} className="rounded-full border border-[#d8e6d0] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#38533e] transition hover:border-emerald-400 hover:bg-[#f0f8ed]">{prompt}</button>)}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex shrink-0 items-end gap-2 border-t border-[#e0e9da] bg-white p-3">
          <textarea value={draft} onChange={(event) => setDraft(event.target.value.slice(0, 2000))} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); handleSubmit(event); } }} maxLength={2000} rows={1} placeholder={t.input} aria-label={t.input} className="max-h-32 min-h-11 flex-1 resize-y rounded-2xl border border-[#d6e4cd] bg-[#fbfdf8] px-3.5 py-3 text-sm text-[#273b2e] outline-none placeholder:text-slate-400 focus:border-emerald-500" />
          <button type="submit" disabled={sending || !draft.trim()} aria-label="Send question" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#21875b] text-white shadow-sm transition hover:bg-[#176e49] disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-4 w-4" /></button>
        </form>
      </div>

      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? 'Close AI chat' : t.ask} style={{ color: '#ffffff' }} className={`fixed bottom-5 right-5 z-[81] inline-flex items-center gap-2 rounded-full bg-[#21875b] px-4 py-3 font-bold shadow-[0_10px_30px_rgba(32,125,82,0.3)] transition hover:-translate-y-0.5 hover:bg-[#176e49] focus:outline-none focus:ring-4 focus:ring-emerald-200 ${open ? 'sm:bottom-6 sm:right-6' : ''}`}>
        {open ? <X className="h-5 w-5" /> : <><span className="relative"><MessageCircle className="h-5 w-5" /><Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 text-amber-200 motion-safe:animate-pulse" /></span><span>{t.ask}</span></>}
      </button>
    </>
  );
}
