import BinanceService from '../services/BinanceService'
import riskControlService from '../services/RiskControlService'

export interface StrategyParams {
  [key: string]: any
  strategyId?: number
}

export interface StrategySignal {
  type: 'buy' | 'sell' | 'hold'
  price: number
  quantity: number
  reason?: string
}

export interface Signal {
  type: 'buy' | 'sell'
  symbol: string
  quantity: number
  price: number
  reason?: string
}

export interface KlineData {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

export abstract class BaseStrategy {
  protected binanceService: BinanceService
  protected params: StrategyParams
  protected symbol: string
  protected strategyId: number
  protected equity: number = 10000

  constructor(apiKey: string, secretKey: string, params: StrategyParams) {
    this.binanceService = new BinanceService(apiKey, secretKey)
    this.params = params
    this.symbol = params.symbol || 'BTCUSDT'
    this.strategyId = params.strategyId || 0
  }

  abstract initialize(): Promise<void>

  abstract processKlineData(klines: any[]): Signal | null

  async executeSignal(signal: Signal | null): Promise<void> {
    if (!signal || signal.type === 'hold') return

    const riskCheck = riskControlService.checkRiskControl(
      this.strategyId,
      this.symbol,
      signal.quantity,
      signal.type === 'buy' ? 'BUY' : 'SELL'
    )

    if (!riskCheck) {
      console.error('风控检查失败，取消交易')
      return
    }

    try {
      const order = await this.binanceService.createOrder(
        this.symbol,
        signal.type === 'buy' ? 'BUY' : 'SELL',
        'MARKET',
        signal.quantity
      )

      riskControlService.recordOrder({
        id: order.clientOrderId,
        strategyId: this.strategyId,
        symbol: this.symbol,
        side: signal.type === 'buy' ? 'BUY' : 'SELL',
        quantity: signal.quantity,
        price: signal.price,
        timestamp: Date.now(),
        status: order.status
      })

      console.log(`执行${signal.type}订单: ${signal.quantity} ${this.symbol}`)
    } catch (error) {
      console.error('执行订单失败:', error)
    }
  }

  abstract getStrategyName(): string
  abstract getStrategyInfo(): any
}