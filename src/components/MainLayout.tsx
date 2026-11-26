import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Sidebar from '../components/Sidebar'
import OpenShiftPrompt from './OpenShiftPrompt'
import { useSettings } from '../context/SettingsContext'

// الـ Layout الخاص بصفحات الإدارة (Sidebar + المحتوى)
// على الموبايل الـ Sidebar بيبقى درج بيفتح من زرار المنيو
const MainLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const { settings } = useSettings()

  // يقفل الدرج لما المستخدم يروح لصفحة تانية
  useEffect(() => setMenuOpen(false), [pathname])

  return (
    <div className='outletContainer'>
      <header className='mobileBar'>
        <strong>{settings.gymName || 'لوحة الإدارة'}</strong>
        <button
          type='button'
          aria-label={menuOpen ? 'قفل القائمة' : 'فتح القائمة'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>
      <div className={`sidebarBackdrop ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} />
      <Sidebar open={menuOpen} />
      <main className='outletContent'>
        <Outlet />
      </main>
      {/* شباك "افتح ورديتك" للموظف اللي بيمسك الدرج */}
      <OpenShiftPrompt />
    </div>
  )
}

export default MainLayout
