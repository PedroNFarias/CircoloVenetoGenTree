import { Router } from "express";
import {
    createLivros, 
    getAllLivros, 
    getLivroById,
    updateLivro,
    deleteLivro
} from "../controllers/livrosController";

export const livrosRoutes = Router();

livrosRoutes.post("/", createLivros);
livrosRoutes.get("/", getAllLivros);
livrosRoutes.get("/:id", getLivroById);
livrosRoutes.put("/:id", updateLivro);
livrosRoutes.delete("/:id", deleteLivro);
