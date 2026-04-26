import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { initializeDatabase } from "./config/database";
import { personRoutes } from "./routes/pessoasRoutes";
import { relationshipRoutes } from "./routes/relationshipRoutes";
import { livrosRoutes } from "./routes/livrosRoutes";
import { cidadeRoutes } from "./routes/cidadeRoutes";
import { usuarioRoutes } from "./routes/usuarioRoutes";

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/people", personRoutes);
app.use("/api/relationships", relationshipRoutes);
app.use("/api/books", livrosRoutes);
app.use("/api/cities", cidadeRoutes);
app.use("/api/users", usuarioRoutes);


app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  // Log simples para depuração local durante desenvolvimento.
  console.error(error);
  res.status(500).json({ message: "Erro interno no servidor. Error: " + (error instanceof Error ? error.message : String(error)) + "Stack Trace: " + (error instanceof Error ? error.stack : "No stack trace available") });
});

void initializeDatabase()
  .then(() => {
    app.listen(env.port, () => {
      console.log(`API rodando em http://localhost:${env.port}`);
    });
  })
  .catch((error) => {
    console.error("Falha ao inicializar o banco de dados:", error);
    process.exit(1);
  });
