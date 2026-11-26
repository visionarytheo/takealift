import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import type { Adapter, AdapterUser, AdapterSession } from 'next-auth/adapters';
import { sql } from '@/lib/db';
import { authConfig } from './auth.config';

function PostgresAdapter(): Adapter {
  return {
    async createUser(user) {
      const [created] = await sql<AdapterUser[]>`
        INSERT INTO users (name, email, "emailVerified", image, role)
        VALUES (${user.name ?? null}, ${user.email}, ${user.emailVerified ?? null}, ${user.image ?? null}, 'rider')
        RETURNING *
      `;
      return created;
    },
    async getUser(id) {
      const [user] = await sql<AdapterUser[]>`SELECT * FROM users WHERE id = ${id}`;
      return user ?? null;
    },
    async getUserByEmail(email) {
      const [user] = await sql<AdapterUser[]>`SELECT * FROM users WHERE email = ${email}`;
      return user ?? null;
    },
    async getUserByAccount({ providerAccountId, provider }) {
      const [user] = await sql<AdapterUser[]>`
        SELECT u.* FROM users u
        JOIN accounts a ON u.id = a."userId"
        WHERE a.provider = ${provider} AND a."providerAccountId" = ${providerAccountId}
      `;
      return user ?? null;
    },
    async updateUser(user) {
      const [updated] = await sql<AdapterUser[]>`
        UPDATE users
        SET name = COALESCE(${user.name ?? null}, name),
            email = COALESCE(${user.email ?? null}, email),
            "emailVerified" = COALESCE(${user.emailVerified ?? null}, "emailVerified"),
            image = COALESCE(${user.image ?? null}, image)
        WHERE id = ${user.id}
        RETURNING *
      `;
      return updated;
    },
    async linkAccount(account) {
      await sql`
        INSERT INTO accounts (
          "userId", type, provider, "providerAccountId",
          refresh_token, access_token, expires_at, token_type, scope, id_token, session_state
        )
        VALUES (
          ${account.userId}, ${account.type}, ${account.provider}, ${account.providerAccountId},
          ${account.refresh_token ?? null}, ${account.access_token ?? null}, ${account.expires_at ?? null},
          ${account.token_type ?? null}, ${account.scope ?? null}, ${account.id_token ?? null},
          ${account.session_state ? String(account.session_state) : null}
        )
      `;
    },
    async createSession(session) {
      const [created] = await sql<AdapterSession[]>`
        INSERT INTO sessions ("sessionToken", "userId", expires)
        VALUES (${session.sessionToken}, ${session.userId}, ${session.expires})
        RETURNING *
      `;
      return created;
    },
    async getSessionAndUser(sessionToken) {
      const [row] = await sql`
        SELECT s.*, row_to_json(u.*) AS user
        FROM sessions s
        JOIN users u ON s."userId" = u.id
        WHERE s."sessionToken" = ${sessionToken}
      `;
      if (!row) return null;
      const { user, ...session } = row;
      return { session: session as AdapterSession, user: user as AdapterUser };
    },
    async updateSession(session) {
      const [updated] = await sql<AdapterSession[]>`
        UPDATE sessions
        SET expires = ${session.expires!}
        WHERE "sessionToken" = ${session.sessionToken}
        RETURNING *
      `;
      return updated ?? null;
    },
    async deleteSession(sessionToken) {
      await sql`DELETE FROM sessions WHERE "sessionToken" = ${sessionToken}`;
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PostgresAdapter(),
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        role: { label: 'Role', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;

        const email = String(credentials.email).toLowerCase().trim();
        const role = credentials.role === 'driver' ? 'driver' : 'rider';

        let [user] = await sql`SELECT * FROM users WHERE email = ${email}`;

        if (!user) {
          [user] = await sql`
            INSERT INTO users (email, name, role)
            VALUES (${email}, ${email.split('@')[0]}, ${role})
            RETURNING *
          `;
        } else if (user.role !== role) {
          [user] = await sql`
            UPDATE users SET role = ${role} WHERE id = ${user.id} RETURNING *
          `;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
});