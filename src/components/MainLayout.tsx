import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { toast } from 'react-toastify'
import Sidebar from '../components/Sidebar'
import OpenShiftPrompt from './OpenShiftPrompt'
import { useSettings } from '../context/SettingsContext'
import ThemeToggle from './ThemeToggle'

// الـ Layout الخاص بصفحات الإدارة (Sidebar + المحتوى)
// على الموبايل الـ Sidebar بيبقى درج بيفتح من زرار المنيو
const MainLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const { settings } = useSettings()

  // يقفل الدرج لما المستخدم يروح لصفحة تانية
  useEffect(() => setMenuOpen(false), [pathname])

  // اشتراك الجيم في السيستم متوقف (السيرفر رجّع 402) → رسالة واحدة واضحة
  useEffect(() => {
    const onSuspended = (e: Event) =>
      toast.error((e as CustomEvent<string>).detail || 'اشتراك الجيم في السيستم متوقف', {
        toastId: 'gym-suspended',
        autoClose: false,
      })
    window.addEventListener('gym-suspended', onSuspended)
    return () => window.removeEventListener('gym-suspended', onSuspended)
  }, [])

  return (
    <div className='outletContainer'>
      <header className='mobileBar'>
        <strong>{settings.gymName || 'لوحة الإدارة'}</strong>
        <span className='mobileBarActions'>
          <ThemeToggle />
        <button
          type='button'
          aria-label={menuOpen ? 'قفل القائمة' : 'فتح القائمة'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        </span>
      </header>
      <div className={`sidebarBackdrop ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} />
      <Sidebar open={menuOpen} />
      <main className='outletContent'>
        {/* السايد بار يفضل ثابت والصفحة بس هي اللي بتتحمّل */}
        <Suspense fallback={<div className='pageLoading'>جاري التحميل...</div>}>
          <Outlet />
        </Suspense>
      </main>
      {/* شباك "افتح ورديتك" للموظف اللي بيمسك الدرج */}
      <OpenShiftPrompt />
    </div>
  )
}

export default MainLayout
