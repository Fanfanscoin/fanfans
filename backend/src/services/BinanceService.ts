import axios from 'axios'
import crypto from 'crypto'
import * as WebSocket from 'websocket'

class BinanceService {
  private apiKey: string
  private secretKey: string
  private baseUrl: string
  private wsUrl: string
  private wsConnections: Map<string, WebSocket> = new Map()

  constructor(apiKey: string, secretKey: string) {
    this.apiKey = apiKey
    this.secretKey = secretKey
    this.baseUrl = 'https://demo-fapi.binance.com'
    this.wsUrl = 'wss://dstream.binance.com/ws'
  }

  // 生成签名
  private generateSignature(params: any): string {
    const queryString = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&')
    return crypto.createHmac('sha256', this.secretKey).update(queryString).digest('hex')
  }

  private serverTimeOffset: number = 0

  // 获取服务器时间并计算时间偏移
  private async syncTime() {
    try {
      const response = await axios.get(`${this.baseUrl}/fapi/v1/time`)
      const serverTime = response.data.serverTime
      const localTime = Date.now()
      this.serverTimeOffset = serverTime - localTime
      console.log(`时间同步成功，偏移量: ${this.serverTimeOffset}ms`)
    } catch (error) {
      console.error('时间同步失败:', error)
    }
  }

  // 获取当前时间（考虑服务器时间偏移）
  private getCurrentTimestamp() {
    return Date.now() + this.serverTimeOffset
  }

  // 发送请求
  private async request(method: string, endpoint: string, params: any = {}) {
    // 首次请求时同步时间
    if (this.serverTimeOffset === 0) {
      await this.syncTime()
    }

    const timestamp = this.getCurrentTimestamp()
    const signatureParams = { ...params, timestamp }
    const signature = this.generateSignature(signatureParams)
    
    const config = {
      method,
      url: `${this.baseUrl}${endpoint}`,
      params: { ...signatureParams, signature },
      headers: {
        'X-MBX-APIKEY': this.apiKey
      }
    }

    try {
      const response = await axios(config)
      return response.data
    } catch (error: any) {
      console.error('Binance API请求失败:', error)
      // 如果是时间戳错误，重新同步时间并重试
      if (error.response && error.response.data && error.response.data.code === -1021) {
        console.log('时间戳错误，重新同步时间...')
        await this.syncTime()
        // 重新生成时间戳和签名
        const newTimestamp = this.getCurrentTimestamp()
        const newSignatureParams = { ...params, timestamp: newTimestamp }
        const newSignature = this.generateSignature(newSignatureParams)
        config.params = { ...newSignatureParams, signature: newSignature }
        // 重试请求
        const retryResponse = await axios(config)
        return retryResponse.data
      }
      throw error
    }
  }

  // 获取账户信息
  async getAccountInfo() {
    return this.request('get', '/fapi/v2/account')
  }

  // 获取K线数据
  async getKlines(symbol: string, interval: string, limit: number = 100) {
    return this.request('get', '/fapi/v1/klines', { symbol, interval, limit })
  }

  // 下单
  async createOrder(symbol: string, side: 'BUY' | 'SELL', type: string, quantity: number, price?: number) {
    const params: any = { symbol, side, type, quantity, newClientOrderId: `order_${Date.now()}` }
    if (price) params.price = price
    return this.request('post', '/fapi/v1/order', params)
  }

  // 设置杠杆
  async setLeverage(symbol: string, leverage: number) {
    return this.request('post', '/fapi/v1/leverage', { symbol, leverage })
  }

  // 获取持仓信息
  async getPositions() {
    return this.request('get', '/fapi/v2/positionRisk')
  }

  // 获取交易对价格
  async getSymbolPrice(symbol: string) {
    return this.request('get', '/fapi/v1/ticker/price', { symbol })
  }

  // 订阅K线数据
  subscribeKline(symbol: string, interval: string, callback: (data: any) => void) {
    const streamName = `${symbol.toLowerCase()}@kline_${interval}`
    const wsUrl = `${this.wsUrl}/${streamName}`

    const ws = new WebSocket.client()
    
    ws.on('error', (error) => {
      console.error(`WebSocket错误: ${error}`)
    })

    ws.on('connect', (connection) => {
      console.log(`已订阅 ${symbol} ${interval} K线数据`)
      
      connection.on('error', (error) => {
        console.error(`WebSocket连接错误: ${error}`)
      })

      connection.on('message', (message) => {
        if (message.type === 'utf8') {
          const data = JSON.parse(message.utf8Data)
          if (data.k) {
            callback(data.k)
          }
        }
      })

      connection.on('close', () => {
        console.log(`WebSocket连接已关闭`)
      })
    })

    ws.connect(wsUrl)
    this.wsConnections.set(streamName, ws)
    return streamName
  }

  // 取消订阅
  unsubscribe(streamName: string) {
    const ws = this.wsConnections.get(streamName)
    if (ws) {
      ws.close()
      this.wsConnections.delete(streamName)
    }
  }

  // 关闭所有WebSocket连接
  closeAllConnections() {
    for (const ws of this.wsConnections.values()) {
      ws.close()
    }
    this.wsConnections.clear()
  }
}

export default BinanceService