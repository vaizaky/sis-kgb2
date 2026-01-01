/**
 * Database Configuration
 * Prisma Client instance untuk database operations
 */

import { PrismaClient } from '@prisma/client';
import { config } from './env';

// Prisma Client instance
const prisma = new PrismaClient({
  // Log only errors by default. To enable query logging for debugging,
  // set `PRISMA_DEBUG=true` in the environment and change this logic accordingly.
  log: ['error'],
});

// Handle graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

export default prisma;
