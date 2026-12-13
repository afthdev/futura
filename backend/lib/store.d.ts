import type { FuturaStore } from './handler';

export function createStore(options?: {
  dataFile?: string;
  mode?: 'kv' | 'file' | 'memory';
}): FuturaStore;
