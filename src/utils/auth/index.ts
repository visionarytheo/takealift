// src/utils/auth/index.ts

import NextAuth from "next-auth";
import { authConfig } from "./config";
import Google from "next-auth/providers/google";
import { upsertUserInPostgres } from "@/queries/user.queries";

export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    providers: [
        Google,
    ],
    callbacks: {
        ...authConfig.callbacks,
        async jwt({ token, user, trigger, session }) {
            // 1. Initial sign-in from Google -> upsert into Postgres
            if (user?.email) {
                const dbUser = await upsertUserInPostgres({
                    email: user.email,
                    name: user.name ?? null,
                    image: user.image ?? null,
                });

                if (dbUser) {
                    token.id = dbUser.id;
                    token.userCode = dbUser.user_code;
                    token.email = dbUser.email;
                    token.name = dbUser.name;
                    token.picture = dbUser.image;
                    token.phone = dbUser.phone ?? "";
                    token.role = dbUser.role ?? "RIDER";
                }
            }

            // 2. Session update after saving phone/profile in /dashboard/settings
            if (trigger === "update" && session?.phone !== undefined) {
                token.phone = session.phone;
            }

            return token;
        },
    },
});