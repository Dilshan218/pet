require('dotenv').config({ path: './.env' });
const mysql = require('mysql2/promise');

async function run() {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pet_clinic'
    });
    
    await conn.query(`
      ALTER TABLE vaccinations
      ADD COLUMN next_due_date DATE DEFAULT NULL,
      ADD COLUMN phone_number VARCHAR(20) DEFAULT NULL
    `);
    
    console.log('Vaccination migration successful');
    process.exit(0);
  } catch (err) {
    if (err.code === 'ER_DUP_FIELDNAME') {
      console.log('Columns already exist. Skipping migration.');
      process.exit(0);
    }
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
}

run();
