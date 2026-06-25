const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { Client } = require('pg');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

async function main() {
  const seedPath = path.resolve(__dirname, '..', 'sql', 'seed_familia_completa_4_geracoes.sql');
  const sql = fs.readFileSync(seedPath, 'utf8');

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
    console.log(`✓ Família com 4 gerações inserida com sucesso!`);
    console.log(`✓ Pessoas de teste criadas: Giuseppe, Carlo, Marco, Beatriz e mais 11 pessoas`);
    console.log(`✓ Relacionamentos (cônjuges, pais, filhos) estabelecidos`);
    console.log(`\n📋 Para visualizar a árvore genealógica, busque por: "Beatriz TesteQuatroGeracoes"`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('✗ Falha ao inserir a família:', error);
  process.exit(1);
});
