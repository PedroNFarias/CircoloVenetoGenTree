import { Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../config/database";
import { RelationType } from "../types/models";

const relationSchema = z.object({
  personId: z.string().uuid(),
  relatedPersonId: z.string().uuid(),
  relationType: z.enum(["SPOUSE", "PARENT", "CHILD", "SIBLING"])
});

function getInverseRelationType(relationType: RelationType): RelationType {
  if (relationType === "PARENT") return "CHILD";
  if (relationType === "CHILD") return "PARENT";
  return relationType;
}

export async function createRelationship(req: Request, res: Response): Promise<void> {
  const parseResult = relationSchema.safeParse(req.body); 

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { personId, relatedPersonId, relationType } = parseResult.data;

  if (personId === relatedPersonId) {
    res.status(400).json({ message: "Não é permitido relacionar uma pessoa com ela mesma." });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const personCheck = await client.query(
      `SELECT "id" FROM "People" WHERE "id" = ANY($1::uuid[])`,
      [[personId, relatedPersonId]]
    );

    if (personCheck.rowCount !== 2) {
      await client.query("ROLLBACK");
      res.status(404).json({ message: "Uma ou mais pessoas não foram encontradas." });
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
      res.status(200).json({ message: "Relação já existia e foi mantida." });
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

export async function deleteRelationship(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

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
      res.status(404).json({ message: "Relação não encontrada." });
      return;
    }

    const relation = existing.rows[0] as {
      personId: string;
      relatedPersonId: string;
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
