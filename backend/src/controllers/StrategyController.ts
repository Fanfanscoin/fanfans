import { Request, Response } from 'express'
import Strategy from '../models/Strategy'
import strategyManager from '../services/StrategyManager'
import { User } from '../models/User'

export const createStrategy = async (req: Request, res: Response) => {
  try {
    const { userId, name, strategyType, params } = req.body

    const strategy = await Strategy.create({
      userId,
      name,
      strategyType,
      params,
      status: 'stopped'
    })

    res.json(strategy)
  } catch (error) {
    console.error('创建策略失败:', error)
    res.status(500).json({ error: '创建策略失败' })
  }
}

export const getStrategies = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params

    const strategies = await Strategy.findAll({ where: { userId } })
    res.json(strategies)
  } catch (error) {
    console.error('获取策略失败:', error)
    res.status(500).json({ error: '获取策略失败' })
  }
}

export const updateStrategy = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { name, params } = req.body

    await Strategy.update({ name, params }, { where: { id } })
    const updatedStrategy = await Strategy.findByPk(id)

    res.json(updatedStrategy)
  } catch (error) {
    console.error('更新策略失败:', error)
    res.status(500).json({ error: '更新策略失败' })
  }
}

export const deleteStrategy = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    await Strategy.destroy({ where: { id } })
    res.json({ message: '策略删除成功' })
  } catch (error) {
    console.error('删除策略失败:', error)
    res.status(500).json({ error: '删除策略失败' })
  }
}

export const updateStrategyStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { status } = req.body

    // 更新数据库中的状态
    await Strategy.update({ status }, { where: { id } })
    const updatedStrategy = await Strategy.findByPk(id)

    if (updatedStrategy) {
      // 获取用户信息（包含API密钥）
      const user = await User.findByPk(updatedStrategy.userId)
      if (user) {
        if (status === 'running') {
          // 启动策略
          await strategyManager.startStrategy(
            updatedStrategy.id,
            updatedStrategy.strategyType,
            user.apiKey,
            user.secretKey,
            updatedStrategy.params
          )
        } else if (status === 'stopped') {
          // 停止策略
          strategyManager.stopStrategy(updatedStrategy.id)
        }
      }
    }

    res.json(updatedStrategy)
  } catch (error) {
    console.error('更新策略状态失败:', error)
    res.status(500).json({ error: '更新策略状态失败' })
  }
}