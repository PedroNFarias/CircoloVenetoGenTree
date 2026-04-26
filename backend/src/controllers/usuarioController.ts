import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";

const usuarioSchema = z.object({
  nome: z.string().min(1),
  email: z.string().min(1),
  senha: z.string().min(1),
  cargo: z.string().min(1)
});

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(1)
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

export async function createUsuario(req: Request, res: Response): Promise<void> {
  const parseResult = usuarioSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { nome, email, senha, cargo } = parseResult.data;
  const result = await pool.query(
    `
      INSERT INTO usuarios (nome, email, senha, cargo)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
    [nome, email, senha, cargo]
  );

  res.status(201).json(result.rows[0]);
}

export async function getAllUsuarios(_req: Request, res: Response): Promise<void> {
  const result = await pool.query(`SELECT * FROM usuarios ORDER BY nome ASC`);
  res.status(200).json(result.rows);
}

export async function loginUsuario(req: Request, res: Response): Promise<void> {
  const parseResult = loginSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({ errors: parseResult.error.flatten() });
    return;
  }

  const { email, senha } = parseResult.data;
  const result = await pool.query(
    `SELECT "id", "nome", "email", "cargo" FROM "usuarios" WHERE "email" = $1 AND "senha" = $2 LIMIT 1`,
    [email, senha]
  );

  if (!result.rowCount) {
    res.status(401).json({ message: "Email ou senha invalidos." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function getUsuarioById(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`SELECT * FROM usuarios WHERE id = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Usuario nao encontrado." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function updateUsuario(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);
  const parseResult = usuarioSchema.partial().safeParse(req.body);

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
      UPDATE usuarios
      SET
        nome = COALESCE($2, nome),
        email = COALESCE($3, email),
        senha = COALESCE($4, senha),
        cargo = COALESCE($5, cargo)
      WHERE id = $1
      RETURNING *
    `,
    [parsedId, payload.nome ?? null, payload.email ?? null, payload.senha ?? null, payload.cargo ?? null]
  );

  if (!result.rowCount) {
    res.status(404).json({ message: "Usuario nao encontrado." });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function deleteUsuario(req: Request, res: Response): Promise<void> {
  const parsedId = parseRouteId(req.params.id);

  if (parsedId === null) {
    res.status(400).json({ message: "ID invalido. Deve ser um numero inteiro." });
    return;
  }

  const result = await pool.query(`DELETE FROM usuarios WHERE id = $1`, [parsedId]);

  if (!result.rowCount) {
    res.status(404).json({ message: "Usuario nao encontrado." });
    return;
  }

  res.status(204).send();
}
