import { Bell, Menu, Moon, Search, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { useAppStore } from '../../stores/app.store'

export function Topbar() {
  const { theme, setTheme, setSidebarOpen } = useAppStore()

  useEffect(() => {
    const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.classList.toggle('dark', dark)
  }, [theme])

  const cycleTheme = () => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:px-6">
      <button
        onClick={() => setSidebarOpen(true)}
        className="mr-3 rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={18} />
      </button>

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
        <input
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          placeholder="Search products, SKUs, suppliers..."
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button onClick={cycleTheme} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Change theme">
          {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <button className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
          <Bell size={18} />
        </button>
        <div className="ml-1 h-8 w-px bg-slate-200" />
        <button className="ml-1 flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">A</div>
          <div className="hidden text-left sm:block">
            <div className="text-xs font-semibold text-slate-800">Administrator</div>
            <div className="text-[10px] text-slate-400">Local workspace</div>
          </div>
        </button>
      </div>
    </header>
  )
}
