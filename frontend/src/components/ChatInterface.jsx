import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Bot, User, Sparkles, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import MarkdownText from './MarkdownText';
import StatusBadge from './StatusBadge';

export default function ChatInterface({
  title,
  subtitle,
  placeholder,
  sendLabel,
  clearLabel,
  suggestionsTitle,
  suggestions = [],
  safetyBanner,
  onSendMessage,
  aiConfigured = false,
  icon: Icon = Sparkles,
  welcomeMessage,
}) {
  const { language } = useLanguage();
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: welcomeMessage,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    setMessages([{ id: 'welcome', role: 'assistant', content: welcomeMessage }]);
  }, [welcomeMessage, language]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const sendText = async (text) => {
    const cleaned = text.trim();
    if (!cleaned || loading) return;

    setError('');
    const userMsg = { id: `u_${Date.now()}`, role: 'user', content: cleaned };
    const nextHistory = [...messages.filter((m) => m.id !== 'welcome'), userMsg];
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await onSendMessage({
        message: cleaned,
        history: nextHistory.slice(-8),
        language,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          unconfigured: res.configured === false,
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendText(input);
  };

  const handleClear = () => {
    setMessages([{ id: 'welcome', role: 'assistant', content: welcomeMessage }]);
    setError('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-medical-600 text-white shadow-soft dark:bg-medical-500 dark:text-slate-950">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge variant={aiConfigured ? 'verified' : 'unverified'}>
            {aiConfigured ? 'Gemini AI Connected' : 'GEMINI_API_KEY Pending'}
          </StatusBadge>
          <button onClick={handleClear} className="med-btn-secondary py-1.5 px-3 text-xs">
            <Trash2 className="h-3.5 w-3.5" />
            {clearLabel}
          </button>
        </div>
      </div>

      {safetyBanner && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{safetyBanner}</span>
        </div>
      )}

      <div className="med-card flex h-[540px] flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    isUser
                      ? 'bg-medical-600 text-white dark:bg-medical-500 dark:text-slate-950'
                      : 'bg-medical-50 text-medical-700 dark:bg-medical-950/80 dark:text-medical-300'
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? 'bg-medical-600 text-white text-sm leading-relaxed dark:bg-medical-500 dark:text-slate-950'
                      : 'border border-slate-200/80 bg-slate-50/80 text-slate-800 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-100'
                  }`}
                >
                  {isUser ? <p>{msg.content}</p> : <MarkdownText text={msg.content} />}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-medical-50 text-medical-600 dark:bg-medical-950/70 dark:text-medical-300">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/60">
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-medical-400 animate-bounce" />
                  <span className="h-2 w-2 rounded-full bg-medical-400 animate-bounce [animation-delay:0.15s]" />
                  <span className="h-2 w-2 rounded-full bg-medical-400 animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {suggestions.length > 0 && messages.length <= 1 && (
          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {suggestionsTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => sendText(s)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-medical-300 hover:bg-medical-50 hover:text-medical-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-medical-700"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2.5 border-t border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-surface-dark"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            className="med-input flex-1"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="med-btn-primary shrink-0 px-5"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{sendLabel}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
