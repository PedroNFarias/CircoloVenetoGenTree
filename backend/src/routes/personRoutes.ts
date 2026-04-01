import { Router } from "express";
import {
  createPerson,
  deletePerson,
  getAllPeople,
  getPersonById,
  getPersonRelations,
  updatePerson
} from "../controllers/personController";

export const personRoutes = Router();

personRoutes.get("/", getAllPeople);
personRoutes.post("/", createPerson);
personRoutes.get("/:id", getPersonById);
personRoutes.put("/:id", updatePerson);
personRoutes.delete("/:id", deletePerson);
personRoutes.get("/:id/relations", getPersonRelations);
