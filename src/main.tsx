import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import App from './App.tsx'
import Login from './pages/Login.tsx'
import Register from './pages/Register.tsx'
import ApiBinding from './pages/ApiBinding.tsx'
import Dashboard from './pages/Dashboard.tsx'
import StrategyConfig from './pages/StrategyConfig.tsx'
import KlineChart from './pages/KlineChart.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <Routes>
        <Route path="/" element={<App />}>
          <Route index element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="api-binding" element={<ApiBinding />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="strategy" element={<StrategyConfig />} />
          <Route path="kline" element={<KlineChart />} />
        </Route>
      </Routes>
    </Router>
  </React.StrictMode>,
)