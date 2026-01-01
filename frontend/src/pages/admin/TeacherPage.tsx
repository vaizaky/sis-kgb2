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

interface Teacher {
  id: string
  username: string
  full_name: string
  email: string | null
  nuptk: string | null
  phone: string | null
  gender: 'L' | 'P' | null
  is_active: boolean
  created_at: string
}

interface FormData {
  username: string
  password: string
  full_name: string
  nik: string
  nuptk: string
  nip: string
  gender: 'L' | 'P' | ''
  birth_place: string
  birth_date: string
  mother_name: string
  email: string
  phone: string
  address: string
  rt: string
  rw: string
  village: string
  district: string
  sub_district: string
  postal_code: string
  teacher_type: string
  employment_status: string
  niy_nigk: string
  sk_appointment: string
  tmt_appointment: string
  institution: string
  sk_cpns: string
  tmt_cpns: string
  sk_pns: string
  tmt_pns: string
  is_active: boolean
}

type TabType = 'akun' | 'pribadi' | 'kontak' | 'kepegawaian' | 'upload'

export default function TeacherPage() {
  const navigate = useNavigate()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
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
    username: '',
    password: '',
    full_name: '',
    nik: '',
    nuptk: '',
    nip: '',
    gender: '',
    birth_place: '',
    birth_date: '',
    mother_name: '',
    email: '',
    phone: '',
    address: '',
    rt: '',
    rw: '',
    village: '',
    district: '',
    sub_district: '',
    postal_code: '',
    teacher_type: '',
    employment_status: '',
    niy_nigk: '',
    sk_appointment: '',
    tmt_appointment: '',
    institution: '',
    sk_cpns: '',
    tmt_cpns: '',
    sk_pns: '',
    tmt_pns: '',
    is_active: true
  })

  useEffect(() => {
    fetchTeachers()
  }, [page, limit, search])

  const fetchTeachers = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      let url = `/api/users?role=TEACHER&page=${page}&limit=${limit}&search=${search}`

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setTeachers(response.data.data)
        setTotalPages(response.data.meta.totalPages)
        setTotal(response.data.meta.total)
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        navigate('/login')
      } else {
        toast.error('Gagal memuat data guru')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus guru "${name}"?`)) {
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
        toast.success('Guru berhasil dihapus')
        fetchTeachers()
      }
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus guru')
    }
  }

  const openCreateModal = () => {
    setEditId(null)
    setActiveTab('akun')
    setFormData({
      username: '',
      password: '',
      full_name: '',
      nik: '',
      nuptk: '',
      nip: '',
      gender: '',
      birth_place: '',
      birth_date: '',
      mother_name: '',
      email: '',
      phone: '',
      address: '',
      rt: '',
      rw: '',
      village: '',
      district: '',
      sub_district: '',
      postal_code: '',
      teacher_type: '',
      employment_status: '',
      niy_nigk: '',
      sk_appointment: '',
      tmt_appointment: '',
      institution: '',
      sk_cpns: '',
      tmt_cpns: '',
      sk_pns: '',
      tmt_pns: '',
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
          username: data.username,
          password: '',
          full_name: data.full_name,
          nik: data.nik || '',
          nuptk: data.nuptk || '',
          nip: data.nip || '',
          gender: data.gender === 'LAKI_LAKI' ? 'L' : data.gender === 'PEREMPUAN' ? 'P' : '',
          birth_place: data.birth_place || '',
          birth_date: data.birth_date ? data.birth_date.split('T')[0] : '',
          mother_name: data.mother_name || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          rt: data.rt || '',
          rw: data.rw || '',
          village: data.village || '',
          district: data.district || '',
          sub_district: '',
          postal_code: data.postal_code || '',
          teacher_type: data.teacher_type || '',
          employment_status: data.employment_status || '',
          niy_nigk: data.niy_nigk || '',
          sk_appointment: data.sk_appointment || '',
          tmt_appointment: data.tmt_appointment ? data.tmt_appointment.split('T')[0] : '',
          institution: data.institution || '',
          sk_cpns: data.sk_cpns || '',
          tmt_cpns: data.tmt_cpns ? data.tmt_cpns.split('T')[0] : '',
          sk_pns: data.sk_pns || '',
          tmt_pns: data.tmt_pns ? data.tmt_pns.split('T')[0] : '',
          is_active: data.is_active
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data guru')
      setShowModal(false)
    }
  }

  const closeModal = () => {
    setShowModal(false)
    setEditId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.username || !formData.full_name) {
      toast.error('Username dan nama lengkap harus diisi')
      setActiveTab('akun')
      return
    }

    if (!editId && !formData.password) {
      toast.error('Password harus diisi untuk guru baru')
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
        username: formData.username,
        full_name: formData.full_name,
        role: 'TEACHER',
        is_active: formData.is_active
      }

      // Only add fields if they have values
      if (formData.email) submitData.email = formData.email
      if (formData.nik) submitData.nik = formData.nik
      if (formData.nuptk) submitData.nuptk = formData.nuptk
      if (formData.gender) submitData.gender = formData.gender === 'L' ? 'LAKI_LAKI' : 'PEREMPUAN'
      if (formData.birth_place) submitData.birth_place = formData.birth_place
      if (formData.birth_date) submitData.birth_date = formData.birth_date
      if (formData.mother_name) submitData.mother_name = formData.mother_name
      if (formData.phone) submitData.phone = formData.phone
      if (formData.address) submitData.address = formData.address
      if (formData.rt) submitData.rt = formData.rt
      if (formData.rw) submitData.rw = formData.rw
      if (formData.village) submitData.village = formData.village
      if (formData.district) submitData.district = formData.district
      if (formData.postal_code) submitData.postal_code = formData.postal_code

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
        toast.success(editId ? 'Data guru berhasil diupdate' : 'Data guru berhasil ditambahkan')
        closeModal()
        fetchTeachers()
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
    { id: 'kepegawaian' as TabType, label: 'Data Kepegawaian', required: false },
    { id: 'upload' as TabType, label: 'Upload File', required: false }
  ]

  if (loading) {
    return (
      <AdminLayout breadcrumbs={[
        { label: 'USER MANAGEMENT' },
        { label: 'Kelola Guru' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'USER MANAGEMENT' },
      { label: 'Kelola Guru' }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Kelola Guru</h1>
            <p className="text-sm text-gray-600 mt-1">Kelola data guru dan import dari Excel/CSV</p>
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
              <span>Tambah Guru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari guru (nama, username, NUPTK)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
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
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
          data
        </div>
        <div>Total: <span className="font-medium">{total} guru</span></div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Username
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Lengkap
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  NUPTK
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  No HP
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
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    <UserCircle className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>Belum ada data guru</p>
                  </td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {teacher.username}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {teacher.full_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {teacher.nuptk || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {teacher.email || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {teacher.phone || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {teacher.is_active ? (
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
                          onClick={() => openEditModal(teacher.id)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(teacher.id, teacher.full_name)}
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

      {/* Modal Form - HANYA MUNCUL JIKA showModal = true */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {editId ? 'Edit Data Guru' : 'Tambah Data Guru'}
              </h2>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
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

            {/* Form Content */}
            <form onSubmit={handleSubmit}>
              <div className="p-6 max-h-[calc(90vh-200px)] overflow-y-auto">
                {/* Tab: Data Akun */}
                {activeTab === 'akun' && (
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-700">
                        <strong>Catatan:</strong> Data ini wajib diisi untuk membuat akun guru.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Username <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="username"
                          value={formData.username}
                          onChange={handleChange}
                          placeholder="Username untuk login"
                          autoComplete="off"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                        <p className="text-xs text-gray-500 mt-1">Username untuk login</p>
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
                          placeholder="Nama lengkap guru"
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
                  </div>
                )}

                {/* Tab: Data Pribadi */}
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
                        <label className="block text-sm font-medium text-gray-700 mb-2">NUPTK</label>
                        <input
                          type="text"
                          name="nuptk"
                          value={formData.nuptk}
                          onChange={handleChange}
                          placeholder="Nomor Unik Pendidik dan Tenaga Kependidikan"
                          maxLength={16}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">NIP</label>
                        <input
                          type="text"
                          name="nip"
                          value={formData.nip}
                          onChange={handleChange}
                          placeholder="Nomor Induk Pegawai"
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
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nama Ibu Kandung</label>
                      <input
                        type="text"
                        name="mother_name"
                        value={formData.mother_name}
                        onChange={handleChange}
                        placeholder="Nama lengkap ibu kandung"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}

                {/* Tab: Data Kontak */}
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
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nama Dusun</label>
                        <input
                          type="text"
                          name="village"
                          value={formData.village}
                          onChange={handleChange}
                          placeholder="Nama dusun/lingkungan"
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

                {/* Tab: Data Kepegawaian */}
                {activeTab === 'kepegawaian' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Jenis PTK</label>
                        <select
                          name="teacher_type"
                          value={formData.teacher_type}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Jenis PTK</option>
                          <option value="Guru">Guru</option>
                          <option value="Tenaga Administrasi">Tenaga Administrasi</option>
                          <option value="Kepala Sekolah">Kepala Sekolah</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Status Kepegawaian</label>
                        <select
                          name="employment_status"
                          value={formData.employment_status}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Status</option>
                          <option value="PNS">PNS</option>
                          <option value="PPPK">PPPK</option>
                          <option value="GTY">GTY (Guru Tetap Yayasan)</option>
                          <option value="GTT">GTT (Guru Tidak Tetap)</option>
                          <option value="Honorer">Honorer</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">NIY/NIGK</label>
                        <input
                          type="text"
                          name="niy_nigk"
                          value={formData.niy_nigk}
                          onChange={handleChange}
                          placeholder="Nomor Induk Yayasan/GTK"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">SK Pengangkatan</label>
                        <input
                          type="text"
                          name="sk_appointment"
                          value={formData.sk_appointment}
                          onChange={handleChange}
                          placeholder="Nomor SK"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">TMT Pengangkatan</label>
                        <input
                          type="date"
                          name="tmt_appointment"
                          value={formData.tmt_appointment}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Lembaga Pengangkat</label>
                        <input
                          type="text"
                          name="institution"
                          value={formData.institution}
                          onChange={handleChange}
                          placeholder="Nama lembaga"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div className="border-t pt-6">
                      <h3 className="text-sm font-semibold text-gray-900 mb-4">Data PNS (Jika PNS)</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">SK CPNS</label>
                          <input
                            type="text"
                            name="sk_cpns"
                            value={formData.sk_cpns}
                            onChange={handleChange}
                            placeholder="Nomor SK CPNS"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">TMT CPNS</label>
                          <input
                            type="date"
                            name="tmt_cpns"
                            value={formData.tmt_cpns}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">SK PNS</label>
                          <input
                            type="text"
                            name="sk_pns"
                            value={formData.sk_pns}
                            onChange={handleChange}
                            placeholder="Nomor SK PNS"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">TMT PNS</label>
                          <input
                            type="date"
                            name="tmt_pns"
                            value={formData.tmt_pns}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab: Upload File */}
                {activeTab === 'upload' && (
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-700">
                        <strong>Info:</strong> Upload dokumen pendukung seperti ijazah, sertifikat pelatihan, SK, dll. Format: PDF, JPG, PNG (Max 2MB per file)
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
                          id="file-upload"
                          onChange={(e) => {
                            if (e.target.files) {
                              toast('Fitur upload file akan segera hadir', { icon: 'ℹ️' })
                            }
                          }}
                        />
                        <label htmlFor="file-upload" className="cursor-pointer">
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

              {/* Footer Buttons */}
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
                      {formLoading ? 'Menyimpan...' : 'Simpan Data Guru'}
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
