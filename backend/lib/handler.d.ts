import type http from 'node:http';

export interface FuturaStore {
  mode: 'postgres' | 'kv' | 'file' | 'memory';
  rateLimitMode: 'kv' | 'memory';
  dataFile: string;
  ensureStore(): void;
}

export function createHandler(options?: {
  store?: FuturaStore;
  auth?: unknown;
  httpsMode?: boolean;
  google?: { clientId?: string; clientSecret?: string };
  requirePersistentOnVercel?: boolean;
}): (req: http.IncomingMessage, res: http.ServerResponse) => Promise<void>;

export function handler(
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<void>;
