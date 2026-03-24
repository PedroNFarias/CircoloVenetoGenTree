import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  port: Number(requireEnv("PORT", "3000")),
  dbHost: requireEnv("DB_HOST", "localhost"),
  dbPort: Number(requireEnv("DB_PORT", "5432")),
  dbName: requireEnv("DB_NAME", "ArvoreGenealogica"),
  dbUser: requireEnv("DB_USER", "ArvoreUser"),
  dbPassword: requireEnv("DB_PASSWORD", "arvoreSenhaForte")
};
