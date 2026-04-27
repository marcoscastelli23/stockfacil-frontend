import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NuevaVenta from './pages/NuevaVenta'
import Reportes from './pages/Reportes'
import { Productos, Stock, Clientes, Facturas, Caja } from './pages/Pages'

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 10000 } } })

function PrivateRoute({ children }) {
  const { usuario } = useAuth()
  return usuario ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="venta" element={<NuevaVenta />} />
              <Route path="productos" element={<Productos />} />
              <Route path="stock" element={<Stock />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="facturas" element={<Facturas />} />
              <Route path="caja" element={<Caja />} />
              <Route path="reportes" element={<Reportes />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </AuthProvider>
    </QueryClientProvider>
  )
}
