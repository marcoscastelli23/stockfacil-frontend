import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, ShoppingCart, Package, BarChart2,
  Users, FileText, Landmark, LogOut, BarChart
} from 'lucide-react'

export default function Layout() {
  const { usuario, logout, isAdmin, pvNombre } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  const NAV = [
    { to: '/',          label: 'Dashboard',     icon: LayoutDashboard, section: 'Principal' },
    { to: '/venta',     label: 'Nueva venta',   icon: ShoppingCart },
    { to: '/stock',     label: 'Stock',         icon: BarChart2,       section: 'Gestion' },
    { to: '/productos', label: 'Productos',     icon: Package },
    { to: '/clientes',  label: 'Clientes',      icon: Users },
    { to: '/facturas',  label: 'Facturas',      icon: FileText,        section: 'Finanzas' },
    { to: '/caja',      label: 'Caja',          icon: Landmark },
    ...(isAdmin ? [{ to: '/reportes', label: 'Reportes globales', icon: BarChart, section: 'Admin' }] : []),
  ]

  return (
    <div className="flex h-screen bg-gray-50">
      <aside className="w-52 flex-shrink-0 bg-white border-r border-gray-100 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-100">
          <p className="font-semibold text-gray-900">StockFacil</p>
          <p className="text-xs text-gray-400 mt-0.5">Gestion de negocios</p>
        </div>

        {/* Badge PV activo */}
        <div className="px-4 py-2 border-b border-gray-100">
          {isAdmin ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-700 bg-purple-50 px-2 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500 inline-block"></span>
              Administrador
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 bg-brand-50 px-2 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600 inline-block"></span>
              {pvNombre || 'Sin PV'}
            </span>
          )}
        </div>

        <nav className="flex-1 py-2 overflow-y-auto">
          {NAV.map((item) => (
            <div key={item.to}>
              {item.section && (
                <p className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-widest text-gray-400 font-medium">
                  {item.section}
                </p>
              )}
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2 mx-2 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-600 font-medium'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                <item.icon size={15} />
                {item.label}
              </NavLink>
            </div>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-gray-100">
          <p className="text-xs font-medium text-gray-700 truncate">{usuario?.nombre}</p>
          <p className="text-xs text-gray-400 capitalize mb-2">{usuario?.rol}</p>
          <button onClick={handleLogout} className="btn w-full justify-center text-gray-500 gap-1.5 text-xs">
            <LogOut size={13} /> Salir
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
