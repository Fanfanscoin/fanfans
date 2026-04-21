import { BaseStrategy, StrategyParams, Signal } from './BaseStrategy'

class GridStrategy extends BaseStrategy {
  private gridLevels: number
  private priceRange: [number, number]
  private quantityPerLevel: number
  private currentGrid: number | null = null

  constructor(apiKey: string, secretKey: string, params: StrategyParams) {
    super(apiKey, secretKey, params)
    this.gridLevels = parseInt(params.gridLevels) || 5
    const range = params.priceRange?.split('-').map(Number) || [40000, 45000]
    this.priceRange = [range[0], range[1]]
    this.quantityPerLevel = parseFloat(params.quantityPerLevel) || 0.0005
  }

  async initialize(): Promise<void> {
    console.log(`初始化网格策略: ${this.symbol}, 网格层数: ${this.gridLevels}, 价格范围: ${this.priceRange[0]}-${this.priceRange[1]}`)
  }

  processKlineData(klines: any[]): Signal | null {
    if (klines.length === 0) {
      return null
    }

    const currentPrice = parseFloat(klines[klines.length - 1][4])
    const gridSize = (this.priceRange[1] - this.priceRange[0]) / this.gridLevels
    const currentGridIndex = Math.floor((currentPrice - this.priceRange[0]) / gridSize)

    if (this.currentGrid === null) {
      this.currentGrid = currentGridIndex
      return null
    }

    if (currentGridIndex > this.currentGrid && currentGridIndex < this.gridLevels) {
      this.currentGrid = currentGridIndex
      return {
        type: 'sell',
        symbol: this.symbol,
        price: currentPrice,
        quantity: this.quantityPerLevel,
        reason: 'grid_price_up'
      }
    } else if (currentGridIndex < this.currentGrid && currentGridIndex >= 0) {
      this.currentGrid = currentGridIndex
      return {
        type: 'buy',
        symbol: this.symbol,
        price: currentPrice,
        quantity: this.quantityPerLevel,
        reason: 'grid_price_down'
      }
    }

    return null
  }

  getStrategyName(): string {
    return '网格交易策略'
  }

  getStrategyInfo(): any {
    return {
      name: '网格交易策略',
      type: 'grid',
      gridLevels: this.gridLevels,
      priceRange: this.priceRange,
      quantityPerLevel: this.quantityPerLevel
    }
  }
}

export default GridStrategy