import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { DataProvider } from './context/DataContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Patients from './pages/Patients'
import Medications from './pages/Medications'
import Silos from './pages/Silos'
import Prescriptions from './pages/Prescriptions'
import SettingsPage from './pages/Settings'
import Wheel from './pages/Wheel'

export default function App() {
  return (
    <DataProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="patients" element={<Patients />} />
            <Route path="medications" element={<Medications />} />
            <Route path="silos" element={<Silos />} />
            <Route path="prescriptions" element={<Prescriptions />} />
            <Route path="wheel" element={<Wheel />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DataProvider>
  )
}
