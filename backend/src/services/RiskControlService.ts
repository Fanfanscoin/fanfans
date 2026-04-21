import BinanceService from './BinanceService'

interface OrderHistory {
  id: string
  strategyId: number
  symbol: string
  side: 'BUY' | 'SELL'
  quantity: number
  price: number
  timestamp: number
  status: string
}

class RiskControlService {
  private maxOrderQuantity: number = 0.1 // 单笔最大下单数量
  private dailyMaxLoss: number = 1000 // 每日最大亏损限额（USDT）
  private maxConcurrentStrategies: number = 10 // 同时运行的最大策略数量
  private orderHistory: OrderHistory[] = []
  private dailyLoss: number = 0
  private lastResetTime: number = Date.now()

  // 检查交易是否符合风控要求
  checkRiskControl(strategyId: number, symbol: string, quantity: number, side: 'BUY' | 'SELL'): boolean {
    // 检查单笔最大下单数量
    if (quantity > this.maxOrderQuantity) {
      console.error(`单笔下单数量超过限制: ${quantity} > ${this.maxOrderQuantity}`)
      return false
    }

    // 检查每日最大亏损
    this.resetDailyLoss()
    if (this.dailyLoss >= this.dailyMaxLoss) {
      console.error(`每日亏损超过限制: ${this.dailyLoss} >= ${this.dailyMaxLoss}`)
      return false
    }

    return true
  }

  // 记录订单
  recordOrder(order: OrderHistory) {
    this.orderHistory.push(order)
    // 更新每日亏损
    this.calculateDailyLoss()
  }

  // 计算每日亏损
  private calculateDailyLoss() {
    this.resetDailyLoss()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayTimestamp = today.getTime()

    let loss = 0
    for (const order of this.orderHistory) {
      if (order.timestamp >= todayTimestamp) {
        // 简化计算，实际应该根据订单成交价格和当前价格计算
        if (order.side === 'SELL') {
          // 假设卖出价格低于买入价格，计算亏损
          loss += order.quantity * order.price * 0.01 // 简化计算
        }
      }
    }

    this.dailyLoss = loss
  }

  // 重置每日亏损
  private resetDailyLoss() {
    const now = Date.now()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayTimestamp = today.getTime()

    if (this.lastResetTime < todayTimestamp) {
      this.dailyLoss = 0
      this.lastResetTime = now
    }
  }

  // 检查策略数量限制
  checkStrategyLimit(strategyCount: number): boolean {
    return strategyCount <= this.maxConcurrentStrategies
  }

  // 获取订单历史
  getOrderHistory(strategyId?: number) {
    if (strategyId) {
      return this.orderHistory.filter(order => order.strategyId === strategyId)
    }
    return this.orderHistory
  }

  // 获取风控状态
  getRiskControlStatus() {
    return {
      maxOrderQuantity: this.maxOrderQuantity,
      dailyMaxLoss: this.dailyMaxLoss,
      currentDailyLoss: this.dailyLoss,
      maxConcurrentStrategies: this.maxConcurrentStrategies
    }
  }
}

// 导出单例
const riskControlService = new RiskControlService()
export default riskControlService