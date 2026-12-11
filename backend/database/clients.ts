import * as dotenv from "dotenv";
import { Client, ClientConfig } from "pg";
import { log, yellow } from "./logger";

dotenv.config();

const clientSettings: Record<string, ClientConfig> = {
  default: {
    host: process.env.DB_HOST ?? "sw-db",
    port: parseInt(process.env.DB_PORT ?? "5432"),
    user: process.env.DB_USER ?? "postgres",
    password: process.env.DB_PASSWORD ?? "postgres",
    database: process.env.DB_NAME ?? "sw-db",
  },
  heroku: {
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  },
};

// Connection settings are never logged, because they hold the database password.
const createClient = (name: keyof typeof clientSettings) => {
  log(`Database client selected: ${yellow(name)}`);
  return new Client(clientSettings[name]);
};

export const getClient = () => {
  const clientName = process.env.DB_CLIENT;
  if (clientName && clientName in clientSettings) {
    return createClient(clientName);
  }

  // On Heroku, DATABASE_URL is set for us, so use it even if DB_CLIENT is not.
  if (process.env.DATABASE_URL) {
    return createClient("heroku");
  }

  log("Database client selected: default with SSL");
  return new Client({
    ...clientSettings.default,
    ssl: {
      rejectUnauthorized: false,
    },
  });
};
