import { ClientConfig } from "pg";

type EnvGetter = (key: string) => string | number | boolean | null | undefined;

const isTrue = (value: unknown) => String(value).toLowerCase() === "true";

/**
 * One place that decides how to reach Postgres, shared by the migration
 * script, TypeORM and the raw query pool so they can never disagree.
 *
 * - DATABASE_URL (Render, Heroku) wins when it is set.
 * - Otherwise DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME are used.
 * - SSL is on only when DB_SSL=true (or the legacy IS_HEROKU / DB_CLIENT=heroku).
 */
export function getPgConfig(
  get: EnvGetter = (key) => process.env[key],
): ClientConfig {
  const sslOn =
    isTrue(get("DB_SSL")) ||
    isTrue(get("IS_HEROKU")) ||
    get("DB_CLIENT") === "heroku";
  const ssl = sslOn ? { rejectUnauthorized: false } : undefined;

  const url = get("DATABASE_URL");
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
