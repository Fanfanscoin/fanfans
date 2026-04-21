import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import * as WebSocket from 'websocket'
const WebSocketServer = WebSocket.server
import { register, login, updateApiKey } from './controllers/AuthController'
import { createStrategy, getStrategies, updateStrategy, deleteStrategy, updateStrategyStatus } from './controllers/StrategyController'
import { getAccountInfo, getPositions } from './controllers/FinanceController'
import { getKlineData } from './controllers/KlineController'

const app = express()
const server = createServer(app)
const wss = new WebSocketServer({ httpServer: server })

// 中间件
app.use(cors())
app.use(express.json())

// 路由
app.post('/api/auth/register', register)
app.post('/api/auth/login', login)
app.put('/api/auth/update-api', updateApiKey)

// 策略路由
app.post('/api/strategies', createStrategy)
app.get('/api/strategies/:userId', getStrategies)
app.put('/api/strategies/:id', updateStrategy)
app.delete('/api/strategies/:id', deleteStrategy)
app.put('/api/strategies/:id/status', updateStrategyStatus)

// 财务信息路由
app.get('/api/finance/account/:userId', getAccountInfo)
app.get('/api/finance/positions/:userId', getPositions)

// K线数据路由
app.get('/api/kline/:userId', getKlineData)

// WebSocket连接管理
wss.on('connection', (ws) => {
  console.log('新的WebSocket连接')
  
  ws.on('message', (message) => {
    console.log('收到消息:', message.toString())
    // 处理消息
  })
  
  ws.on('close', () => {
    console.log('WebSocket连接关闭')
  })
})

// 启动服务器
const PORT = 3001
server.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`)
})