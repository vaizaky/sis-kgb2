import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import { Save, X, Calendar } from 'lucide-react'

interface FormData {
  name: string
  semester1_start: string
  semester1_end: string
  semester2_start: string
  semester2_end: string
  is_active: boolean
}

export default function AcademicYearFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    name: '',
    semester1_start: '',
    semester1_end: '',
    semester2_start: '',
    semester2_end: '',
    is_active: false
  })

  useEffect(() => {
    if (isEdit) {
      fetchAcademicYear()
    }
  }, [id])

  const fetchAcademicYear = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/academic/years/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        setFormData({
          name: data.name,
          semester1_start: data.semester1_start.split('T')[0],
          semester1_end: data.semester1_end.split('T')[0],
          semester2_start: data.semester2_start.split('T')[0],
          semester2_end: data.semester2_end.split('T')[0],
          is_active: data.is_active
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data tahun ajaran')
      navigate('/admin/academic-years')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.name) {
      toast.error('Nama tahun ajaran harus diisi')
      return
    }

    if (!formData.semester1_start || !formData.semester1_end || 
        !formData.semester2_start || !formData.semester2_end) {
      toast.error('Semua tanggal semester harus diisi')
      return
    }

    // Validate dates
    const sem1Start = new Date(formData.semester1_start)
    const sem1End = new Date(formData.semester1_end)
    const sem2Start = new Date(formData.semester2_start)
    const sem2End = new Date(formData.semester2_end)

    if (sem1Start >= sem1End) {
      toast.error('Tanggal mulai semester 1 harus lebih awal dari tanggal selesai')
      return
    }

    if (sem2Start >= sem2End) {
      toast.error('Tanggal mulai semester 2 harus lebih awal dari tanggal selesai')
      return
    }

    if (sem1End >= sem2Start) {
      toast.error('Semester 1 harus selesai sebelum semester 2 dimulai')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      const url = isEdit 
        ? `/api/academic/years/${id}`
        : '/api/academic/years'
      
      const method = isEdit ? 'put' : 'post'

      const response = await axios[method](url, formData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(isEdit ? 'Tahun ajaran berhasil diupdate' : 'Tahun ajaran berhasil ditambahkan')
        navigate('/admin/academic-years')
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'MASTER DATA' },
      { label: 'Tahun Ajaran', href: '/admin/academic-years' },
      { label: isEdit ? 'Edit Tahun Ajaran' : 'Tambah Tahun Ajaran' }
    ]}>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'Edit Tahun Ajaran' : 'Tambah Tahun Ajaran'}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {isEdit ? 'Update data tahun ajaran' : 'Tambahkan tahun ajaran baru'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          {/* Nama Tahun Ajaran */}
          <div className="mb-6">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Nama Tahun Ajaran <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Contoh: 2024/2025"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Format: YYYY/YYYY (contoh: 2024/2025)</p>
          </div>

          {/* Semester 1 */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
              <Calendar className="w-4 h-4 mr-2" />
              Semester 1 (Ganjil)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="semester1_start" className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal Mulai <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  id="semester1_start"
                  name="semester1_start"
                  value={formData.semester1_start}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label htmlFor="semester1_end" className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal Selesai <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  id="semester1_end"
                  name="semester1_end"
                  value={formData.semester1_end}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
          </div>

          {/* Semester 2 */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
              <Calendar className="w-4 h-4 mr-2" />
              Semester 2 (Genap)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="semester2_start" className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal Mulai <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  id="semester2_start"
                  name="semester2_start"
                  value={formData.semester2_start}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label htmlFor="semester2_end" className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal Selesai <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  id="semester2_end"
                  name="semester2_end"
                  value={formData.semester2_end}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
          </div>

          {/* Status Aktif */}
          <div className="mb-6">
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Aktifkan tahun ajaran ini
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-1 ml-7">
              Jika diaktifkan, tahun ajaran lain akan otomatis dinonaktifkan
            </p>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={() => navigate('/admin/academic-years')}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              <X className="w-4 h-4" />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Menyimpan...' : 'Simpan'}</span>
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
