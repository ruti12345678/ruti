const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // עדיף להשתמש ב-bcryptjs
const jwt = require('jsonwebtoken'); // להוספת JWT
const router = express.Router();
const { redisClient } = require('./healthCheck');
router.use(express.json());
// סכימה למשתמשים
const userSchema = new mongoose.Schema({
    email: { type: String, unique: true, required: true },
    name: { type: String, required: true }, // וידוא שם
    password: { type: String, required: true },
    role: { type: String, enum: ["Student", "Teacher", "Manager", "Admin"], default: "Student" },
});

const User = mongoose.model('User', userSchema);


/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           description: אימייל ייחודי למשתמש
 *         name:
 *           type: string
 *           description: שם המשתמש
 *         password:
 *           type: string
 *           description: סיסמת המשתמש
 *         role:
 *           type: string
 *           description: תפקיד המשתמש (Student, Teacher, Manager, Admin)
 *       example:
 *         email: "user@example.com"
 *         name: "John Doe"
 *         password: "password123"
 *         role: "Student"
 */

/**
 * @swagger
 * /users/register:
 *   post:
 *     summary: יצירת משתמש חדש
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/User'
 *     responses:
 *       201:
 *         description: משתמש חדש נוצר בהצלחה
 *       400:
 *         description: המייל כבר קיים
 *       500:
 *         description: שגיאה בהשרת
 */
/**
@swagger
* /users/login:
* post:
* summary: התחברות משתמש
    * tags: [Users]
        * requestBody:
* required: true
    * content:
* application / json:
* schema:
* type: object
    * required:
* - email
    * - password
    * properties:
* email:
* type: string
    * description: אימייל של המשתמש
        * password:
* type: string
    * description: סיסמת המשתמש
        * responses:
* 200:
* description: התחברות הצליחה, מחזיר טוקן
    * 400:
* description: סיסמה שגויה
    * 404:
* description: משתמש לא נמצא
    */

/**
* @swagger
* /users:
*   get:
*     summary: שליפת כל המשתמשים
*     tags: [Users]
*     responses:
*       200:
*         description: מחזיר רשימת משתמשים ללא סיסמאות
*       500:
*         description: שגיאה בשליפת המשתמשים
*/
/**
* @swagger
* /users/{id}:
*   delete:
*     summary: מחיקת משתמש לפי ID
*     tags: [Users]
*     parameters:
*       - in: path
*         name: id
*         required: true
*         schema:
*           type: string
*         description: מזהה המשתמש למחיקה
*     responses:
*       200:
*         description: המשתמש נמחק בהצלחה
*       404:
*         description: משתמש לא נמצא
*       500:
*         description: שגיאה במחיקת המשתמש
*/

// Middleware לאימות טוקן JWT
const authenticateAndAuthorize = (roles = []) => {
    return (req, res, next) => {
        const token = req.header('Authorization');

        if (!token) {
            return res.status(401).json({ message: '❌ you must login before' });
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
            req.user = decoded;

            if (roles.length && !roles.includes(req.user.role)) {
                return res.status(403).json({ message: '❌ you dont heve permissions to do this' });
            }

            next();
        } catch (err) {
            res.status(400).json({ message: '❌  tocken is not valide' });
        }
    };
};


// יצירת משתמש חדש (הרשמה)
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // בדיקה אם המשתמש כבר קיים ב־Redis
        console.time(`🔎 Redis check - ${email}`);
        const cachedUser = await redisClient.get(`user:${email}`);
        console.timeEnd(`🔎 Redis check - ${email}`);

        if (cachedUser) {
            return res.status(400).json({ message: '❌ user whit this email already exists(Redis)' });
        }

        // בדיקה אם המשתמש כבר קיים במונגו
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: '❌ user whit this email already exists(DB)' });
        }

        // הגדרת תפקיד אוטומטית על פי כתובת האימייל
        let userRole = role || 'Student';  // ברירת המחדל היא Student

        if (email === 'admin@realtimecollege.com') {
            userRole = 'Admin';
        } else if (email.endsWith('@realtimecollege.com')) {
            userRole = 'Teacher';
        }

        // הצפנת סיסמה
        const hashedPassword = await bcrypt.hash(password, 10);

        // יצירת משתמש חדש
        const newUser = new User({
            name,
            email,
            password: hashedPassword,
            role: userRole
        });

        await newUser.save();

        // יצירת טוקן JWT
        const token = jwt.sign(
            { userId: newUser._id, role: newUser.role },
            process.env.JWT_SECRET || 'your_secret_key',
            { expiresIn: '1h' }
        );

        // שמירת המשתמש ב־Redis (ללא הסיסמה)
        console.time(`💾 Redis save - ${email}`);
        await redisClient.set(`user:${email}`, JSON.stringify({
            name,
            email,
            role: userRole
        }));
        console.timeEnd(`💾 Redis save - ${email}`);

        res.status(201).json({
            message: '✅ user created successfuly',
            token,
            role: userRole
        });
    } catch (err) {
        res.status(500).json({ error: '❌ error in created user', details: err.message });
    }
});

// התחברות משתמש
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // חיפוש משתמש לפי אימייל
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: '❌ user not found' });
        }

        // השוואת סיסמה
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: '❌ error password' });
        }

        // יצירת טוקן JWT
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            'your_secret_key', // חשוב לשמור את זה בקובץ .env
            { expiresIn: '1h' }
        );

        res.status(200).json({
            message: '✅ connected successful',
            token,
            role: user.role
        });
    } catch (err) {
        res.status(500).json({ error: '❌ connected error', details: err.message });
    }
});


// שליפת כל המשתמשים
router.get('/', async (req, res) => {
    const redisKey = 'all_users';

    try {
        console.time('🔎 Redis Get - all_users');
        const cachedUsers = await redisClient.get(redisKey);
        console.timeEnd('🔎 Redis Get - all_users');

        if (cachedUsers) {
            return res.status(200).json({
                source: 'Redis',
                users: JSON.parse(cachedUsers)
            });
        }

        console.time('🐢 MongoDB Find - all_users');
        const users = await User.find({}, '-password'); // בלי סיסמאות
        console.timeEnd('🐢 MongoDB Find - all_users');

        // שמירת התוצאה ב־Redis (cache)
        await redisClient.set(redisKey, JSON.stringify(users), { EX: 60 }); // שומר לדקה

        return res.status(200).json({
            source: 'MongoDB',
            users
        });

    } catch (err) {
        res.status(500).json({ error: '❌ error in get users', details: err.message });
    }
});


// מחיקת משתמש לפי ID
router.delete('/:id', authenticateAndAuthorize(['Admin']), async (req, res) => {
    try {
        const { id } = req.params;
        const deletedUser = await User.findByIdAndDelete(id);

        if (!deletedUser) {
            return res.status(404).json({ message: '❌ user is not found' });
        }

        res.status(200).json({ message: '✅ user delete successful' });
    } catch (err) {
        res.status(500).json({ error: '❌ error delete usre', details: err.message });
    }
});
module.exports = router;
