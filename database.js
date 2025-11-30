const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// Initialize Sequelize with SQLite
const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'database.sqlite'),
    logging: false
});

// Define Models

// User Model
const User = sequelize.define('User', {
    username: { type: DataTypes.STRING, unique: true, allowNull: false },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('admin', 'employee'), defaultValue: 'employee' },
    status: { type: DataTypes.STRING, defaultValue: 'Working' },
    location: { type: DataTypes.STRING, defaultValue: 'Office' },
    leaves_left: { type: DataTypes.INTEGER, defaultValue: 20 },
    photoUrl: { type: DataTypes.STRING },
    email: { type: DataTypes.STRING },
    phone: { type: DataTypes.STRING },
    designation: { type: DataTypes.STRING },
    department: { type: DataTypes.STRING }
});

// Leave Model
const Leave = sequelize.define('Leave', {
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    end_date: { type: DataTypes.DATEONLY, allowNull: false },
    reason: { type: DataTypes.STRING, allowNull: false },
    status: { type: DataTypes.ENUM('Pending', 'Approved', 'Rejected'), defaultValue: 'Pending' }
});

// Job Model
const Job = sequelize.define('Job', {
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    requirements: { type: DataTypes.TEXT },
    posted_date: { type: DataTypes.DATEONLY, defaultValue: DataTypes.NOW }
});

// Message Model
const Message = sequelize.define('Message', {
    sender_id: { type: DataTypes.INTEGER, allowNull: false },
    receiver_id: { type: DataTypes.INTEGER }, // Null for group chat
    content: { type: DataTypes.TEXT, allowNull: false },
    timestamp: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// Notification Model
const Notification = sequelize.define('Notification', {
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    content: { type: DataTypes.STRING, allowNull: false },
    is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
    timestamp: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// Relationships
User.hasMany(Leave);
Leave.belongsTo(User);
User.hasMany(Message, { foreignKey: 'sender_id' });
Message.belongsTo(User, { as: 'Sender', foreignKey: 'sender_id' });
User.hasMany(Notification, { foreignKey: 'user_id' });
Notification.belongsTo(User, { foreignKey: 'user_id' });

module.exports = { sequelize, User, Leave, Job, Message, Notification };
