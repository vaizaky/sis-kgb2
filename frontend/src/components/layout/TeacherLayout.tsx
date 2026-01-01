import { ReactNode, useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { 
  LayoutDashboard, 
  BookOpen,
  ClipboardList,
  Users,
  Clock,
  FileText,
  Settings,
  LogOut,
  ChevronRight,
  ChevronDown,
  Calendar,
  CheckSquare,
  Award,
  Lock,
  BarChart3
} from 'lucide-react'

interface TeacherLayoutProps {
  children: ReactNode
  breadcrumbs?: { label: string; href?: string }[]
}

type MenuKey = 'pembelajaran' | 'absensi' | 'nilai' | 'pengaturan' | 'wali-kelas'

export default function TeacherLayout({ children, breadcrumbs = [] }: TeacherLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()
  
  // Auto-detect which menu should be open based on current path
  const getInitialMenu = (): MenuKey | null => {
    if (location.pathname.includes('/teacher/materials') || 
        location.pathname.includes('/teacher/assignments') ||
        location.pathname.includes('/teacher/exams')) {
      return 'pembelajaran'
    }
    if (location.pathname.includes('/teacher/attendance')) {
      return 'absensi'
    }
    if (location.pathname.includes('/teacher/grades')) {
      return 'nilai'
    }
    if (location.pathname.includes('/teacher/homeroom')) {
      return 'wali-kelas'
    }
    return null
  }
  
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(getInitialMenu())

  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'))
  const [hasHomeroom, setHasHomeroom] = useState(false)

  // Keep user state in sync when profile updates elsewhere
  useEffect(() => {
    const handler = () => setUser(JSON.parse(localStorage.getItem('user') || '{}'))
    window.addEventListener('user:updated', handler)
    return () => window.removeEventListener('user:updated', handler)
  }, [])

  // detect if current teacher is assigned as homeroom for any class
  useEffect(() => {
    const check = async () => {
      try {
        if (user?.role !== 'TEACHER') return
        const token = localStorage.getItem('accessToken')
        const res = await fetch(`/api/classes?homeroom_teacher_id=${user.id}`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json()
        if (data?.success && Array.isArray(data.data) && data.data.length > 0) setHasHomeroom(true)
      } catch (err) {
        // ignore
      }
    }
    check()
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    toast.success('Logout berhasil')
    navigate('/login')
  }

  const toggleMenu = (menu: MenuKey) => {
    setOpenMenu(openMenu === menu ? null : menu)
  }

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg fixed h-full overflow-y-auto z-10">
        {/* Logo & Title */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-3">
            <img src="/logo-kgb2.png" alt="Logo" className="w-10 h-10" />
            <div>
              <h1 className="font-bold text-blue-700 text-sm">SIS SMKS KGB2</h1>
              <p className="text-xs text-gray-500">Sistem Integrasi Sekolah</p>
            </div>
          </div>
        </div>

        {/* Menu */}
        <nav className="p-4 pb-32">
          <div className="space-y-1">
            {/* Dashboard */}
            <button 
              onClick={() => navigate('/teacher/dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium text-sm ${
                isActive('/teacher/dashboard') 
                  ? 'text-blue-600 bg-blue-50' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Dashboard</span>
            </button>

            {/* Pembelajaran */}
            <div className="mt-1">
              <button 
                onClick={() => toggleMenu('pembelajaran')}
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <BookOpen className="w-5 h-5" />
                  <span>PEMBELAJARAN</span>
                </div>
                {openMenu === 'pembelajaran' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'pembelajaran' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/teacher/materials')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/materials')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Materi Ajar</span>
                  </button>
                  <button 
                    onClick={() => navigate('/teacher/assignments')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/assignments')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Tugas</span>
                  </button>
                  <button 
                    onClick={() => navigate('/teacher/exams')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/exams')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>Ujian</span>
                  </button>
                </div>
              )}
            </div>

            {/* Absensi */}
            <div className="mt-1">
              <button 
                onClick={() => toggleMenu('absensi')}
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <Clock className="w-5 h-5" />
                  <span>ABSENSI</span>
                </div>
                {openMenu === 'absensi' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'absensi' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/teacher/attendance/input')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/attendance/input')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Input Absensi</span>
                  </button>
                  <button 
                    onClick={() => navigate('/teacher/attendance/history')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/attendance/history')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Riwayat Absensi</span>
                  </button>
                  <button 
                    onClick={() => navigate('/teacher/attendance/recap')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/attendance/recap')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Rekap Absensi</span>
                  </button>
                </div>
              )}
            </div>

            {/* Nilai */}
            <div className="mt-1">
              <button 
                onClick={() => toggleMenu('nilai')}
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <Award className="w-5 h-5" />
                  <span>NILAI</span>
                </div>
                {openMenu === 'nilai' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'nilai' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/teacher/grades/input')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/grades/input')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Input Nilai</span>
                  </button>
                  <button 
                    onClick={() => navigate('/teacher/grades/recap')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/grades/recap')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Rekap Nilai</span>
                  </button>
                </div>
              )}
            </div>

            {/* Wali Kelas */}
            <div className="mt-1">
              {hasHomeroom && (
              <>
              <button 
                onClick={() => toggleMenu('wali-kelas')}
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <Award className="w-5 h-5" />
                  <span>WALI KELAS</span>
                </div>
                {openMenu === 'wali-kelas' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              {openMenu === 'wali-kelas' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/teacher/homeroom/access')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/homeroom/access')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                    <span>Akses Ujian</span>
                  </button>
                  <button 
                    onClick={() => navigate('/teacher/homeroom/reports')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/homeroom/reports')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Cetak Raport</span>
                  </button>
                </div>
              )}
              </>
              )}
            </div>

            {/* Pengaturan */}
            <div className="mt-1">
              <button 
                onClick={() => toggleMenu('pengaturan')}
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <Settings className="w-5 h-5" />
                  <span>PENGATURAN</span>
                </div>
                {openMenu === 'pengaturan' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'pengaturan' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/teacher/profile')}
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/teacher/profile')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Profile</span>
                  </button>

                </div>
              )}
            </div>
          </div>
        </nav>

        {/* User Info & Logout */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-white">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-10 h-10 rounded-full overflow-hidden">
              {user?.photo_url ? (
                <img src={user.photo_url} alt="Avatar" className="w-10 h-10 object-cover" />
              ) : (
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-semibold text-sm">
                    {user?.full_name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">{user?.full_name || 'User'}</p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64">
        {/* Breadcrumb */}
        {breadcrumbs.length > 0 && (
          <div className="bg-white border-b px-8 py-3">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <button 
                onClick={() => navigate('/teacher/dashboard')}
                className="hover:text-blue-600"
              >
                Dashboard
              </button>
              {breadcrumbs.map((crumb, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span>/</span>
                  {crumb.href ? (
                    <button 
                      onClick={() => navigate(crumb.href!)}
                      className="hover:text-blue-600"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span className="text-gray-900 font-medium">{crumb.label}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Page Content */}
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
