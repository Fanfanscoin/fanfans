import React from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const userJson = localStorage.getItem('user')
  const isLoggedIn = !!userJson
  const user = userJson ? JSON.parse(userJson) : null
  const isAuthPage = location.pathname === '/' || location.pathname === '/register'

  const handleLogout = () => {
    localStorage.removeItem('user')
    navigate('/')
  }

  return (
    <div className="app">
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <h1>多策略量化交易平台</h1>
          <nav className="nav">
            {isLoggedIn ? (
              <>
                <Link to="/dashboard">仪表盘</Link>
                <Link to="/strategy">策略配置</Link>
                <Link to="/kline">K线图表</Link>
                <Link to="/api-binding">API绑定</Link>
              </>
            ) : isAuthPage ? (
              <>
                <Link to="/">登录</Link>
                <Link to="/register">注册</Link>
              </>
            ) : (
              <>
                <Link to="/">登录</Link>
                <Link to="/register">注册</Link>
              </>
            )}
          </nav>
        </div>
        {isLoggedIn && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              background: 'rgba(255,255,255,0.1)',
              borderRadius: '8px',
              fontSize: '0.9rem'
            }}>
              <span style={{ color: 'var(--text-secondary)' }}>账户:</span>
              <span style={{ fontWeight: 600 }}>{user?.username || 'User'}</span>
            </div>
            <button
              onClick={handleLogout}
              style={{
                padding: '0.5rem 1rem',
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '8px',
                color: 'var(--accent-red)',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)'
                e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              退出登录
            </button>
          </div>
        )}
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <p>© 2026 多策略量化交易平台</p>
      </footer>
    </div>
  )
}

export default App
