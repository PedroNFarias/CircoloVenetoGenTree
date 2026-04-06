import { Router } from "express";
import {
    createLivros, 
    getAllLivros, 
    getLivroById,
    updateLivro,
    deleteLivro
} from "../controllers/livrosController";

const router = Router();

router.post("/", createLivros);
router.get("/", getAllLivros);
router.get("/:id", getLivroById);
router.put("/:id", updateLivro);
router.delete("/:id", deleteLivro);
