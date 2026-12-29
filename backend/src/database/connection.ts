import { ClientConfig } from "pg";

type EnvGetter = (key: string) => string | number | boolean | null | undefined;

const isTrue = (value: unknown) => String(value).toLowerCase() === "true";

/**
 * One place that decides how to reach Postgres, shared by the migration
 * script, TypeORM and the raw query pool so they can never disagree.
 *
 * - DATABASE_URL (Render, Heroku) wins when it is set.
 * - Otherwise DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME are used.
 * - SSL: DB_SSL=true/false decides when set. Otherwise SSL is on for DATABASE_URL
 *   (Heroku Postgres requires it) and for the legacy IS_HEROKU / DB_CLIENT=heroku,
 *   and left to pg's own PGSSLMODE handling for DB_* connections.
 */
export function getPgConfig(
  get: EnvGetter = (key) => process.env[key],
): ClientConfig {
  const url = get("DATABASE_URL");
  const dbSsl = get("DB_SSL");
  const sslOn =
    dbSsl !== undefined && dbSsl !== null && dbSsl !== ""
      ? isTrue(dbSsl)
      : Boolean(url) ||
        isTrue(get("IS_HEROKU")) ||
        get("DB_CLIENT") === "heroku";
  const ssl = sslOn ? { rejectUnauthorized: false } : undefined;

  if (url) {
    return { connectionString: String(url), ssl };
  }

  return {
    host: String(get("DB_HOST") ?? "sw-db"),
    port: parseInt(String(get("DB_PORT") ?? "5432"), 10),
    user: String(get("DB_USER") ?? "postgres"),
    password: String(get("DB_PASSWORD") ?? "postgres"),
    database: String(get("DB_NAME") ?? "sw-db"),
    ssl,
  };
}
