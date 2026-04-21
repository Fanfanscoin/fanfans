import { Sequelize, DataTypes } from 'sequelize'
import sequelize from './User'

export const Strategy = sequelize.define('Strategy', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  strategyType: {
    type: DataTypes.STRING,
    allowNull: false
  },
  params: {
    type: DataTypes.JSON,
    allowNull: false
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'stopped'
  }
}, {
  tableName: 'strategies'
})

// 同步数据库
sequelize.sync()

export default Strategy