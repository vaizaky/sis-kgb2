import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  ArrowLeft,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Download,
  Edit,
  Save,
  X
} from 'lucide-react'

interface Assignment {
  id: string
  title: string
  description: string
  deadline: string
  max_score: number
  class: {
    id: string
    name: string
  }
  subject: {
    id: string
    name: string
  }
}

interface Student {
  id: string
  full_name: string
  nis: string
}

interface Submission {
  id: string
  content: string
  file_url: string
  file_name: string
  submitted_at: string
  score: number | null
  feedback: string | null
  graded_at: string | null
  student: Student
}

interface SubmissionData {
  student: Student
  submission: Submission | null
  status: 'submitted' | 'not_submitted'
}

interface Stats {
  total_students: number
  submitted: number
  not_submitted: number
  graded: number
  not_graded: number
}

export default function AssignmentSubmissionsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [assignment, setAssignment] = useState<Assignment | null>(null)
  const [submissions, setSubmissions] = useState<SubmissionData[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [filteredSubmissions, setFilteredSubmissions] = useState<SubmissionData[]>([])
  const [statusFilter, setStatusFilter] = useState('all') // all, submitted, not_submitted, graded, not_graded
  const [searchQuery, setSearchQuery] = useState('')
  
  // Grading modal
  const [showGradeModal, setShowGradeModal] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)
  const [gradeScore, setGradeScore] = useState('')
  const [gradeFeedback, setGradeFeedback] = useState('')
  const [grading, setGrading] = useState(false)

  useEffect(() => {
    if (id) {
      fetchData()
    }
  }, [id])

  useEffect(() => {
    filterSubmissions()
  }, [submissions, statusFilter, searchQuery])

  const fetchData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')

      const response = await axios.get(
        `/api/submissions/assignment/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setAssignment(response.data.data.assignment)
        setSubmissions(response.data.data.submissions)
        setStats(response.data.data.stats)
      }
    } catch (error: any) {
      console.error('Error fetching submissions:', error)
      toast.error('Gagal memuat data submissions')
    } finally {
      setLoading(false)
    }
  }

  const filterSubmissions = () => {
    let filtered = [...submissions]

    // Filter by status
    if (statusFilter === 'submitted') {
      filtered = filtered.filter(s => s.status === 'submitted')
    } else if (statusFilter === 'not_submitted') {
      filtered = filtered.filter(s => s.status === 'not_submitted')
    } else if (statusFilter === 'graded') {
      filtered = filtered.filter(s => s.submission && s.submission.score !== null)
    } else if (statusFilter === 'not_graded') {
      filtered = filtered.filter(s => s.submission && s.submission.score === null)
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(s =>
        s.student.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.student.nis.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredSubmissions(filtered)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleOpenGradeModal = (submission: Submission) => {
    setSelectedSubmission(submission)
    setGradeScore(submission.score?.toString() || '')
    setGradeFeedback(submission.feedback || '')
    setShowGradeModal(true)
  }

  const handleCloseGradeModal = () => {
    setShowGradeModal(false)
    setSelectedSubmission(null)
    setGradeScore('')
    setGradeFeedback('')
  }

  const handleGradeSubmit = async () => {
    if (!selectedSubmission) return

    const score = parseInt(gradeScore)
    if (isNaN(score) || score < 0 || score > (assignment?.max_score || 100)) {
      toast.error(`Nilai harus antara 0 dan ${assignment?.max_score || 100}`)
      return
    }

    try {
      setGrading(true)
      const token = localStorage.getItem('accessToken')

      const response = await axios.put(
        `/api/submissions/${selectedSubmission.id}/grade`,
        {
          score,
          feedback: gradeFeedback
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success('Nilai berhasil disimpan')
        handleCloseGradeModal()
        fetchData()
      }
    } catch (error: any) {
      console.error('Error grading submission:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan nilai')
    } finally {
      setGrading(false)
    }
  }

  const handleDownload = (fileUrl: string) => {
    if (fileUrl) {
      window.open(fileUrl, '_blank')
      toast.success('Mengunduh file...')
    }
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Tugas', href: '/teacher/assignments' },
        { label: 'Submissions' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  if (!assignment) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Tugas', href: '/teacher/assignments' },
        { label: 'Submissions' }
      ]}>
        <div className="text-center py-12">
          <p className="text-gray-500">Assignment tidak ditemukan</p>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Pembelajaran' },
      { label: 'Tugas', href: '/teacher/assignments' },
      { label: assignment.title }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/teacher/assignments')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Kembali ke Daftar Tugas
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{assignment.title}</h1>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span>{assignment.class.name}</span>
            <span>•</span>
            <span>{assignment.subject.name}</span>
            <span>•</span>
            <span>Deadline: {formatDate(assignment.deadline)}</span>
            <span>•</span>
            <span>Nilai Maksimal: {assignment.max_score}</span>
          </div>
          {assignment.description && (
            <p className="text-gray-600 mt-3">{assignment.description}</p>
          )}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Siswa</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_students}</p>
              </div>
              <Users className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Sudah Mengumpulkan</p>
                <p className="text-2xl font-bold text-green-600">{stats.submitted}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Belum Mengumpulkan</p>
                <p className="text-2xl font-bold text-red-600">{stats.not_submitted}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Sudah Dinilai</p>
                <p className="text-2xl font-bold text-blue-600">{stats.graded}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Belum Dinilai</p>
                <p className="text-2xl font-bold text-orange-600">{stats.not_graded}</p>
              </div>
              <Clock className="w-8 h-8 text-orange-500" />
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cari Siswa
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NIS..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Semua Status</option>
              <option value="submitted">Sudah Mengumpulkan</option>
              <option value="not_submitted">Belum Mengumpulkan</option>
              <option value="graded">Sudah Dinilai</option>
              <option value="not_graded">Belum Dinilai</option>
            </select>
          </div>
        </div>

        <div className="mt-4 text-sm text-gray-600">
          Menampilkan {filteredSubmissions.length} dari {submissions.length} siswa
        </div>
      </div>

      {/* Submissions List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Siswa
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Waktu Pengumpulan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nilai
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSubmissions.map((data) => (
                <tr key={data.student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {data.student.full_name}
                      </div>
                      <div className="text-sm text-gray-500">NIS: {data.student.nis}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {data.status === 'submitted' ? (
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        Sudah Mengumpulkan
                      </span>
                    ) : (
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                        Belum Mengumpulkan
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {data.submission ? formatDate(data.submission.submitted_at) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {data.submission?.score !== null && data.submission?.score !== undefined ? (
                      <div>
                        <span className="text-sm font-medium text-gray-900">
                          {data.submission.score} / {assignment.max_score}
                        </span>
                        {data.submission.graded_at && (
                          <div className="text-xs text-gray-500">
                            {formatDate(data.submission.graded_at)}
                          </div>
                        )}
                      </div>
                    ) : data.submission ? (
                      <span className="text-sm text-orange-600">Belum dinilai</span>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {data.submission ? (
                      <div className="flex items-center gap-2">
                        {data.submission.file_url && (
                          <button
                            onClick={() => handleDownload(data.submission!.file_url)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Download File"
                          >
                            <Download className="w-5 h-5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenGradeModal(data.submission!)}
                          className="text-green-600 hover:text-green-900"
                          title="Beri Nilai"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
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
            <p className="text-gray-500">Tidak ada data yang sesuai dengan filter</p>
          </div>
        )}
      </div>

      {/* Grade Modal */}
      {showGradeModal && selectedSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-gray-900">
                Beri Nilai - {selectedSubmission.student.full_name}
              </h2>
              <button
                onClick={handleCloseGradeModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Submission Content */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Jawaban Siswa
                </label>
                {selectedSubmission.content ? (
                  <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                      {selectedSubmission.content}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">Tidak ada jawaban tertulis</p>
                )}
              </div>

              {/* File */}
              {selectedSubmission.file_url && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    File Submission
                  </label>
                  <button
                    onClick={() => handleDownload(selectedSubmission.file_url)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition"
                  >
                    <FileText className="w-5 h-5" />
                    <span>{selectedSubmission.file_name}</span>
                    <Download className="w-4 h-4 ml-auto" />
                  </button>
                </div>
              )}

              {/* Score Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nilai <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max={assignment.max_score}
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`0 - ${assignment.max_score}`}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Nilai maksimal: {assignment.max_score}
                </p>
              </div>

              {/* Feedback */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Feedback (Opsional)
                </label>
                <textarea
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Berikan feedback untuk siswa..."
                />
              </div>

              {/* Submission Info */}
              <div className="text-sm text-gray-600">
                <p>Dikumpulkan: {formatDate(selectedSubmission.submitted_at)}</p>
                {selectedSubmission.graded_at && (
                  <p>Terakhir dinilai: {formatDate(selectedSubmission.graded_at)}</p>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={handleCloseGradeModal}
                disabled={grading}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                Batal
              </button>
              <button
                onClick={handleGradeSubmit}
                disabled={grading || !gradeScore}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                <span>{grading ? 'Menyimpan...' : 'Simpan Nilai'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </TeacherLayout>
  )
}
