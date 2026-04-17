import {Router} from "express";

import{
    createUsuario, 
    getAllUsuarios,
    getUsuarioById,
    loginUsuario,
    updateUsuario, 
    deleteUsuario
} from  "../controllers/usuarioController";

export const usuarioRoutes = Router();

usuarioRoutes.post("/createUsuario", createUsuario);
usuarioRoutes.post("/login", loginUsuario);
usuarioRoutes.get("/getAllUsuarios", getAllUsuarios);
usuarioRoutes.get("/getUsuarioById/:id", getUsuarioById);
usuarioRoutes.put("/updateUsuario/:id", updateUsuario);
usuarioRoutes.delete("/deleteUsuario/:id", deleteUsuario);