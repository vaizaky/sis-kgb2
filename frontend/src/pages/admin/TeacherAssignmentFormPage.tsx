import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'

interface FormData {
  academic_year_id: string
  teacher_id: string
  subject_id: string
  class_id: string
  kkm: number
}

interface AcademicYear {
  id: string
  name: string
}

interface Teacher {
  id: string
  full_name: string
}

interface Subject {
  id: string
  name: string
}

interface Class {
  id: string
  name: string
  major: {
    name: string
  }
}

export default function TeacherAssignmentFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  
  const [formData, setFormData] = useState<FormData>({
    academic_year_id: '',
    teacher_id: '',
    subject_id: '',
    class_id: '',
    kkm: 75
  })

  useEffect(() => {
    fetchData()
    if (isEdit) {
      fetchAssignment()
    }
  }, [id])

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      const [yearRes, teacherRes, subjectRes, classRes] = await Promise.all([
        axios.get('/api/academic/years?limit=100', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/users?role=TEACHER&limit=100', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/subjects?limit=100', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/classes?limit=100', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (yearRes.data.success) setAcademicYears(yearRes.data.data)
      if (teacherRes.data.success) setTeachers(teacherRes.data.data)
      if (subjectRes.data.success) setSubjects(subjectRes.data.data)
      if (classRes.data.success) setClasses(classRes.data.data)
    } catch (error) {
      console.error('Fetch data error:', error)
    }
  }

  const fetchAssignment = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/teacher-assignments/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        setFormData({
          academic_year_id: data.academic_year.id,
          teacher_id: data.teacher.id,
          subject_id: data.subject.id,
          class_id: data.class.id,
          kkm: data.kkm || 75
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data assignment')
      navigate('/admin/teacher-assignments')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.academic_year_id || !formData.teacher_id || !formData.subject_id || !formData.class_id) {
      toast.error('Semua field harus diisi')
      return
    }

    if (formData.kkm < 0 || formData.kkm > 100) {
      toast.error('KKM harus antara 0-100')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      const url = isEdit 
        ? `/api/teacher-assignments/${id}`
        : '/api/teacher-assignments'
      
      const method = isEdit ? 'put' : 'post'

      const response = await axios[method](url, formData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(isEdit ? 'Assignment berhasil diupdate' : 'Assignment berhasil ditambahkan')
        navigate('/admin/teacher-assignments')
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'kkm' ? parseInt(value) || 0 : value
    }))
  }

  return (
    <>
      {/* Overlay Background */}
      <div className="fixed inset-0 bg-black bg-opacity-30 z-50 flex items-center justify-center p-4">
        {/* Modal Container */}
        <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-xl font-bold text-gray-900">Tambah Assignment Guru</h2>
            <button
              onClick={() => navigate('/admin/teacher-assignments')}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="p-6 space-y-6 max-h-[calc(90vh-180px)] overflow-y-auto">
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

          {/* Guru */}
          <div>
            <label htmlFor="teacher_id" className="block text-sm font-medium text-gray-700 mb-2">
              Guru <span className="text-red-500">*</span>
            </label>
            <select
              id="teacher_id"
              name="teacher_id"
              value={formData.teacher_id}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Pilih Guru</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>
              ))}
            </select>
          </div>

          {/* Mata Pelajaran */}
          <div>
            <label htmlFor="subject_id" className="block text-sm font-medium text-gray-700 mb-2">
              Mata Pelajaran <span className="text-red-500">*</span>
            </label>
            <select
              id="subject_id"
              name="subject_id"
              value={formData.subject_id}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Pilih Mata Pelajaran</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
          </div>

          {/* Kelas */}
          <div>
            <label htmlFor="class_id" className="block text-sm font-medium text-gray-700 mb-2">
              Kelas <span className="text-red-500">*</span>
            </label>
            <select
              id="class_id"
              name="class_id"
              value={formData.class_id}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Pilih Kelas</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - {cls.major.name}
                </option>
              ))}
            </select>
          </div>

          {/* KKM */}
          <div>
            <label htmlFor="kkm" className="block text-sm font-medium text-gray-700 mb-2">
              KKM (Kriteria Ketuntasan Minimal) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="kkm"
              name="kkm"
              min="0"
              max="100"
              value={formData.kkm}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Nilai minimal untuk dinyatakan lulus (0-100). Default: 75
            </p>
          </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t bg-gray-50">
              <button
                type="button"
                onClick={() => navigate('/admin/teacher-assignments')}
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
      </div>
    </>
  )
}
