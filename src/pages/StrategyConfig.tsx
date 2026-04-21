import React, { useState, useEffect } from 'react'

const strategyTypeMap: { [key: number]: string } = {
  1: 'ma2',
  2: 'rsi',
  3: 'grid',
  4: 'breakout'
}

const StrategyConfig: React.FC = () => {
  const [strategies, setStrategies] = useState([
    {
      id: 1,
      name: '双均线交叉策略',
      params: [
        { name: '交易对', value: 'BTCUSDT' },
        { name: '快线周期', value: '5' },
        { name: '慢线周期', value: '20' },
        { name: '下单数量', value: '0.001' }
      ]
    },
    {
      id: 2,
      name: 'RSI 超买超卖策略',
      params: [
        { name: '交易对', value: 'ETHUSDT' },
        { name: 'RSI周期', value: '14' },
        { name: '超买阈值', value: '70' },
        { name: '超卖阈值', value: '30' },
        { name: '下单数量', value: '0.01' }
      ]
    },
    {
      id: 3,
      name: '网格交易策略',
      params: [
        { name: '交易对', value: 'BTCUSDT' },
        { name: '网格层数', value: '5' },
        { name: '价格区间', value: '38000-42000' },
        { name: '每层数量', value: '0.0005' }
      ]
    },
    {
          id: 4,
          name: '突破策略 (Breakout)',
          params: [
            { name: '交易对', value: 'BTCUSDT', type: 'select', options: ['BTCUSDT', 'ETHUSDT'] },
            { name: '时间周期', value: '1h', type: 'select', options: ['15m', '1h', '4h'] },
            { name: 'LB (前高周期)', value: '20' },
            { name: 'DMA (均线周期)', value: '15' },
            { name: 'DM (ATR倍数)', value: '2.5' },
            { name: 'TP_PCT (止盈%)', value: '0.05' },
            { name: 'XP_PCT (止盈比例%)', value: '0.60' },
            { name: 'MIN_HOLD (最小持仓)', value: '5' },
            { name: 'TRAIL_MULT (追踪倍数)', value: '3.0' },
            { name: '下单方式', value: '自动' },
            { name: '百分比/金额', value: '0' },
            { name: '杠杆', value: '1' },
            { name: 'MACD_FAST', value: '12' },
            { name: 'MACD_SLOW', value: '26' },
            { name: 'MACD_SIGNAL', value: '9' },
            { name: 'ATR周期', value: '10' }
          ]
        }
  ])

  const [savedInstances, setSavedInstances] = useState<any[]>([])
  const [selectedStrategy, setSelectedStrategy] = useState<number | null>(null)
  const [instanceName, setInstanceName] = useState('')
  const [configParams, setConfigParams] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchStrategies()
  }, [])

  const fetchStrategies = async () => {
    try {
      const userJson = localStorage.getItem('user')
      if (!userJson) return
      const user = JSON.parse(userJson)
      const response = await fetch(`http://localhost:3001/api/strategies/${user.id}`)
      if (response.ok) {
        const data = await response.json()
        setSavedInstances(data.map((s: any) => ({
          id: s.id,
          name: s.name,
          strategyId: Object.keys(strategyTypeMap).find(key => strategyTypeMap[parseInt(key)] === s.strategyType) 
            ? parseInt(Object.keys(strategyTypeMap).find(key => strategyTypeMap[parseInt(key)] === s.strategyType)!) 
            : 1,
          strategyType: s.strategyType,
          params: Object.entries(s.params).map(([key, value]) => ({ name: key, value: String(value) })),
          status: s.status
        })))
      }
    } catch (error) {
      console.error('获取策略列表失败:', error)
    }
  }

  const handleStrategySelect = (strategyId: number) => {
    const strategy = strategies.find(s => s.id === strategyId)
    if (strategy) {
      setSelectedStrategy(strategyId)
      setConfigParams(strategy.params.map(p => ({ ...p })))
      setInstanceName(`${strategy.name} 实例`)
    }
  }

  const handleParamChange = (index: number, value: string) => {
    setConfigParams(prev => {
      const newParams = [...prev]
      newParams[index].value = value
      return newParams
    })
  }

  const handleSaveInstance = async () => {
    if (!selectedStrategy || !instanceName) return

    setLoading(true)
    try {
      const userJson = localStorage.getItem('user')
      if (!userJson) {
        alert('用户未登录')
        return
      }
      const user = JSON.parse(userJson)
      
      const paramsObj: { [key: string]: any } = {}
      configParams.forEach(p => {
        const key = p.name.split('(')[0].trim()
        let value: any = p.value
        if (['快线周期', '慢线周期', 'RSI周期', '网格层数', 'LB (前高周期)', 'DMA (均线周期)', 'DM (ATR倍数)', 'MIN_HOLD (最小持仓)', 'MACD_FAST', 'MACD_SLOW', 'MACD_SIGNAL', 'ATR周期'].includes(p.name)) {
          value = parseInt(p.value)
        } else if (['TP_PCT (止盈%)', 'XP_PCT (止盈比例%)', 'TRAIL_MULT (追踪倍数)', '下单数量(0=自动)', '下单数量', '每层数量'].includes(p.name)) {
          value = parseFloat(p.value)
        }
        paramsObj[key] = value
      })

      const strategyType = strategyTypeMap[selectedStrategy] || 'ma2'

      const response = await fetch('http://localhost:3001/api/strategies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          name: instanceName,
          strategyType,
          params: paramsObj
        })
      })

      if (response.ok) {
        await fetchStrategies()
        setSelectedStrategy(null)
        setInstanceName('')
        setConfigParams([])
      } else {
        alert('创建策略失败')
      }
    } catch (error) {
      console.error('创建策略失败:', error)
      alert('创建策略失败')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleStatus = async (instanceId: number, currentStatus: string) => {
    setLoading(true)
    try {
      const newStatus = currentStatus === 'running' ? 'stopped' : 'running'
      const response = await fetch(`http://localhost:3001/api/strategies/${instanceId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })

      if (response.ok) {
        await fetchStrategies()
      } else {
        alert('更新策略状态失败')
      }
    } catch (error) {
      console.error('更新策略状态失败:', error)
      alert('更新策略状态失败')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteInstance = async (instanceId: number) => {
    if (!confirm('确定要删除这个策略吗？')) return

    setLoading(true)
    try {
      const response = await fetch(`http://localhost:3001/api/strategies/${instanceId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await fetchStrategies()
      } else {
        alert('删除策略失败')
      }
    } catch (error) {
      console.error('删除策略失败:', error)
      alert('删除策略失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <h2>策略配置</h2>

      <div className="grid">
        <div className="card">
          <h3>可用策略</h3>
          <ul style={{ listStyle: 'none' }}>
            {strategies.map(strategy => (
              <li key={strategy.id} style={{ marginBottom: '1rem' }}>
                <h4>{strategy.name}</h4>
                <button onClick={() => handleStrategySelect(strategy.id)}>
                  配置
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>策略配置</h3>
          {selectedStrategy ? (
            <form onSubmit={(e) => { e.preventDefault(); handleSaveInstance(); }}>
              <div className="form-group">
                <label>实例名称</label>
                <input
                  type="text"
                  value={instanceName}
                  onChange={(e) => setInstanceName(e.target.value)}
                  required
                />
              </div>
              {configParams.map((param, index) => (
                <div className="form-group" key={index}>
                  <label>{param.name}</label>
                  {param.name === '下单方式' ? (
                    <select
                      value={param.value}
                      onChange={(e) => handleParamChange(index, e.target.value)}
                      required
                    >
                      <option value="自动">自动</option>
                      <option value="百分比">百分比</option>
                      <option value="固定金额">固定金额</option>
                    </select>
                  ) : param.name === '交易对' ? (
                    <select
                      value={param.value}
                      onChange={(e) => handleParamChange(index, e.target.value)}
                      required
                    >
                      <option value="BTCUSDT">BTCUSDT</option>
                      <option value="ETHUSDT">ETHUSDT</option>
                    </select>
                  ) : param.name === '时间周期' ? (
                    <select
                      value={param.value}
                      onChange={(e) => handleParamChange(index, e.target.value)}
                      required
                    >
                      <option value="15m">15分钟</option>
                      <option value="1h">1小时</option>
                      <option value="4h">4小时</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={param.value}
                      onChange={(e) => handleParamChange(index, e.target.value)}
                      required
                    />
                  )}
                </div>
              ))}
              <button type="submit">保存实例</button>
            </form>
          ) : (
            <p>请选择一个策略进行配置</p>
          )}
        </div>
      </div>

      <div className="card">
        <h3>已保存的策略实例</h3>
        <table className="table">
          <thead>
            <tr>
              <th>实例名称</th>
              <th>策略类型</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {savedInstances.map(instance => {
              const strategy = strategies.find(s => s.id === instance.strategyId)
              return (
                <tr key={instance.id}>
                  <td>{instance.name}</td>
                  <td>{strategy?.name}</td>
                  <td className={`status-${instance.status}`}>
                    {instance.status === 'running' ? '运行中' : '已停止'}
                  </td>
                  <td>
                    <button onClick={() => handleToggleStatus(instance.id, instance.status)}>
                      {instance.status === 'running' ? '停止' : '启动'}
                    </button>
                    <button onClick={() => handleDeleteInstance(instance.id)} style={{ marginLeft: '0.5rem', backgroundColor: '#e74c3c' }}>
                      删除
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default StrategyConfig