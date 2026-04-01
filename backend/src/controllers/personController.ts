import { Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../config/database";
import { id } from "zod/v4/locales";

const personPayloadSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().optional().nullable(),
  gender: z.string().optional().nullable(),
  birthDate: z.string().optional().nullable(),
  deathDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable()
});

export async function createPerson(req: Request, res: Response): Promise<void> {
  const parseResult = personPayloadSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const payload = parseResult.data;
  const id = uuidv4();

  const result = await pool.query(
    `
      INSERT INTO "People"
      ("id", "firstName", "lastName", "gender", "birthDate", "deathDate", "notes")
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `,
    [
      id,
      payload.firstName,
      payload.lastName ?? null,
      payload.gender ?? null,
      payload.birthDate ?? null,
      payload.deathDate ?? null,
      payload.notes ?? null
    ]
  );

  res.status(201).json(result.rows[0]);
}

export async function getPersonById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const result = await pool.query('SELECT * FROM "People" WHERE "id" = $1', [id]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Pessoa não encontrada." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function updatePerson(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const parseResult = personPayloadSchema.partial().safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const payload = parseResult.data;

  const result = await pool.query(
    `
      UPDATE "People"
      SET
        "firstName" = COALESCE($2, "firstName"),
        "lastName" = COALESCE($3, "lastName"),
        "gender" = COALESCE($4, "gender"),
        "birthDate" = COALESCE($5, "birthDate"),
        "deathDate" = COALESCE($6, "deathDate"),
        "notes" = COALESCE($7, "notes"),
        "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `,
    [
      id,
      payload.firstName ?? null,
      payload.lastName ?? null,
      payload.gender ?? null,
      payload.birthDate ?? null,
      payload.deathDate ?? null,
      payload.notes ?? null
    ]
  );

  if (!result.rowCount) {
    res.status(404).json({ message: "Pessoa não encontrada." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function deletePerson(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const result = await pool.query(`DELETE FROM "People" WHERE "id" = $1`, [id]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Pessoa não encontrada." });
    return;
  }

  res.status(204).send();
}

export async function getAllPeople(req: Request, res: Response): Promise<void> {
  const result = await pool.query(`SELECT * FROM "People" ORDER BY "firstName" ASC`);

  res.status(200).json(result.rows);
}

export async function getPersonRelations(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const personResult = await pool.query(`SELECT 1 FROM "People" WHERE "id" = $1`, [id]);

  if (!personResult.rowCount) {
    res.status(404).json({ message: "Pessoa não encontrada." });
    return;
  }

  const relations = await pool.query(
    `
      SELECT
        r."id",
        r."relationType",
        p."id" AS "relatedPersonId",
        p."firstName",
        p."lastName",
        p."gender",
        p."birthDate",
        p."deathDate"
      FROM "Relationships" r
      INNER JOIN "People" p
        ON p."id" = r."relatedPersonId"
      WHERE r."personId" = $1
      ORDER BY p."firstName" ASC
    `,
    [id]
  );

  res.status(200).json(relations.rows);
}
