import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Dashboard from './pages/admin/Dashboard'
import NewIntake from './pages/admin/NewIntake'
import IntakeDetail from './pages/admin/IntakeDetail'
import ClientPortal from './pages/portal/ClientPortal'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/new" element={<NewIntake />} />
        <Route path="/admin/:id" element={<IntakeDetail />} />
        <Route path="/portal/:token" element={<ClientPortal />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
