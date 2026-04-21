import { Request, Response } from 'express'
import { User } from '../models/User'
import BinanceService from '../services/BinanceService'

export const getAccountInfo = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params

    // 获取用户信息
    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }

    // 创建BinanceService实例
    const binanceService = new BinanceService(user.apiKey, user.secretKey)

    // 获取账户信息
    const accountInfo = await binanceService.getAccountInfo()

    // 整理余额信息
    const totalAsset = parseFloat(accountInfo.totalWalletBalance)
    const availableBalance = parseFloat(accountInfo.availableBalance)
    const totalMarginBalance = parseFloat(accountInfo.totalMarginBalance)
    const totalUnrealizedProfit = parseFloat(accountInfo.totalUnrealizedProfit)
    const marginRatio = parseFloat(accountInfo.marginRatio)

    const balances = accountInfo.assets
      .filter((asset: any) => parseFloat(asset.walletBalance) > 0 || parseFloat(asset.unrealizedProfit) !== 0)
      .map((asset: any) => ({
        asset: asset.asset,
        walletBalance: parseFloat(asset.walletBalance),
        unrealizedProfit: parseFloat(asset.unrealizedProfit),
        marginBalance: parseFloat(asset.marginBalance) || 0
      }))

    res.json({
      totalAsset,
      availableBalance,
      totalMarginBalance,
      totalUnrealizedProfit,
      marginRatio: marginRatio || 0,
      balances
    })
  } catch (error) {
    console.error('获取账户信息失败:', error)
    res.status(500).json({ error: '获取账户信息失败' })
  }
}

export const getPositions = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params

    // 获取用户信息
    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }

    // 创建BinanceService实例
    const binanceService = new BinanceService(user.apiKey, user.secretKey)

    // 获取持仓信息
    const positionsInfo = await binanceService.getPositions()

    // 过滤出有持仓的交易对，并整理详细信息
    const positions = positionsInfo
      .filter((position: any) => parseFloat(position.positionAmt) !== 0)
      .map((position: any) => {
        const positionAmt = parseFloat(position.positionAmt)
        const entryPrice = parseFloat(position.entryPrice)
        const markPrice = parseFloat(position.markPrice)
        const unrealizedPnL = parseFloat(position.unrealizedProfit)
        const pnlPercent = entryPrice > 0 ? ((markPrice - entryPrice) / entryPrice) * 100 : 0
        const updateTime = position.updateTime ? new Date(position.updateTime).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '-'

        return {
          symbol: position.symbol,
          positionSide: position.positionSide,
          amount: positionAmt,
          entryPrice: entryPrice,
          markPrice: markPrice,
          liquidationPrice: parseFloat(position.liquidationPrice) || 0,
          leverage: parseInt(position.leverage) || 1,
          margin: parseFloat(position.isolatedMargin) || parseFloat(position.positionInitialMargin) || 0,
          unrealizedPnL: unrealizedPnL,
          pnlPercent: pnlPercent,
          value: Math.abs(positionAmt) * markPrice,
          updateTime: updateTime
        }
      })

    res.json(positions)
  } catch (error) {
    console.error('获取持仓信息失败:', error)
    res.status(500).json({ error: '获取持仓信息失败' })
  }
}