import { Router } from "express";
import {
    createLivros, 
    getAllLivros, 
    getLivroById,
    updateLivro,
    deleteLivro
} from "../controllers/livrosController";

export const livrosRoutes = Router();

livrosRoutes.post("/createLivros", createLivros);
livrosRoutes.get("/getAllLivros", getAllLivros);
livrosRoutes.get("/getLivroById/:id", getLivroById);
livrosRoutes.put("/updateLivro/:id", updateLivro);
livrosRoutes.delete("/deleteLivro/:id", deleteLivro);
