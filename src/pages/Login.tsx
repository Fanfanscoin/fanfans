import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const Login: React.FC = () => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // 简单验证
    if (!formData.username || !formData.password) {
      setError('请填写用户名和密码')
      return
    }

    try {
      // 调用后端登录API
      const response = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '登录失败')
      }

      const data = await response.json()

      // 存储用户信息到localStorage
      localStorage.setItem('user', JSON.stringify({
        id: data.user.id,
        username: data.user.username,
        apiKey: data.user.apiKey
      }))

      setSuccess('登录成功')
      setTimeout(() => {
        // 检查用户是否已绑定API
        if (data.user.apiKey) {
          navigate('/dashboard')
        } else {
          navigate('/api-binding')
        }
      }, 1000)
    } catch (error) {
      console.error('登录失败:', error)
      setError(error instanceof Error ? error.message : '登录失败')
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <h2>登录</h2>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">用户名</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit">登录</button>
        </form>
        <p style={{ marginTop: '16px', textAlign: 'center' }}>
          还没有账号？ <Link to="/register">注册</Link>
        </p>
      </div>
    </div>
  )
}

export default Login