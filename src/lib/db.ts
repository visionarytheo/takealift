import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set");
}

const globalForPostgres = globalThis as unknown as {
    sql: ReturnType<typeof postgres> | undefined;
};

export const sql =
    globalForPostgres.sql ??
    postgres(databaseUrl, {
        max: 10,
        idle_timeout: 20,
        connect_timeout: 10,
    });

if (process.env.NODE_ENV !== "production") {
    globalForPostgres.sql = sql;
}
