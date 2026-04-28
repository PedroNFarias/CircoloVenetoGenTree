import { Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../config/database";
import { RelationType } from "../types/models";

const relationSchema = z.object({
  personId: z.coerce.number().int().positive(),
  relatedPersonId: z.coerce.number().int().positive(),
  relationType: z.enum(["SPOUSE", "PARENT", "CHILD", "SIBLING"])
});

function getInverseRelationType(relationType: RelationType): RelationType {
  if (relationType === "PARENT") return "CHILD";
  if (relationType === "CHILD") return "PARENT";
  return relationType;
}

function parseRelationshipId(idParam: string | string[] | undefined): string | null {
  if (!idParam) {
    return null;
  }

  const rawId = Array.isArray(idParam) ? idParam[0] : idParam;
  return rawId?.trim() ? rawId : null;
}

export async function createRelationship(req: Request, res: Response): Promise<void> {
  const parseResult = relationSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { personId, relatedPersonId, relationType } = parseResult.data;

  if (personId === relatedPersonId) {
    res.status(400).json({ message: "Nao e permitido relacionar uma pessoa com ela mesma." });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const personCheck = await client.query(
      `SELECT "id" FROM "pessoas" WHERE "id" = ANY($1::int[])`,
      [[personId, relatedPersonId]]
    );

    if (personCheck.rowCount !== 2) {
      await client.query("ROLLBACK");
      res.status(404).json({ message: "Uma ou mais pessoas nao foram encontradas." });
      return;
    }

    const direct = await client.query(
      `
        INSERT INTO "Relationships"
        ("id", "personId", "relatedPersonId", "relationType")
        VALUES ($1, $2, $3, $4)
        ON CONFLICT ("personId", "relatedPersonId", "relationType") DO NOTHING
        RETURNING *
      `,
      [uuidv4(), personId, relatedPersonId, relationType]
    );

    const inverseRelationType = getInverseRelationType(relationType);

    await client.query(
      `
        INSERT INTO "Relationships"
        ("id", "personId", "relatedPersonId", "relationType")
        VALUES ($1, $2, $3, $4)
        ON CONFLICT ("personId", "relatedPersonId", "relationType") DO NOTHING
      `,
      [uuidv4(), relatedPersonId, personId, inverseRelationType]
    );

    await client.query("COMMIT");

    if (!direct.rowCount) {
      res.status(200).json({ message: "Relacao ja existia e foi mantida." });
      return;
    }

    res.status(201).json(direct.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getAllRelationships(_req: Request, res: Response): Promise<void> {
  const result = await pool.query(`SELECT * FROM "Relationships"`);
  res.status(200).json(result.rows);
}

export async function deleteRelationship(req: Request, res: Response): Promise<void> {
  const id = parseRelationshipId(req.params.id);

  if (!id) {
    res.status(400).json({ message: "ID da relacao invalido." });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `
        SELECT "id", "personId", "relatedPersonId", "relationType"
        FROM "Relationships"
        WHERE "id" = $1
      `,
      [id]
    );

    if (!existing.rowCount) {
      await client.query("ROLLBACK");
      res.status(404).json({ message: "Relacao nao encontrada." });
      return;
    }

    const relation = existing.rows[0] as {
      personId: number;
      relatedPersonId: number;
      relationType: RelationType;
    };

    const inverseRelationType = getInverseRelationType(relation.relationType);

    await client.query(`DELETE FROM "Relationships" WHERE "id" = $1`, [id]);

    await client.query(
      `
        DELETE FROM "Relationships"
        WHERE "personId" = $1
          AND "relatedPersonId" = $2
          AND "relationType" = $3
      `,
      [relation.relatedPersonId, relation.personId, inverseRelationType]
    );

    await client.query("COMMIT");
    res.status(204).send();
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
