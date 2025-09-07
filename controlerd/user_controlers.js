// controllers/userController.js
const User = require('../users');
const redisClient = require('../redisClient');

exports.getAllUsers = async (req, res) => {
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
};
