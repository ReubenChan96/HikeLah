import { describe, expect, it } from 'vitest';
import { withConnectionLimit } from '@/lib/prisma';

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
