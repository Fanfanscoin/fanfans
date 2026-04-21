import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { User } from '../models/User'

export const register = async (req: Request, res: Response) => {
  try {
    const { username, password, apiKey, secretKey } = req.body

    // 检查用户是否已存在
    const existingUser = await User.findOne({ where: { username } })
    if (existingUser) {
      return res.status(400).json({ error: '用户名已存在' })
    }

    // 哈希密码
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const user = await User.create({
      username,
      password: hashedPassword,
      apiKey: apiKey || '',
      secretKey: secretKey || ''
    })

    // 生成JWT token
    const token = jwt.sign({ id: user.id }, 'secret_key', { expiresIn: '24h' })

    res.json({ token, user: { id: user.id, username, apiKey: user.apiKey } })
  } catch (error) {
    console.error('注册失败:', error)
    res.status(500).json({ error: '注册失败' })
  }
}

export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body

    // 查找用户
    const user = await User.findOne({ where: { username } })
    if (!user) {
      return res.status(400).json({ error: '用户名或密码错误' })
    }

    // 验证密码
    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      return res.status(400).json({ error: '用户名或密码错误' })
    }

    // 生成JWT token
    const token = jwt.sign({ id: user.id }, 'secret_key', { expiresIn: '24h' })

    res.json({ token, user: { id: user.id, username, apiKey: user.apiKey } })
  } catch (error) {
    console.error('登录失败:', error)
    res.status(500).json({ error: '登录失败' })
  }
}

export const updateApiKey = async (req: Request, res: Response) => {
  try {
    const { userId, apiKey, secretKey } = req.body

    // 更新API密钥
    await User.update({ apiKey, secretKey }, { where: { id: userId } })

    res.json({ message: 'API密钥更新成功' })
  } catch (error) {
    console.error('更新API密钥失败:', error)
    res.status(500).json({ error: '更新API密钥失败' })
  }
}