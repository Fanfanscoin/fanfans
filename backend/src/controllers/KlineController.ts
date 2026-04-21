import { Request, Response } from 'express'
import { User } from '../models/User'
import BinanceService from '../services/BinanceService'

export const getKlineData = async (req: Request, res: Response) => {
  try {
    const { symbol, interval, limit } = req.query
    const { userId } = req.params

    // 获取用户信息
    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }

    // 创建BinanceService实例
    const binanceService = new BinanceService(user.apiKey, user.secretKey)

    // 获取K线数据
    const klines = await binanceService.getKlines(
      symbol as string || 'BTCUSDT',
      interval as string || '1m',
      parseInt(limit as string) || 100
    )

    // 格式化K线数据
    const formattedData = klines.map((kline: any) => ({
      time: parseInt(kline[0]) / 1000,
      open: parseFloat(kline[1]),
      high: parseFloat(kline[2]),
      low: parseFloat(kline[3]),
      close: parseFloat(kline[4])
    }))

    res.json(formattedData)
  } catch (error) {
    console.error('获取K线数据失败:', error)
    res.status(500).json({ error: '获取K线数据失败' })
  }
}