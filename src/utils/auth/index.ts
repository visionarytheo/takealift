// src/utils/auth/index.ts

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { upsertUserInPostgres } from "@/queries/user.queries";
import { authConfig } from "./config";

export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    providers: [Google],
    callbacks: {
        ...authConfig.callbacks,
        async jwt({ token, user }) {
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
                    token.role = dbUser.role ?? "RIDER";
                }
            }

            return token;
        },
    },
});
