import { startServer } from './app/startServer';
import { connectRedis } from './cache/connectRedis';
import { loadEnv } from './config/loadEnv';
import { SHUTDOWN_SIGNALS } from './consts/process.consts';
import { connectMongo } from './db/connectMongo';

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  const server = await startServer({ env, connectMongo, connectRedis });
  console.log(`Server listening on http://localhost:${server.port}`);

  async function shutdown(): Promise<void> {
    await server.close();
    process.exit(0);
  }
  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => void shutdown());
  }
}

main().catch((error: unknown) => {
  // Message only: a stack trace here is noise, and the message is already credential-free.
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
