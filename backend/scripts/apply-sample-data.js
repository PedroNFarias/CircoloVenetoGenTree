const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { Client } = require('pg');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

async function main() {
  const samplePath = path.resolve(__dirname, '..', 'sql', 'sample-data.sql');
  const sql = fs.readFileSync(samplePath, 'utf8');

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'postgres',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'asf2000'
  });

  await client.connect();

  try {
    await client.query(sql);
    console.log(`Dados de exemplo aplicados com sucesso a partir de ${samplePath}`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Falha ao aplicar os dados de exemplo:', error);
  process.exit(1);
});
