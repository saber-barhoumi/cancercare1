import fs from 'fs/promises';
import { app } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  await fs.mkdir(env.uploadDir, { recursive: true });
  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`CancerCare API running on http://localhost:${env.port}`);
    console.log(`Swagger docs available on http://localhost:${env.port}/api/docs`);
  });
}

bootstrap().catch((error) => {
  console.error('Unable to start CancerCare API', error);
  process.exit(1);
});

