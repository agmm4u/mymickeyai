import type { ReactNode } from 'react';

export function Tooltip({ label, children, placement = 'top' }: { label: string; children: ReactNode; placement?: 'top' | 'bottom' | 'left' | 'right' }) {
  return <span className={`tooltip tooltip-${placement}`}><span className="tooltip-target">{children}</span><span className="tooltip-bubble" role="tooltip">{label}</span></span>;
}
