import React from 'react';

export default function MarkdownText({ text = '' }) {
  const lines = String(text).split('\n');

  const renderInline = (line, keyPrefix) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={`${keyPrefix}-c-${idx}`}
            className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-medical-700 dark:bg-slate-800 dark:text-medical-300"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`sp-${i}`} className="h-1.5" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={`h4-${i}`} className="pt-1 font-bold text-slate-900 dark:text-white">
              {renderInline(trimmed.slice(4), i)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={`h3-${i}`} className="pt-1.5 text-base font-bold text-slate-900 dark:text-white">
              {renderInline(trimmed.slice(3), i)}
            </h3>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={`li-${i}`} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-500" />
              <span>{renderInline(trimmed.replace(/^[-*•]\s+/, ''), i)}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={`ol-${i}`} className="flex items-start gap-2 pl-1">
              <span className="font-semibold text-medical-600 dark:text-medical-400">{match[1]}</span>
              <span>{renderInline(match[2], i)}</span>
            </div>
          );
        }
        return <p key={`p-${i}`}>{renderInline(trimmed, i)}</p>;
      })}
    </div>
  );
}
