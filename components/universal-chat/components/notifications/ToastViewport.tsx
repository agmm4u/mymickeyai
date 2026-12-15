import { Check, Info, TriangleAlert, X } from 'lucide-react';
import type { ToastItem } from '../../types';

export function ToastViewport({ items, dismiss }: { items: ToastItem[]; dismiss: (id: string) => void }) {
  return <div className="toast-viewport" aria-live="polite">{items.map(item => <div className={`toast-item toast-${item.tone}`} key={item.id}><span>{item.tone === 'success' ? <Check size={15}/> : item.tone === 'warning' ? <TriangleAlert size={15}/> : <Info size={15}/>}</span><p>{item.message}</p><button aria-label="Dismiss notification" onClick={() => dismiss(item.id)}><X size={14}/></button></div>)}</div>;
}
