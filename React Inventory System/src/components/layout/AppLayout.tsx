import type { PropsWithChildren } from 'react'
import { Outlet } from 'react-router-dom'
import { useAppStore } from '../../stores/app.store'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout({ children }: PropsWithChildren) {
  const collapsed = useAppStore((state) => state.sidebarCollapsed)
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <div className={collapsed ? 'lg:ml-[76px]' : 'lg:ml-[248px]'}>
        <Topbar />
        <main className="min-h-[calc(100vh-72px)] p-4 md:p-6">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  )
}
