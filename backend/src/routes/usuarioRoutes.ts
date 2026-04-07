import {Router} from "express";

import{
    createUsuario, 
    getAllUsuarios,
    getUsuarioById,
    updateUsuario, 
    deleteUsuario
} from  "../controllers/usuarioController";

export const usuarioRoutes = Router();

usuarioRoutes.post("/createUsuario", createUsuario);
usuarioRoutes.get("/getAllUsuarios", getAllUsuarios);
usuarioRoutes.get("/getUsuarioById/:id", getUsuarioById);
usuarioRoutes.put("/updateUsuario/:id", updateUsuario);
usuarioRoutes.delete("/deleteUsuario/:id", deleteUsuario);