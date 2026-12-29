import * as dotenv from "dotenv";
import { Client } from "pg";
import { getPgConfig } from "../src/database/connection";
import { log, yellow } from "./logger";

dotenv.config();

export const getClient = () => {
  const config = getPgConfig();
  // Never log the config itself: it contains the database password.
  log(
    `Database: ${yellow(
      config.connectionString
        ? "DATABASE_URL"
        : `${config.host}:${config.port}`,
    )}, SSL ${config.ssl ? "on" : "off"}`,
  );
  return new Client(config);
};
