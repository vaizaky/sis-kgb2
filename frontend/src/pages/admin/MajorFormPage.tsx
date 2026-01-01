import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import { Save, X } from 'lucide-react'

interface FormData {
  code: string
  name: string
  description: string
  is_active: boolean
}

export default function MajorFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    code: '',
    name: '',
    description: '',
    is_active: true
  })

  useEffect(() => {
    if (isEdit) {
      fetchMajor()
    }
  }, [id])

  const fetchMajor = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/majors/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        setFormData({
          code: data.code,
          name: data.name,
          description: data.description || '',
          is_active: data.is_active
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data kompetensi keahlian')
      navigate('/admin/majors')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.code || !formData.name) {
      toast.error('Kode dan nama kompetensi keahlian harus diisi')
      return
    }

    if (formData.code.length < 2) {
      toast.error('Kode minimal 2 karakter')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      const url = isEdit 
        ? `/api/majors/${id}`
        : '/api/majors'
      
      const method = isEdit ? 'put' : 'post'

      const response = await axios[method](url, formData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(isEdit ? 'Kompetensi keahlian berhasil diupdate' : 'Kompetensi keahlian berhasil ditambahkan')
        navigate('/admin/majors')
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'MASTER DATA' },
      { label: 'Kompetensi Keahlian', href: '/admin/majors' },
      { label: isEdit ? 'Edit Kompetensi Keahlian' : 'Tambah Kompetensi Keahlian' }
    ]}>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'Edit Kompetensi Keahlian' : 'Tambah Kompetensi Keahlian'}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {isEdit ? 'Update data kompetensi keahlian' : 'Tambahkan kompetensi keahlian/jurusan baru'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          {/* Kode */}
          <div className="mb-6">
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
              Kode Kompetensi Keahlian <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="code"
              name="code"
              value={formData.code}
              onChange={handleChange}
              placeholder="Contoh: TKJ, MP, AK"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent uppercase"
              required
              maxLength={10}
            />
            <p className="text-xs text-gray-500 mt-1">Kode singkat (2-10 karakter, huruf kapital)</p>
          </div>

          {/* Nama */}
          <div className="mb-6">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Nama Kompetensi Keahlian <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Contoh: Teknik Komputer dan Jaringan"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Deskripsi */}
          <div className="mb-6">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Deskripsi
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Deskripsi singkat tentang kompetensi keahlian ini..."
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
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
                Status Aktif
              </span>
            </label>
            <p className="text-xs text-gray-500 mt-1 ml-7">
              Kompetensi keahlian yang aktif dapat digunakan untuk membuat kelas
            </p>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={() => navigate('/admin/majors')}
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
