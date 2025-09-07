const express = require('express');
const router = express.Router();
const { pool1 } = require('./db_sql'); // הקובץ שמחבר ל-PostgreSQL

const { Pool } = require('pg');
// router.use(bodyParser.json());
/**
 * @swagger
 * /Courses:
 *   post:
 *     summary: Add a new Course
 *     description: Add a new Course to the database
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lecture_name:
 *                 type: string
 *                 example: Introduction to Programming
 *     responses:
 *       200:
 *         description: Lecture added successfully
 *       500:
 *         description: Failed to add lecture
 *
 *   get:
 *     summary: Get all lectures
 *     description: Retrieve a list of all lectures
 *     responses:
 *       200:
 *         description: A list of lectures
 *       500:
 *         description: Failed to fetch lectures
 */

/**
 * @swagger
 * /Courses/{id}:
 *   put:
 *     summary: Update a Course name
 *     description: Update the name of an existing Course
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Course ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lecture_name:
 *                 type: string
 *                 example: Advanced Databases
 *     responses:
 *       200:
 *         description: Course updated successfully
 *       404:
 *         description: Course not found
 *       500:
 *         description: Failed to update Course
 *
 *   delete:
 *     summary: Delete a Course
 *     description: Delete a Course by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Lecture ID
 *     responses:
 *       200:
 *         description: Course deleted successfully
 *       404:
 *         description: Courses not found
 *       500:
 *         description: Failed to delete Course
 */

// הוספת מרצה חדש
router.post('/Courses', async (req, res) => {
  const { course_name } = req.body;
  try {
    const result = await pool1.query('INSERT INTO courses (course_name) VALUES ($1) RETURNING *', [course_name]);
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Error adding course:', error);
    res.status(500).json({ error: 'Failed to add Course' });
  }
});

// שליפת כל ההרצאות
router.get('/Courses', async (req, res) => {
  try {
    const result = await pool1.query('SELECT * FROM courses');
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error getting Courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// עדכון שם של הרצאה
router.put('/Courses/:id', async (req, res) => {
  const { id } = req.params;
  const { course_name } = req.body;
  try {
    const result = await pool1.query(
      'UPDATE courses SET course_name = $1 WHERE course_id = $2 RETURNING *',
      [course_name, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Courses not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Error updating Courses:', error);
    res.status(500).json({ error: 'Failed to update Courses' });
  }
});

// מחיקת הרצאה
router.delete('/Courses/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool1.query('DELETE FROM courses WHERE course_id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Courses not found' });
    }
    res.status(200).json({ message: 'Courses deleted successfully' });
  } catch (error) {
    console.error('Error deleting Courses:', error);
    res.status(500).json({ error: 'Failed to delete Courses' });
  }
});


router.post('/sessions', async (req, res) => {
  const { course_id, session_date, capacity } = req.body;

  // אם לא הוזן session_date או capacity, מחזירים שגיאה
  if (!session_date || !capacity || !course_id) {
    return res.status(400).json({ error: 'course_id, session_date, and capacity are required' });
  }

  try {
    // ביצוע שאילתת INSERT
    const result = await pool1.query(
      'INSERT INTO course_sessions (course_id, session_date, capacity) VALUES ($1, $2, $3) RETURNING *',
      [course_id, session_date, capacity]
    );
    res.status(201).json(result.rows[0]); // מחזירים את הערך שהוזן
  } catch (error) {
    console.error('Error adding session:', error);
    res.status(500).json({ error: 'Failed to add session' });
  }
});

router.get("/sessions", async (req, res) => {
  try {
    const sessions = await pool1.query(`
      SELECT session_id, course_id, session_date, capacity
      FROM course_sessions
    `);
    res.json(sessions.rows);
  } catch (err) {
    console.error("Error fetching sessions:", err);
    res.status(500).json({ error: "Failed to fetch sessions" });
  }
});
router.put("/sessions/:id", async (req, res) => {
  const sessionId = req.params.id;
  const { session_date, capacity } = req.body;

  try {
    const result = await pool1.query(`
      UPDATE course_sessions
      SET 
        session_date = COALESCE($1, session_date),
        capacity = COALESCE($2, capacity)
      WHERE session_id = $3
      RETURNING *
    `, [session_date, capacity, sessionId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error updating session:", err);
    res.status(500).json({ error: "Failed to update session" });
  }
});
router.delete("/sessions/:id", async (req, res) => {
  const sessionId = req.params.id;

  try {
    const result = await pool1.query(`
      DELETE FROM course_sessions
      WHERE session_id = $1
    `, [sessionId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json({ message: "Session deleted successfully" });
  } catch (err) {
    console.error("Error deleting session:", err);
    res.status(500).json({ error: "Failed to delete session" });
  }
});


module.exports = router;
