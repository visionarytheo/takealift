// src/types/user.types.ts

export type UserRole = "RIDER" | "DRIVER" | "ADMIN" | "SUPERADMIN";

export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface DbUser {
    id: string;
    user_code: string;
    email: string;
    name: string | null;
    image: string | null;
    phone: string | null;
    role: UserRole;
    approval_status: ApprovalStatus;
    invited_by: string | null;
}
