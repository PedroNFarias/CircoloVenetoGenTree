import {Router} from "express";

import{
    createUsuario, 
    getAllUsuarios,
    getUsuarioById,
    updateUsuario, 
    deleteUsuario
} from  "../controllers/usuarioController";

export const usuarioRoutes = Router();

usuarioRoutes.post("/", createUsuario);
usuarioRoutes.get("/", getAllUsuarios);
usuarioRoutes.get("/:id", getUsuarioById);
usuarioRoutes.put("/:id", updateUsuario);
usuarioRoutes.delete("/:id", deleteUsuario);