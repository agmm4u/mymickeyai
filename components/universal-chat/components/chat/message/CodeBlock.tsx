import { useState, type ReactNode } from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';

export function CodeBlock({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true); const [copied, setCopied] = useState(false);
  const child = Array.isArray(children) ? children[0] : children;
  const props = child && typeof child === 'object' && 'props' in child ? child.props as { className?: string; children?: ReactNode } : {};
  const language = props.className?.match(/language-([\w-]+)/)?.[1] ?? 'code';
  const source = extractText(props.children);
  const copy = async () => { try { await navigator.clipboard.writeText(source); setCopied(true); setTimeout(() => setCopied(false), 1200); } catch { /* clipboard unavailable */ } };
  return <section className="code-card"><header className="code-header"><span className="code-language"><i/>{language}</span><div><button className="code-copy" onClick={copy}>{copied ? <Check size={13}/> : <Copy size={13}/>} {copied ? 'Copied' : 'Copy'}</button><button className="code-collapse" aria-label={open ? 'Collapse code' : 'Expand code'} onClick={() => setOpen(v => !v)}><ChevronDown size={15} className={open ? '' : 'rotated'}/></button></div></header>{open && <pre className="code-content"><code className={props.className}>{props.children}</code></pre>}</section>;
}
function extractText(value: ReactNode): string { if (typeof value === 'string' || typeof value === 'number') return String(value); if (Array.isArray(value)) return value.map(extractText).join(''); return ''; }
