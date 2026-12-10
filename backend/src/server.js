import { createApp } from './app.js';
import { migrate } from './db/migrate.js';
import { config } from './config/env.js';
import { createContainer } from './container.js';
import { bootstrapAdmin } from './data/bootstrap-admin.js';



const container = createContainer();


// Prisma migrations are applied via CLI:
// npm run db:migrate
// Do not run migrations automatically on every app startup.


await migrate(container.pool);
await bootstrapAdmin(container.usersService, config.admin);
const app = createApp(container);


const server = app.listen(config.port, config.host, () => {
  console.log(`👤 Users API on http://${config.host}:${config.port} (${config.env}, pid ${process.pid})`);
  if (!container.githubClient.isConfigured) console.log('ℹ️  GitHub login disabled (GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET not set)');
});

async function shutdown() {
  server.close();
  await container.pool.end();
  await container.redis.quit();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);