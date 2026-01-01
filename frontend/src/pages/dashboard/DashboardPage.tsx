import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import axios from 'axios'
import AdminLayout from '../../components/layout/AdminLayout'

import { 
  LayoutDashboard, 
  Database, 
  Users, 
  FileText, 
  FileSpreadsheet, 
  Settings,
  LogOut,
  GraduationCap,
  UserCheck,
  School,
  BookOpen,
  ClipboardList,
  Award,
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
  Lock
} from 'lucide-react'

interface User {
  id: string
  username: string
  full_name: string
  role: string
  email: string | null
}

interface Stats {
  totalUsers: number
  totalAdmins: number
  totalTeachers: number
  totalStudents: number
  activeUsers: number
  inactiveUsers: number
  totalClasses: number
  totalSubjects: number
  totalAssignments: number
  totalTeacherAssignments: number
  totalMajors: number
}

type MenuKey = 'master-data' | 'user-management' | 'nilai-raport' | 'laporan' | 'pengaturan'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [classDist, setClassDist] = useState<Array<{ class_id: string; name: string; students: number }>>([])
  const [majorDist, setMajorDist] = useState<Array<{ major_id: string; name: string; students: number }>>([])
  const [topTeachers, setTopTeachers] = useState<Array<{ teacher_id: string; full_name: string | null; nuptk: string | null; total: number }>>([])
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    const userData = localStorage.getItem('user')

    if (!token || !userData) {
      navigate('/login')
      return
    }

    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)

    // Redirect based on role
    if (parsedUser.role === 'TEACHER') {
      navigate('/teacher/dashboard')
      return
    } else if (parsedUser.role === 'STUDENT') {
      navigate('/student/dashboard')
      return
    }

    // Only fetch stats for ADMIN
    if (parsedUser.role === 'ADMIN') {
      fetchStats(token)
      fetchDashboardData(token)
    }
  }, [navigate])

  const fetchStats = async (token: string) => {
    try {
      const response = await axios.get('/api/users/stats', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.data.success) {
        setStats(response.data.data)
      }
    } catch (error: any) {
      console.error('Fetch stats error:', error)
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        handleLogout()
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchDashboardData = async (token: string) => {
    try {
      const [cls, maj, top] = await Promise.all([
        axios.get('/api/dashboard/classes', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/dashboard/majors', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/dashboard/top-teachers', { headers: { Authorization: `Bearer ${token}` } })
      ])

      if (cls.data.success) setClassDist(cls.data.data)
      if (maj.data.success) setMajorDist(maj.data.data)
      if (top.data.success) setTopTeachers(top.data.data)
    } catch (error: any) {
      console.error('Fetch dashboard data error:', error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    toast.success('Logout berhasil')
    navigate('/login')
  }

  const toggleMenu = (menu: MenuKey) => {
    setOpenMenu(openMenu === menu ? null : menu)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <AdminLayout breadcrumbs={[{ label: 'Beranda' }]}> 
      <div>
        {/* Header */}
        <header className="bg-white shadow-sm border-b px-8 py-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard Admin</h1>
            <p className="text-sm text-gray-600">Admin:</p>
          </div>
        </header>

        {/* Content */}
        <div className="p-8">
          {/* Stats Cards */}
          {user?.role === 'ADMIN' && stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
              {/* Guru Aktif */}
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex flex-col items-center text-center">
                  <GraduationCap className="w-12 h-12 mb-3" />
                  <p className="text-4xl font-bold mb-1">{stats.totalTeachers}</p>
                  <p className="text-sm opacity-90">Guru Aktif</p>
                </div>
              </div>

              {/* Siswa Aktif */}
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex flex-col items-center text-center">
                  <UserCheck className="w-12 h-12 mb-3" />
                  <p className="text-4xl font-bold mb-1">{stats.totalStudents}</p>
                  <p className="text-sm opacity-90">Siswa Aktif</p>
                </div>
              </div>

              {/* Total Kelas */}
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex flex-col items-center text-center">
                  <School className="w-12 h-12 mb-3" />
                  <p className="text-4xl font-bold mb-1">{stats.totalClasses}</p>
                  <p className="text-sm opacity-90">Total Kelas</p>
                </div>
              </div>

              {/* Mata Pelajaran */}
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex flex-col items-center text-center">
                  <BookOpen className="w-12 h-12 mb-3" />
                  <p className="text-4xl font-bold mb-1">{stats.totalSubjects}</p>
                  <p className="text-sm opacity-90">Mata Pelajaran</p>
                </div>
              </div>

              {/* Assignment Guru */}
              <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex flex-col items-center text-center">
                  <ClipboardList className="w-12 h-12 mb-3" />
                  <p className="text-4xl font-bold mb-1">{stats.totalTeacherAssignments}</p>
                  <p className="text-sm opacity-90">Assignment Guru</p>
                </div>
              </div>

              {/* Total Jurusan */}
              <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl shadow-lg p-6 text-white">
                <div className="flex flex-col items-center text-center">
                  <Award className="w-12 h-12 mb-3" />
                  <p className="text-4xl font-bold mb-1">{stats.totalMajors}</p>
                  <p className="text-sm opacity-90">Total Jurusan</p>
                </div>
              </div>
            </div>
          )}

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Distribusi Siswa per Kelas */}
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center space-x-2 mb-4">
                <School className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-semibold text-gray-900">Distribusi Siswa per Kelas</h3>
              </div>
              <div className="h-48 overflow-y-auto">
                {classDist.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-gray-400">Belum ada data kelas</div>
                ) : (
                  <ul className="space-y-2">
                    {classDist.map((c) => (
                      <li key={c.class_id} className="flex items-center justify-between px-2 py-1 border rounded">
                        <span className="text-sm font-medium">{c.name}</span>
                        <span className="text-xs text-gray-600">{c.students} siswa</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Distribusi Siswa per Jurusan */}
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center space-x-2 mb-4">
                <BookOpen className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-semibold text-gray-900">Distribusi Siswa per Jurusan</h3>
              </div>
              <div className="h-48 overflow-y-auto">
                {majorDist.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-gray-400">Belum ada data jurusan</div>
                ) : (
                  <ul className="space-y-2">
                    {majorDist.map((m) => (
                      <li key={m.major_id} className="flex items-center justify-between px-2 py-1 border rounded">
                        <span className="text-sm font-medium">{m.name}</span>
                        <span className="text-xs text-gray-600">{m.students} siswa</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Top 5 Guru Table */}
          <div className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Award className="w-5 h-5 text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">Top 5 Guru dengan Assignment Terbanyak</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">RANKING</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">NAMA GURU</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">NUPTK</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">TOTAL ASSIGNMENT</th>
                  </tr>
                </thead>
                <tbody>
                  {topTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-gray-400">Belum ada data assignment guru</td>
                    </tr>
                  ) : (
                    topTeachers.map((t, idx) => (
                      <tr key={t.teacher_id} className="border-b">
                        <td className="py-3 px-4 text-sm">#{idx + 1}</td>
                        <td className="py-3 px-4 text-sm">{t.full_name || '-'}</td>
                        <td className="py-3 px-4 text-sm">{t.nuptk || '-'}</td>
                        <td className="py-3 px-4 text-sm">{t.total}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
