import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import { Save, X } from 'lucide-react'

interface FormData {
  code: string
  name: string
  category: 'UMUM' | 'PRODUKTIF' | 'MUATAN_LOKAL'
}

export default function SubjectFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    code: '',
    name: '',
    category: 'UMUM'
  })

  useEffect(() => {
    if (isEdit) {
      fetchSubject()
    }
  }, [id])

  const fetchSubject = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/subjects/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        setFormData({
          code: data.code,
          name: data.name,
          category: data.category
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data mata pelajaran')
      navigate('/admin/subjects')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.code || !formData.name) {
      toast.error('Kode dan nama mata pelajaran harus diisi')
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
        ? `/api/subjects/${id}`
        : '/api/subjects'
      
      const method = isEdit ? 'put' : 'post'

      const response = await axios[method](url, formData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(isEdit ? 'Mata pelajaran berhasil diupdate' : 'Mata pelajaran berhasil ditambahkan')
        navigate('/admin/subjects')
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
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
      { label: 'Mata Pelajaran', href: '/admin/subjects' },
      { label: isEdit ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran' }
    ]}>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {isEdit ? 'Update data mata pelajaran' : 'Tambahkan mata pelajaran baru'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          {/* Kode */}
          <div className="mb-6">
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">
              Kode Mata Pelajaran <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="code"
              name="code"
              value={formData.code}
              onChange={handleChange}
              placeholder="Contoh: MTK, IPA, BIN"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent uppercase"
              required
              maxLength={10}
            />
            <p className="text-xs text-gray-500 mt-1">Kode singkat (2-10 karakter, huruf kapital)</p>
          </div>

          {/* Nama */}
          <div className="mb-6">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Nama Mata Pelajaran <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Contoh: Matematika, Bahasa Indonesia"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Kategori */}
          <div className="mb-6">
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              Kategori <span className="text-red-500">*</span>
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="UMUM">Umum</option>
              <option value="PRODUKTIF">Produktif</option>
              <option value="MUATAN_LOKAL">Muatan Lokal</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Umum: Mata pelajaran wajib nasional | Produktif: Mata pelajaran kejuruan | Muatan Lokal: Mata pelajaran lokal
            </p>
          </div>

          
          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={() => navigate('/admin/subjects')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
