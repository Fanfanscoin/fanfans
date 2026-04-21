import { BaseStrategy } from '../strategies/BaseStrategy'
import StrategyFactory from '../strategies/StrategyFactory'
import BinanceService from './BinanceService'

class StrategyManager {
  private strategies: Map<number, {
    strategy: BaseStrategy
    binanceService: BinanceService
    streamName: string
  }> = new Map()

  // 启动策略
  async startStrategy(strategyId: number, strategyType: string, apiKey: string, secretKey: string, params: any) {
    // 停止已有的策略实例
    this.stopStrategy(strategyId)

    // 创建策略实例，添加strategyId参数
    const strategyParams = { ...params, strategyId }
    const strategy = StrategyFactory.createStrategy(strategyType, apiKey, secretKey, strategyParams)
    await strategy.initialize()

    // 创建BinanceService实例
    const binanceService = new BinanceService(apiKey, secretKey)

    // 订阅K线数据
    const symbol = params.symbol || 'BTCUSDT'
    const interval = params.interval || '1h'
    
    const streamName = binanceService.subscribeKline(symbol, interval, async (klineData) => {
      try {
        console.log(`[策略${strategyId}] 收到K线数据: ${symbol} ${interval}, 收盘价=${klineData.close}`)
        const klines = await binanceService.getKlines(symbol, interval, 100)
        const signal = strategy.processKlineData(klines)
        if (signal && signal.type !== 'hold') {
          console.log(`[策略${strategyId}] 产生信号: ${signal.type}, 价格=${signal.price}, 数量=${signal.quantity}`)
        }
        await strategy.executeSignal(signal)
      } catch (error) {
        console.error(`策略 ${strategyId} 运行出错:`, error)
      }
    })

    // 存储策略实例
    this.strategies.set(strategyId, { strategy, binanceService, streamName })
    console.log(`策略 ${strategyId} 已启动`)
  }

  // 停止策略
  stopStrategy(strategyId: number) {
    const strategyInfo = this.strategies.get(strategyId)
    if (strategyInfo) {
      // 取消WebSocket订阅
      strategyInfo.binanceService.unsubscribe(strategyInfo.streamName)
      // 关闭BinanceService连接
      strategyInfo.binanceService.closeAllConnections()
      // 从映射中删除
      this.strategies.delete(strategyId)
      console.log(`策略 ${strategyId} 已停止`)
    }
  }

  // 获取所有运行中的策略
  getRunningStrategies() {
    return Array.from(this.strategies.keys())
  }

  // 检查策略是否运行中
  isStrategyRunning(strategyId: number) {
    return this.strategies.has(strategyId)
  }

  // 停止所有策略
  stopAllStrategies() {
    for (const strategyId of this.strategies.keys()) {
      this.stopStrategy(strategyId)
    }
  }
}

// 导出单例
const strategyManager = new StrategyManager()
export default strategyManager