import { BaseStrategy, StrategyParams, Signal } from './BaseStrategy'

class MA2Strategy extends BaseStrategy {
  private fastPeriod: number
  private slowPeriod: number
  private quantity: number

  constructor(apiKey: string, secretKey: string, params: StrategyParams) {
    super(apiKey, secretKey, params)
    this.fastPeriod = parseInt(params.fastPeriod) || 5
    this.slowPeriod = parseInt(params.slowPeriod) || 20
    this.quantity = parseFloat(params.quantity) || 0.001
  }

  async initialize(): Promise<void> {
    console.log(`初始化双均线策略: ${this.symbol}, 快均线: ${this.fastPeriod}, 慢均线: ${this.slowPeriod}`)
  }

  processKlineData(klines: any[]): Signal | null {
    if (klines.length < this.slowPeriod) {
      return null
    }

    const closes = klines.map(k => parseFloat(k[4]))
    const maFast = this.calculateMA(closes, this.fastPeriod)
    const maSlow = this.calculateMA(closes, this.slowPeriod)

    if (maFast > maSlow && maFast[maFast.length - 2] <= maSlow[maSlow.length - 2]) {
      return {
        type: 'buy',
        symbol: this.symbol,
        price: parseFloat(klines[klines.length - 1][4]),
        quantity: this.quantity,
        reason: 'ma_golden_cross'
      }
    } else if (maFast < maSlow && maFast[maFast.length - 2] >= maSlow[maSlow.length - 2]) {
      return {
        type: 'sell',
        symbol: this.symbol,
        price: parseFloat(klines[klines.length - 1][4]),
        quantity: this.quantity,
        reason: 'ma_death_cross'
      }
    }

    return null
  }

  private calculateMA(data: number[], period: number): number[] {
    const result: number[] = []
    for (let i = period - 1; i < data.length; i++) {
      const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0)
      result.push(sum / period)
    }
    return result
  }

  getStrategyName(): string {
    return '双均线交叉策略'
  }

  getStrategyInfo(): any {
    return {
      name: '双均线交叉策略',
      type: 'ma2',
      fastPeriod: this.fastPeriod,
      slowPeriod: this.slowPeriod,
      quantity: this.quantity
    }
  }
}

export default MA2Strategy