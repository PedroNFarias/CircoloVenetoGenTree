import { Request, Response } from "express";
import { z } from "zod";
import { pool } from "../config/database";

const cidadeSchema = z.object({
    nome_cidade: z.string().min(1),
    nome_estado: z.string().min(1),
    nome_pais: z.string().min(1)
});

export async function createCidade(req: Request, res: Response): Promise<void>{
    const parseResult = cidadeSchema.safeParse(req.body);
    if(!parseResult.success){
        res.status(400).json({errors: parseResult.error.flatten()});
        return;
    }

    const {nome_cidade, nome_estado, nome_pais} = parseResult.data;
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

export async function getAllCidades(req: Request, res: Response): Promise<void>{
    const result = await pool.query(
      `SELECT * FROM cidades ORDER BY nome_cidade ASC`
    );

    res.status(200).json(result.rows);
}

export async function getCidadeById(req: Request, res: Response): Promise<void>{
    const { id } = req.params;

    const result = await pool.query(
        `SELECT * FROM cidades WHERE codigo_cidade = $1`, [id]
    );

    if(!result.rowCount){
        res.status(404).json({message: "Cidade não encontrada"});
        return;
    }
    res.status(200).json(result.rows[0]);
}

export async function updateCidade(req: Request, res: Response): Promise<void>{
    const { id } = req.params;
    const parseResult = cidadeSchema.partial().safeParse(req.body);

    if(!parseResult.success){
        res.status(400).json({errors: parseResult.error.flatten()});
        return;
    }
    
    const payload = parseResult.data;

    const result = await pool.query(
        `
      UPDATE "cidade"
      SET
        "nome_cidade" = COALESCE($2, "nome_cidade"),
        "nome_estado" = COALESCE($3, "nome_estado"),
        "nome_pais" = COALESCE($4, "nome_pais"),
      WHERE "id" = $1
      RETURNING *
    `,
    [
        id, 
        payload.nome_cidade ?? null,
        payload.nome_estado ?? null,
        payload.nome_pais ?? null
    ]
    );

    if(!result.rowCount){
        res.status(404).json({message: "Cidade não encontrada. "})
        return;
    }

    res.status(200).json(result.rows[0]);
}

export async function deleteCidade(req:Request, res: Response): Promise<void> {
    const { id } = req.params;

    const result = await pool.query(`DELETE FROM "cidades" WHERE "id" = $1`, [id]);

    if(!result.rowCount){
        res.status(404).json({message: "Cidade não encontrada"});
        return;
    }

    res.status(204).send();
}



