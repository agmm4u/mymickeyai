import type { ReactNode } from 'react';

export function NavigationDrawer({ children, open }: { children: ReactNode; open: boolean }) {
  return <div className={`navigation-drawer ${open ? 'navigation-open' : ''}`} aria-hidden={!open}>{children}</div>;
}
