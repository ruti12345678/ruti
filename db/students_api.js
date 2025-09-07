// students_api.js

const express = require('express');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const db = require('./db_sql');
const router = express.Router();
router.use(bodyParser.json());

// חיבור ל-PostgreSQL
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'postgres',
  password: '12345',
  port: 5432,
});

// הוספת סטודנט
/**
 * @swagger
 * /students:
 *   post:
 *     summary: Add a new student
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *             required:
 *               - first_name
 *               - last_name
 *     responses:
 *       200:
 *         description: Student was added successfully
 */
router.post('/students', async (req, res) => {
  const { first_name, last_name } = req.body;
  try {
    const result = await pool.query('INSERT INTO students (first_name, last_name) VALUES ($1, $2) RETURNING *', [first_name, last_name]);
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// קבלת כל הסטודנטים
/**
 * @swagger
 * /students:
 *   get:
 *     summary: Get all students
 *     responses:
 *       200:
 *         description: A list of students
 */
router.get('/students', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM students');
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// עדכון סטודנט
/**
 * @swagger
 * /students/{id}:
 *   put:
 *     summary: Update a student's name
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Student updated successfully
 */
router.put('/students/:id', async (req, res) => {
  const { id } = req.params;
  const { first_name, last_name } = req.body;
  try {
    const result = await pool.query('UPDATE students SET first_name = $1, last_name = $2 WHERE student_id = $3 RETURNING *', [first_name, last_name, id]);
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// מחיקת סטודנט
/**
 * @swagger
 * /students/{id}:
 *   delete:
 *     summary: Delete a student
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Student deleted successfully
 */
router.delete('/students/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM students WHERE student_id = $1', [id]);
    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;