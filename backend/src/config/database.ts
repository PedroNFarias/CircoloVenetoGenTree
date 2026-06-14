import { Pool } from "pg";
import { env } from "./env";

export const pool = new Pool({
  host: env.dbHost,
  port: env.dbPort,
  database: env.dbName,
  user: env.dbUser,
  password: env.dbPassword
});

export async function initializeDatabase(): Promise<void> {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "Relationships" (
      "id" uuid PRIMARY KEY,
      "personId" integer NOT NULL REFERENCES "pessoas"("id") ON DELETE CASCADE,
      "relatedPersonId" integer NOT NULL REFERENCES "pessoas"("id") ON DELETE CASCADE,
      "relationType" text NOT NULL CHECK ("relationType" IN ('SPOUSE', 'PARENT', 'CHILD', 'SIBLING')),
      CONSTRAINT "relationships_unique_relation" UNIQUE ("personId", "relatedPersonId", "relationType")
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS pessoas_nome_completo_trgm_idx
    ON "pessoas"
    USING gin (lower(coalesce("nome", '') || ' ' || coalesce("sobrenome", '')) gin_trgm_ops)
  `);
}
