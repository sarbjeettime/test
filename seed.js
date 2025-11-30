const { sequelize, User } = require('./database');
const bcrypt = require('bcrypt');

async function seed() {
    await sequelize.sync();

    const hashedPassword = await bcrypt.hash('admin123', 10);
    try {
        await User.create({
            username: 'admin',
            password: hashedPassword,
            role: 'admin'
        });
        console.log('Admin user created: admin / admin123');
    } catch (err) {
        console.log('Admin user might already exist or error:', err.message);
    }
}

seed();
