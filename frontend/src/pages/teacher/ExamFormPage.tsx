import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'

interface Assignment {
  id: string
  class: {
    id: string
    name: string
  }
  subject: {
    id: string
    name: string
  }
}

export default function ExamFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'QUIZ' as 'QUIZ' | 'SBTS' | 'SAS',
    class_id: '',
    subject_id: '',
    start_time: '',
    end_time: '',
    duration: 30
  })

  useEffect(() => {
    fetchAssignments()
    if (isEdit) {
      fetchExam()
    }
  }, [id])

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        '/api/teacher-assignments?limit=1000',
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setAssignments(response.data.data)
      }
    } catch (error) {
      console.error('Error fetching assignments:', error)
      toast.error('Gagal memuat data kelas dan mata pelajaran')
    }
  }

  const fetchExam = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/exams/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const exam = response.data.data
        setFormData({
          title: exam.title,
          description: exam.description || '',
          type: exam.type,
          class_id: exam.class.id,
          subject_id: exam.subject.id,
          start_time: new Date(exam.start_time).toISOString().slice(0, 16),
          end_time: new Date(exam.end_time).toISOString().slice(0, 16),
          duration: exam.duration
        })
      }
    } catch (error) {
      console.error('Error fetching exam:', error)
      toast.error('Gagal memuat data ujian')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.title || !formData.class_id || !formData.subject_id || 
        !formData.start_time || !formData.end_time) {
      toast.error('Semua field wajib diisi')
      return
    }

    if (new Date(formData.start_time) >= new Date(formData.end_time)) {
      toast.error('Waktu selesai harus lebih besar dari waktu mulai')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      const payload = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        class_id: formData.class_id,
        subject_id: formData.subject_id,
        duration: formData.duration,
        teacher_id: user.id,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString()
      }

      let response
      if (isEdit) {
        response = await axios.put(
          `/api/exams/${id}`,
          payload,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        )
      } else {
        response = await axios.post(
          '/api/exams',
          payload,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        )
      }

      if (response.data.success) {
        toast.success(isEdit ? 'Ujian berhasil diupdate' : 'Ujian berhasil dibuat')
        
        // Redirect to add questions page
        const examId = isEdit ? id : response.data.data.id
        navigate(`/teacher/exams/${examId}/questions`)
      }
    } catch (error: any) {
      console.error('Error saving exam:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan ujian')
    } finally {
      setLoading(false)
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'QUIZ':
        return 'Quiz (Formatif)'
      case 'SBTS':
        return 'SBTS (Sumatif Bersama Tengah Semester)'
      case 'SAS':
        return 'SAS (Sumatif Akhir Semester)'
      default:
        return type
    }
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Pembelajaran' },
      { label: 'Ujian', href: '/teacher/exams' },
      { label: isEdit ? 'Edit Ujian' : 'Buat Ujian Baru' }
    ]}>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-2xl font-bold mb-6">
            {isEdit ? 'Edit Ujian' : 'Buat Ujian Baru'}
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Jenis Ujian */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Jenis Ujian <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="QUIZ">{getTypeLabel('QUIZ')}</option>
                <option value="SBTS">{getTypeLabel('SBTS')}</option>
                <option value="SAS">{getTypeLabel('SAS')}</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                {formData.type === 'QUIZ' && 'Nilai akan masuk ke komponen Formatif (40%)'}
                {formData.type === 'SBTS' && 'Nilai akan masuk ke komponen SBTS (30%)'}
                {formData.type === 'SAS' && 'Nilai akan masuk ke komponen SAS (30%)'}
              </p>
            </div>

            {/* Kelas & Mata Pelajaran */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kelas & Mata Pelajaran <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.class_id && formData.subject_id ? 
                  assignments.find(a => a.class.id === formData.class_id && a.subject.id === formData.subject_id)?.id || '' 
                  : ''}
                onChange={(e) => {
                  const assignment = assignments.find(a => a.id === e.target.value)
                  if (assignment) {
                    setFormData({
                      ...formData,
                      class_id: assignment.class.id,
                      subject_id: assignment.subject.id
                    })
                  }
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Pilih Kelas & Mata Pelajaran</option>
                {assignments.map((assignment) => (
                  <option key={assignment.id} value={assignment.id}>
                    {assignment.class.name} - {assignment.subject.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Judul */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Judul Ujian <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Contoh: Quiz Matematika - Persamaan Kuadrat"
                required
              />
            </div>

            {/* Deskripsi */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deskripsi
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Deskripsi singkat tentang ujian ini..."
              />
            </div>

            {/* Waktu Mulai */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Waktu Mulai <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Waktu Selesai */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Waktu Selesai <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Durasi */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Durasi Pengerjaan (menit) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Durasi maksimal siswa mengerjakan ujian
              </p>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => navigate('/teacher/exams')}
                className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Menyimpan...' : isEdit ? 'Update & Lanjut ke Soal' : 'Simpan & Lanjut ke Soal'}
              </button>
            </div>
          </form>
        </div>

        {/* Info Box */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">ℹ️ Informasi</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Setelah menyimpan, Anda akan diarahkan ke halaman tambah soal</li>
            <li>• Ujian harus memiliki minimal 1 soal sebelum bisa dipublikasikan</li>
            <li>• Nilai ujian akan otomatis terintegrasi dengan sistem penilaian</li>
          </ul>
        </div>
      </div>
    </TeacherLayout>
  )
}
