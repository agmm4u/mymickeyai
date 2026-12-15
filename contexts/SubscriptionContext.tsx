'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface SubscriptionContextValue {
  hasActiveSubscription: (agentId: string) => boolean;
  plan: 'guest';
}

const SubscriptionContext = createContext<SubscriptionContextValue>({
  hasActiveSubscription: () => true,
  plan: 'guest',
});

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  return (
    <SubscriptionContext.Provider value={{ hasActiveSubscription: () => true, plan: 'guest' }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscriptions(): SubscriptionContextValue {
  return useContext(SubscriptionContext);
}
