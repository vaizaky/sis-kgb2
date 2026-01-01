import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  MinusCircle,
  Filter,
  BarChart3,
  Download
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

interface RecapData {
  student: {
    id: string
    full_name: string
    nis: string
    nisn: string
  }
  hadir: number
  sakit: number
  izin: number
  alpha: number
  total: number
  percentage: number
}

export default function AttendanceRecapPage() {
  const navigate = useNavigate()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [recapData, setRecapData] = useState<RecapData[]>([])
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
        subject_id: assignment.subject.id
      }

      if (startDate) {
        params.start_date = startDate
      }

      if (endDate) {
        params.end_date = endDate
      }

      const response = await axios.get('/api/attendances/recap', {
        headers: { Authorization: `Bearer ${token}` },
        params
      })

      if (response.data.success) {
        setRecapData(response.data.data)
        if (response.data.data.length === 0) {
          toast('Tidak ada data rekap untuk filter yang dipilih', { icon: 'ℹ️' })
        }
      }
    } catch (error: any) {
      console.error('Search error:', error)
      toast.error('Gagal mencari data rekap')
    } finally {
      setSearching(false)
    }
  }

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-700 bg-green-100'
    if (percentage >= 75) return 'text-blue-700 bg-blue-100'
    if (percentage >= 60) return 'text-yellow-700 bg-yellow-100'
    return 'text-red-700 bg-red-100'
  }

  const getTotalStats = () => {
    if (recapData.length === 0) return null

    const totals = recapData.reduce(
      (acc, data) => ({
        hadir: acc.hadir + data.hadir,
        sakit: acc.sakit + data.sakit,
        izin: acc.izin + data.izin,
        alpha: acc.alpha + data.alpha,
        total: acc.total + data.total
      }),
      { hadir: 0, sakit: 0, izin: 0, alpha: 0, total: 0 }
    )

    const avgPercentage = recapData.reduce((sum, data) => sum + data.percentage, 0) / recapData.length

    return { ...totals, avgPercentage }
  }

  const totalStats = getTotalStats()

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Absensi' },
        { label: 'Rekap Absensi' }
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
      { label: 'Rekap Absensi' }
    ]}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Rekap Absensi</h1>
        <p className="text-sm text-gray-600 mt-1">Lihat rekap kehadiran siswa per mata pelajaran</p>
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

        <div className="mt-4 flex items-center space-x-3">
          <button
            onClick={handleSearch}
            disabled={searching || !selectedAssignment}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Search className="w-5 h-5" />
            <span>{searching ? 'Mencari...' : 'Cari Data'}</span>
          </button>

          {recapData.length > 0 && (
            <button
              className="flex items-center space-x-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              title="Export ke Excel (Coming Soon)"
            >
              <Download className="w-5 h-5" />
              <span>Export</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Statistics */}
      {totalStats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-green-600 font-medium">Total Hadir</p>
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-green-700">{totalStats.hadir}</p>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-yellow-600 font-medium">Total Sakit</p>
              <AlertCircle className="w-5 h-5 text-yellow-600" />
            </div>
            <p className="text-2xl font-bold text-yellow-700">{totalStats.sakit}</p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-blue-600 font-medium">Total Izin</p>
              <MinusCircle className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-700">{totalStats.izin}</p>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-red-600 font-medium">Total Alpha</p>
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-2xl font-bold text-red-700">{totalStats.alpha}</p>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-purple-600 font-medium">Rata-rata</p>
              <BarChart3 className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-purple-700">
              {totalStats.avgPercentage.toFixed(1)}%
            </p>
          </div>
        </div>
      )}

      {/* Recap Table */}
      {recapData.length > 0 ? (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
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
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center justify-center space-x-1">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Hadir</span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center justify-center space-x-1">
                      <AlertCircle className="w-4 h-4 text-yellow-600" />
                      <span>Sakit</span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center justify-center space-x-1">
                      <MinusCircle className="w-4 h-4 text-blue-600" />
                      <span>Izin</span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <div className="flex items-center justify-center space-x-1">
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span>Alpha</span>
                    </div>
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Persentase
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recapData.map((data, index) => (
                  <tr key={data.student.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {index + 1}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {data.student.nis || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {data.student.full_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-green-700">
                      {data.hadir}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-yellow-700">
                      {data.sakit}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-blue-700">
                      {data.izin}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-red-700">
                      {data.alpha}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-gray-900">
                      {data.total}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold ${getPercentageColor(data.percentage)}`}>
                        {data.percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              Total: <span className="font-semibold">{recapData.length}</span> siswa
              {startDate && endDate && (
                <span className="ml-4">
                  Periode: <span className="font-semibold">
                    {new Date(startDate).toLocaleDateString('id-ID')} - {new Date(endDate).toLocaleDateString('id-ID')}
                  </span>
                </span>
              )}
            </p>
          </div>
        </div>
      ) : selectedAssignment ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <BarChart3 className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 mb-2">Belum ada data rekap</p>
          <p className="text-sm text-gray-500">
            Silakan input absensi terlebih dahulu atau ubah filter pencarian
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Search className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">Pilih kelas dan mata pelajaran untuk melihat rekap</p>
        </div>
      )}
    </TeacherLayout>
  )
}
