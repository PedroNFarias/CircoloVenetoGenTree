import { Router } from "express";
import {
  bulkImportPeople,
  createPerson,
  deletePerson,
  getAllPeople,
  getPersonById,
  getPersonRelations,
  searchPeople,
  updatePerson
} from "../controllers/pessoasController";

export const personRoutes = Router();

personRoutes.get("/getAllPeople", getAllPeople);
personRoutes.get("/searchPeople", searchPeople);
personRoutes.post("/createPerson", createPerson);
personRoutes.post("/bulkImport", bulkImportPeople);
personRoutes.get("/getPersonById/:id", getPersonById);
personRoutes.put("/updatePerson/:id", updatePerson);
personRoutes.delete("/deletePerson/:id", deletePerson);
personRoutes.get("/getPersonRelations/:id", getPersonRelations);
