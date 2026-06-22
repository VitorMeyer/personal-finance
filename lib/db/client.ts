import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

const DOCKER_ONLY_HOSTS = new Set(["postgres", "postgres-test"]);

export const getDatabaseUrlError = (databaseUrl: string, nodeEnv = process.env.NODE_ENV) => {
  let hostname = "";

  try {
    hostname = new URL(databaseUrl).hostname;
  } catch {
    return "DATABASE_URL must be a valid PostgreSQL URL.";
  }

  if (nodeEnv !== "production" && DOCKER_ONLY_HOSTS.has(hostname)) {
    return `DATABASE_URL uses host "${hostname}", which only works inside Docker. For local npm run dev/test, use localhost with the exposed port, for example postgresql://postgres:postgres@localhost:5433/personal_finance_test.`;
  }

  return null;
};

const getDatabaseUrl = () => {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for PostgreSQL connections.");
  }

  const error = getDatabaseUrlError(databaseUrl);

  if (error) {
    throw new Error(error);
  }

  return databaseUrl;
};

const createPostgresClient = () =>
  postgres(getDatabaseUrl(), {
    prepare: false,
  });

type PostgresClient = ReturnType<typeof createPostgresClient>;

const createDatabase = (client: PostgresClient) => drizzle(client, { schema });

type Database = ReturnType<typeof createDatabase>;

let sql: PostgresClient | null = null;
let database: Database | null = null;

const getSql = () => {
  sql ??= createPostgresClient();
  return sql;
};

const getDatabase = () => {
  database ??= createDatabase(getSql());
  return database;
};

export const db = new Proxy({} as Database, {
  get(_target, property, receiver) {
    const value = Reflect.get(getDatabase(), property, receiver);
    return typeof value === "function" ? value.bind(getDatabase()) : value;
  },
});

export const closeDatabaseConnection = async () => {
  await sql?.end();
  sql = null;
  database = null;
};
