// db/client.ts
import { drizzle } from "drizzle-orm/neon-http";

export function createClient(databaseUrl: string) {
  if (!databaseUrl) {
    throw new Error("Database URL must be provided");
  }
  return drizzle(databaseUrl);
}
