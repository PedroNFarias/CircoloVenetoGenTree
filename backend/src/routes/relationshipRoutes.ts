import { Router } from "express";
import {
  createRelationship,
  deleteRelationship
} from "../controllers/relationshipController";

export const relationshipRoutes = Router();

relationshipRoutes.post("/", createRelationship);
relationshipRoutes.delete("/:id", deleteRelationship);
