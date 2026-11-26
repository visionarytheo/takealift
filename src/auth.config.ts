import type { NextAuthConfig } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

export const authConfig = {
  pages: {
    signIn: '/', // Redirect unauthenticated requests to your login screen
  },
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isApiAuthRoute = nextUrl.pathname.startsWith('/api/auth');

      if (isApiAuthRoute) return true;
      if (nextUrl.pathname.startsWith('/api/rides') && !isLoggedIn) {
        return false; // Blocks unauthenticated SSE stream connections
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as 'rider' | 'driver';
      }
      return session;
    },
  },
  providers: [], // Populated in src/auth.ts where postgres.js is available
} satisfies NextAuthConfig;