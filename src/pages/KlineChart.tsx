import React, { useEffect, useRef, useState } from 'react'
import { createChart } from 'lightweight-charts'

interface KlineData {
  time: number
  open: number
  high: number
  low: number
  close: number
}

const KlineChart: React.FC = () => {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<any>(null)
  const candlestickSeriesRef = useRef<any>(null)
  const ma5SeriesRef = useRef<any>(null)
  const ma20SeriesRef = useRef<any>(null)
  const [symbol, setSymbol] = useState('BTCUSDT')
  const [interval, setInterval] = useState('15m')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const calculateMA = (data: KlineData[], period: number) => {
    return data.map((item, index, array) => {
      if (index < period - 1) return { time: item.time, value: 0 }
      const sum = array.slice(index - period + 1, index + 1).reduce((acc, val) => acc + val.close, 0)
      return { time: item.time, value: sum / period }
    })
  }

  const fetchKlineData = async () => {
    if (!chartRef.current) return

    setLoading(true)
    setError(null)
    try {
      const userJson = localStorage.getItem('user')
      if (!userJson) {
        throw new Error('用户未登录，请先登录')
      }
      const user = JSON.parse(userJson)
      const userId = user.id
      console.log('正在获取K线数据:', symbol, interval, userId)
      const response = await fetch(`http://localhost:3001/api/kline/${userId}?symbol=${symbol}&interval=${interval}&limit=100`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || '获取K线数据失败')
      }

      const responseData = await response.json()
      const data: KlineData[] = responseData.value || []
      console.log('获取到K线数据:', data.length, '条')

      if (candlestickSeriesRef.current) {
        candlestickSeriesRef.current.setData(data)
      }
      if (ma5SeriesRef.current) {
        ma5SeriesRef.current.setData(calculateMA(data, 5))
      }
      if (ma20SeriesRef.current) {
        ma20SeriesRef.current.setData(calculateMA(data, 20))
      }
    } catch (error: any) {
      console.error('获取K线数据失败:', error)
      setError(error.message || '获取K线数据失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!chartContainerRef.current) return

    // 创建图表实例
    chartRef.current = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 500,
      layout: {
        backgroundColor: '#242b3d',
        textColor: '#8b98a8'
      },
      grid: {
        vertLines: {
          color: '#2d3548'
        },
        horzLines: {
          color: '#2d3548'
        }
      },
      crosshair: {
        mode: 2
      },
      priceScale: {
        position: 'right',
        mode: 0,
        textColor: '#8b98a8',
        borderColor: '#2d3548'
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        textColor: '#8b98a8',
        borderColor: '#2d3548'
      }
    })

    candlestickSeriesRef.current = chartRef.current.addCandlestickSeries({
      upColor: '#27ae60',
      downColor: '#e74c3c',
      borderUpColor: '#27ae60',
      borderDownColor: '#e74c3c',
      wickUpColor: '#27ae60',
      wickDownColor: '#e74c3c'
    })

    ma5SeriesRef.current = chartRef.current.addLineSeries({
      color: '#3498db',
      lineWidth: 1
    })

    ma20SeriesRef.current = chartRef.current.addLineSeries({
      color: '#f39c12',
      lineWidth: 1
    })

    fetchKlineData()

    // 响应窗口大小变化
    const handleResize = () => {
      if (chartRef.current && chartContainerRef.current) {
        chartRef.current.resize(chartContainerRef.current.clientWidth, 500)
      }
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (chartRef.current) {
        chartRef.current.remove()
      }
    }
  }, [])

  // 处理交易对和时间周期变化
  const handleSymbolChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSymbol(e.target.value)
    fetchKlineData()
  }

  const handleIntervalChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setInterval(e.target.value)
    fetchKlineData()
  }

  return (
    <div className="container">
      <h2>K线图表</h2>
      <div className="card">
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="symbol">交易对:</label>
          <select id="symbol" style={{ marginLeft: '1rem' }} value={symbol} onChange={handleSymbolChange}>
            <option value="BTCUSDT">BTCUSDT</option>
            <option value="ETHUSDT">ETHUSDT</option>
          </select>
          <label htmlFor="interval" style={{ marginLeft: '2rem' }}>时间周期:</label>
          <select id="interval" style={{ marginLeft: '1rem' }} value={interval} onChange={handleIntervalChange}>
            <option value="15m">15分钟</option>
            <option value="1h">1小时</option>
            <option value="4h">4小时</option>
          </select>
        </div>
        {loading ? (
          <div className="chart-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '500px' }}>
            <p>加载中...</p>
          </div>
        ) : error ? (
          <div className="chart-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '500px' }}>
            <p style={{ color: 'red' }}>{error}</p>
          </div>
        ) : (
          <div ref={chartContainerRef} className="chart-container"></div>
        )}
      </div>
    </div>
  )
}

export default KlineChart