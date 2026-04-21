import { BaseStrategy, StrategyParams } from './BaseStrategy'
import MA2Strategy from './MA2Strategy'
import RSIStrategy from './RSIStrategy'
import GridStrategy from './GridStrategy'
import { BreakoutStrategy } from './BreakoutStrategy'

class StrategyFactory {
  static createStrategy(strategyType: string, apiKey: string, secretKey: string, params: StrategyParams): BaseStrategy {
    switch (strategyType) {
      case 'ma2':
        return new MA2Strategy(apiKey, secretKey, params)
      case 'rsi':
        return new RSIStrategy(apiKey, secretKey, params)
      case 'grid':
        return new GridStrategy(apiKey, secretKey, params)
      case 'breakout':
        return new BreakoutStrategy(apiKey, secretKey, params)
      default:
        throw new Error(`未知的策略类型: ${strategyType}`)
    }
  }
}

export default StrategyFactory