import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../env.ts";
import { authRelations } from "./auth-schema.ts";

/**
 * Na hostingu zapytania idą przez transaction pooler Supabase. Nie zna on przygotowanych zapytań, potrafi zawisnąć, gdy
 * dostanie kilka naraz, a każda instancja strony może zająć tylko jedno połączenie. Z lokalną bazą działa to tak samo.
 */
export const db = drizzle({
  connection: { url: env.DATABASE_URL, prepare: false, max: 1, max_pipeline: 1 },
  relations: authRelations,
});
