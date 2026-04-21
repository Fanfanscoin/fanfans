import React, { useState, useEffect } from 'react'

interface Balance {
  totalAsset: number
  availableBalance: number
  totalMarginBalance: number
  totalUnrealizedProfit: number
  marginRatio: number
  balances: any[]
}

interface Position {
  symbol: string
  positionSide: string
  amount: number
  entryPrice: number
  markPrice: number
  liquidationPrice: number
  leverage: number
  margin: number
  unrealizedPnL: number
  pnlPercent: number
  value: number
  updateTime: string
}

interface Strategy {
  id: number
  name: string
  strategyType: string
  status: string
  lastSignal: string
  profit: number
}

const strategyTypeNames: { [key: string]: string } = {
  'ma2': '双均线交叉策略',
  'rsi': 'RSI超买超卖策略',
  'grid': '网格交易策略',
  'breakout': '突破策略'
}

const Dashboard: React.FC = () => {
  const [balance, setBalance] = useState<Balance>({
    totalAsset: 0,
    availableBalance: 0,
    totalMarginBalance: 0,
    totalUnrealizedProfit: 0,
    marginRatio: 0,
    balances: []
  })
  const [positions, setPositions] = useState<Position[]>([])
  const [runningStrategies, setRunningStrategies] = useState<Strategy[]>([])
  const [loading, setLoading] = useState(true)

  const [error, setError] = useState<string>('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        setError('')
        const userStr = localStorage.getItem('user')
        if (!userStr) {
          throw new Error('用户未登录')
        }
        const user = JSON.parse(userStr)
        const userId = user.id

        const [accountResponse, positionsResponse, strategiesResponse] = await Promise.all([
          fetch(`http://localhost:3001/api/finance/account/${userId}`),
          fetch(`http://localhost:3001/api/finance/positions/${userId}`),
          fetch(`http://localhost:3001/api/strategies/${userId}`)
        ])

        if (!accountResponse.ok) {
          const errorData = await accountResponse.json()
          throw new Error(errorData.error || '获取账户信息失败')
        }
        const accountData = await accountResponse.json()
        setBalance(accountData)

        if (!positionsResponse.ok) {
          const errorData = await positionsResponse.json()
          throw new Error(errorData.error || '获取持仓信息失败')
        }
        const positionsData = await positionsResponse.json()
        setPositions(positionsData)

        if (strategiesResponse.ok) {
          const strategiesData = await strategiesResponse.json()
          const running = strategiesData
            .filter((s: any) => s.status === 'running')
            .map((s: any) => ({
              id: s.id,
              name: s.name,
              strategyType: s.strategyType,
              status: s.status,
              lastSignal: s.lastSignal || 'buy',
              profit: s.profit || 0
            }))
          setRunningStrategies(running)
        }
      } catch (error) {
        console.error('获取数据失败:', error)
        setError(error instanceof Error ? error.message : '获取数据失败')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return <div className="container"><div className="loading">加载中...</div></div>
  }

  if (error) {
    const userStr = localStorage.getItem('user')
    const user = userStr ? JSON.parse(userStr) : null
    const hasApiKey = user && user.apiKey

    return (
      <div className="container">
        <div className="card">
          <h2>仪表盘</h2>
          <div className="error">{error}</div>
          {hasApiKey ? (
            <>
              <p>API Key无效，请重新绑定</p>
              <button onClick={() => window.location.href = '/api-binding'}>重新绑定API</button>
            </>
          ) : (
            <>
              <p>请先绑定币安API Key</p>
              <button onClick={() => window.location.href = '/api-binding'}>绑定API</button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <h2>仪表盘</h2>

      <div className="card">
        <h3>账户概览</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="label">总资产</div>
            <div className="value">${balance.totalAsset.toFixed(2)}</div>
          </div>
          <div className="stat-card">
            <div className="label">可用余额</div>
            <div className="value">${balance.availableBalance?.toFixed(2) || '0.00'}</div>
          </div>
          <div className="stat-card">
            <div className="label">保证金</div>
            <div className="value">${balance.totalMarginBalance?.toFixed(2) || '0.00'}</div>
          </div>
          <div className="stat-card">
            <div className="label">未实现盈亏</div>
            <div className={`value ${(balance.totalUnrealizedProfit || 0) >= 0 ? 'positive' : 'negative'}`}>
              ${balance.totalUnrealizedProfit?.toFixed(2) || '0.00'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h3>运行中策略</h3>
          {runningStrategies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
              暂无运行中的策略
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>策略名称</th>
                    <th>类型</th>
                    <th>状态</th>
                    <th>盈亏</th>
                  </tr>
                </thead>
                <tbody>
                  {runningStrategies.map(strategy => (
                    <tr key={strategy.id}>
                      <td>{strategy.name}</td>
                      <td>{strategyTypeNames[strategy.strategyType] || strategy.strategyType}</td>
                      <td>
                        <span className="status-badge running">运行中</span>
                      </td>
                      <td className={strategy.profit >= 0 ? 'positive' : 'negative'}>
                        ${strategy.profit.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3>持仓统计</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="label">持仓数量</div>
              <div className="value">{positions.length}</div>
            </div>
            <div className="stat-card">
              <div className="label">总持仓价值</div>
              <div className="value">
                ${positions.reduce((sum, p) => sum + p.value, 0).toFixed(2)}
              </div>
            </div>
            <div className="stat-card">
              <div className="label">总未实现盈亏</div>
              <div className={`value ${positions.reduce((sum, p) => sum + p.unrealizedPnL, 0) >= 0 ? 'positive' : 'negative'}`}>
                ${positions.reduce((sum, p) => sum + p.unrealizedPnL, 0).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>持仓详情</h3>
        {positions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
            暂无持仓
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>交易对</th>
                  <th>方向</th>
                  <th>数量</th>
                  <th>开仓价</th>
                  <th>当前价</th>
                  <th>强平价</th>
                  <th>杠杆</th>
                  <th>保证金</th>
                  <th>未实现盈亏</th>
                  <th>收益率</th>
                  <th>更新时间</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((position, index) => (
                  <tr key={index}>
                    <td style={{ fontWeight: 600 }}>{position.symbol}</td>
                    <td>
                      <span style={{ color: position.positionSide === 'LONG' ? 'var(--accent-green)' : 'var(--accent-red)', fontWeight: 600 }}>
                        {position.positionSide === 'LONG' ? '做多' : '做空'}
                      </span>
                    </td>
                    <td>{position.amount.toFixed(4)}</td>
                    <td>${position.entryPrice.toFixed(2)}</td>
                    <td>${position.markPrice.toFixed(2)}</td>
                    <td style={{ color: 'var(--accent-yellow)' }}>${position.liquidationPrice.toFixed(2)}</td>
                    <td>{position.leverage}x</td>
                    <td>${position.margin.toFixed(2)}</td>
                    <td className={position.unrealizedPnL >= 0 ? 'positive' : 'negative'}>
                      ${position.unrealizedPnL.toFixed(2)}
                    </td>
                    <td className={position.pnlPercent >= 0 ? 'positive' : 'negative'}>
                      {position.pnlPercent >= 0 ? '+' : ''}{position.pnlPercent.toFixed(2)}%
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{position.updateTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
