import { ReactNode, useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { 
  LayoutDashboard, 
  Database, 
  Users, 
  FileText, 
  FileSpreadsheet, 
  Settings,
  LogOut,
  ChevronRight,
  ChevronDown,
  Calendar,
  Target,
  Building2,
  UserCircle,
  UsersRound,
  ClipboardCheck,
  Download,
  Upload,
  BarChart3,
  FileBarChart,
  Printer,
  Lock,
  School,
  BookOpen,
  ClipboardList,
  GraduationCap,
  UserCheck
} from 'lucide-react'

interface AdminLayoutProps {
  children: ReactNode
  breadcrumbs?: { label: string; href?: string }[]
}

type MenuKey = 'master-data' | 'user-management' | 'nilai-raport' | 'laporan' | 'pengaturan'

export default function AdminLayout({ children, breadcrumbs = [] }: AdminLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const getInitialMenu = (): MenuKey | null => {
    if (location.pathname.includes('/admin/teachers') || 
        location.pathname.includes('/admin/students') ||
        location.pathname.includes('/admin/teacher-assignments') ||
        location.pathname.includes('/admin/export-import')) {
      return 'user-management'
    }
    if (location.pathname.includes('/admin/academic-years') ||
        location.pathname.includes('/admin/majors') ||
        location.pathname.includes('/admin/classes') ||
        location.pathname.includes('/admin/subjects')) {
      return 'master-data'
    }
    if (location.pathname.includes('/admin/grades') ||
        location.pathname.includes('/admin/report-cards')) {
      return 'nilai-raport'
    }
    if (location.pathname.includes('/admin/settings')) {
      return 'pengaturan'
    }
    return null
  }
  
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)

  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'))

  // Keep user state in sync when profile updates elsewhere
  useEffect(() => {
    const handler = () => setUser(JSON.parse(localStorage.getItem('user') || '{}'))
    window.addEventListener('user:updated', handler)
    return () => window.removeEventListener('user:updated', handler)
  }, [])

  // Update open menu based on current path
  useEffect(() => {
    const initialMenu = getInitialMenu()
    setOpenMenu(initialMenu)
    setIsInitialized(true)
  }, [location.pathname])

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    toast.success('Logout berhasil')
    navigate('/login')
  }

  const toggleMenu = (menu: MenuKey) => {
    setOpenMenu(prevMenu => prevMenu === menu ? null : menu)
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
            {/* Beranda */}
            <button 
              onClick={() => navigate('/dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium text-sm ${
                isActive('/dashboard') 
                  ? 'text-blue-600 bg-blue-50' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Beranda</span>
            </button>

            {/* Master Data */}
            <div className="pt-2">
              <button 
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleMenu('master-data')
                }}
                type="button"
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <Database className="w-5 h-5" />
                  <span>MASTER DATA</span>
                </div>
                {openMenu === 'master-data' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'master-data' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/admin/academic-years')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/academic-years')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Tahun Ajaran</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/majors')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/majors')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Target className="w-4 h-4" />
                    <span>Kompetensi Keahlian</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/classes')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/classes')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <School className="w-4 h-4" />
                    <span>Kelas</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/training-classes')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/training-classes')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Kelas Training</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/subjects')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/subjects')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Mata Pelajaran</span>
                  </button>
                </div>
              )}
            </div>

            {/* User Management */}
            <div className="pt-2">
              <button 
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleMenu('user-management')
                }}
                type="button"
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <Users className="w-5 h-5" />
                  <span>USER MANAGEMENT</span>
                </div>
                {openMenu === 'user-management' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'user-management' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/admin/teachers')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/teachers')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <UserCircle className="w-4 h-4" />
                    <span>Kelola Guru</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/students')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/students')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <UsersRound className="w-4 h-4" />
                    <span>Kelola Siswa</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/teacher-assignments')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/teacher-assignments')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Assignment Guru</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/export-import')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/export-import')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Download className="w-4 h-4" />
                    <span>Export/Import</span>
                  </button>
                </div>
              )}
            </div>

            {/* Nilai & Raport */}
            <div className="pt-2">
              <button 
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleMenu('nilai-raport')
                }}
                type="button"
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <FileText className="w-5 h-5" />
                  <span>NILAI & RAPORT</span>
                </div>
                {openMenu === 'nilai-raport' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'nilai-raport' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    onClick={() => navigate('/admin/grades/input')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/grades/input')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Input Nilai</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/report-cards')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${
                      isActive('/admin/report-cards')
                        ? 'text-blue-600 bg-blue-50 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Printer className="w-4 h-4" />
                    <span>Raport Siswa</span>
                  </button>
                  <button 
                    type="button"
                    className="w-full flex items-center space-x-3 px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg text-sm"
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Leger/Rekap Nilai</span>
                  </button>
                </div>
              )}
            </div>

            {/* Laporan */}
            <div className="pt-2">
              <button 
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleMenu('laporan')
                }}
                type="button"
                className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium"
              >
                <div className="flex items-center space-x-3">
                  <FileSpreadsheet className="w-5 h-5" />
                  <span>LAPORAN</span>
                </div>
                {openMenu === 'laporan' ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              
              {openMenu === 'laporan' && (
                <div className="ml-4 mt-1 space-y-1">
                  <button 
                    type="button"
                    className="w-full flex items-center space-x-3 px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg text-sm"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Laporan Guru</span>
                  </button>
                  <button 
                    type="button"
                    className="w-full flex items-center space-x-3 px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg text-sm"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Laporan Siswa</span>
                  </button>
                  <button 
                    type="button"
                    className="w-full flex items-center space-x-3 px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-lg text-sm"
                  >
                    <FileBarChart className="w-4 h-4" />
                    <span>Laporan Assignment</span>
                  </button>
                </div>
              )}
            </div>

            {/* Pengaturan (only for ADMIN) */}
            {user?.role === 'ADMIN' && (
            <div className="pt-2">
              <button 
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  toggleMenu('pengaturan')
                }}
                type="button"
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
                    onClick={() => navigate('/admin/settings/school')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${isActive('/admin/settings/school') ? 'text-blue-600 bg-blue-50 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Profil Sekolah</span>
                  </button>
                  <button 
                    onClick={() => navigate('/admin/settings/change-password')}
                    type="button"
                    className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-sm ${isActive('/admin/settings/change-password') ? 'text-blue-600 bg-blue-50 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    <Lock className="w-4 h-4" />
                    <span>Ubah Password</span>
                  </button>
                </div>
              )}
            </div>
            )}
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
                  <span className="text-blue-600 font-semibold text-sm">{user?.full_name?.charAt(0).toUpperCase() || 'U'}</span>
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
            type="button"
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
              {breadcrumbs.map((crumb, index) => (
                <div key={index} className="flex items-center space-x-2">
                  {index > 0 && <span>/</span>}
                  {crumb.href ? (
                    <button 
                      onClick={() => navigate(crumb.href!)}
                      type="button"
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
