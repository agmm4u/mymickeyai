import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Tooltip } from './Tooltip';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode; active?: boolean; size?: 'small' | 'normal' };
export function IconButton({ label, children, active = false, size = 'normal', className = '', ...props }: Props) {
  return <Tooltip label={label}><button {...props} aria-label={label} className={`icon-button ${size === 'small' ? 'icon-button-small' : ''} ${active ? 'is-active' : ''} ${className}`}>{children}</button></Tooltip>;
}
