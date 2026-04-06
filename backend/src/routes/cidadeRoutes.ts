import { Router } from "express";
import {
    createCidade,
    getAllCidades,
    getCidadeById,
    updateCidade,
    deleteCidade
} from "../controllers/cidadeController";

export const cidadeRoutes = Router();

cidadeRoutes.post("/", createCidade);
cidadeRoutes.get("/", getAllCidades);
cidadeRoutes.get("/:id", getCidadeById);
cidadeRoutes.put("/:id", updateCidade);
cidadeRoutes.delete("/:id", deleteCidade);



