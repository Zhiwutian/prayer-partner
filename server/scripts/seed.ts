import { env } from '@server/config/env.js';
import { logger } from '@server/lib/logger.js';

logger.info(
  { nodeEnv: env.NODE_ENV },
  'db:seed skipped — Prayer Partner has no starter seed data',
);
