export function getAgentChatUrl(agentId: string, options: { session?: string } = {}): string {
  const url = new URL('/', typeof window === 'undefined' ? 'https://mymickey.ai' : window.location.origin);
  url.searchParams.set('agentId', agentId);
  if (options.session) url.searchParams.set('session', options.session);
  return `${url.pathname}${url.search}`;
}
