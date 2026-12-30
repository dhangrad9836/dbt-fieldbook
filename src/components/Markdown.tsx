import { Children, isValidElement, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';
import { slugifyHeading } from '../utils';

function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return '';
}

const LANGUAGE_LABELS: Record<string, string> = {
  bash: 'Terminal',
  sh: 'Terminal',
  shell: 'Terminal',
  zsh: 'Terminal',
  powershell: 'PowerShell',
  sql: 'SQL',
  yaml: 'YAML',
  yml: 'YAML',
  json: 'JSON',
  csv: 'CSV',
  dotenv: 'ENV',
  markdown: 'Markdown',
  md: 'Markdown',
  text: 'Text',
  jinja: 'Jinja',
  sqljinja: 'SQL + Jinja',
};

function CodeBlock({ code, language }: { code: string; language: string }) {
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

  const label = LANGUAGE_LABELS[language.toLowerCase()] ?? language.toUpperCase();

  return (
    <div className="code-block">
      <div className="code-block-head">
        <span className="code-lang">{label}</span>
        <button
          type="button"
          className="copy-button"
          onClick={copy}
          aria-label={copied ? 'Code copied' : 'Copy code'}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Pre({ children }: ComponentPropsWithoutRef<'pre'>) {
  const first = Children.toArray(children)[0];
  if (!isValidElement<{ className?: string; children?: ReactNode }>(first)) {
    return <pre>{children}</pre>;
  }
  const raw = nodeText(first.props.children);
  const code = raw.endsWith('\n') ? raw.slice(0, -1) : raw;
  const language = /language-([\w-]+)/.exec(first.props.className ?? '')?.[1] ?? 'text';
  return <CodeBlock code={code} language={language} />;
}

function Heading({ level, children }: { level: 2 | 3; children: ReactNode }) {
  const text = nodeText(children);
  const id = slugifyHeading(text);
  if (level === 2) return <h2 id={id}>{children}</h2>;
  return <h3 id={id}>{children}</h3>;
}

const components = {
  pre: Pre,
  h2: ({ children }: ComponentPropsWithoutRef<'h2'>) => <Heading level={2}>{children}</Heading>,
  h3: ({ children }: ComponentPropsWithoutRef<'h3'>) => <Heading level={3}>{children}</Heading>,
  table: ({ children }: ComponentPropsWithoutRef<'table'>) => (
    <div className="table-scroll">
      <table>{children}</table>
    </div>
  ),
  a: ({ href, children }: ComponentPropsWithoutRef<'a'>) => {
    const external = Boolean(href && /^https?:\/\//.test(href));
    return (
      <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer noopener' : undefined}>
        {children}
      </a>
    );
  },
};

export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {children}
    </ReactMarkdown>
  );
}
