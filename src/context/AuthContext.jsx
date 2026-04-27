import { createContext, useContext, useState, useCallback } from 'react'
import { authApi } from '../api/endpoints'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(localStorage.getItem('usuario')) } catch { return null }
  })

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password })
    const user = {
      id: data.usuario_id,
      nombre: data.usuario_nombre,
      rol: data.rol,
      punto_venta_id: data.punto_venta_id,
      punto_venta_nombre: data.punto_venta_nombre,
    }
    localStorage.setItem('token', data.access_token)
    localStorage.setItem('usuario', JSON.stringify(user))
    setUsuario(user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    setUsuario(null)
  }, [])

  const isAdmin = usuario?.rol === 'admin'
  const pvNombre = usuario?.punto_venta_nombre || null

  return (
    <AuthContext.Provider value={{ usuario, login, logout, isAdmin, pvNombre }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
