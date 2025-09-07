const express = require('express');
const router = express.Router();
const pool = require('./db_sql'); 

// הרשמה למפגש


router.post('/student-sessions/register', async (req, res) => {
  const { studentId, sessionId } = req.body;
  try {
    await pool.query(`
      INSERT INTO student_course_sessions (student_id, session_id)
      VALUES ($1, $2)
      ON CONFLICT DO NOTHING
    `, [studentId, sessionId]);

    res.status(200).json({ message: 'Student registered successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ביטול הרשמה
router.delete("/student-sessions/unregister", async (req, res) => {
  const { studentId, sessionId } = req.body;
  try {
    await pool.query(`
      DELETE FROM student_course_sessions
      WHERE student_id = $1 AND session_id = $2
    `, [studentId, sessionId]);

    res.status(200).json({ message: 'Student unregistered successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// כל המפגשים של סטודנט
router.get("/student-sessions/{student_id}", async (req, res) => {
  const { studentId } = req.params;
  try {
    const result = await pool.query(`
      SELECT cs.session_id, cs.session_date, c.course_name
      FROM student_course_sessions scs
      JOIN course_sessions cs ON cs.session_id = scs.session_id
      JOIN courses c ON c.course_id = cs.course_id
      WHERE scs.student_id = $1
    `, [studentId]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// כל הסטודנטים במפגש
router.get("/session-students/{session_id}", async (req, res) => {
  const { sessionId } = req.params;
  try {
    const result = await pool.query(`
      SELECT s.student_id, s.first_name, s.last_name
      FROM student_course_sessions scs
      JOIN students s ON s.student_id = scs.student_id
      WHERE scs.session_id = $1
    `, [sessionId]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
