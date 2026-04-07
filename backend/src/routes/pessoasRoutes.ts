import { Router } from "express";
import {
  createPerson,
  deletePerson,
  getAllPeople,
  getPersonById,
  getPersonRelations,
  updatePerson
} from "../controllers/pessoasController";

export const personRoutes = Router();

personRoutes.get("/getAllPeople", getAllPeople);
personRoutes.post("/createPerson", createPerson);
personRoutes.get("/getPersonById/:id", getPersonById);
personRoutes.put("/updatePerson/:id", updatePerson);
personRoutes.delete("/deletePerson/:id", deletePerson);
personRoutes.get("/getPersonRelations/:id", getPersonRelations);