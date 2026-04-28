import { Router } from "express";
import {
  createRelationship,
  deleteRelationship,
  getAllRelationships
} from "../controllers/relationshipController";

export const relationshipRoutes = Router();

relationshipRoutes.get("/getAllRelationships", getAllRelationships);
relationshipRoutes.post("/createRelationship", createRelationship);
relationshipRoutes.delete("/deleteRelationship/:id", deleteRelationship);
