import { BaseStrategy, Signal, KlineData } from './BaseStrategy'

interface BreakoutParams {
  symbol: string
  interval: string
  lb: number        // Lookback period for Donchian high (default: 20)
  dma: number       // EMA period for Dragon (default: 15)
  dm: number        // ATR multiplier for Dragon lower band (default: 2.5)
  tpPct: number     // Take profit percentage (default: 0.05 = 5%)
  xpPct: number     // Exit percentage for partial TP (default: 0.60 = 60%)
  minHold: number   // Minimum hold period (default: 5)
  trailMult: number // ATR multiplier for trailing stop (default: 3.0)
  positionSize: number  // Position size (default: 0 = auto)
  leverage: number      // Leverage (default: 1)
  macdFast: number      // MACD fast period (default: 12)
  macdSlow: number      // MACD slow period (default: 26)
  macdSignal: number    // MACD signal period (default: 9)
  atrLen: number        // ATR period (default: 10)
}

interface IndicatorData {
  atr: number[]
  emaD: number[]
  macd: number[]
  signal: number[]
  histogram: number[]
  donchianHigh: number[]
  dragonLower: number[]
}

export class BreakoutStrategy extends BaseStrategy {
  private params: Required<BreakoutParams>
  private indicators: IndicatorData | null = null
  private positionOpened: boolean = false
  private entryPrice: number = 0
  private entryIndex: number = 0
  private highWater: number = 0
  private tpTriggered: boolean = false
  private partialTpExecuted: boolean = false
  private remainingRatio: number = 1.0

  constructor(apiKey: string, secretKey: string, params: BreakoutParams) {
    super(apiKey, secretKey, params)
    this.params = {
      symbol: params.symbol || 'BTCUSDT',
      interval: params.interval || '1h',
      lb: params.lb || 20,
      dma: params.dma || 15,
      dm: params.dm || 2.5,
      tpPct: params.tpPct || 0.05,
      xpPct: params.xpPct || 0.60,
      minHold: params.minHold || 5,
      trailMult: params.trailMult || 3.0,
      positionSize: params.positionSize || 0,
      leverage: params.leverage || 1,
      macdFast: params.macdFast || 12,
      macdSlow: params.macdSlow || 26,
      macdSignal: params.macdSignal || 9,
      atrLen: params.atrLen || 10
    }
  }

  protected async initialize(): Promise<void> {
    console.log(`BreakoutStrategy 初始化:`)
    console.log(`  交易对: ${this.params.symbol}`)
    console.log(`  时间周期: ${this.params.interval}`)
    console.log(`  LB=${this.params.lb}, DMA=${this.params.dma}, DM=${this.params.dm}`)
    console.log(`  TP=${this.params.tpPct * 100}%, XP=${this.params.xpPct * 100}%`)
    console.log(`  杠杆: ${this.params.leverage}x`)

    if (this.params.leverage > 1) {
      try {
        await this.binanceService.setLeverage(this.params.symbol, this.params.leverage)
        console.log(`  杠杆设置成功: ${this.params.leverage}x`)
      } catch (error) {
        console.error(`  杠杆设置失败:`, error)
      }
    }
  }

  protected calculateIndicators(klines: KlineData[]): IndicatorData {
    const n = klines.length
    const closes = klines.map(k => k.close)
    const highs = klines.map(k => k.high)
    const lows = klines.map(k => k.low)

    const emaD = this.calculateEMA(closes, this.params.dma)

    const tr = new Array(n).fill(0)
    for (let i = 1; i < n; i++) {
      tr[i] = Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      )
    }

    const atr = new Array(n).fill(0)
    for (let i = this.params.atrLen - 1; i < n; i++) {
      let sum = 0
      for (let j = i - this.params.atrLen + 1; j <= i; j++) {
        sum += tr[j]
      }
      atr[i] = sum / this.params.atrLen
    }

    const dragonLower = new Array(n).fill(0)
    for (let i = 0; i < n; i++) {
      dragonLower[i] = emaD[i] - this.params.dm * atr[i]
    }

    const emaFast = this.calculateEMA(closes, this.params.macdFast)
    const emaSlow = this.calculateEMA(closes, this.params.macdSlow)
    const macd = new Array(n).fill(0)
    for (let i = 0; i < n; i++) {
      macd[i] = emaFast[i] - emaSlow[i]
    }

    const signal = this.calculateEMA(macd, this.params.macdSignal)

    const histogram = new Array(n).fill(0)
    for (let i = 0; i < n; i++) {
      histogram[i] = macd[i] - signal[i]
    }

    const donchianHigh = new Array(n).fill(0)
    for (let i = this.params.lb - 1; i < n; i++) {
      let maxHigh = 0
      for (let j = i - this.params.lb + 1; j <= i; j++) {
        maxHigh = Math.max(maxHigh, highs[j])
      }
      donchianHigh[i] = maxHigh
    }

