import { Router } from "express";
import {
  createRelationship,
  deleteRelationship
} from "../controllers/relationshipController";

export const relationshipRoutes = Router();

relationshipRoutes.post("/createRelationship", createRelationship);
relationshipRoutes.delete("/deleteRelationship/:id", deleteRelationship);
