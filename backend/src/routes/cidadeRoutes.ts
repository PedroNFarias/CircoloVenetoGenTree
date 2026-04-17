import { Router } from "express";
import {
    createCidade,
    getAllCidades,
    getCidadeById,
    updateCidade,
    deleteCidade
} from "../controllers/cidadeController";

export const cidadeRoutes = Router();

cidadeRoutes.post("/createCidade", createCidade);
cidadeRoutes.get("/getAllCidades", getAllCidades);
cidadeRoutes.get("/getCidadeById/:id", getCidadeById);
cidadeRoutes.put("/updateCidade/:id", updateCidade);
cidadeRoutes.delete("/deleteCidade/:id", deleteCidade);



