import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../env.ts";
import { authRelations } from "./auth-schema.ts";

export const db = drizzle(env.DATABASE_URL, { relations: authRelations });
