import type { User } from '@prisma/client';
import type { NextAuthOptions } from 'next-auth';
import type { JWT } from 'next-auth/jwt';

let token: JWT = {};

/** Holds the token a browser would keep after signing in; null signs out. */
export function signInAs(user: User | null) {
  token = user
    ? { sub: user.id, role: user.role, username: user.username, sessionVersion: user.sessionVersion }
    : {};
}

/** Replaces next-auth's cookie handling but runs the app's real jwt and session callbacks. */
export async function getServerSession(options: NextAuthOptions) {
  if (!token.sub) return null;
  const callbacks = options.callbacks as unknown as {
    jwt(args: { token: JWT }): Promise<JWT>;
    session(args: { session: object; token: JWT }): Promise<unknown>;
  };
  const refreshed = await callbacks.jwt({ token: { ...token } });
  return callbacks.session({ session: { user: {} }, token: refreshed });
}
