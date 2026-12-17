import { startServer } from './app/startServer';
import { connectRedis } from './cache/connectRedis';
import { loadEnv } from './config/loadEnv';
import { SHUTDOWN_SIGNALS } from './consts/process.consts';
import { connectMongo } from './db/connectMongo';
import { describeError } from './utils/errors.utils';

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  const server = await startServer({ env, fetch: globalThis.fetch, connectMongo, connectRedis });
  console.log(`Server listening on http://localhost:${server.port}`);

  async function shutdown(): Promise<void> {
    try {
      await server.close();
      process.exit(0);
    } catch (error) {
      console.error(describeError(error));
      process.exit(1);
    }
  }
  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => void shutdown());
  }
}

main().catch((error: unknown) => {
  // No stack trace: noise here, and describeError keeps the output credential-free.
  console.error(describeError(error));
  process.exit(1);
});
