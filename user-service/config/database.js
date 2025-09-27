const { Sequelize } = require('sequelize');

console.log(`process.env.DB_USER `,process.env.DB_USER);
console.log(` process.env.DB_HOST `,process.env.DB_HOST);
console.log(` process.env.DB_PORT `,process.env.DB_PORT);

const sequelize = new Sequelize({
  database: 'blog_users',
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  dialect: 'mysql',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  },
  define: {
    timestamps: true,
    underscored: true
  }
});

module.exports = sequelize;