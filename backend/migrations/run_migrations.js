require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const MIGRATION_FILES = [
  '001_companies.sql',
  '002_users.sql',
  '003_expenses.sql',
  '004_approval_steps.sql',
  '005_approval_logs.sql',
  '006_rules.sql',
  '007_expense_receipt_file.sql',
];

async function run() {
  const dbName = process.env.DB_NAME || 'reimbursement_db';
  const bootstrap = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    multipleStatements: true,
  });
  await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await bootstrap.end();

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: dbName,
    multipleStatements: true,
  });

  const dir = __dirname;
  for (const file of MIGRATION_FILES) {
    const fullPath = path.join(dir, file);
    const sql = fs.readFileSync(fullPath, 'utf8');
    console.log(`Running ${file}...`);
    await connection.query(sql);
  }

  await connection.end();
  console.log('Migrations completed successfully.');
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
