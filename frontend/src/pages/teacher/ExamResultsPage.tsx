import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  FileText,
  Users,
  CheckCircle,
  XCircle,
  TrendingUp,
  Search,
  Eye
} from 'lucide-react'

interface Exam {
  id: string
  title: string
  description: string
  type: string
  duration: number
  start_time: string
  end_time: string
  subject: {
    id: string
    name: string
  }
  class: {
    id: string
    name: string
  }
  question_count: number
  total_points: number
}

interface StudentSubmission {
  student: {
    id: string
    full_name: string
    nis: string
    nisn: string
    class: {
      id: string
      name: string
    }
  }
  exam_answer: {
    id: string
    submitted_at: string
  } | null
  exam_score: {
    id: string
    score: number
    max_score: number
    percentage: number
  } | null
  has_submitted: boolean
}

interface Stats {
  total_students: number
  submitted_count: number
  not_submitted_count: number
  average_score: number
  highest_score: number
  lowest_score: number
}

export default function ExamResultsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  
  const [loading, setLoading] = useState(true)
  const [exam, setExam] = useState<Exam | null>(null)
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [filteredSubmissions, setFilteredSubmissions] = useState<StudentSubmission[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [availableClasses, setAvailableClasses] = useState<string[]>([])

  const filterSubmissions = () => {
    let filtered = [...submissions]

    if (classFilter !== 'all') {
      filtered = filtered.filter(s => s.student.class.name === classFilter)
    }

    if (statusFilter === 'submitted') {
      filtered = filtered.filter(s => s.has_submitted)
    } else if (statusFilter === 'not_submitted') {
      filtered = filtered.filter(s => !s.has_submitted)
    } else if (statusFilter === 'graded') {
      filtered = filtered.filter(s => s.exam_score !== null)
    } else if (statusFilter === 'not_graded') {
      filtered = filtered.filter(s => s.has_submitted && s.exam_score === null)
    }

    if (searchQuery) {
      filtered = filtered.filter(s =>
        s.student.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.student.nis?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.student.nisn?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredSubmissions(filtered)
  }

  useEffect(() => {
    if (id) {
      fetchData()
    }
  }, [id])

  useEffect(() => {
    filterSubmissions()
  }, [submissions, searchQuery, statusFilter, classFilter])

  const fetchData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')

      const response = await axios.get(
        `/api/exams/${id}/submissions`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (response.data.success) {
        setExam(response.data.data.exam)
        const submissionsData = response.data.data.submissions
        setSubmissions(submissionsData)
        setStats(response.data.data.stats)
        
        // Extract unique classes (ensure typed as string[])
        const classes = Array.from(new Set(submissionsData.map((s: StudentSubmission) => s.student.class.name as string))) as string[]
        setAvailableClasses(classes.sort())
      }
    } catch (error: any) {
      console.error('Error fetching exam results:', error)
      toast.error(error.response?.data?.message || 'Gagal memuat data hasil ujian')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getScoreColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600'
    if (percentage >= 80) return 'text-blue-600'
    if (percentage >= 70) return 'text-yellow-600'
    return 'text-red-600'
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Ujian', href: '/teacher/exams' },
        { label: 'Hasil' }
      ]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </TeacherLayout>
    )
  }

  if (!exam) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Ujian', href: '/teacher/exams' },
        { label: 'Hasil' }
      ]}>
        <div className="text-center py-12">
          <p className="text-gray-600">Ujian tidak ditemukan</p>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Ujian', href: '/teacher/exams' },
      { label: 'Hasil' }
    ]}>
      <div>
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{exam.title}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <FileText className="w-4 h-4" />
                  {exam.subject.name}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {exam.class?.name || '-'}
                </span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  exam.type === 'QUIZ' ? 'bg-blue-100 text-blue-800' :
                  exam.type === 'SBTS' ? 'bg-orange-100 text-orange-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {exam.type}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Siswa</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total_students}</p>
                </div>
                <Users className="w-10 h-10 text-blue-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Sudah Submit</p>
                  <p className="text-2xl font-bold text-green-600">{stats.submitted_count}</p>
                </div>
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Belum Submit</p>
                  <p className="text-2xl font-bold text-red-600">{stats.not_submitted_count}</p>
                </div>
                <XCircle className="w-10 h-10 text-red-600" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Rata-rata Nilai</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {stats.average_score > 0 ? stats.average_score.toFixed(1) : '-'}
                  </p>
                </div>
                <TrendingUp className="w-10 h-10 text-blue-600" />
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Search className="w-4 h-4 inline mr-1" />
                Cari Siswa
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIS, atau NISN..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kelas
              </label>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Kelas</option>
                {availableClasses.map(className => (
                  <option key={className} value={className}>{className}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Status</option>
                <option value="submitted">Sudah Submit</option>
                <option value="not_submitted">Belum Submit</option>
                <option value="graded">Sudah Dinilai</option>
                <option value="not_graded">Belum Dinilai</option>
              </select>
            </div>
          </div>

          <div className="mt-4 text-sm text-gray-600">
            Menampilkan {filteredSubmissions.length} dari {submissions.length} siswa
            {availableClasses.length > 1 && ` dari ${availableClasses.length} kelas`}
          </div>
        </div>

        {/* Submissions Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Siswa
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Kelas
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Waktu Submit
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nilai
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSubmissions.map((submission, index) => (
                  <tr key={submission.student.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {index + 1}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {submission.student.full_name}
                        </div>
                        <div className="text-xs text-gray-500">
                          NIS: {submission.student.nis || '-'} | NISN: {submission.student.nisn || '-'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                      {submission.student.class.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {submission.has_submitted ? (
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded inline-flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Sudah Submit
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          Belum Submit
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-600">
                      {submission.exam_answer?.submitted_at
                        ? formatDate(submission.exam_answer.submitted_at)
                        : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {submission.exam_score ? (
                        <div>
                          <div className={`text-sm font-bold ${getScoreColor(submission.exam_score.percentage)}`}>
                            {submission.exam_score.score}/{submission.exam_score.max_score}
                          </div>
                          <div className="text-xs text-gray-500">
                            ({submission.exam_score.percentage.toFixed(1)}%)
                          </div>
                        </div>
                      ) : submission.has_submitted ? (
                        <span className="text-sm text-yellow-600">Belum dinilai</span>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {submission.has_submitted ? (
                        <button
                          onClick={() => navigate(`/teacher/exams/${id}/submissions/${submission.student.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          Lihat
                        </button>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredSubmissions.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Tidak Ada Data</h3>
              <p className="text-gray-600">
                {searchQuery || statusFilter !== 'all'
                  ? 'Tidak ada siswa yang sesuai dengan filter'
                  : 'Belum ada siswa yang terdaftar'}
              </p>
            </div>
          )}
        </div>
      </div>
    </TeacherLayout>
  )
}
