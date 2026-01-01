import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  Calendar,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  MinusCircle,
  Trash2,
  Filter
} from 'lucide-react'

interface Assignment {
  id: string
  subject: {
    id: string
    name: string
    code: string
  }
  class: {
    id: string
    name: string
    level: number
  }
}

interface Attendance {
  id: string
  date: string
  status: 'HADIR' | 'SAKIT' | 'IZIN' | 'ALPHA'
  notes: string | null
  student: {
    id: string
    full_name: string
    nis: string
    nisn: string
  }
  class: {
    id: string
    name: string
  }
  subject: {
    id: string
    name: string
    code: string
  }
}

export default function AttendanceHistoryPage() {
  const navigate = useNavigate()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [attendances, setAttendances] = useState<Attendance[]>([])
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    fetchAssignments()
  }, [])

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      const response = await axios.get('/api/teacher-assignments', {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 1000 }
      })

      if (response.data.success) {
        // Sort assignments by class name
        const sortedAssignments = response.data.data.sort((a: Assignment, b: Assignment) => {
          return a.class.name.localeCompare(b.class.name)
        })
        setAssignments(sortedAssignments)
      }
    } catch (error: any) {
      console.error('Fetch assignments error:', error)
      toast.error('Gagal memuat data assignment')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!selectedAssignment) {
      toast.error('Pilih kelas dan mata pelajaran terlebih dahulu')
      return
    }

    setSearching(true)

    try {
      const token = localStorage.getItem('accessToken')
      const assignment = assignments.find(a => a.id === selectedAssignment)

      if (!assignment) return

      const params: any = {
        class_id: assignment.class.id,
        subject_id: assignment.subject.id,
        limit: 1000
      }

      if (startDate) {
        params.start_date = startDate
      }

      if (endDate) {
        params.end_date = endDate
      }

      const response = await axios.get('/api/attendances', {
        headers: { Authorization: `Bearer ${token}` },
        params
      })

      if (response.data.success) {
        setAttendances(response.data.data)
        if (response.data.data.length === 0) {
          toast('Tidak ada data absensi untuk filter yang dipilih', { icon: 'ℹ️' })
        }
      }
    } catch (error: any) {
      console.error('Search error:', error)
      toast.error('Gagal mencari data absensi')
    } finally {
      setSearching(false)
    }
  }

  const handleDelete = async (id: string, studentName: string, date: string) => {
    if (!confirm(`Hapus absensi ${studentName} pada tanggal ${new Date(date).toLocaleDateString('id-ID')}?`)) {
      return
    }

    try {
      const token = localStorage.getItem('accessToken')
      
      const response = await axios.delete(
        `/api/attendances/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success('Absensi berhasil dihapus')
        handleSearch() // Refresh data
      }
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus absensi')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'HADIR':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Hadir
          </span>
        )
      case 'SAKIT':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <AlertCircle className="w-3 h-3 mr-1" />
            Sakit
          </span>
        )
      case 'IZIN':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <MinusCircle className="w-3 h-3 mr-1" />
            Izin
          </span>
        )
      case 'ALPHA':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle className="w-3 h-3 mr-1" />
            Alpha
          </span>
        )
      default:
        return null
    }
  }

  // Group attendances by date
  const groupedAttendances = attendances.reduce((acc, attendance) => {
    const date = new Date(attendance.date).toISOString().split('T')[0]
    if (!acc[date]) {
      acc[date] = []
    }
    acc[date].push(attendance)
    return acc
  }, {} as Record<string, Attendance[]>)

  const sortedDates = Object.keys(groupedAttendances).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  )

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Absensi' },
        { label: 'Riwayat Absensi' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Absensi' },
      { label: 'Riwayat Absensi' }
    ]}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Riwayat Absensi</h1>
        <p className="text-sm text-gray-600 mt-1">Lihat history absensi yang sudah diinput</p>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center space-x-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Filter Data</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Select Assignment */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kelas & Mata Pelajaran <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedAssignment}
              onChange={(e) => setSelectedAssignment(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Pilih Kelas & Mata Pelajaran</option>
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.class.name} - {assignment.subject.name}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="mt-4">
          <button
            onClick={handleSearch}
            disabled={searching || !selectedAssignment}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Search className="w-5 h-5" />
            <span>{searching ? 'Mencari...' : 'Cari Data'}</span>
          </button>
        </div>
      </div>

      {/* Results */}
      {sortedDates.length > 0 ? (
        <div className="space-y-6">
          {sortedDates.map((date) => {
            const dateAttendances = groupedAttendances[date]
            const stats = {
              hadir: dateAttendances.filter(a => a.status === 'HADIR').length,
              sakit: dateAttendances.filter(a => a.status === 'SAKIT').length,
              izin: dateAttendances.filter(a => a.status === 'IZIN').length,
              alpha: dateAttendances.filter(a => a.status === 'ALPHA').length
            }

            return (
              <div key={date} className="bg-white rounded-lg shadow-md overflow-hidden">
                {/* Date Header */}
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-5 h-5 text-gray-600" />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {new Date(date).toLocaleDateString('id-ID', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Total: {dateAttendances.length} siswa
                        </p>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="font-medium text-green-700">{stats.hadir}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <AlertCircle className="w-4 h-4 text-yellow-600" />
                        <span className="font-medium text-yellow-700">{stats.sakit}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MinusCircle className="w-4 h-4 text-blue-600" />
                        <span className="font-medium text-blue-700">{stats.izin}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <XCircle className="w-4 h-4 text-red-600" />
                        <span className="font-medium text-red-700">{stats.alpha}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Attendance List */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          No
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          NIS
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Nama Siswa
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Catatan
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {dateAttendances.map((attendance, index) => (
                        <tr key={attendance.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {index + 1}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {attendance.student.nis || '-'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {attendance.student.full_name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(attendance.status)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {attendance.notes || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            <button
                              onClick={() => handleDelete(attendance.id, attendance.student.full_name, attendance.date)}
                              className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded"
                              title="Hapus"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })}
        </div>
      ) : attendances.length === 0 && selectedAssignment ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Calendar className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 mb-2">Belum ada data absensi</p>
          <p className="text-sm text-gray-500">
            Silakan input absensi terlebih dahulu atau ubah filter pencarian
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Search className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">Pilih kelas dan mata pelajaran untuk melihat riwayat</p>
        </div>
      )}
    </TeacherLayout>
  )
}
