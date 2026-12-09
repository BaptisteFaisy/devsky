/*
 * Base Postgres locale pour tester les comptes sans Neon.
 * Usage : npm run dev:db   puis   DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres
 * Les données restent dans .dev-db/ (ignoré par git). Outil de développement uniquement.
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const dir = process.env.PGLITE_DIR || '.dev-db';
const port = Number(process.env.PGLITE_PORT || 5433);

const db = await PGlite.create({ dataDir: dir });
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1' });
await server.start();
console.log(`Postgres local prêt : postgres://postgres:postgres@127.0.0.1:${port}/postgres`);

async function stop() {
  await server.stop();
  await db.close();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
