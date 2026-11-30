// src/utils/auth.config.ts
import { UserRole } from "@/types/user.types";
import { NextResponse } from "next/server";
import type { NextAuthConfig } from "next-auth";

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
                token.phone = user.phone ?? "";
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
                session.user.phone = (token.phone as string) ?? "";
            }
            return session;
        },

        authorized({ auth, request: { nextUrl } }) {
            const user = auth?.user;
            const isLoggedIn = !!user;
            const hasPhone = Boolean(user?.phone);

            const pathname = nextUrl.pathname;
            const isOnAuth = pathname.startsWith("/auth");
            const isOnDashboard = pathname.startsWith("/dashboard");
            const isOnSettings = pathname.startsWith("/dashboard/settings");

            // 1. Protect /dashboard routes from logged-out visitors
            if (isOnDashboard && !isLoggedIn) {
                return false; // Redirects to pages.signIn ("/auth/signin")
            }

            // 2. Logged-in users on /auth pages -> settings if missing phone, otherwise root "/"
            if (isLoggedIn && isOnAuth) {
                const destination = hasPhone ? "/" : "/dashboard/settings";
                return NextResponse.redirect(new URL(destination, nextUrl));
            }

            // 3. Logged-in users without a phone -> redirect to settings from anywhere else (except settings itself)
            if (isLoggedIn && !hasPhone && !isOnSettings) {
                return NextResponse.redirect(new URL("/dashboard/settings", nextUrl));
            }

            // 4. Logged-out users on root "/" -> send to sign-in (logged-in users with a phone stay on "/")
            if (pathname === "/" && !isLoggedIn) {
                return NextResponse.redirect(new URL("/auth/signin", nextUrl));
            }

            return true;
        },
    },

    providers: [],
} satisfies NextAuthConfig;