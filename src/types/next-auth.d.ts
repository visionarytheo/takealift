import type { DefaultSession } from "next-auth";
import type { UserRole } from "./user.types";

declare module "next-auth" {
    interface User {
        role?: UserRole;
        userCode?: string;
    }

    interface Session {
        user: {
            id: string;
            userCode?: string;
            role: UserRole;
            image?: string | null;
        } & DefaultSession["user"];
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id?: string;
        userCode?: string;
        role?: UserRole;
        picture?: string | null;
    }
}
