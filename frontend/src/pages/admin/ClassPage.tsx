import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  Plus,
  Edit,
  Trash2,
  Search,
  GraduationCap,
  Users
} from 'lucide-react'

interface Class {
  id: string
  name: string
  level: 'X' | 'XI' | 'XII'
  major: {
    id: string
    code: string
    name: string
  }
  academic_year: {
    id: string
    name: string
  }
  homeroom_teacher?: {
    id: string
    full_name: string
    nuptk?: string | null
  } | null
  _count?: {
    students: number
  }
}

interface AcademicYear {
  id: string
  name: string
}

interface Major {
  id: string
  code: string
  name: string
}

export default function ClassPage() {
  const navigate = useNavigate()
  const [classes, setClasses] = useState<Class[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [majors, setMajors] = useState<Major[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [academicYearFilter, setAcademicYearFilter] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [majorFilter, setMajorFilter] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    fetchFilters()
  }, [])

  useEffect(() => {
    fetchClasses()
  }, [page, limit, search, academicYearFilter, levelFilter, majorFilter])

  const fetchFilters = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      // Fetch academic years
      const yearRes = await axios.get('/api/academic/years?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (yearRes.data.success) {
        setAcademicYears(yearRes.data.data)
      }

      // Fetch majors
      const majorRes = await axios.get('/api/majors?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (majorRes.data.success) {
        setMajors(majorRes.data.data)
      }
    } catch (error) {
      console.error('Fetch filters error:', error)
    }
  }

  const fetchClasses = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      let url = `/api/classes?page=${page}&limit=${limit}&search=${search}`
      if (academicYearFilter) url += `&academic_year_id=${academicYearFilter}`
      if (levelFilter) url += `&level=${levelFilter}`
      if (majorFilter) url += `&major_id=${majorFilter}`

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setClasses(response.data.data)
        setTotalPages(response.data.meta.totalPages)
        setTotal(response.data.meta.total)
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        navigate('/login')
      } else {
        toast.error('Gagal memuat data kelas')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus kelas "${name}"?`)) {
      return
    }

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.delete(
        `/api/classes/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success('Kelas berhasil dihapus')
        fetchClasses()
      }
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus kelas')
    }
  }

  if (loading) {
    return (
      <AdminLayout breadcrumbs={[
        { label: 'Beranda', href: '/dashboard' },
        { label: 'MASTER DATA' },
        { label: 'Kelas' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'Beranda', href: '/dashboard' },
      { label: 'MASTER DATA' },
      { label: 'Kelas' }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Kelas</h1>
            <p className="text-sm text-gray-600 mt-1">Kelola semua kelas</p>
          </div>
          <button
            onClick={() => navigate('/admin/classes/create')}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah Kelas</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="mb-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari kelas..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            value={academicYearFilter}
            onChange={(e) => {
              setAcademicYearFilter(e.target.value)
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Semua Tahun Ajaran</option>
            {academicYears.map((year) => (
              <option key={year.id} value={year.id}>{year.name}</option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value)
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Semua Tingkat</option>
            <option value="X">X (Sepuluh)</option>
            <option value="XI">XI (Sebelas)</option>
            <option value="XII">XII (Dua Belas)</option>
          </select>

          <select
            value={majorFilter}
            onChange={(e) => {
              setMajorFilter(e.target.value)
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Semua Jurusan</option>
            {majors.map((major) => (
              <option key={major.id} value={major.id}>{major.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Info */}
      <div className="mb-4 flex items-center justify-between text-sm text-gray-600">
        <div>
          Tampilkan:
          <select
            value={limit}
            onChange={(e) => { setLimit(Number(e.target.value)); setPage(1) }}
            className="mx-2 px-2 py-1 border border-gray-300 rounded"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
          data
        </div>
        <div>Total: <span className="font-medium">{total} kelas</span></div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Kelas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kompetensi Keahlian
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tahun Ajaran
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Wali Kelas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Siswa
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {classes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    <GraduationCap className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>Belum ada kelas</p>
                  </td>
                </tr>
              ) : (
                classes.map((classItem) => (
                  <tr key={classItem.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-semibold text-gray-900">{classItem.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{classItem.major.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {classItem.academic_year.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {classItem.homeroom_teacher ? (
                        <div className="text-sm text-gray-900">{classItem.homeroom_teacher.full_name}</div>
                      ) : (
                        <span className="text-gray-400">Belum ada</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        <Users className="w-3 h-3 mr-1" />
                        {classItem._count?.students || 0} Siswa
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => navigate(`/admin/classes/edit/${classItem.id}`)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(classItem.id, classItem.name)}
                          className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded"
                          title="Hapus"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Halaman <span className="font-medium">{page}</span> dari{' '}
                <span className="font-medium">{totalPages}</span>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
