const { Pool } = require('pg');

// הגדרות החיבור
const pool1 = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'postgres',
  password: '12345',
  port: 5432
});

// בדיקת חיבור
pool1.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to the database:', err.stack);
    return;
  }
  console.log('Successfully connected to database');
  release();
});
const fs = require('fs');
const path = require('path');


async function createTables() {
  try {
    // קריאה לקובץ ה-SQL
    const sql = fs.readFileSync(path.join(__dirname, 'init.sql')).toString();

    // פיצול הפקודות בסימן ;
    const commands = sql
      .split(';')  // פיצול לפי סימן ;
      .map(cmd => cmd.trim())  // הסרת רווחים מיותרים
      .filter(cmd => cmd.length > 0); // סינון פקודות ריקות

    // הרצת כל פקודה בנפרד
    for (const command of commands) {
      console.log('Running command:', command.slice(0, 50) + '...');
      await pool1.query(command);  // הרצת הפקודה בבסיס הנתונים
    }

    console.log('✅ All tables created successfully');
  } catch (err) {
    console.error('❌ Error creating tables:', err.message);
  // } finally {
  //   await pool1.end();  // סגירת החיבור בסוף
  // }
}}

module.exports = { createTables, pool1 };  // ייבוא הפונקציה וה-pool
