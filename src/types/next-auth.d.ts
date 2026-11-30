import { DefaultSession } from "next-auth";
import { JWT } from "next-auth/jwt";
import { UserRole } from "./user.types";

declare module "next-auth" {
  interface User {
    role?: UserRole;
    phone?: string | null;
    userCode?: string;
  }

  interface Session {
    user: {
      id: string;
      userCode?: string;
      role: UserRole;
      phone?: string;
      image?: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    userCode?: string;
    role?: UserRole;
    phone?: string;
    picture?: string | null;
  }
}