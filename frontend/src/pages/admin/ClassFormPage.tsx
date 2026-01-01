import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import { ArrowLeft } from 'lucide-react'

interface FormData {
  academic_year_id: string
  level: 'X' | 'XI' | 'XII'
  major_id: string
  rombel: string
  homeroom_teacher_id: string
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

interface Teacher {
  id: string
  full_name: string
  nuptk: string | null
}

export default function ClassFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [majors, setMajors] = useState<Major[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [previewName, setPreviewName] = useState('X - 1')
  
  const [formData, setFormData] = useState<FormData>({
    academic_year_id: '',
    level: 'X',
    major_id: '',
    rombel: '1',
    homeroom_teacher_id: ''
  })

  useEffect(() => {
    fetchData()
    if (isEdit) {
      fetchClass()
    }
  }, [id])

  useEffect(() => {
    updatePreview()
  }, [formData.level, formData.major_id, formData.rombel, majors])

  const fetchData = async () => {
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
      const majorRes = await axios.get('/api/majors?limit=100&is_active=true', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (majorRes.data.success) {
        setMajors(majorRes.data.data)
      }

      // Fetch teachers
      const teacherRes = await axios.get('/api/users?role=TEACHER&limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (teacherRes.data.success) {
        setTeachers(teacherRes.data.data)
      }
    } catch (error) {
      console.error('Fetch data error:', error)
    }
  }

  const fetchClass = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/classes/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        // Parse rombel from class name. Accept formats like "X AK 1" or "X AK - 1"
        const rombelMatch = data.name.match(/(\d+)$/)
        const rombel = rombelMatch ? rombelMatch[1] : '1'

        setFormData({
          academic_year_id: data.academic_year_id,
          level: data.level,
          major_id: data.major_id,
          rombel: rombel,
          homeroom_teacher_id: data.homeroom_teacher_id || ''
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data kelas')
      navigate('/admin/classes')
    }
  }

  const updatePreview = () => {
    const level = formData.level || 'X'
    const rombel = formData.rombel || '1'
    
    // Find selected major code
    const selectedMajor = majors.find(m => m.id === formData.major_id)
    const majorCode = selectedMajor ? selectedMajor.code : ''
    
    if (majorCode) {
      setPreviewName(`${level} ${majorCode} ${rombel}`)
    } else {
      setPreviewName(`${level} - ${rombel}`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.academic_year_id || !formData.major_id) {
      toast.error('Tahun ajaran dan kompetensi keahlian harus dipilih')
      return
    }

    if (!formData.rombel || parseInt(formData.rombel) < 1) {
      toast.error('Rombel harus diisi dengan angka minimal 1')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      // Generate class name with major code
      const selectedMajor = majors.find(m => m.id === formData.major_id)
      const majorCode = selectedMajor?.code || ''
      const className = `${formData.level} ${majorCode} ${formData.rombel}`
      
      const submitData = {
        name: className,
        level: formData.level,
        major_id: formData.major_id,
        academic_year_id: formData.academic_year_id,
        homeroom_teacher_id: formData.homeroom_teacher_id || null
      }

      const url = isEdit 
        ? `/api/classes/${id}`
        : '/api/classes'
      
      const method = isEdit ? 'put' : 'post'

      const response = await axios[method](url, submitData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(isEdit ? 'Kelas berhasil diupdate' : 'Kelas berhasil ditambahkan')
        navigate('/admin/classes')
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'MASTER DATA' },
      { label: 'Kelas', href: '/admin/classes' },
      { label: isEdit ? 'Edit Kelas' : 'Tambah Kelas' }
    ]}>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex items-center space-x-4">
          <button
            onClick={() => navigate('/admin/classes')}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isEdit ? 'Edit Kelas' : 'Tambah Kelas'}
            </h1>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
          {/* Preview Nama Kelas */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-700 mb-1">Preview Nama Kelas:</p>
            <p className="text-2xl font-bold text-blue-900">{previewName}</p>
          </div>

          {/* Tahun Ajaran */}
          <div>
            <label htmlFor="academic_year_id" className="block text-sm font-medium text-gray-700 mb-2">
              Tahun Ajaran <span className="text-red-500">*</span>
            </label>
            <select
              id="academic_year_id"
              name="academic_year_id"
              value={formData.academic_year_id}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Pilih Tahun Ajaran</option>
              {academicYears.map((year) => (
                <option key={year.id} value={year.id}>{year.name}</option>
              ))}
            </select>
          </div>

          {/* Tingkat */}
          <div>
            <label htmlFor="level" className="block text-sm font-medium text-gray-700 mb-2">
              Tingkat <span className="text-red-500">*</span>
            </label>
            <select
              id="level"
              name="level"
              value={formData.level}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="X">X (Sepuluh)</option>
              <option value="XI">XI (Sebelas)</option>
              <option value="XII">XII (Dua Belas)</option>
            </select>
          </div>

          {/* Kompetensi Keahlian */}
          <div>
            <label htmlFor="major_id" className="block text-sm font-medium text-gray-700 mb-2">
              Kompetensi Keahlian <span className="text-red-500">*</span>
            </label>
            <select
              id="major_id"
              name="major_id"
              value={formData.major_id}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Pilih Kompetensi Keahlian</option>
              {majors.map((major) => (
                <option key={major.id} value={major.id}>{major.name}</option>
              ))}
            </select>
          </div>

          {/* Rombel */}
          <div>
            <label htmlFor="rombel" className="block text-sm font-medium text-gray-700 mb-2">
              Rombel <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="rombel"
              name="rombel"
              value={formData.rombel}
              onChange={handleChange}
              min="1"
              placeholder="1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Rombongan belajar (1, 2, 3, dst)</p>
          </div>

          {/* Wali Kelas */}
          <div>
            <label htmlFor="homeroom_teacher_id" className="block text-sm font-medium text-gray-700 mb-2">
              Wali Kelas
            </label>
            <select
              id="homeroom_teacher_id"
              name="homeroom_teacher_id"
              value={formData.homeroom_teacher_id}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Pilih Wali Kelas</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.full_name} {teacher.nuptk ? `(${teacher.nuptk})` : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Total {teachers.length} guru tersedia. Gunakan keyboard untuk scroll cepat.
            </p>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={() => navigate('/admin/classes')}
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
