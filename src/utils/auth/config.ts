// src/utils/auth/config.ts

import { NextResponse } from "next/server";
import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/types/user.types";

export const authConfig = {
    session: {
        strategy: "jwt",
        maxAge: 1 * 24 * 60 * 60, // 1 day session longevity
    },
    pages: {
        signIn: "/auth/signin",
    },
    secret: process.env.AUTH_SECRET,
    trustHost: true,

    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id as string;
                token.email = user.email as string;
                token.name = user.name;
                token.picture = user.image;
                token.role = (user.role as UserRole) ?? "RIDER";
            }
            return token;
        },

        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = (token.id as string) ?? "";
                session.user.email = (token.email as string) ?? "";
                session.user.name = (token.name as string) ?? "";
                session.user.image = (token.picture as string) ?? "";
                session.user.role = (token.role as UserRole) ?? "RIDER";
            }
            return session;
        },

        authorized({ auth, request: { nextUrl } }) {
            const user = auth?.user;
            const isLoggedIn = !!user;

            const pathname = nextUrl.pathname;
            const isOnAuth = pathname.startsWith("/auth");
            const isOnDashboard = pathname.startsWith("/dashboard");

            // 1. Protect /dashboard routes from logged-out visitors
            if (isOnDashboard && !isLoggedIn) {
                return false; // Redirects to pages.signIn ("/auth/signin")
            }

            // 2. Logged-in users visiting /auth pages go to root "/"
            if (isLoggedIn && isOnAuth) {
                return NextResponse.redirect(new URL("/", nextUrl));
            }

            // 3. Logged-out users on root "/" go to sign-in
            if (pathname === "/" && !isLoggedIn) {
                return NextResponse.redirect(new URL("/auth/signin", nextUrl));
            }

            return true;
        },
    },

    providers: [],
} satisfies NextAuthConfig;
