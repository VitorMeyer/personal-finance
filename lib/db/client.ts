import { drizzle } from "drizzle-orm/postgres-js";
import { AsyncLocalStorage } from "node:async_hooks";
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
type TransactionClient = Parameters<Parameters<Database["transaction"]>[0]>[0];

let sql: PostgresClient | null = null;
let database: Database | null = null;
const transactionStorage = new AsyncLocalStorage<TransactionClient>();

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
    const activeDb = transactionStorage.getStore() ?? getDatabase();
    const value = Reflect.get(activeDb, property, receiver);
    return typeof value === "function" ? value.bind(activeDb) : value;
  },
});

export const withDatabaseTransaction = async <T>(callback: () => Promise<T>): Promise<T> => {
  if (transactionStorage.getStore()) return callback();

  return getDatabase().transaction((transaction) => transactionStorage.run(transaction, callback));
};

export const closeDatabaseConnection = async () => {
  await sql?.end();
  sql = null;
  database = null;
};
