import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to connect to PostgreSQL.");
}

export const client = postgres(databaseUrl, {
  max: process.env.VERCEL === "1" ? 1 : 10,
});
export const db = drizzle(client, { schema });
