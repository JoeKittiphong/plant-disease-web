import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { Scan } from './Scan'
import { startOffline } from './offline'
import './style.css'

const History = lazy(() => import('./History'))
const Guides = lazy(() => import('./Guides'))

function App() {
  const [offline, setOffline] = useState(import.meta.env.PROD ? 'กำลังเตรียมออฟไลน์…' : 'โหมดพัฒนา')
  useEffect(() => startOffline(setOffline), [])
  return <HashRouter><header><div className="wrap mast"><NavLink to="/" className="brand"><img src="./leaf.svg" alt=""/>ดูใบ</NavLink><span className="badge">{offline}</span></div></header>
    <nav aria-label="เมนูหลัก"><div className="wrap tabs"><NavLink end to="/">ตรวจข้าว</NavLink><NavLink to="/history">ประวัติ</NavLink><NavLink to="/guide">คู่มือ</NavLink></div></nav>
    <main className="wrap"><Suspense fallback={<p className="card" role="status">กำลังเปิดหน้า…</p>}><Routes><Route path="/" element={<Scan/>}/><Route path="/history" element={<History/>}/><Route path="/guide" element={<Guides/>}/><Route path="*" element={<Scan/>}/></Routes></Suspense></main></HashRouter>
}
createRoot(document.getElementById('root')!).render(<App/>)
