import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";

const cidadeSchema = z.object({
  nome_cidade: z.string().min(1),
  nome_estado: z.string().min(1),
  nome_pais: z.string().min(1)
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

export async function createCidade(req: Request, res: Response): Promise<void> {
  const parseResult = cidadeSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { nome_cidade, nome_estado, nome_pais } = parseResult.data;
  const result = await pool.query(
    `
      INSERT INTO cidades (nome_cidade, nome_estado, nome_pais)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [nome_cidade, nome_estado, nome_pais]
  );

  res.status(201).json(result.rows[0]);
}

export async function getAllCidades(_req: Request, res: Response): Promise<void> {
  const result = await pool.query(`SELECT * FROM cidades ORDER BY nome_cidade ASC`);
  res.status(200).json(result.rows);
}

export async function getCidadeById(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`SELECT * FROM cidades WHERE id = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Cidade nao encontrada." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function updateCidade(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);
  const parseResult = cidadeSchema.partial().safeParse(req.body);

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
      UPDATE cidades
      SET
        nome_cidade = COALESCE($2, nome_cidade),
        nome_estado = COALESCE($3, nome_estado),
        nome_pais = COALESCE($4, nome_pais)
      WHERE id = $1
      RETURNING *
    `,
    [parsedId, payload.nome_cidade ?? null, payload.nome_estado ?? null, payload.nome_pais ?? null]
  );

  if (!result.rowCount) {
    res.status(404).json({ message: "Cidade nao encontrada." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function deleteCidade(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`DELETE FROM cidades WHERE id = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Cidade nao encontrada." });
    return;
  }

  res.status(204).send();
}