    return { atr, emaD, macd, signal, histogram, donchianHigh, dragonLower }
  }

  private calculateEMA(data: number[], period: number): number[] {
    const result: number[] = []
    const multiplier = 2 / (period + 1)
    
    for (let i = 0; i < data.length; i++) {
      if (i === 0) {
        result.push(data[i])
      } else if (i < period) {
        // Simple average for initialization
        let sum = 0
        for (let j = 0; j <= i; j++) {
          sum += data[j]
        }
        result.push(sum / (i + 1))
      } else {
        result.push((data[i] - result[i - 1]) * multiplier + result[i - 1])
      }
    }
    return result
  }

  public processKlineData(klines: KlineData[]): Signal | null {
    if (klines.length < this.params.lb + 1) {
      return null
    }

    // Calculate indicators
    this.indicators = this.calculateIndicators(klines)
    const idx = klines.length - 1
    const currentKline = klines[idx]
    const currentPrice = currentKline.close

    const { atr, emaD, macd, donchianHigh, dragonLower } = this.indicators
    const prevHigh = donchianHigh[idx - 1]

    // Entry signal: MACD > 0 AND price breaks above previous LB-period high
    if (!this.positionOpened) {
      if (macd[idx] > 0 && currentPrice > prevHigh) {
        console.log(`[BreakoutStrategy] 入场信号: 价格=${currentPrice}, 前高=${prevHigh}, MACD=${macd[idx].toFixed(4)}`)
        
        this.positionOpened = true
        this.entryPrice = currentPrice
        this.entryIndex = idx
        this.highWater = currentPrice
        this.tpTriggered = false
        this.partialTpExecuted = false
        this.remainingRatio = 1.0

        return {
          type: 'buy',
          symbol: this.params.symbol,
          quantity: this.calculatePositionSize(currentPrice),
          price: currentPrice,
          reason: 'breakout_entry'
        }
      }
    } else {
      // Position management
      const pnl = (currentPrice - this.entryPrice) / this.entryPrice
      const holdBars = idx - this.entryIndex
      this.highWater = Math.max(this.highWater, currentPrice)

      // Exit conditions
      let exitSignal: Signal | null = null
      let exitReason = ''

      // ① Dragon下轨止损
      if (currentPrice < dragonLower[idx]) {
        exitReason = 'dragon_stop_loss'
        exitSignal = this.createExitSignal(currentPrice, exitReason)
      }
      // ② Partial TP (5% take profit)
      else if (!this.partialTpExecuted && pnl >= this.params.tpPct && holdBars >= this.params.minHold) {
        this.partialTpExecuted = true
        this.tpTriggered = true
        this.remainingRatio = 1 - this.params.xpPct
        
        const partialQty = this.calculatePositionSize(currentPrice) * this.params.xpPct
        
        console.log(`[BreakoutStrategy] 部分止盈: 卖出${(this.params.xpPct * 100).toFixed(0)}%, 剩余${(this.remainingRatio * 100).toFixed(0)}%`)
        
        return {
          type: 'sell',
          symbol: this.params.symbol,
          quantity: partialQty,
          price: currentPrice,
          reason: 'partial_take_profit'
        }
      }
      // ③ ATR追踪止损 (for remaining position)
      else if (this.partialTpExecuted) {
        const trailStop = this.highWater * (1 - this.params.trailMult * atr[idx] / this.highWater)
        
        // 保本止损
        if (currentPrice < this.entryPrice * (1 - 0.002) && pnl > 0.03) {
          exitReason = 'breakeven_stop'
          exitSignal = this.createExitSignal(currentPrice, exitReason)
        }
        // ATR追踪止损
        else if (currentPrice < trailStop) {
          exitReason = 'atr_trailing_stop'
          exitSignal = this.createExitSignal(currentPrice, exitReason)
        }
      }
      // ④ 保本止损 (before partial TP)
      else if (!this.partialTpExecuted && holdBars >= this.params.minHold && pnl > 0.03) {
        if (currentPrice < this.entryPrice * (1 - 0.002)) {
          exitReason = 'breakeven_stop'
          exitSignal = this.createExitSignal(currentPrice, exitReason)
        }
      }

      if (exitSignal) {
        console.log(`[BreakoutStrategy] ${exitReason}: 价格=${currentPrice}, 盈利=${(pnl * 100).toFixed(2)}%`)
        this.positionOpened = false
        return exitSignal
      }
    }

    return null
  }

  private createExitSignal(currentPrice: number, reason: string): Signal {
    const quantity = this.calculatePositionSize(currentPrice) * this.remainingRatio
    return {
      type: 'sell',
      symbol: this.params.symbol,
      quantity,
      price: currentPrice,
      reason
    }
  }

  private calculatePositionSize(currentPrice: number): number {
    const orderMode = this.params['下单方式'] || '自动'
    const orderValue = parseFloat(this.params['百分比/金额'] || '0')
    
    if (orderMode === '百分比' && orderValue > 0) {
      const availableBalance = this.equity
      const marginAmount = availableBalance * (orderValue / 100)
      return (marginAmount * this.params.leverage) / currentPrice
    } else if (orderMode === '固定金额' && orderValue > 0) {
      return (orderValue * this.params.leverage) / currentPrice
    } else {
      const riskAmount = this.equity * 0.02
      const stopDistance = this.params.dm * (this.indicators?.atr[this.indicators.atr.length - 1] || 0)
      const adjustedEquity = this.equity * this.params.leverage
      
      if (stopDistance === 0) {
        return (adjustedEquity * 0.1) / currentPrice
      }
      
      return Math.min(riskAmount / stopDistance, (adjustedEquity * 0.95) / currentPrice)
    }
  }

  public getStrategyInfo(): any {
    return {
      name: 'Breakout Strategy',
      type: 'breakout',
      parameters: this.params,
      status: this.positionOpened ? 'in_position' : 'waiting',
      entryPrice: this.entryPrice,
      highWater: this.highWater
    }
  }
}
