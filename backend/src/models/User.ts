import { Sequelize, DataTypes } from 'sequelize'

const sequelize = new Sequelize({  
  dialect: 'sqlite',
  storage: './database.sqlite'
})

export const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  apiKey: {
    type: DataTypes.STRING,
    allowNull: false
  },
  secretKey: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  tableName: 'users'
})

// 同步数据库
sequelize.sync()

export default sequelize