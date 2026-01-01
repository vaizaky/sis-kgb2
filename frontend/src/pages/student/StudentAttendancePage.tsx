import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react'

interface AttendanceRecord {
  id: string
  date: string
  status: 'HADIR' | 'ALPHA' | 'SAKIT' | 'IZIN'
  notes: string | null
  subject: {
    name: string
  }
  class: {
    name: string
  }
  academic_year?: {
    name: string
  }
}

interface AttendanceSummary {
  total: number
  present: number
  absent: number
  sick: number
  permission: number
  percentage: number
}

export default function StudentAttendancePage() {
  const [loading, setLoading] = useState(true)
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([])
  const [filteredAttendances, setFilteredAttendances] = useState<AttendanceRecord[]>([])
  const [summary, setSummary] = useState<AttendanceSummary>({
    total: 0,
    present: 0,
    absent: 0,
    sick: 0,
    permission: 0,
    percentage: 0
  })
  const [selectedMonth, setSelectedMonth] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  useEffect(() => {
    fetchAttendances()
  }, [])

  useEffect(() => {
    filterAttendances()
    calculateSummary()
  }, [selectedMonth, selectedSubject, selectedStatus, attendances])

  const fetchAttendances = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      // Fetch attendance records - use correct endpoint with student_id filter
      const response = await axios.get(`/api/attendances?student_id=${user.id}&limit=1000`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setAttendances(response.data.data)
        setFilteredAttendances(response.data.data)
      }
    } catch (error: any) {
      console.error('Error fetching attendances:', error)
      toast.error('Gagal memuat data absensi')
    } finally {
      setLoading(false)
    }
  }

  const filterAttendances = () => {
    let filtered = attendances

    // Filter by month
    if (selectedMonth) {
      filtered = filtered.filter(a => {
        const date = new Date(a.date)
        const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        return monthYear === selectedMonth
      })
    }

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(a => a.subject.name === selectedSubject)
    }

    // Filter by status
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(a => a.status === selectedStatus)
    }

    setFilteredAttendances(filtered)
  }

  const calculateSummary = () => {
    const data = selectedMonth || selectedSubject !== 'all' || selectedStatus !== 'all' 
      ? filteredAttendances 
      : attendances

    const total = data.length
    const present = data.filter(a => a.status === 'HADIR').length
    const absent = data.filter(a => a.status === 'ALPHA').length
    const sick = data.filter(a => a.status === 'SAKIT').length
    const permission = data.filter(a => a.status === 'IZIN').length
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0

    setSummary({ total, present, absent, sick, permission, percentage })
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      HADIR: {
        icon: <CheckCircle className="w-4 h-4" />,
        text: 'Hadir',
        className: 'bg-green-100 text-green-800'
      },
      ALPHA: {
        icon: <XCircle className="w-4 h-4" />,
        text: 'Tidak Hadir',
        className: 'bg-red-100 text-red-800'
      },
      SAKIT: {
        icon: <AlertCircle className="w-4 h-4" />,
        text: 'Sakit',
        className: 'bg-yellow-100 text-yellow-800'
      },
      IZIN: {
        icon: <FileText className="w-4 h-4" />,
        text: 'Izin',
        className: 'bg-blue-100 text-blue-800'
      }
    }

    const badge = badges[status as keyof typeof badges] || badges.ALPHA

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${badge.className}`}>
        {badge.icon}
        {badge.text}
      </span>
    )
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  const getUniqueMonths = () => {
    const months = attendances.map(a => {
      const date = new Date(a.date)
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    })
    return Array.from(new Set(months)).sort().reverse()
  }

  const getUniqueSubjects = () => {
    const subjects = attendances.map(a => a.subject.name)
    return Array.from(new Set(subjects))
  }

  const formatMonthYear = (monthYear: string) => {
    const [year, month] = monthYear.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1)
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  }

  if (loading) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Absensi' }]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Absensi' }]}>
      <div>
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Riwayat Absensi</h1>
          <p className="text-gray-600">Lihat rekap kehadiran Anda</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-gray-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Total Pertemuan</p>
                <p className="text-3xl font-bold text-gray-900">{summary.total}</p>
              </div>
              <Calendar className="w-10 h-10 text-gray-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Hadir</p>
                <p className="text-3xl font-bold text-green-600">{summary.present}</p>
              </div>
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Tidak Hadir</p>
                <p className="text-3xl font-bold text-red-600">{summary.absent}</p>
              </div>
              <XCircle className="w-10 h-10 text-red-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Sakit</p>
                <p className="text-3xl font-bold text-yellow-600">{summary.sick}</p>
              </div>
              <AlertCircle className="w-10 h-10 text-yellow-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Izin</p>
                <p className="text-3xl font-bold text-purple-600">{summary.permission}</p>
              </div>
              <FileText className="w-10 h-10 text-purple-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Persentase Hadir</p>
                <p className="text-3xl font-bold text-blue-600">{summary.percentage}%</p>
              </div>
              <Clock className="w-10 h-10 text-blue-500" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Month Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bulan
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Semua Bulan</option>
                {getUniqueMonths().map((month) => (
                  <option key={month} value={month}>
                    {formatMonthYear(month)}
                  </option>
                ))}
              </select>
            </div>

            {/* Subject Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mata Pelajaran
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Mata Pelajaran</option>
                {getUniqueSubjects().map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Status</option>
                <option value="HADIR">Hadir</option>
                <option value="ALPHA">Tidak Hadir</option>
                <option value="SAKIT">Sakit</option>
                <option value="IZIN">Izin</option>
              </select>
            </div>
          </div>

          {/* Results Count */}
          <div className="mt-4 text-sm text-gray-600">
            Menampilkan {filteredAttendances.length} dari {attendances.length} data absensi
          </div>
        </div>

        {/* Attendance List */}
        {filteredAttendances.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Data Absensi</h3>
            <p className="text-gray-600">
              {selectedMonth || selectedSubject !== 'all' || selectedStatus !== 'all'
                ? 'Tidak ada data absensi yang sesuai dengan filter'
                : 'Belum ada data absensi yang tercatat'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tanggal
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Mata Pelajaran
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Keterangan
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAttendances.map((attendance) => (
                    <tr key={attendance.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-900">{formatDate(attendance.date)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">{attendance.subject.name}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(attendance.status)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600">
                          {attendance.notes || '-'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
