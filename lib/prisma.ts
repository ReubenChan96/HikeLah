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

const SUPABASE_POOLER_HOST = /\.pooler\.supabase\.com$/i;

/**
 * Moves a Supabase pooler URL from session mode (port 5432) to transaction
 * mode (port 6543) and adds pgbouncer=true, which turns off Prisma's prepared
 * statements as Supabase's transaction mode requires (also to a pooler URL already
 * on 6543 that lacks it). Any other URL (localhost, the direct db.* host, another
 * port) is returned unchanged.
 *
 * Why it's here: session mode gives each Vercel instance a pool slot of its own
 * until it shuts down, so a couple of builds were enough to fill all 15 slots and
 * take /explore down (27 Dec 2026). Transaction mode shares slots between queries.
 * The app only runs single queries (no interactive transactions, raw SQL or
 * advisory locks), which transaction mode supports.
 *
 * Remove this once DATABASE_URL in Vercel itself uses port 6543. Migrations
 * (`prisma migrate deploy`, run by a person) don't go through here and must keep
 * using the 5432 URL: they need a session (docs/database.md).
 */
export function toTransactionPooler(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    if (!SUPABASE_POOLER_HOST.test(parsed.hostname)) return url;
    const port = parsed.port || '5432';
    if (port === '5432') parsed.port = '6543';
    else if (port !== '6543') return url;
    // Transaction mode needs this whether we moved the port or someone set 6543 by hand.
    if (!parsed.searchParams.has('pgbouncer')) parsed.searchParams.set('pgbouncer', 'true');
    return parsed.toString();
  } catch {
    return url;
  }
}

/** The URL the app's Prisma client connects with. Never log it: it holds the password. */
export function runtimeDatabaseUrl(url: string | undefined): string | undefined {
  return withConnectionLimit(toTransactionPooler(url));
}

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: runtimeDatabaseUrl(process.env.DATABASE_URL) });

// Cache in production too: route bundles share globalThis but not module state.
globalForPrisma.prisma = prisma;
