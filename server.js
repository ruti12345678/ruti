const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');
const usersRoutes = require('./users');
const app = express();
const courseSessionsRoutes = require('./db/cours_session');
app.use('/api/course-sessions', courseSessionsRoutes);
app.use(express.json());
app.use(cors());
app.use('/users', usersRoutes);

const jwt = require('jsonwebtoken');
const { redisClient, healthCheck } = require('./healthCheck');
const pool = require('./db/db_sql');
const studentsRouter = require('./db/students_api');
const lecturesRouter = require('./db/Courses_api');

app.use('/', studentsRouter);
app.use('/', lecturesRouter);

const port = 3002;
app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
});



const dbSql = require('./db/db_sql'); 
dbSql.createTables();
// async function startServer() {
//   await createTables(); }

// startServer();


// Middleware לאימות טוקן JWT
const authenticateAndAuthorize = (roles = []) => {
  return (req, res, next) => {
    const token = req.header('Authorization');

    if (!token) {
      return res.status(401).json({ message: '❌ you must login' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
      req.user = decoded;

      if (roles.length && !roles.includes(req.user.role)) {
        return res.status(403).json({ message: '❌ you dont heve permissions to do this' });
      }

      next();
    } catch (err) {
      res.status(400).json({ message: '❌ tocken is not valide' });
    }
  };
};

// הגדרת Swagger UI

// יצירת אובייקט Express

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

mongoose.connect('mongodb://127.0.0.1:27017/myDatabase')
  .then(() => console.log('✅ connected mongo success'))
  .catch((err) => console.error('❌ error connect to mongo', err.message));

// הגדרת bodyParser (חייב להיות לפני הנתיבים)
app.use(bodyParser.json());

// יצירת סכימה ומודל להרצאות
const lectureSchema = new mongoose.Schema({
  title: String,
  speaker: String,
  duration: Number, // משך ההרצאה בדקות
});

// מודל הרצאות
const Lecture = mongoose.model('Lecture', lectureSchema);

const lectureWithoutIndexSchema = new mongoose.Schema({
  title: String,
  speaker: String,
  duration: Number
}, { autoIndex: false }); // מונע יצירת אינדקס אוטומטי

const LectureWithoutIndex = mongoose.model('LectureWithoutIndex', lectureWithoutIndexSchema);
const authenticate = (req, res, next) => {
  const token = req.header('Authorization');

  if (!token) {
    return res.status(401).json({ message: '❌you must to login' });
  }

  try {
    const decoded = jwt.verify(token, 'your_secret_key');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ message: '❌ tocken didnt in' });
  }
};

// יצירת נתיב להוספת הרצאה חדשה (Create)
// יצירת הרצאה - רק משתמשים מחוברים יכולים להשתמש בו
// יצירת הרצאה חדשה - רק Teacher ו- Admin יכולים להוסיף
app.post('/lectures', authenticateAndAuthorize(['Teacher', 'Admin']), async (req, res) => {
  const { title, speaker, duration } = req.body;

  try {
    const newLecture = new Lecture({ title, speaker, duration });
    const savedLecture = await newLecture.save();

    res.status(201).json({ message: "✅ Lecture added successfully", lecture: savedLecture });
  } catch (err) {
    res.status(500).json({ error: '❌ error in server, details: err.message ' });
  }
});

// יצירת פונקציה ליצירת 1000 משתמשים (Lectures)
const generateLectures = (count) => {
  const lectures = [];
  for (let i = 0; i < count; i++) {
    lectures.push({
      title: `Lecture ${i + 1}`,
      speaker: `Speaker${i + 1}@example.com`,
      duration: Math.floor(Math.random() * 60) + 30, // זמן אקראי בין 30 ל-90 דקות
    });
  }
  return lectures;
};

// הכנסת 1000 הרצאות לבסיס הנתונים (מבוצע רק פעם אחת)
const insertLectures = async () => {
  try {
    const lectures = generateLectures(1000);
    await Lecture.insertMany(lectures);
    console.log('✅ 1000 luctures add successful');
    await LectureWithoutIndex.insertMany(lectures);
    console.log('✅ 1000 luctures add successful without index');
  } catch (err) {
    console.error('❌ error un add luctures', err);
  }
};

// קריאה לפונקציה להוספת 1000 הרצאות
insertLectures();

const testPerformance = async () => {
  console.time('search in the table with index');
  await Lecture.findOne({ speaker: "Speaker 50000" });
  console.timeEnd("search in the table with index");

  console.time("search in the table without index");
  await LectureWithoutIndex.findOne({ speaker: "Speaker 50000" });
  console.timeEnd("search in the table without index");
};

testPerformance();

// שליפת כל ההרצאות (Read)
// שליפת כל ההרצאות עם תמיכה בפאג'ינציה (Pagination)
// שליפת כל ההרצאות - רק משתמשים מחוברים יכולים לשלוף
app.get('/lectures', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const skip = (page - 1) * limit;

    const lectures = await Lecture.find().skip(skip).limit(limit);
    const totalLectures = await Lecture.countDocuments();
    const totalPages = Math.ceil(totalLectures / limit);

    res.status(200).json({
      currentPage: page,
      totalPages,
      totalLectures,
      perPage: limit,
      lectures
    });
  } catch (err) {
    res.status(500).json({ error: '❌ error in get luctures', details: err.message });
  }
});

app.get('/_/health_check', async (req, res) => {
  res.status(200).json("healthy")
})

// עדכון הרצאה לפי מזהה (Update)
// עדכון הרצאה - רק משתמשים מחוברים יכולים לעדכן הרצאה
app.put('/lectures/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { title, speaker, duration } = req.body;

  try {
    const updatedLecture = await Lecture.findByIdAndUpdate(id, { title, speaker, duration }, { new: true });

    if (!updatedLecture) {
      return res.status(404).json({ error: '❌ dont find lucture with this id' });
    }

    res.status(200).json({ message: "✅ lucture update succesfuly", lecture: updatedLecture });
  } catch (err) {
    res.status(500).json({ error: '❌ error update lucture', details: err.message });
  }
});

// מחיקת הרצאה לפי מזהה (Delete)
app.delete('/lectures/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  try {
    const deletedLecture = await Lecture.findByIdAndDelete(id);

    if (!deletedLecture) {
      return res.status(404).json({ error: '❌ dont find lucture with this id' });
    }

    res.status(200).json({ message: "✅ lucture delete successfuly" });
  } catch (err) {
    res.status(500).json({ error: '❌ error in delete lucture', details: err.message });
  }
});


