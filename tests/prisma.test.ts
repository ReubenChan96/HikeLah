import { describe, expect, it } from 'vitest';
import { runtimeDatabaseUrl, withConnectionLimit } from '@/lib/prisma';

describe('withConnectionLimit', () => {
  it('adds connection_limit=1 to a URL without one', () => {
    const out = withConnectionLimit('postgresql://u:p@host:5432/postgres?sslmode=require')!;
    const params = new URL(out).searchParams;
    expect(params.get('connection_limit')).toBe('1');
    expect(params.get('sslmode')).toBe('require');
  });

  it('keeps a limit the URL already sets', () => {
    expect(withConnectionLimit('postgresql://u:p@host:6543/postgres?connection_limit=3')).toContain('connection_limit=3');
  });

  it('keeps the password exactly, even with special characters', () => {
    const out = withConnectionLimit('postgresql://user:p%40ss%2Fword@host:5432/postgres')!;
    expect(new URL(out).password).toBe('p%40ss%2Fword');
  });

  it('passes through a missing or unparsable URL', () => {
    expect(withConnectionLimit(undefined)).toBeUndefined();
    expect(withConnectionLimit('not a url')).toBe('not a url');
  });
});

describe('runtimeDatabaseUrl', () => {
  const pooler = 'aws-1-ap-southeast-1.pooler.supabase.com';

  it('moves a session-mode pooler URL to transaction mode', () => {
    const out = new URL(runtimeDatabaseUrl(`postgresql://postgres.ref:secret@${pooler}:5432/postgres`)!);
    expect(out.hostname).toBe(pooler);
    expect(out.port).toBe('6543');
    expect(out.searchParams.get('pgbouncer')).toBe('true');
    expect(out.searchParams.get('connection_limit')).toBe('1');
    expect(out.username).toBe('postgres.ref');
    expect(out.password).toBe('secret');
    expect(out.pathname).toBe('/postgres');
  });

  it('treats a pooler URL with no port as session mode', () => {
    expect(new URL(runtimeDatabaseUrl(`postgresql://u:p@${pooler}/postgres`)!).port).toBe('6543');
  });

  it('keeps an existing query string', () => {
    const out = new URL(runtimeDatabaseUrl(`postgresql://u:p@${pooler}:5432/postgres?sslmode=require&connection_limit=2`)!);
    expect(out.port).toBe('6543');
    expect(out.searchParams.get('sslmode')).toBe('require');
    expect(out.searchParams.get('connection_limit')).toBe('2');
    expect(out.searchParams.get('pgbouncer')).toBe('true');
  });

  it('leaves a pooler URL already on 6543 as it is, apart from the limit', () => {
    const url = `postgresql://u:p@${pooler}:6543/postgres?pgbouncer=true&connection_limit=1`;
    expect(runtimeDatabaseUrl(url)).toBe(url);
  });

  it('adds pgbouncer=true to a pooler URL already on 6543 without it', () => {
    expect(new URL(runtimeDatabaseUrl(`postgresql://u:p@${pooler}:6543/postgres`)!).searchParams.get('pgbouncer')).toBe('true');
  });

  it('keeps a pgbouncer value that is already set', () => {
    expect(new URL(runtimeDatabaseUrl(`postgresql://u:p@${pooler}:5432/postgres?pgbouncer=false`)!).searchParams.get('pgbouncer')).toBe('false');
  });

  it('matches an upper-case host and the postgres:// scheme', () => {
    expect(new URL(runtimeDatabaseUrl(`postgres://u:p@${pooler.toUpperCase()}:5432/postgres`)!).port).toBe('6543');
  });

  it('leaves a pooler URL on another port alone', () => {
    expect(new URL(runtimeDatabaseUrl(`postgresql://u:p@${pooler}:5433/postgres`)!).port).toBe('5433');
  });

  it('keeps special characters in the password', () => {
    expect(new URL(runtimeDatabaseUrl(`postgresql://u:p%40ss%2Fw@${pooler}:5432/postgres`)!).password).toBe('p%40ss%2Fw');
  });

  it('leaves localhost and the direct host alone', () => {
    for (const host of ['localhost', 'db.ref.supabase.co', 'pooler.supabase.com.evil.example', 'x.pooler.supabase.com@evil.example']) {
      const out = new URL(runtimeDatabaseUrl(`postgresql://u:p@${host}:5432/postgres`)!);
      expect(out.port).toBe('5432');
      expect(out.searchParams.has('pgbouncer')).toBe(false);
    }
  });

  it('passes through a missing or unparsable URL', () => {
    expect(runtimeDatabaseUrl(undefined)).toBeUndefined();
    expect(runtimeDatabaseUrl('not a url')).toBe('not a url');
  });
});
