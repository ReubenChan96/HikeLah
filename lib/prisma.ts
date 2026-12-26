import { PrismaClient } from '@prisma/client';

// One PrismaClient per server instance, holding at most one database connection.
//
// Vercel runs many small instances at once (and every preview deployment has its
// own), and Supabase's pooler only allows 15 clients in session mode. Prisma's
// default is several connections per client, and without the global cache each
// route bundle made its own client, so a burst of deployments filled the pool
// and /explore failed with "max clients reached" (26 Dec 2026).

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** DATABASE_URL with connection_limit=1 added unless it already sets one. */
export function withConnectionLimit(url: string | undefined, limit = 1): string | undefined {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has('connection_limit')) parsed.searchParams.set('connection_limit', String(limit));
    return parsed.toString();
  } catch {
    return url;
  }
}

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: withConnectionLimit(process.env.DATABASE_URL) });

// Cache in production too: route bundles share globalThis but not module state.
globalForPrisma.prisma = prisma;
