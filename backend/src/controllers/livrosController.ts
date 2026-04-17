import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";

const livrosSchema = z.object({
    codigo_usuario: z.coerce.number(),
    titulo: z.string().min(1),
    ano: z.coerce.number(),
    status_digitalizacao: z.string().min(1)
});

// CREATE
export async function createLivros(req: Request, res: Response): Promise<void> {
    const parseResult = livrosSchema.safeParse(req.body);

    if (!parseResult.success) {
        res.status(400).json({ errors: parseResult.error.flatten() });
        return;
    }

    const { codigo_usuario, titulo, ano, status_digitalizacao } = parseResult.data;

    const result = await pool.query(
        `
        INSERT INTO livros (codigo_usuario, titulo, ano, status_digitalizacao)
        VALUES ($1, $2, $3, $4)
        RETURNING *
        `,
        [codigo_usuario, titulo, ano, status_digitalizacao]
    );

    res.status(201).json(result.rows[0]);
}

// GET ALL
export async function getAllLivros(req: Request, res: Response): Promise<void> {
    const result = await pool.query(
        `SELECT * FROM livros ORDER BY titulo ASC`
    );

    res.status(200).json(result.rows);
}

// GET BY ID
export async function getLivroById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    const result = await pool.query(
        `SELECT * FROM livros WHERE codigo_livro = $1`,
        [id]
    );

    if (!result.rowCount) {
        res.status(404).json({ message: "Livro não encontrado" });
        return;
    }

    res.status(200).json(result.rows[0]);
}

// UPDATE
export async function updateLivro(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    const parseResult = livrosSchema.partial().safeParse(req.body);

    if (!parseResult.success) {
        res.status(400).json({ errors: parseResult.error.flatten() });
        return;
    }

    const payload = parseResult.data;

    const result = await pool.query(
        `
        UPDATE livros
        SET
            codigo_usuario = COALESCE($2, codigo_usuario),
            titulo = COALESCE($3, titulo),
            ano = COALESCE($4, ano),
            status_digitalizacao = COALESCE($5, status_digitalizacao)
        WHERE codigo_livro = $1
        RETURNING *
        `,
        [
            id,
            payload.codigo_usuario ?? null,
            payload.titulo ?? null,
            payload.ano ?? null,
            payload.status_digitalizacao ?? null
        ]
    );

    if (!result.rowCount) {
        res.status(404).json({ message: "Livro não encontrado" });
        return;
    }

    res.status(200).json(result.rows[0]);
}

// DELETE
export async function deleteLivro(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    const result = await pool.query(
        `DELETE FROM livros WHERE codigo_livro = $1`,
        [id]
    );

    if (!result.rowCount) {
        res.status(404).json({ message: "Livro não encontrado" });
        return;
    }

    res.status(204).send();
}