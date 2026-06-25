const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { Client } = require('pg');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

async function main() {
  const schemaPath = path.resolve(__dirname, '..', 'sql', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'postgres',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '30abril01'
  });

  await client.connect();

  try {
    await client.query(sql);
    console.log(`Schema aplicado com sucesso a partir de ${schemaPath}`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Falha ao aplicar o schema:', error);
  process.exit(1);
});
