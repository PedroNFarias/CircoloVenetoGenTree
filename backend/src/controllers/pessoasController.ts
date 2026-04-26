import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";

const personPayloadSchema = z.object({
  nome: z.string().min(1),
  sobrenome: z.string().optional().nullable(),
  sexo: z.string().optional().nullable(),
  data_nascimento: z.string().optional().nullable(),
  data_obito: z.string().optional().nullable(),
  observacoes: z.string().optional().nullable()
});

function parseRouteId(idParam: string | string[] | undefined): number | null {
  if (!idParam) {
    return null;
  }

  const rawId = Array.isArray(idParam) ? idParam[0] : idParam;
  if (!rawId) {
    return null;
  }

  const parsedId = Number.parseInt(rawId, 10);
  return Number.isNaN(parsedId) ? null : parsedId;
}

export async function createPerson(req: Request, res: Response): Promise<void> {
  const parseResult = personPayloadSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const payload = parseResult.data;

  const result = await pool.query(
    `
      INSERT INTO "pessoas"
      ("nome", "sobrenome", "sexo", "data_nascimento", "data_obito", "observacoes")
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `,
    [
      payload.nome,
      payload.sobrenome ?? null,
      payload.sexo ?? null,
      payload.data_nascimento ?? null,
      payload.data_obito ?? null,
      payload.observacoes ?? null
    ]
  );

  res.status(201).json(result.rows[0]);
}

export async function getPersonById(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query('SELECT * FROM "pessoas" WHERE "id" = $1', [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Pessoa nao encontrada." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function updatePerson(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);
  const parseResult = personPayloadSchema.partial().safeParse(req.body);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const payload = parseResult.data;

  const result = await pool.query(
    `
      UPDATE "pessoas"
      SET
        "nome" = COALESCE($2, "nome"),
        "sobrenome" = COALESCE($3, "sobrenome"),
        "sexo" = COALESCE($4, "sexo"),
        "data_nascimento" = COALESCE($5, "data_nascimento"),
        "data_obito" = COALESCE($6, "data_obito"),
        "observacoes" = COALESCE($7, "observacoes"),
        "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `,
    [
      parsedId,
      payload.nome ?? null,
      payload.sobrenome ?? null,
      payload.sexo ?? null,
      payload.data_nascimento ?? null,
      payload.data_obito ?? null,
      payload.observacoes ?? null
    ]
  );

  if (!result.rowCount) {
    res.status(404).json({ message: "Pessoa nao encontrada." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function deletePerson(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`DELETE FROM "pessoas" WHERE "id" = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Pessoa nao encontrada." });
    return;
  }

  res.status(204).send();
}

export async function getAllPeople(_req: Request, res: Response): Promise<void> {
  const result = await pool.query(`SELECT * FROM "pessoas" ORDER BY "nome" ASC`);

  res.status(200).json(result.rows);
}

export async function getPersonRelations(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const personResult = await pool.query(`SELECT 1 FROM "pessoas" WHERE "id" = $1`, [parsedId]);

  if (!personResult.rowCount) {
    res.status(404).json({ message: "Pessoa nao encontrada." });
    return;
  }

  try {
    const relations = await pool.query(
      `
        SELECT
          r."id",
          r."relationType",
          p."id" AS "relatedPersonId",
          p."nome",
          p."sobrenome",
          p."sexo",
          p."data_nascimento",
          p."data_obito"
        FROM "Relationships" r
        INNER JOIN "pessoas" p
          ON p."id" = r."relatedPersonId"
        WHERE r."personId" = $1
        ORDER BY p."nome" ASC
      `,
      [parsedId]
    );

    res.status(200).json(relations.rows);
  } catch (error) {
    if (error instanceof Error && error.message.includes('relation "Relationships" does not exist')) {
      res.status(200).json([]);
      return;
    }

    throw error;
  }
}
