import type http from 'node:http';

export interface FuturaStore {
  mode: 'kv' | 'file' | 'memory';
  dataFile: string;
  ensureStore(): void;
}

export function createHandler(options?: {
  store?: FuturaStore;
  httpsMode?: boolean;
  requirePersistentOnVercel?: boolean;
}): (req: http.IncomingMessage, res: http.ServerResponse) => Promise<void>;

export function handler(
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<void>;
