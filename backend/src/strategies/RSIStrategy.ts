import { BaseStrategy, StrategyParams, Signal } from './BaseStrategy'

class RSIStrategy extends BaseStrategy {
  private period: number
  private overbought: number
  private oversold: number
  private quantity: number

  constructor(apiKey: string, secretKey: string, params: StrategyParams) {
    super(apiKey, secretKey, params)
    this.period = parseInt(params.period) || 14
    this.overbought = parseInt(params.overbought) || 70
    this.oversold = parseInt(params.oversold) || 30
    this.quantity = parseFloat(params.quantity) || 0.001
  }

  async initialize(): Promise<void> {
    console.log(`初始化RSI策略: ${this.symbol}, 周期: ${this.period}, 超买: ${this.overbought}, 超卖: ${this.oversold}`)
  }

  processKlineData(klines: any[]): Signal | null {
    if (klines.length < this.period + 1) {
      return null
    }

    const rsi = this.calculateRSI(klines, this.period)
    const currentRsi = rsi[rsi.length - 1]
    const price = parseFloat(klines[klines.length - 1][4])

    if (currentRsi < this.oversold) {
      return {
        type: 'buy',
        symbol: this.symbol,
        price,
        quantity: this.quantity,
        reason: 'rsi_oversold'
      }
    } else if (currentRsi > this.overbought) {
      return {
        type: 'sell',
        symbol: this.symbol,
        price,
        quantity: this.quantity,
        reason: 'rsi_overbought'
      }
    }

    return null
  }

  private calculateRSI(klines: any[], period: number): number[] {
    const changes: number[] = []
    for (let i = 1; i < klines.length; i++) {
      const prevClose = parseFloat(klines[i - 1][4])
      const currentClose = parseFloat(klines[i][4])
      changes.push(currentClose - prevClose)
    }

    const gains = changes.map(change => Math.max(change, 0))
    const losses = changes.map(change => Math.abs(Math.min(change, 0)))

    const avgGain = this.calculateSMA(gains.slice(0, period))
    const avgLoss = this.calculateSMA(losses.slice(0, period))

    const rsi: number[] = []
    let currentAvgGain = avgGain
    let currentAvgLoss = avgLoss

    for (let i = period; i < changes.length; i++) {
      currentAvgGain = (currentAvgGain * (period - 1) + gains[i]) / period
      currentAvgLoss = (currentAvgLoss * (period - 1) + losses[i]) / period

      const rs = currentAvgLoss === 0 ? 100 : currentAvgGain / currentAvgLoss
      const rsiValue = 100 - (100 / (1 + rs))
      rsi.push(rsiValue)
    }

    return rsi
  }

  private calculateSMA(data: number[]): number {
    return data.reduce((sum, val) => sum + val, 0) / data.length
  }

  getStrategyName(): string {
    return 'RSI超买超卖策略'
  }

  getStrategyInfo(): any {
    return {
      name: 'RSI超买超卖策略',
      type: 'rsi',
      period: this.period,
      overbought: this.overbought,
      oversold: this.oversold,
      quantity: this.quantity
    }
  }
}

export default RSIStrategy