import type http from 'node:http';
import type { DatabaseSync } from 'node:sqlite';

export function createFuturaServer(options?: {
  dbPath?: string;
  staticDir?: string;
  httpsMode?: boolean;
}): {
  server: http.Server;
  db: DatabaseSync;
};
