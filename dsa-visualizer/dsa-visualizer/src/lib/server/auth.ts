import 'server-only';
import bcrypt from 'bcryptjs';
import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GitHubProvider from 'next-auth/providers/github';
import GoogleProvider, { type GoogleProfile } from 'next-auth/providers/google';
import { prisma } from '@/lib/prisma';
import { signInSchema } from '@/lib/validations';
import { resolveOAuthUser } from './oauth';
import { clientIp, rateLimit } from './rate-limit';

// Compared against when the user does not exist, so timing does not reveal it.
const DUMMY_HASH = bcrypt.hashSync('timing-equalizer', 12);
const FIFTEEN_MINUTES = 15 * 60;

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = process.env;

const providers: NextAuthOptions['providers'] = [
  CredentialsProvider({
    name: 'credentials',
    credentials: { email: { type: 'email' }, password: { type: 'password' } },
    async authorize(credentials, req) {
      const parsed = signInSchema.safeParse(credentials);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;

      const ip = clientIp(req.headers);
      const limits = await Promise.all([
        rateLimit(`login:ip:${ip}`, 50, FIFTEEN_MINUTES),
        rateLimit(`login:${ip}:${email}`, 10, FIFTEEN_MINUTES),
        rateLimit(`login:email:${email}`, 100, FIFTEEN_MINUTES),
      ]);
      if (limits.some((l) => !l.ok)) throw new Error('RateLimited');

      // Case-insensitive because older accounts were stored without normalisation.
      const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
      const valid = await bcrypt.compare(password, user?.password || DUMMY_HASH);
      if (!user?.password || !valid || !user.isActive) return null;

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.avatar,
        username: user.username,
        role: user.role,
        sessionVersion: user.sessionVersion,
      };
    },
  }),
];

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  providers.push(GoogleProvider({ clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }));
}

if (GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET) {
  providers.push(
    GitHubProvider({
      clientId: GITHUB_CLIENT_ID,
      clientSecret: GITHUB_CLIENT_SECRET,
      userinfo: {
        url: 'https://api.github.com/user',
        // Only a verified primary address may identify a user.
        async request({ client, tokens }) {
          const profile = await client.userinfo(tokens.access_token!);
          const res = await fetch('https://api.github.com/user/emails', {
            headers: { Authorization: `token ${tokens.access_token}` },
          });
          const emails: { email: string; primary: boolean; verified: boolean }[] = res.ok ? await res.json() : [];
          profile.email = emails.find((e) => e.primary && e.verified)?.email;
          return profile;
        },
      },
    }),
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: { strategy: 'jwt', maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: '/auth/signin', error: '/auth/error' },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!account || account.type === 'credentials') return true;
      if (account.provider === 'google' && !(profile as GoogleProfile | undefined)?.email_verified) return false;
      if (!user.email) return '/auth/error?error=EmailNotVerified';

      const dbUser = await resolveOAuthUser({
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        email: user.email,
        name: user.name,
        image: user.image,
      });
      if (!dbUser) return '/auth/error?error=OAuthAccountNotLinked';

      // Replace the provider's id with ours before the JWT is minted.
      user.id = dbUser.id;
      user.role = dbUser.role;
      user.username = dbUser.username;
      user.sessionVersion = dbUser.sessionVersion;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.username = user.username;
        token.sessionVersion = user.sessionVersion;
        return token;
      }
      // Refresh from the database so revoked sessions stop working.
      const current = token.sub ? await prisma.user.findUnique({ where: { id: token.sub } }) : null;
      if (!current?.isActive || current.sessionVersion !== token.sessionVersion) return {};
      token.role = current.role;
      token.username = current.username;
      token.name = current.name;
      token.picture = current.avatar;
      return token;
    },
    async session({ session, token }) {
      // An emptied token means the session was revoked; id '' reads as signed out.
      session.user = {
        ...session.user,
        id: token.sub ?? '',
        role: token.role ?? 'GUEST',
        username: token.username ?? '',
      };
      return session;
    },
  },
};
