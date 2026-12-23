import { drizzle } from "drizzle-orm/postgres-js";
import { authRelations } from "./auth-schema.ts";

export const db = drizzle(process.env.DATABASE_URL!, { relations: authRelations });
