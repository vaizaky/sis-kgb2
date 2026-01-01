import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'

interface BankQuestion {
  id: string
  subject: {
    name: string
  }
  exam_type: 'QUIZ' | 'SBTS' | 'SAS'
  class_level: 'X' | 'XI' | 'XII'
  section: 'OBJECTIVE' | 'ESSAY'
  question_text: string
  question_type: 'MULTIPLE_CHOICE' | 'MULTIPLE_CHOICE_COMPLEX' | 'TRUE_FALSE' | 'ESSAY'
  option_a: string | null
  option_b: string | null
  option_c: string | null
  option_d: string | null
  option_e: string | null
  correct_answer: any
  points: number
  usage_count: number
  last_used_at: string | null
  tags: string[]
  difficulty: string | null
  created_at: string
}

export default function QuestionBankPage() {
  const navigate = useNavigate()
  const [questions, setQuestions] = useState<BankQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({
    exam_type: '',
    class_level: '',
    question_type: '',
    section: '',
    search: ''
  })

  useEffect(() => {
    fetchQuestions()
  }, [filter])

  const fetchQuestions = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      
      const params = new URLSearchParams()
      params.append('created_by', user.id)
      if (filter.exam_type) params.append('exam_type', filter.exam_type)
      if (filter.class_level) params.append('class_level', filter.class_level)
      if (filter.question_type) params.append('question_type', filter.question_type)
      if (filter.section) params.append('section', filter.section)
      if (filter.search) params.append('search', filter.search)

      const response = await axios.get(
        `/api/question-bank?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      setQuestions(response.data.data || [])
    } catch (error) {
      console.error('Error fetching questions:', error)
      toast.error('Gagal memuat bank soal')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus soal ini dari bank?')) return

    try {
      const token = localStorage.getItem('accessToken')
      await axios.delete(`/api/question-bank/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Soal berhasil dihapus dari bank')
      fetchQuestions()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus soal')
    }
  }

  const getQuestionTypeLabel = (type: string) => {
    switch (type) {
      case 'MULTIPLE_CHOICE': return 'Pilihan Ganda'
      case 'MULTIPLE_CHOICE_COMPLEX': return 'PG Kompleks'
      case 'TRUE_FALSE': return 'Benar/Salah'
      case 'ESSAY': return 'Essay'
      default: return type
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'QUIZ': return 'bg-blue-100 text-blue-800'
      case 'SBTS': return 'bg-yellow-100 text-yellow-800'
      case 'SAS': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Bank Soal' }
      ]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Pembelajaran' },
      { label: 'Bank Soal' }
    ]}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Bank Soal</h1>
          <p className="text-gray-600 text-sm mt-1">
            {questions.length} soal tersimpan
          </p>
        </div>
        <button
          onClick={() => navigate('/teacher/exams')}
          className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200"
        >
          ← Kembali ke Ujian
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Jenis Ujian</label>
            <select
              value={filter.exam_type}
              onChange={(e) => setFilter({ ...filter, exam_type: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Semua</option>
              <option value="QUIZ">Quiz</option>
              <option value="SBTS">SBTS</option>
              <option value="SAS">SAS</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Tingkat</label>
            <select
              value={filter.class_level}
              onChange={(e) => setFilter({ ...filter, class_level: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Semua</option>
              <option value="X">X</option>
              <option value="XI">XI</option>
              <option value="XII">XII</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Section</label>
            <select
              value={filter.section}
              onChange={(e) => setFilter({ ...filter, section: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Semua</option>
              <option value="OBJECTIVE">Objektif</option>
              <option value="ESSAY">Essay</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Tipe Soal</label>
            <select
              value={filter.question_type}
              onChange={(e) => setFilter({ ...filter, question_type: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Semua</option>
              <option value="MULTIPLE_CHOICE">Pilihan Ganda</option>
              <option value="MULTIPLE_CHOICE_COMPLEX">PG Kompleks</option>
              <option value="TRUE_FALSE">Benar/Salah</option>
              <option value="ESSAY">Essay</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Cari</label>
            <input
              type="text"
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
              placeholder="Cari soal..."
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Questions List */}
      {questions.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-500">Belum ada soal di bank. Soal akan otomatis tersimpan saat Anda membuat soal baru.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((question, index) => (
            <div key={question.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">#{index + 1}</span>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(question.exam_type)}`}>
                    {question.exam_type}
                  </span>
                  <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                    Kelas {question.class_level}
                  </span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                    {getQuestionTypeLabel(question.question_type)}
                  </span>
                  <span className="text-sm text-gray-600">{question.points} poin</span>
                </div>
                <button
                  onClick={() => handleDelete(question.id)}
                  className="text-red-600 hover:text-red-800"
                  title="Hapus"
                >
                  🗑️
                </button>
              </div>

              <div className="mb-4">
                <p className="text-gray-900 font-medium mb-2">{question.question_text}</p>
                
                {/* Options for Multiple Choice */}
                {question.question_type !== 'TRUE_FALSE' && question.question_type !== 'ESSAY' && (
                  <div className="grid grid-cols-1 gap-2 text-sm mt-3">
                    <div className={`p-2 rounded ${Array.isArray(question.correct_answer) ? (question.correct_answer.includes('A') ? 'bg-green-50 border border-green-300' : 'bg-gray-50') : (question.correct_answer === 'A' ? 'bg-green-50 border border-green-300' : 'bg-gray-50')}`}>
                      A. {question.option_a}
                    </div>
                    <div className={`p-2 rounded ${Array.isArray(question.correct_answer) ? (question.correct_answer.includes('B') ? 'bg-green-50 border border-green-300' : 'bg-gray-50') : (question.correct_answer === 'B' ? 'bg-green-50 border border-green-300' : 'bg-gray-50')}`}>
                      B. {question.option_b}
                    </div>
                    <div className={`p-2 rounded ${Array.isArray(question.correct_answer) ? (question.correct_answer.includes('C') ? 'bg-green-50 border border-green-300' : 'bg-gray-50') : (question.correct_answer === 'C' ? 'bg-green-50 border border-green-300' : 'bg-gray-50')}`}>
                      C. {question.option_c}
                    </div>
                    <div className={`p-2 rounded ${Array.isArray(question.correct_answer) ? (question.correct_answer.includes('D') ? 'bg-green-50 border border-green-300' : 'bg-gray-50') : (question.correct_answer === 'D' ? 'bg-green-50 border border-green-300' : 'bg-gray-50')}`}>
                      D. {question.option_d}
                    </div>
                    <div className={`p-2 rounded ${Array.isArray(question.correct_answer) ? (question.correct_answer.includes('E') ? 'bg-green-50 border border-green-300' : 'bg-gray-50') : (question.correct_answer === 'E' ? 'bg-green-50 border border-green-300' : 'bg-gray-50')}`}>
                      E. {question.option_e}
                    </div>
                  </div>
                )}

                {/* True/False */}
                {question.question_type === 'TRUE_FALSE' && (
                  <div className="text-sm mt-2">
                    <span className="font-medium">Jawaban: </span>
                    <span className={`px-2 py-1 rounded ${question.correct_answer === 'TRUE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {question.correct_answer === 'TRUE' ? 'Benar' : 'Salah'}
                    </span>
                  </div>
                )}
              </div>

              {/* Metadata */}
              <div className="flex items-center gap-4 text-xs text-gray-500 border-t pt-3">
                <span>📚 {question.subject.name}</span>
                <span>📊 Digunakan {question.usage_count}x</span>
                {question.last_used_at && (
                  <span>🕒 Terakhir: {new Date(question.last_used_at).toLocaleDateString('id-ID')}</span>
                )}
                {question.tags && question.tags.length > 0 && (
                  <div className="flex gap-1">
                    {question.tags.map((tag, i) => (
                      <span key={i} className="px-2 py-0.5 bg-gray-100 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </TeacherLayout>
  )
}
