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
  UserCircle,
  CheckCircle,
  XCircle,
  Upload,
  X
} from 'lucide-react'

interface Student {
  id: string
  username: string
  full_name: string
  email: string | null
  nisn: string | null
  nis: string | null
  phone: string | null
  class_id: string | null
  class?: {
    id: string
    name: string
    major: {
      name: string
    }
  }
  is_active: boolean
  created_at: string
}

interface Major {
  id: string
  code: string
  name: string
}

interface Class {
  id: string
  name: string
  level?: string
  major: {
    id: string
    name: string
  }
}    

interface FormData {
  nisn: string
  password: string
  nis: string
  full_name: string
  class_id: string
  nik: string
  gender: 'L' | 'P' | ''
  birth_place: string
  birth_date: string
  religion: string
  child_number: string
  siblings_count: string
  email: string
  phone: string
  address: string
  rt: string
  rw: string
  village: string
  district: string
  sub_district: string
  postal_code: string
  father_name: string
  father_occupation: string
  father_income: string
  mother_name: string
  mother_occupation: string
  mother_income: string
  guardian_name: string
  guardian_occupation: string
  guardian_phone: string
  is_active: boolean
}

type TabType = 'akun' | 'pribadi' | 'kontak' | 'orangtua' | 'upload'

export default function StudentPage() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<Student[]>([])
  const [majors, setMajors] = useState<Major[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [majorFilter, setMajorFilter] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabType>('akun')
  const [formLoading, setFormLoading] = useState(false)
  
  const [formData, setFormData] = useState<FormData>({
    nisn: '',
    password: '',
    nis: '',
    full_name: '',
    class_id: '',
    nik: '',
    gender: '',
    birth_place: '',
    birth_date: '',
    religion: '',
    child_number: '',
    siblings_count: '',
    email: '',
    phone: '',
    address: '',
    rt: '',
    rw: '',
    village: '',
    district: '',
    sub_district: '',
    postal_code: '',
    father_name: '',
    father_occupation: '',
    father_income: '',
    mother_name: '',
    mother_occupation: '',
    mother_income: '',
    guardian_name: '',
    guardian_occupation: '',
    guardian_phone: '',
    is_active: true
  })

  useEffect(() => {
    fetchFilters()
  }, [])

  useEffect(() => {
    fetchStudents()
  }, [page, limit, search, majorFilter, classFilter])

  const fetchFilters = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      // Fetch majors
      const majorRes = await axios.get('/api/majors?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (majorRes.data.success) {
        setMajors(majorRes.data.data)
      }

      // Fetch classes
      const classRes = await axios.get('/api/classes?limit=100&is_active=true', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (classRes.data.success) {
        setClasses(classRes.data.data)
      }
    } catch (error) {
      console.error('Fetch filters error:', error)
    }
  }

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      let url = `/api/users?role=STUDENT&page=${page}&limit=${limit}&search=${search}`
      if (majorFilter) url += `&major_id=${majorFilter}`
      if (classFilter) url += `&class_id=${classFilter}`

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        const sorted = response.data.data.sort((a: Student, b: Student) => {
          const la = (a.class?.name || '')
          const lb = (b.class?.name || '')
          if (la !== lb) return la.localeCompare(lb)

          const ma = (a.class?.major?.name || '')
          const mb = (b.class?.major?.name || '')
          if (ma !== mb) return ma.localeCompare(mb)

          const ca = (a.class?.name || '')
          const cb = (b.class?.name || '')
          if (ca !== cb) return ca.localeCompare(cb)

          return a.full_name.localeCompare(b.full_name)
        })
        setStudents(sorted)
        setTotalPages(response.data.meta.totalPages)
        setTotal(response.data.meta.total)
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        navigate('/login')
      } else {
        toast.error('Gagal memuat data siswa')
      }
    } finally {
      setLoading(false)
    }
  }

  const openCreateModal = () => {
    setEditId(null)
    setActiveTab('akun')
    setFormData({
      nisn: '',
      password: '',
      nis: '',
      full_name: '',
      class_id: '',
      nik: '',
      gender: '',
      birth_place: '',
      birth_date: '',
      religion: '',
      child_number: '',
      siblings_count: '',
      email: '',
      phone: '',
      address: '',
      rt: '',
      rw: '',
      village: '',
      district: '',
      sub_district: '',
      postal_code: '',
      father_name: '',
      father_occupation: '',
      father_income: '',
      mother_name: '',
      mother_occupation: '',
      mother_income: '',
      guardian_name: '',
      guardian_occupation: '',
      guardian_phone: '',
      is_active: true
    })
    setShowModal(true)
  }

  const openEditModal = async (id: string) => {
    setEditId(id)
    setActiveTab('akun')
    setShowModal(true)
    
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/users/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        setFormData({
          nisn: data.nisn || '',
          password: '',
          nis: data.nis || '',
          full_name: data.full_name,
          class_id: data.class_id || '',
          nik: data.nik || '',
          gender: data.gender === 'LAKI_LAKI' ? 'L' : data.gender === 'PEREMPUAN' ? 'P' : '',
          birth_place: data.birth_place || '',
          birth_date: data.birth_date ? data.birth_date.split('T')[0] : '',
          religion: data.religion || '',
          child_number: data.child_number || '',
          siblings_count: data.siblings_count || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          rt: data.rt || '',
          rw: data.rw || '',
          village: data.village || '',
          district: data.district || '',
          sub_district: data.sub_district || '',
          postal_code: data.postal_code || '',
          father_name: data.father_name || '',
          father_occupation: data.father_occupation || '',
          father_income: data.father_income || '',
          mother_name: data.mother_name || '',
          mother_occupation: data.mother_occupation || '',
          mother_income: data.mother_income || '',
          guardian_name: data.guardian_name || '',
          guardian_occupation: data.guardian_occupation || '',
          guardian_phone: data.guardian_phone || '',
          is_active: data.is_active
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data siswa')
      setShowModal(false)
    }
  }

  const closeModal = () => {
    setShowModal(false)
    setEditId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.nisn || !formData.full_name) {
      toast.error('NISN dan nama lengkap harus diisi')
      setActiveTab('akun')
      return
    }

    if (!editId && !formData.password) {
      toast.error('Password harus diisi untuk siswa baru')
      setActiveTab('akun')
      return
    }

    if (formData.password && formData.password.length < 8) {
      toast.error('Password minimal 8 karakter')
      setActiveTab('akun')
      return
    }

    setFormLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      const submitData: any = {
        username: formData.nisn,
        nisn: formData.nisn,
        full_name: formData.full_name,
        role: 'STUDENT',
        is_active: formData.is_active,
        nis: formData.nis || undefined,
        class_id: formData.class_id || undefined,
        nik: formData.nik || undefined,
        gender: formData.gender ? (formData.gender === 'L' ? 'LAKI_LAKI' : 'PEREMPUAN') : undefined,
        birth_place: formData.birth_place || undefined,
        birth_date: formData.birth_date || undefined,
        religion: formData.religion || undefined,
        child_number: formData.child_number || undefined,
        siblings_count: formData.siblings_count || undefined,
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        address: formData.address || undefined,
        rt: formData.rt || undefined,
        rw: formData.rw || undefined,
        village: formData.village || undefined,
        district: formData.district || undefined,
        postal_code: formData.postal_code || undefined,
        father_name: formData.father_name || undefined,
        father_occupation: formData.father_occupation || undefined,
        father_income: formData.father_income || undefined,
        mother_name: formData.mother_name || undefined,
        mother_occupation: formData.mother_occupation || undefined,
        mother_income: formData.mother_income || undefined,
        guardian_name: formData.guardian_name || undefined,
        guardian_occupation: formData.guardian_occupation || undefined,
        guardian_phone: formData.guardian_phone || undefined
      }

      if (formData.password) {
        submitData.password = formData.password
      }

      const url = editId 
        ? `/api/users/${editId}`
        : '/api/users'
      
      const method = editId ? 'put' : 'post'

      const response = await axios[method](url, submitData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(editId ? 'Data siswa berhasil diupdate' : 'Data siswa berhasil ditambahkan')
        closeModal()
        fetchStudents()
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setFormLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const tabs = [
    { id: 'akun' as TabType, label: 'Data Akun', required: true },
    { id: 'pribadi' as TabType, label: 'Data Pribadi', required: false },
    { id: 'kontak' as TabType, label: 'Data Kontak', required: false },
    { id: 'orangtua' as TabType, label: 'Data Orang Tua', required: false },
    { id: 'upload' as TabType, label: 'Upload File', required: false }
  ]

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus siswa "${name}"?`)) {
      return
    }

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.delete(
        `/api/users/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success('Siswa berhasil dihapus')
        fetchStudents()
      }
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus siswa')
    }
  }

  if (loading) {
    return (
      <AdminLayout breadcrumbs={[
        { label: 'Beranda', href: '/dashboard' },
        { label: 'USER MANAGEMENT' },
        { label: 'Kelola Siswa' }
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
      { label: 'USER MANAGEMENT' },
      { label: 'Kelola Siswa' }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Kelola Siswa</h1>
            <p className="text-sm text-gray-600 mt-1">Kelola data siswa dan import dari Excel/CSV</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/admin/export-import')}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              <Upload className="w-5 h-5" />
              <span>Import Excel/CSV</span>
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Plus className="w-5 h-5" />
              <span>Tambah Siswa</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="mb-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari siswa (nama, NISN, NIS)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select
            value={majorFilter}
            onChange={(e) => {
              setMajorFilter(e.target.value)
              setClassFilter('')
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Semua Kompetensi</option>
            {majors.map((major) => (
              <option key={major.id} value={major.id}>{major.name}</option>
            ))}
          </select>

          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value)
              setPage(1)
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Semua Kelas</option>
            {classes
              .filter(c => !majorFilter || c.major.id === majorFilter)
              .sort((a, b) => {
                const r = (a.level || '').localeCompare(b.level || '')
                if (r !== 0) return r
                const r2 = (a.major?.name || '').localeCompare(b.major?.name || '')
                if (r2 !== 0) return r2
                return a.name.localeCompare(b.name)
              })
              .map((cls) => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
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
            onChange={(e) => {
              setLimit(Number(e.target.value))
              setPage(1)
            }}
            className="mx-2 px-2 py-1 border border-gray-300 rounded"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={35}>35</option>
            <option value={50}>50</option>
          </select>
          data
        </div>
        <div>Total: <span className="font-medium">{total} siswa</span></div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  NISN
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  NIS
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Lengkap
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kelas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kompetensi Keahlian
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    <UserCircle className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>Belum ada data siswa</p>
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {student.nisn || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {student.nis || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {student.full_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {student.class?.name || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student.class?.major.name || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student.email || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {student.is_active ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          <XCircle className="w-4 h-4 mr-1" />
                          Tidak Aktif
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => openEditModal(student.id)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(student.id, student.full_name)}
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
        <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Halaman {page} dari {totalPages}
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
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {editId ? 'Edit Data Siswa' : 'Tambah Data Siswa'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border-b">
              <div className="flex space-x-8 px-6">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-2 border-b-2 font-medium text-sm transition ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab.label} {tab.required && <span className="text-red-500">*</span>}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-6 max-h-[calc(90vh-200px)] overflow-y-auto">
                {activeTab === 'akun' && (
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-700">
                        <strong>Catatan:</strong> Data ini wajib diisi untuk membuat akun siswa.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          NISN <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="nisn"
                          value={formData.nisn}
                          onChange={handleChange}
                          placeholder="Contoh: 0012345678"
                          autoComplete="off"
                          maxLength={10}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                        <p className="text-xs text-gray-500 mt-1">Nomor Induk Siswa Nasional</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Nama Lengkap <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="full_name"
                          value={formData.full_name}
                          onChange={handleChange}
                          placeholder="Nama lengkap siswa"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Password {!editId && <span className="text-red-500">*</span>}
                      </label>
                      <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder={editId ? 'Kosongkan jika tidak ingin mengubah password' : 'Password untuk login'}
                        autoComplete="new-password"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required={!editId}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">NIS</label>
                        <input
                          type="text"
                          name="nis"
                          value={formData.nis}
                          onChange={handleChange}
                          placeholder="Nomor Induk Sekolah"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Kelas</label>
                        <select
                          name="class_id"
                          value={formData.class_id}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Kelas</option>
                          {classes.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'pribadi' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">NIK</label>
                        <input
                          type="text"
                          name="nik"
                          value={formData.nik}
                          onChange={handleChange}
                          placeholder="Nomor Induk Kependudukan"
                          maxLength={16}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Kelamin</label>
                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Jenis Kelamin</option>
                          <option value="L">Laki-laki</option>
                          <option value="P">Perempuan</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Tempat Lahir</label>
                        <input
                          type="text"
                          name="birth_place"
                          value={formData.birth_place}
                          onChange={handleChange}
                          placeholder="Kota/Kabupaten"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Lahir</label>
                        <input
                          type="date"
                          name="birth_date"
                          value={formData.birth_date}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Agama</label>
                        <select
                          name="religion"
                          value={formData.religion}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Agama</option>
                          <option value="Islam">Islam</option>
                          <option value="Kristen">Kristen</option>
                          <option value="Katolik">Katolik</option>
                          <option value="Hindu">Hindu</option>
                          <option value="Buddha">Buddha</option>
                          <option value="Konghucu">Konghucu</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Anak Ke</label>
                        <input
                          type="number"
                          name="child_number"
                          value={formData.child_number}
                          onChange={handleChange}
                          placeholder="1"
                          min="1"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah Saudara</label>
                        <input
                          type="number"
                          name="siblings_count"
                          value={formData.siblings_count}
                          onChange={handleChange}
                          placeholder="2"
                          min="0"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'kontak' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="email@example.com"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">No. HP/WA</label>
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="08xxxxxxxxxx"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Alamat Jalan</label>
                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Nama jalan, nomor rumah"
                        rows={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">RT</label>
                        <input
                          type="text"
                          name="rt"
                          value={formData.rt}
                          onChange={handleChange}
                          placeholder="001"
                          maxLength={3}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">RW</label>
                        <input
                          type="text"
                          name="rw"
                          value={formData.rw}
                          onChange={handleChange}
                          placeholder="001"
                          maxLength={3}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Desa/Kelurahan</label>
                        <input
                          type="text"
                          name="district"
                          value={formData.district}
                          onChange={handleChange}
                          placeholder="Nama desa/kelurahan"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Kecamatan</label>
                        <input
                          type="text"
                          name="sub_district"
                          value={formData.sub_district}
                          onChange={handleChange}
                          placeholder="Nama kecamatan"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Kode Pos</label>
                        <input
                          type="text"
                          name="postal_code"
                          value={formData.postal_code}
                          onChange={handleChange}
                          placeholder="12345"
                          maxLength={5}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'orangtua' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Ayah</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Nama Ayah</label>
                          <input
                            type="text"
                            name="father_name"
                            value={formData.father_name}
                            onChange={handleChange}
                            placeholder="Nama lengkap ayah"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Ayah</label>
                          <input
                            type="text"
                            name="father_occupation"
                            value={formData.father_occupation}
                            onChange={handleChange}
                            placeholder="Pekerjaan ayah"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Penghasilan Ayah</label>
                          <select
                            name="father_income"
                            value={formData.father_income}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="">Pilih Penghasilan</option>
                            <option value="< 1 juta">{'< 1 juta'}</option>
                            <option value="1-2 juta">1-2 juta</option>
                            <option value="2-5 juta">2-5 juta</option>
                            <option value="5-10 juta">5-10 juta</option>
                            <option value="> 10 juta">{'> 10 juta'}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Ibu</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Nama Ibu</label>
                          <input
                            type="text"
                            name="mother_name"
                            value={formData.mother_name}
                            onChange={handleChange}
                            placeholder="Nama lengkap ibu"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Ibu</label>
                          <input
                            type="text"
                            name="mother_occupation"
                            value={formData.mother_occupation}
                            onChange={handleChange}
                            placeholder="Pekerjaan ibu"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Penghasilan Ibu</label>
                          <select
                            name="mother_income"
                            value={formData.mother_income}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="">Pilih Penghasilan</option>
                            <option value="< 1 juta">{'< 1 juta'}</option>
                            <option value="1-2 juta">1-2 juta</option>
                            <option value="2-5 juta">2-5 juta</option>
                            <option value="5-10 juta">5-10 juta</option>
                            <option value="> 10 juta">{'> 10 juta'}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Wali (Jika Ada)</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Nama Wali</label>
                          <input
                            type="text"
                            name="guardian_name"
                            value={formData.guardian_name}
                            onChange={handleChange}
                            placeholder="Nama lengkap wali"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Wali</label>
                          <input
                            type="text"
                            name="guardian_occupation"
                            value={formData.guardian_occupation}
                            onChange={handleChange}
                            placeholder="Pekerjaan wali"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">No. HP Wali</label>
                          <input
                            type="tel"
                            name="guardian_phone"
                            value={formData.guardian_phone}
                            onChange={handleChange}
                            placeholder="08xxxxxxxxxx"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'upload' && (
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-700">
                        <strong>Info:</strong> Upload dokumen pendukung seperti ijazah, NISN, KK, Akta Kelahiran, dll. Format: PDF, JPG, PNG (Max 2MB per file)
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Upload Dokumen
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition cursor-pointer">
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          id="file-upload-student"
                          onChange={(e) => {
                            if (e.target.files) {
                              toast('Fitur upload file akan segera hadir', { icon: 'ℹ️' })
                            }
                          }}
                        />
                        <label htmlFor="file-upload-student" className="cursor-pointer">
                          <div className="text-gray-400 mb-2">
                            <svg className="mx-auto h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </div>
                          <p className="text-sm text-gray-600">
                            <span className="text-blue-600 font-medium">Klik untuk upload</span> atau drag & drop
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            PDF, JPG, PNG hingga 2MB
                          </p>
                        </label>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-medium text-gray-700 mb-3">Dokumen Terupload</h3>
                      <div className="text-sm text-gray-500 text-center py-8 border border-gray-200 rounded-lg">
                        Belum ada dokumen yang diupload
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
                <button
                  type="button"
                  onClick={() => {
                    const currentIndex = tabs.findIndex(t => t.id === activeTab)
                    if (currentIndex > 0) {
                      setActiveTab(tabs[currentIndex - 1].id)
                    }
                  }}
                  disabled={activeTab === 'akun'}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Sebelumnya
                </button>

                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Batal
                  </button>
                  
                  {activeTab === 'upload' ? (
                    <button
                      type="submit"
                      disabled={formLoading}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {formLoading ? 'Menyimpan...' : 'Simpan Data Siswa'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const currentIndex = tabs.findIndex(t => t.id === activeTab)
                        if (currentIndex < tabs.length - 1) {
                          setActiveTab(tabs[currentIndex + 1].id)
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                      Selanjutnya
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
