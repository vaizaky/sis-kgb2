import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { 
  FileText, 
  Calendar, 
  Clock, 
  Play, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Eye
} from 'lucide-react'

interface Exam {
  id: string
  title: string
  description: string
  type: 'QUIZ' | 'SBTS' | 'SAS'
  start_time: string
  end_time: string
  duration: number
  is_published: boolean
  subject: {
    id: string
    name: string
  }
  question_count: number
  total_points: number
  status: string
  has_submitted: boolean
  score?: {
    score: number
    max_score: number
    percentage: number
  }
}

export default function StudentExamsPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [exams, setExams] = useState<Exam[]>([])
  const [filteredExams, setFilteredExams] = useState<Exam[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    filterExams()
  }, [exams, searchQuery, typeFilter, statusFilter])

  const fetchData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      const examsRes = await axios.get(
        `/api/exams/student/available?student_id=${user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      const resData = examsRes.data.data || []
      // support new shape: { exams: [], suppressed: [] } or legacy array
      const examsData = Array.isArray(resData) ? resData : (resData.exams || [])
      const suppressed = Array.isArray(resData) ? [] : (resData.suppressed || [])
      console.log('📚 Exams data:', examsData, 'suppressed:', suppressed)
      
      setExams(examsData)
      if (suppressed.length > 0) {
        // show toast warning and keep suppressed list for UI
        toast((t) => (
          <div>
            <div className="font-semibold">Beberapa ujian disembunyikan oleh wali kelas</div>
            <ul className="mt-1">
              {suppressed.slice(0,3).map((s: any) => (<li key={s.exam_id}>{s.title}{s.reason ? ` — ${s.reason}` : ''}</li>))}
            </ul>
            <div className="text-xs mt-2">Hubungi wali kelas untuk informasi lebih lanjut</div>
          </div>
        ), { duration: 10000 })
      }
    } catch (error: any) {
      console.error('Error fetching exams:', error)
      toast.error('Gagal memuat data ujian')
    } finally {
      setLoading(false)
    }
  }

  const filterExams = () => {
    let filtered = [...exams]

    if (typeFilter !== 'all') {
      filtered = filtered.filter(e => e.type === typeFilter)
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(e => {
        const status = getExamStatus(e)
        return status === statusFilter
      })
    }

    if (searchQuery) {
      filtered = filtered.filter(e =>
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.subject.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredExams(filtered)
  }

  const getExamStatus = (exam: Exam) => {
    // Debug log
    console.log('🔍 Checking exam status:', {
      title: exam.title,
      backend_status: exam.status,
      has_submitted: exam.has_submitted,
      is_published: exam.is_published,
      score: exam.score
    })

    if (exam.status === 'ongoing' && !exam.has_submitted) return 'available'
    if (exam.status === 'completed' || exam.has_submitted) return 'completed'
    if (exam.status === 'upcoming') return 'upcoming'
    if (exam.status === 'missed') return 'expired'
    
    const now = new Date()
    const startTime = new Date(exam.start_time)
    const endTime = new Date(exam.end_time)

    if (exam.score) return 'graded'
    if (exam.has_submitted) return 'completed'
    if (now < startTime) return 'upcoming'
    if (now > endTime) return 'expired'
    return 'available'
  }

  const canTakeExam = (exam: Exam) => {
    const status = getExamStatus(exam)
    const now = new Date()
    const startTime = new Date(exam.start_time)
    const endTime = new Date(exam.end_time)
    
    const canTake = status === 'available' && 
                    exam.is_published && 
                    !exam.has_submitted &&
                    now >= startTime && 
                    now <= endTime

    // Debug log
    console.log('✅ Can take exam?', {
      title: exam.title,
      status,
      is_published: exam.is_published,
      has_submitted: exam.has_submitted,
      now_vs_start: now >= startTime,
      now_vs_end: now <= endTime,
      result: canTake
    })
    
    return canTake
  }

  const handleStartExam = (exam: Exam) => {
    if (!canTakeExam(exam)) {
      toast.error('Ujian tidak tersedia saat ini')
      return
    }

    const confirmed = window.confirm(
      `PERHATIAN!\n\n` +
      `Anda akan memulai ujian: ${exam.title}\n` +
      `Durasi: ${exam.duration} menit\n` +
      `Jumlah Soal: ${exam.question_count}\n\n` +
      `ATURAN UJIAN:\n` +
      `1. Ujian akan berjalan dalam mode fullscreen\n` +
      `2. Jangan keluar dari fullscreen atau buka tab lain\n` +
      `3. Anda memiliki 3x kesempatan pelanggaran\n` +
      `4. Pelanggaran ke-4 akan otomatis submit ujian\n\n` +
      `Apakah Anda siap memulai ujian?`
    )

    if (confirmed) {
      // Navigate immediately - fullscreen will be triggered on exam page
      navigate(`/student/exams/${exam.id}/take`)
    }
  }

  const formatDateShort = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (exam: Exam) => {
    const status = getExamStatus(exam)

    switch (status) {
      case 'graded':
        return (
          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded inline-flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Dinilai
          </span>
        )
      case 'completed':
        return (
          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded inline-flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Selesai
          </span>
        )
      case 'available':
        return (
          <span className="px-2 py-1 bg-green-500 text-white text-xs font-medium rounded inline-flex items-center gap-1 animate-pulse">
            <Play className="w-3 h-3" />
            Berlangsung
          </span>
        )
      case 'upcoming':
        return (
          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Akan Datang
          </span>
        )
      case 'expired':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded inline-flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Terlewat
          </span>
        )
      default:
        return null
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'QUIZ':
        return 'bg-blue-100 text-blue-800'
      case 'SBTS':
        return 'bg-orange-100 text-orange-800'
      case 'SAS':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Pembelajaran' }, { label: 'Ujian' }]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Pembelajaran' }, { label: 'Ujian' }]}>
      <div>
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Ujian</h1>
          <p className="text-gray-600">Lihat dan kerjakan ujian yang tersedia</p>
        </div>

        {/* Warning Info */}
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
          <div className="flex">
            <AlertCircle className="w-5 h-5 text-yellow-400 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-yellow-800 mb-1">
                Perhatian Sebelum Mengerjakan Ujian
              </h3>
              <ul className="text-sm text-yellow-700 list-disc list-inside space-y-1">
                <li>Ujian akan berjalan dalam mode fullscreen</li>
                <li>Jangan keluar dari fullscreen atau membuka tab/aplikasi lain</li>
                <li>Anda memiliki 3x kesempatan pelanggaran</li>
                <li>Pelanggaran ke-4 akan otomatis submit ujian Anda</li>
                <li>Pastikan koneksi internet stabil</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Search className="w-4 h-4 inline mr-1" />
                Cari Ujian
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul atau mata pelajaran..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Filter className="w-4 h-4 inline mr-1" />
                Jenis Ujian
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Jenis</option>
                <option value="QUIZ">Quiz</option>
                <option value="SBTS">SBTS</option>
                <option value="SAS">SAS</option>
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
                <option value="available">Berlangsung</option>
                <option value="upcoming">Akan Datang</option>
                <option value="completed">Sudah Dikerjakan</option>
                <option value="graded">Sudah Dinilai</option>
              </select>
            </div>
          </div>

          <div className="mt-4 text-sm text-gray-600">
            Menampilkan {filteredExams.length} dari {exams.length} ujian
          </div>
        </div>

        {/* Exams Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {filteredExams.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Ujian</h3>
              <p className="text-gray-600">
                {searchQuery || typeFilter !== 'all' || statusFilter !== 'all'
                  ? 'Tidak ada ujian yang sesuai dengan filter'
                  : 'Belum ada ujian yang tersedia'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ujian
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mata Pelajaran
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Jenis
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Soal
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Durasi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Waktu
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredExams.map((exam) => {
                    const status = getExamStatus(exam)
                    const canTake = canTakeExam(exam)

                    return (
                      <tr 
                        key={exam.id} 
                        className={`hover:bg-gray-50 ${canTake ? 'bg-green-50' : ''}`}
                      >
                        {/* Ujian */}
                        <td className="px-6 py-4">
                          <div className="flex items-start">
                            <FileText className="w-5 h-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {exam.title}
                              </div>
                              {exam.description && (
                                <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                                  {exam.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Mata Pelajaran */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{exam.subject.name}</div>
                        </td>

                        {/* Jenis */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${getTypeColor(exam.type)}`}>
                            {exam.type}
                          </span>
                        </td>

                        {/* Soal */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="text-sm font-medium text-gray-900">
                            {exam.question_count || 0}
                          </div>
                          <div className="text-xs text-gray-500">soal</div>
                        </td>

                        {/* Durasi */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="text-sm font-medium text-gray-900">
                            {exam.duration}
                          </div>
                          <div className="text-xs text-gray-500">menit</div>
                        </td>

                        {/* Waktu */}
                        <td className="px-6 py-4">
                          <div className="text-xs text-gray-600">
                            <div className="flex items-center gap-1 mb-1">
                              <Calendar className="w-3 h-3" />
                              <span>Mulai: {formatDateShort(exam.start_time)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Selesai: {formatDateShort(exam.end_time)}</span>
                            </div>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          {getStatusBadge(exam)}
                        </td>

                        {/* Aksi */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          {canTake ? (
                            <button
                              onClick={() => handleStartExam(exam)}
                              className="inline-flex items-center gap-1 px-3 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 transition-colors"
                            >
                              <Play className="w-4 h-4" />
                              <span>Mulai</span>
                            </button>
                          ) : status === 'graded' || status === 'completed' ? (
                            <span className="inline-flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded">
                              <CheckCircle className="w-4 h-4" />
                              <span>Sudah Dikumpulkan</span>
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  )
}
