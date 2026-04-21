import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const ApiBinding: React.FC = () => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    apiKey: '',
    secretKey: ''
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
    if (!formData.apiKey || !formData.secretKey) {
      setError('请填写币安API Key和Secret Key')
      return
    }

    try {
      // 从localStorage获取用户信息
      const userStr = localStorage.getItem('user')
      if (!userStr) {
        throw new Error('用户未登录')
      }
      const user = JSON.parse(userStr)
      const userId = user.id

      // 调用后端API绑定接口
      const response = await fetch(`http://localhost:3001/api/auth/update-api`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId,
          apiKey: formData.apiKey,
          secretKey: formData.secretKey
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'API绑定失败')
      }

      // 更新localStorage中的用户信息
      const updatedUser = { ...user, apiKey: formData.apiKey }
      localStorage.setItem('user', JSON.stringify(updatedUser))

      setSuccess('API绑定成功')
      setTimeout(() => {
        navigate('/dashboard')
      }, 1000)
    } catch (error) {
      console.error('API绑定失败:', error)
      setError(error instanceof Error ? error.message : 'API绑定失败')
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <h2>API绑定</h2>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="apiKey">币安API Key</label>
            <input
              type="text"
              id="apiKey"
              name="apiKey"
              value={formData.apiKey}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="secretKey">币安Secret Key</label>
            <input
              type="password"
              id="secretKey"
              name="secretKey"
              value={formData.secretKey}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit">绑定API</button>
        </form>
      </div>
    </div>
  )
}

export default ApiBinding