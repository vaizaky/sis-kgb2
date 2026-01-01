import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  BookOpen,
  Users,
  GraduationCap,
  Calendar,
  Clock,
  ChevronRight
} from 'lucide-react'

interface Assignment {
  id: string
  subject: {
    id: string
    code: string
    name: string
  }
  class: {
    id: string
    name: string
    level: number
    major: {
      name: string
    }
    _count?: {
      students: number
    }
  }
  academic_year: {
    id: string
    name: string
    is_active: boolean
  }
}

interface Stats {
  totalClasses: number
  totalSubjects: number
  totalStudents: number
}

export default function TeacherDashboardPage() {
  const navigate = useNavigate()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [stats, setStats] = useState<Stats>({
    totalClasses: 0,
    totalSubjects: 0,
    totalStudents: 0
  })
  const [loading, setLoading] = useState(true)
  const [userName, setUserName] = useState('')

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      // Get user info from token
      const userStr = localStorage.getItem('user')
      if (userStr) {
        const user = JSON.parse(userStr)
        setUserName(user.full_name || user.username)
      }

      // Fetch teacher assignments
      const response = await axios.get('/api/teacher-assignments', {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 1000 }
      })

      if (response.data.success) {
        const assignmentsData = response.data.data as Assignment[]
        setAssignments(assignmentsData)

        // Calculate statistics
        const uniqueClasses = new Set(assignmentsData.map(a => a.class.id))
        const uniqueSubjects = new Set(assignmentsData.map(a => a.subject.id))
        
        // Calculate total students (sum from all classes)
        const totalStudents = assignmentsData.reduce((sum, assignment) => {
          return sum + (assignment.class._count?.students || 0)
        }, 0)

        setStats({
          totalClasses: uniqueClasses.size,
          totalSubjects: uniqueSubjects.size,
          totalStudents: totalStudents
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        navigate('/login')
      } else {
        toast.error('Gagal memuat data dashboard')
      }
    } finally {
      setLoading(false)
    }
  }

  // Group assignments by subject and level
  const groupedAssignments = assignments.reduce((acc, assignment) => {
    const key = `${assignment.subject.id}-${assignment.class.level}`
    if (!acc[key]) {
      acc[key] = {
        subject: assignment.subject,
        level: assignment.class.level,
        academicYear: assignment.academic_year,
        classes: []
      }
    }
    acc[key].classes.push(assignment.class)
    return acc
  }, {} as Record<string, {
    subject: Assignment['subject']
    level: number
    academicYear: Assignment['academic_year']
    classes: Assignment['class'][]
  }>)

  const groupedArray = Object.values(groupedAssignments)

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Dashboard Guru' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Dashboard Guru' }
    ]}>
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Selamat Datang, {userName}! 👋
        </h1>
        <p className="text-gray-600 mt-2">
          Berikut adalah ringkasan kegiatan mengajar Anda
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Total Classes */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total Kelas</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalClasses}</p>
              <p className="text-xs text-gray-500 mt-1">Kelas yang diajar</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <GraduationCap className="w-8 h-8 text-blue-600" />
            </div>
          </div>
        </div>

        {/* Total Subjects */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Mata Pelajaran</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalSubjects}</p>
              <p className="text-xs text-gray-500 mt-1">Mapel yang diampu</p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <BookOpen className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>

        {/* Total Students */}
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total Siswa</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalStudents}</p>
              <p className="text-xs text-gray-500 mt-1">Siswa yang diajar</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <Users className="w-8 h-8 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Teaching Schedule */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Jadwal Mengajar</h2>
              <p className="text-sm text-gray-600 mt-1">
                Daftar kelas dan mata pelajaran yang Anda ajar
              </p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>Tahun Ajaran Aktif</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {groupedArray.length === 0 ? (
            <div className="text-center py-12">
              <GraduationCap className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 mb-2">Belum ada jadwal mengajar</p>
              <p className="text-sm text-gray-500">
                Hubungi admin untuk mendapatkan penugasan mengajar
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groupedArray.map((group, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="bg-blue-100 p-2 rounded-lg">
                          <BookOpen className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {group.subject.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {group.subject.code} • Tingkat {group.level}
                          </p>
                        </div>
                      </div>

                      <div className="ml-11 mt-3">
                        <p className="text-xs font-medium text-gray-600 mb-2">
                          Kelas yang diajar:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {group.classes.map((cls, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center px-3 py-1 rounded-full bg-gray-100 text-sm"
                            >
                              <GraduationCap className="w-3 h-3 mr-1 text-gray-600" />
                              <span className="font-medium text-gray-700">
                                {cls.name}
                              </span>
                              <span className="mx-1 text-gray-400">•</span>
                              <span className="text-gray-600">
                                {cls._count?.students || 0} siswa
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      className="ml-4 p-2 hover:bg-gray-100 rounded-lg transition"
                      title="Lihat Detail"
                    >
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions (horizontal cards) */}
      <div className="mt-8 bg-white rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Aksi Cepat</h2>
            <p className="text-sm text-gray-600 mt-1">Akses cepat ke fitur yang sering digunakan</p>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/teacher/attendance/input')}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition border border-gray-200 hover:border-blue-300 text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Absensi</p>
                  <p className="text-xs text-gray-500">Input kehadiran siswa</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => navigate('/teacher/materials')}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition border border-gray-200 hover:border-green-300 text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="bg-green-100 p-3 rounded-lg">
                  <BookOpen className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Materi</p>
                  <p className="text-xs text-gray-500">Kelola materi ajar</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => navigate('/teacher/assignments')}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition border border-gray-200 hover:border-purple-300 text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="bg-purple-100 p-3 rounded-lg">
                  <Calendar className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Tugas</p>
                  <p className="text-xs text-gray-500">Kelola tugas siswa</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => navigate('/teacher/grades/input')}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition border border-gray-200 hover:border-yellow-300 text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="bg-yellow-100 p-3 rounded-lg">
                  <GraduationCap className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Nilai</p>
                  <p className="text-xs text-gray-500">Input nilai siswa</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </TeacherLayout>
  )
}
