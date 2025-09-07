const bcrypt = require('bcryptjs');

const password = 'admin123'; // הסיסמה שתרצי להצפין
bcrypt.hash(password, 10).then(hash => {
  console.log('🔐 סיסמה מוצפנת:', hash);
})