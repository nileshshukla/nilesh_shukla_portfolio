import { useState } from 'react';
import { CheckIcon, CopyIcon } from './icons';

export function CodeBlock({ code, language, title }: { code: string; language: string; title?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-[#070a12]">
      <figcaption className="flex items-center justify-between border-b border-line px-4 py-2 text-xs text-ink-faint">
        <span className="font-mono">{title ?? language}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-ink-muted transition hover:bg-white/5 hover:text-ink"
          aria-label="Copy code"
        >
          {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-4 text-[12.5px] leading-relaxed text-slate-300">
        <code className="font-mono">{code.trim()}</code>
      </pre>
    </figure>
  );
}
