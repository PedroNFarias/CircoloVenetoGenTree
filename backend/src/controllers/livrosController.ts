import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";

const livrosSchema = z.object({
  usuario_id: z.coerce.number().optional().nullable(),
  titulo: z.string().min(1),
  ano: z.coerce.number(),
  status_digitalizacao: z.string().min(1)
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

export async function createLivros(req: Request, res: Response): Promise<void> {
  const parseResult = livrosSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { usuario_id, titulo, ano, status_digitalizacao } = parseResult.data;
  const result = await pool.query(
    `
      INSERT INTO livros (usuario_id, titulo, ano, status_digitalizacao)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
    [usuario_id ?? null, titulo, ano, status_digitalizacao]
  );

  res.status(201).json(result.rows[0]);
}

export async function getAllLivros(_req: Request, res: Response): Promise<void> {
  const result = await pool.query(`SELECT * FROM livros ORDER BY titulo ASC`);
  res.status(200).json(result.rows);
}

export async function getLivroById(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`SELECT * FROM livros WHERE id = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Livro nao encontrado." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function updateLivro(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);
  const parseResult = livrosSchema.partial().safeParse(req.body);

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
      UPDATE livros
      SET
        usuario_id = COALESCE($2, usuario_id),
        titulo = COALESCE($3, titulo),
        ano = COALESCE($4, ano),
        status_digitalizacao = COALESCE($5, status_digitalizacao)
      WHERE id = $1
      RETURNING *
    `,
    [
      parsedId,
      payload.usuario_id ?? null,
      payload.titulo ?? null,
      payload.ano ?? null,
      payload.status_digitalizacao ?? null
    ]
  );

  if (!result.rowCount) {
    res.status(404).json({ message: "Livro nao encontrado." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function deleteLivro(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`DELETE FROM livros WHERE id = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Livro nao encontrado." });
    return;
  }

  res.status(204).send();
}
