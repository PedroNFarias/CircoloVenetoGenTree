import { Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../config/database";
import { RelationType } from "../types/models";

const personPayloadSchema = z.object({
  nome: z.string().min(1),
  sobrenome: z.string().optional().nullable(),
  sexo: z.string().optional().nullable(),
  data_nascimento: z.string().optional().nullable(),
  data_obito: z.string().optional().nullable(),
  observacoes: z.string().optional().nullable()
});

const peopleSearchQuerySchema = z.object({
  q: z.string().trim().min(2),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

const bulkImportPersonSchema = personPayloadSchema.extend({
  importId: z.union([z.string().min(1), z.number().int()]).optional(),
  id: z.number().int().positive().optional()
});

const bulkImportRelationshipSchema = z.object({
  personImportId: z.union([z.string().min(1), z.number().int()]).optional(),
  relatedPersonImportId: z.union([z.string().min(1), z.number().int()]).optional(),
  personId: z.number().int().positive().optional(),
  relatedPersonId: z.number().int().positive().optional(),
  relationType: z.enum(["SPOUSE", "PARENT", "CHILD", "SIBLING"])
});

const bulkImportSchema = z.object({
  people: z.array(bulkImportPersonSchema).min(1),
  relationships: z.array(bulkImportRelationshipSchema).optional().default([])
});

type PersonSearchRow = {
  id: number;
  nome: string;
  sobrenome: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  data_obito: string | null;
  observacoes: string | null;
  trigram_score: number;
};

type BulkImportRelationship = z.infer<typeof bulkImportRelationshipSchema>;

function getInverseRelationType(relationType: RelationType): RelationType {
  if (relationType === "PARENT") return "CHILD";
  if (relationType === "CHILD") return "PARENT";
  return relationType;
}

function getImportKey(value: string | number): string {
  return String(value);
}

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

export async function bulkImportPeople(req: Request, res: Response): Promise<void> {
  const parseResult = bulkImportSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { people, relationships } = parseResult.data;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const idMap = new Map<string, number>();
    const createdPeople = [];

    for (let index = 0; index < people.length; index += 1) {
      const person = people[index];
      if (!person) {
        continue;
      }

      const importKey = person.importId !== undefined
        ? getImportKey(person.importId)
        : person.id !== undefined
          ? getImportKey(person.id)
          : `index:${index}`;

      if (idMap.has(importKey)) {
        await client.query("ROLLBACK");
        res.status(400).json({ message: `Identificador de importacao duplicado: ${importKey}` });
        return;
      }

      const result = await client.query(
        `
          INSERT INTO "pessoas"
          ("nome", "sobrenome", "sexo", "data_nascimento", "data_obito", "observacoes")
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING *
        `,
        [
          person.nome,
          person.sobrenome ?? null,
          person.sexo ?? null,
          person.data_nascimento ?? null,
          person.data_obito ?? null,
          person.observacoes ?? null
        ]
      );

      const createdPerson = result.rows[0];
      idMap.set(importKey, createdPerson.id);
      createdPeople.push(createdPerson);
    }

    const resolvePersonId = (relationship: BulkImportRelationship, side: "person" | "relatedPerson"): number | null => {
      const importId = side === "person" ? relationship.personImportId : relationship.relatedPersonImportId;
      const id = side === "person" ? relationship.personId : relationship.relatedPersonId;

      if (importId !== undefined) {
        return idMap.get(getImportKey(importId)) ?? null;
      }

      if (id !== undefined) {
        return idMap.get(getImportKey(id)) ?? id;
      }

      return null;
    };

    let createdRelationships = 0;
    let skippedExistingRelationships = 0;

    for (const relationship of relationships) {
      const personId = resolvePersonId(relationship, "person");
      const relatedPersonId = resolvePersonId(relationship, "relatedPerson");

      if (personId === null || relatedPersonId === null) {
        await client.query("ROLLBACK");
        res.status(400).json({ message: "Relacionamento referencia uma pessoa inexistente no JSON importado." });
        return;
      }

      if (personId === relatedPersonId) {
        await client.query("ROLLBACK");
        res.status(400).json({ message: "Nao e permitido relacionar uma pessoa com ela mesma." });
        return;
      }

      const personCheck = await client.query(
        `SELECT "id" FROM "pessoas" WHERE "id" = ANY($1::int[])`,
        [[personId, relatedPersonId]]
      );

      if (personCheck.rowCount !== 2) {
        await client.query("ROLLBACK");
        res.status(400).json({ message: "Relacionamento referencia uma pessoa que nao existe no banco." });
        return;
      }

      const direct = await client.query(
        `
          INSERT INTO "Relationships"
          ("id", "personId", "relatedPersonId", "relationType")
          VALUES ($1, $2, $3, $4)
          ON CONFLICT ("personId", "relatedPersonId", "relationType") DO NOTHING
          RETURNING "id"
        `,
        [uuidv4(), personId, relatedPersonId, relationship.relationType]
      );

      const inverseRelationType = getInverseRelationType(relationship.relationType);
      const inverse = await client.query(
        `
          INSERT INTO "Relationships"
          ("id", "personId", "relatedPersonId", "relationType")
          VALUES ($1, $2, $3, $4)
          ON CONFLICT ("personId", "relatedPersonId", "relationType") DO NOTHING
          RETURNING "id"
        `,
        [uuidv4(), relatedPersonId, personId, inverseRelationType]
      );

      createdRelationships += (direct.rowCount ?? 0) + (inverse.rowCount ?? 0);
      if (!direct.rowCount) {
        skippedExistingRelationships += 1;
      }
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Importacao concluida.",
      createdPeople: createdPeople.length,
      createdRelationships,
      skippedExistingRelationships,
      idMap: Object.fromEntries(idMap),
      people: createdPeople
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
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

export async function searchPeople(req: Request, res: Response): Promise<void> {
  const parseResult = peopleSearchQuerySchema.safeParse(req.query);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { q, limit = 100 } = parseResult.data;
  const normalizedQuery = normalizeForLookup(q);

  const result = await pool.query<PersonSearchRow>(
    `
      WITH candidates AS (
        SELECT
          *,
          similarity(
            lower(coalesce("nome", '') || ' ' || coalesce("sobrenome", '')),
            lower($1)
          ) AS trigram_score
        FROM "pessoas"
        WHERE
          lower(coalesce("nome", '') || ' ' || coalesce("sobrenome", '')) % lower($1)
          OR lower(coalesce("nome", '') || ' ' || coalesce("sobrenome", '')) LIKE '%' || lower($1) || '%'
        ORDER BY trigram_score DESC, "nome" ASC
        LIMIT 100
      )
      SELECT * FROM candidates
    `,
    [q]
  );

  const matches = result.rows
    .map((person) => {
      const normalizedName = normalizeForLookup(composeFullName(person.nome, person.sobrenome));
      const score = calculateMatchScore(normalizedQuery, normalizedName);

      return {
        ...person,
        score,
        trigramScore: Number(person.trigram_score)
      };
    })
    .sort((a, b) => a.score - b.score || b.trigramScore - a.trigramScore || a.nome.localeCompare(b.nome))
    .slice(0, limit);

  res.status(200).json(matches);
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

function composeFullName(nome: string, sobrenome: string | null): string {
  return [nome.trim(), sobrenome?.trim() ?? ""].filter((item) => item.length > 0).join(" ");
}

function normalizeForLookup(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ph/g, "f")
    .replace(/y/g, "i")
    .replace(/z/g, "s")
    .replace(/([bcdfghjklmnpqrstvwxy])\1+/g, "$1")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function calculateMatchScore(query: string, candidate: string): number {
  if (candidate === query) {
    return 0;
  }

  if (candidate.startsWith(query)) {
    return 1;
  }

  if (candidate.includes(query)) {
    return 2;
  }

  const candidateTokens = candidate.split(" ");
  const queryTokens = query.split(" ");

  const tokenScore = queryTokens.reduce((score, token) => {
    const bestTokenDistance = candidateTokens.reduce((bestDistance, candidateToken) => {
      if (candidateToken.startsWith(token) || token.startsWith(candidateToken)) {
        return Math.min(bestDistance, 1);
      }

      return Math.min(bestDistance, getLevenshteinDistance(token, candidateToken));
    }, Number.POSITIVE_INFINITY);

    return score + bestTokenDistance;
  }, 0);

  const fullScore = getLevenshteinDistance(query, candidate);
  return Math.min(fullScore, tokenScore);
}

function getLevenshteinDistance(left: string, right: string): number {
  let previousRow = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let i = 1; i <= left.length; i += 1) {
    const currentRow = new Array<number>(right.length + 1);
    currentRow[0] = i;

    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      currentRow[j] = Math.min(
        (previousRow[j] ?? 0) + 1,
        (currentRow[j - 1] ?? 0) + 1,
        (previousRow[j - 1] ?? 0) + cost
      );
    }

    previousRow = currentRow;
  }

  return previousRow[right.length] ?? 0;
}
