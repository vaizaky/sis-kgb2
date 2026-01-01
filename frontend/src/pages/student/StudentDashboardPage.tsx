import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import StudentLayout from '../../components/layout/StudentLayout'

interface Assignment {
  id: string
  title: string
  description: string
  deadline: string
  subject: {
    name: string
  }
}

interface Exam {
  id: string
  title: string
  description: string
  start_time: string
  end_time: string
  duration: number
  subject: {
    name: string
  }
}

export default function StudentDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    materials: 0,
    assignments: 0,
    exams: 0,
    attendance: 0
  })
  const [recentAssignments, setRecentAssignments] = useState<Assignment[]>([])
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([])

  const user = JSON.parse(localStorage.getItem('user') || '{}')

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      
      console.log('User data:', user)
      console.log('Token:', token)
      
      // Fetch materials count
      const materialsRes = await axios.get('/api/materials', {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(err => {
        console.error('Materials error:', err.response?.data || err.message)
        return { data: { data: [] } }
      })
      
      // Fetch assignments
      const assignmentsRes = await axios.get('/api/assignments', {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(err => {
        console.error('Assignments error:', err.response?.data || err.message)
        return { data: { data: [] } }
      })
      
      // Fetch exams - use student endpoint with student_id
      const examsRes = await axios.get(`/api/exams/student/available?student_id=${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(err => {
        console.error('Exams error:', err.response?.data || err.message)
        return { data: { data: [] } }
      })
      
      // Filter by student's class
      const studentClassId = user.class_id
      
      console.log('Student class_id:', studentClassId)
      console.log('Student ID:', user.id)
      console.log('Materials response:', materialsRes.data.data)
      console.log('Assignments response:', assignmentsRes.data.data)
      console.log('Exams response:', examsRes.data.data)
      
      // Debug: Check if exams exist but for different class
      if (examsRes.data.data && examsRes.data.data.length === 0) {
        console.warn('⚠️ No exams found for student class:', studentClassId)
        console.warn('⚠️ Check if exams are created for the correct class')
      }
      
      const filteredMaterials = materialsRes.data.data?.filter((m: any) => 
        m.is_published && m.class_id === studentClassId
      ) || []
      
      const filteredAssignments = assignmentsRes.data.data?.filter((a: any) => 
        a.class_id === studentClassId
      ) || []
      
      // Exams already filtered by backend, no need to filter again
      const filteredExams = examsRes.data.data || []
      
      console.log('Filtered materials:', filteredMaterials.length)
      console.log('Filtered assignments:', filteredAssignments.length)
      console.log('Filtered exams:', filteredExams.length)
      
      setStats({
        materials: filteredMaterials.length,
        assignments: filteredAssignments.length,
        exams: filteredExams.length,
        attendance: 0 // TODO: Calculate from real attendance data
      })
      
      // Set recent assignments (limit 2)
      setRecentAssignments(filteredAssignments.slice(0, 2))
      
      // Set upcoming exams (limit 2)
      setUpcomingExams(filteredExams.slice(0, 2))
      
    } catch (error) {
      console.error('Error fetching dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDeadline = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const diffTime = deadlineDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays < 0) return 'Terlewat'
    if (diffDays === 0) return 'Hari ini'
    if (diffDays === 1) return 'Besok'
    return `${diffDays} hari lagi`
  }

  const getDeadlineColor = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const diffTime = deadlineDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays < 0) return 'bg-gray-500'
    if (diffDays <= 1) return 'bg-red-500'
    if (diffDays <= 3) return 'bg-orange-500'
    return 'bg-gray-500'
  }

  const quickLinks = [
    {
      title: 'Materi Ajar',
      icon: '📚',
      description: 'Lihat materi pembelajaran',
      path: '/student/materials',
      color: 'bg-blue-500'
    },
    {
      title: 'Tugas',
      icon: '📝',
      description: 'Kerjakan tugas Anda',
      path: '/student/assignments',
      color: 'bg-orange-500'
    },
    {
      title: 'Ujian',
      icon: '📋',
      description: 'Ikuti ujian online',
      path: '/student/exams',
      color: 'bg-red-500'
    },
    {
      title: 'Nilai',
      icon: '🏆',
      description: 'Lihat nilai Anda',
      path: '/student/grades',
      color: 'bg-green-500'
    }
  ]

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Dashboard Siswa' }]}>
      <div>
        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Selamat Datang, {user.full_name}! 👋
          </h1>
          <p className="text-gray-600">
            Berikut adalah ringkasan kegiatan belajar Anda
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Materi Tersedia</p>
                <p className="text-3xl font-bold text-gray-900">{stats.materials}</p>
              </div>
              <div className="text-blue-500">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Tugas Aktif</p>
                <p className="text-3xl font-bold text-gray-900">{stats.assignments}</p>
              </div>
              <div className="text-orange-500">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Ujian Tersedia</p>
                <p className="text-3xl font-bold text-gray-900">{stats.exams}</p>
              </div>
              <div className="text-red-500">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Kehadiran</p>
                <p className="text-3xl font-bold text-gray-900">{stats.attendance}%</p>
              </div>
              <div className="text-green-500">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Akses Cepat</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/student/materials"
              className="flex items-center p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <div className="text-blue-500 mr-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Materi</h3>
                <p className="text-sm text-gray-600">Lihat materi ajar</p>
              </div>
            </Link>

            <Link
              to="/student/assignments"
              className="flex items-center p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <div className="text-green-500 mr-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Tugas</h3>
                <p className="text-sm text-gray-600">Kerjakan tugas Anda</p>
              </div>
            </Link>

            <Link
              to="/student/exams"
              className="flex items-center p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <div className="text-purple-500 mr-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Ujian</h3>
                <p className="text-sm text-gray-600">Ikuti ujian online</p>
              </div>
            </Link>

            <Link
              to="/student/grades"
              className="flex items-center p-4 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors"
            >
              <div className="text-yellow-600 mr-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Nilai</h3>
                <p className="text-sm text-gray-600">Lihat nilai Anda</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tugas Terbaru */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Tugas Terbaru</h2>
              <Link to="/student/assignments" className="text-sm text-green-600 hover:text-green-700">
                Lihat Semua →
              </Link>
            </div>
            {recentAssignments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Belum ada tugas</p>
            ) : (
              <div className="space-y-3">
                {recentAssignments.map((assignment) => (
                  <div key={assignment.id} className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-medium text-gray-900">{assignment.title}</h3>
                      <span className={`text-xs text-white px-2 py-1 rounded ${getDeadlineColor(assignment.deadline)}`}>
                        Deadline: {formatDeadline(assignment.deadline)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{assignment.description || assignment.subject.name}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ujian Mendatang */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Ujian Mendatang</h2>
              <Link to="/student/exams" className="text-sm text-green-600 hover:text-green-700">
                Lihat Semua →
              </Link>
            </div>
            {upcomingExams.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Belum ada ujian</p>
            ) : (
              <div className="space-y-3">
                {upcomingExams.map((exam) => (
                  <div key={exam.id} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-medium text-gray-900">{exam.title}</h3>
                      <span className={`text-xs text-white px-2 py-1 rounded ${getDeadlineColor(exam.start_time)}`}>
                        {formatDeadline(exam.start_time)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{exam.subject.name} • {exam.duration} menit</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
