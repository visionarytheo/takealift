export type UserRole = "RIDER" | "DRIVER" | "ADMIN" | "SUPERADMIN";

export interface DbUser {
  id: string;
  user_code: string;
  email: string;
  name: string | null;
  image: string | null;
  phone: string | null;
  role: UserRole;
}