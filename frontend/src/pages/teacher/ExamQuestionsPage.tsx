import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'

interface Question {
  id: string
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
  order_number: number
}

interface Exam {
  id: string
  title: string
  type: string
  subject: {
    name: string
  }
  class: {
    name: string
  }
}

export default function ExamQuestionsPage() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [exam, setExam] = useState<Exam | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)

  const [formData, setFormData] = useState({
    section: 'OBJECTIVE' as 'OBJECTIVE' | 'ESSAY',
    question_type: 'MULTIPLE_CHOICE' as 'MULTIPLE_CHOICE' | 'MULTIPLE_CHOICE_COMPLEX' | 'TRUE_FALSE' | 'ESSAY',
    question_text: '',
    question_image_url: '',
    question_video_url: '',
    question_video_type: '' as 'upload' | 'youtube' | '',
    question_media_position: 'top' as 'top' | 'bottom' | 'left' | 'right',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    option_e: '',
    option_a_image_url: '',
    option_b_image_url: '',
    option_c_image_url: '',
    option_d_image_url: '',
    option_e_image_url: '',
    correct_answer: '',
    correct_answers: [] as string[],
    points: 1,
    save_to_bank: true
  })

  const [uploading, setUploading] = useState(false)
  const [showMediaModal, setShowMediaModal] = useState(false)
  const [mediaTarget, setMediaTarget] = useState<'question' | 'option_a' | 'option_b' | 'option_c' | 'option_d' | 'option_e'>('question')

  // Upload image handler
  const handleImageUpload = async (file: File, target: string) => {
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 2MB')
      return
    }

    setUploading(true)
    try {
      const token = localStorage.getItem('accessToken')
      const formDataUpload = new FormData()
      formDataUpload.append('image', file)

      const response = await axios.post(
        '/api/upload/question-image',
        formDataUpload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      )

      if (response.data.success) {
        const imageUrl = response.data.data.url
        if (target === 'question') {
          setFormData(prev => ({ ...prev, question_image_url: imageUrl }))
        } else {
          setFormData(prev => ({ ...prev, [`${target}_image_url`]: imageUrl }))
        }
        toast.success('Gambar berhasil diupload')
      }
    } catch (error: any) {
      console.error('Upload error:', error)
      toast.error(error.response?.data?.message || 'Gagal upload gambar')
    } finally {
      setUploading(false)
    }
  }

  // Upload video handler
  const handleVideoUpload = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) {
      toast.error('Ukuran video maksimal 15MB')
      return
    }

    setUploading(true)
    try {
      const token = localStorage.getItem('accessToken')
      const formDataUpload = new FormData()
      formDataUpload.append('video', file)

      const response = await axios.post(
        '/api/upload/question-video',
        formDataUpload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      )

      if (response.data.success) {
        setFormData(prev => ({
          ...prev,
          question_video_url: response.data.data.url,
          question_video_type: 'upload'
        }))
        toast.success('Video berhasil diupload')
        setShowMediaModal(false)
      }
    } catch (error: any) {
      console.error('Upload error:', error)
      toast.error(error.response?.data?.message || 'Gagal upload video')
    } finally {
      setUploading(false)
    }
  }

  // YouTube URL handler
  const handleYouTubeUrl = (url: string) => {
    // Extract YouTube video ID
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    
    if (match && match[2].length === 11) {
      const embedUrl = `https://www.youtube.com/embed/${match[2]}`
      setFormData(prev => ({
        ...prev,
        question_video_url: embedUrl,
        question_video_type: 'youtube'
      }))
      toast.success('Link YouTube berhasil ditambahkan')
      setShowMediaModal(false)
    } else {
      toast.error('Link YouTube tidak valid')
    }
  }

  // Remove media
  const handleRemoveMedia = (type: 'image' | 'video', target?: string) => {
    if (type === 'image') {
      if (target === 'question') {
        setFormData(prev => ({ ...prev, question_image_url: '' }))
      } else if (target) {
        setFormData(prev => ({ ...prev, [`${target}_image_url`]: '' }))
      }
    } else {
      setFormData(prev => ({
        ...prev,
        question_video_url: '',
        question_video_type: ''
      }))
    }
    toast.success('Media berhasil dihapus')
  }

  useEffect(() => {
    if (id) {
      fetchExamAndQuestions()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const fetchExamAndQuestions = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(`/api/exams/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setExam(response.data.data)
        setQuestions(response.data.data.questions || [])
      }
    } catch (error) {
      console.error('Error fetching exam:', error)
      toast.error('Gagal memuat data ujian')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenForm = (question?: Question) => {
    if (question) {
      setEditingQuestion(question)
      setFormData({
        section: question.section,
        question_type: question.question_type,
        question_text: question.question_text,
        question_image_url: '',
        question_video_url: '',
        question_video_type: '',
        question_media_position: 'top',
        option_a: question.option_a || '',
        option_b: question.option_b || '',
        option_c: question.option_c || '',
        option_d: question.option_d || '',
        option_e: question.option_e || '',
        option_a_image_url: '',
        option_b_image_url: '',
        option_c_image_url: '',
        option_d_image_url: '',
        option_e_image_url: '',
        correct_answer: Array.isArray(question.correct_answer) ? '' : (question.correct_answer || ''),
        correct_answers: Array.isArray(question.correct_answer) ? question.correct_answer : [],
        points: question.points,
        save_to_bank: true
      })
    } else {
      setEditingQuestion(null)
      setFormData({
        section: 'OBJECTIVE',
        question_type: 'MULTIPLE_CHOICE',
        question_text: '',
        question_image_url: '',
        question_video_url: '',
        question_video_type: '',
        question_media_position: 'top',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        option_e: '',
        option_a_image_url: '',
        option_b_image_url: '',
        option_c_image_url: '',
        option_d_image_url: '',
        option_e_image_url: '',
        correct_answer: '',
        correct_answers: [],
        points: 1,
        save_to_bank: true
      })
    }
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditingQuestion(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.question_text.trim()) {
      toast.error('Pertanyaan harus diisi')
      return
    }

    // Validate section and question type match
    if (formData.section === 'ESSAY' && formData.question_type !== 'ESSAY') {
      toast.error('Section Essay hanya boleh berisi soal Essay')
      return
    }

    if (formData.section === 'OBJECTIVE' && formData.question_type === 'ESSAY') {
      toast.error('Section Objektif tidak boleh berisi soal Essay')
      return
    }

    // Validate options for non-essay questions
    if (formData.question_type !== 'ESSAY' && formData.question_type !== 'TRUE_FALSE') {
      if (!formData.option_a || !formData.option_b || !formData.option_c || !formData.option_d || !formData.option_e) {
        toast.error('Semua opsi (A-E) harus diisi untuk soal pilihan ganda')
        return
      }
    }

    // Validate correct answer
    if (formData.question_type === 'MULTIPLE_CHOICE') {
      if (!formData.correct_answer) {
        toast.error('Jawaban benar harus dipilih')
        return
      }
    } else if (formData.question_type === 'MULTIPLE_CHOICE_COMPLEX') {
      if (formData.correct_answers.length === 0) {
        toast.error('Minimal 1 jawaban benar harus dipilih')
        return
      }
    } else if (formData.question_type === 'TRUE_FALSE') {
      if (!formData.correct_answer) {
        toast.error('Jawaban benar harus dipilih')
        return
      }
    }

    setSaving(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      // Prepare correct_answer based on question type
      let correctAnswer: any = null
      if (formData.question_type === 'MULTIPLE_CHOICE' || formData.question_type === 'TRUE_FALSE') {
        correctAnswer = formData.correct_answer
      } else if (formData.question_type === 'MULTIPLE_CHOICE_COMPLEX') {
        correctAnswer = formData.correct_answers
      }

      const payload = {
        section: formData.section,
        question_type: formData.question_type,
        question_text: formData.question_text,
        option_a: formData.question_type !== 'ESSAY' && formData.question_type !== 'TRUE_FALSE' ? formData.option_a : null,
        option_b: formData.question_type !== 'ESSAY' && formData.question_type !== 'TRUE_FALSE' ? formData.option_b : null,
        option_c: formData.question_type !== 'ESSAY' && formData.question_type !== 'TRUE_FALSE' ? formData.option_c : null,
        option_d: formData.question_type !== 'ESSAY' && formData.question_type !== 'TRUE_FALSE' ? formData.option_d : null,
        option_e: formData.question_type !== 'ESSAY' && formData.question_type !== 'TRUE_FALSE' ? formData.option_e : null,
        correct_answer: correctAnswer,
        points: formData.points
      }

      let response
      if (editingQuestion) {
        response = await axios.put(
          `/api/exams/${id}/questions/${editingQuestion.id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        )
      } else {
        response = await axios.post(
          `/api/exams/${id}/questions`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        )
      }

      if (response.data.success) {
        toast.success(editingQuestion ? 'Soal berhasil diupdate' : 'Soal berhasil ditambahkan')
        handleCloseForm()
        fetchExamAndQuestions()
      }
    } catch (error: any) {
      console.error('Error saving question:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan soal')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (questionId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus soal ini?')) return

    try {
      const token = localStorage.getItem('accessToken')
      await axios.delete(`/api/exams/${id}/questions/${questionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Soal berhasil dihapus')
      fetchExamAndQuestions()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus soal')
    }
  }

  const handleCheckboxChange = (option: string) => {
    setFormData(prev => {
      const newAnswers = prev.correct_answers.includes(option)
        ? prev.correct_answers.filter(a => a !== option)
        : [...prev.correct_answers, option]
      return { ...prev, correct_answers: newAnswers }
    })
  }

  const getQuestionTypeLabel = (type: string) => {
    switch (type) {
      case 'MULTIPLE_CHOICE': return 'Pilihan Ganda'
      case 'MULTIPLE_CHOICE_COMPLEX': return 'Pilihan Ganda Kompleks'
      case 'TRUE_FALSE': return 'Benar/Salah'
      case 'ESSAY': return 'Essay'
      default: return type
    }
  }

  const objectiveQuestions = questions.filter(q => q.section === 'OBJECTIVE')
  const essayQuestions = questions.filter(q => q.section === 'ESSAY')

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Ujian', href: '/teacher/exams' },
        { label: 'Kelola Soal' }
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
      { label: 'Ujian', href: '/teacher/exams' },
      { label: exam?.title || 'Kelola Soal' }
    ]}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold mb-2">{exam?.title}</h1>
              <div className="flex gap-4 text-sm text-gray-600">
                <span>📚 {exam?.subject.name}</span>
                <span>👥 {exam?.class.name}</span>
                <span>📝 {questions.length} Soal</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleOpenForm()}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                + Tambah Soal
              </button>
              <button
                onClick={() => navigate('/teacher/exams')}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>

        {/* Objective Questions */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">📊 Soal Objektif ({objectiveQuestions.length})</h2>
          {objectiveQuestions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Belum ada soal objektif</p>
          ) : (
            <div className="space-y-4">
              {objectiveQuestions.map((question, index) => (
                <div key={question.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold">#{index + 1}</span>
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                          {getQuestionTypeLabel(question.question_type)}
                        </span>
                        <span className="text-sm text-gray-600">{question.points} poin</span>
                      </div>
                      <p className="text-gray-900 mb-3">{question.question_text}</p>
                      
                      {question.question_type !== 'TRUE_FALSE' && question.question_type !== 'ESSAY' && (
                        <div className="grid grid-cols-1 gap-2 text-sm">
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

                      {question.question_type === 'TRUE_FALSE' && (
                        <div className="text-sm">
                          <span className="font-medium">Jawaban: </span>
                          <span className={`px-2 py-1 rounded ${question.correct_answer === 'TRUE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {question.correct_answer === 'TRUE' ? 'Benar' : 'Salah'}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleOpenForm(question)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(question.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Hapus"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Essay Questions */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">✍️ Soal Essay ({essayQuestions.length})</h2>
          {essayQuestions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Belum ada soal essay</p>
          ) : (
            <div className="space-y-4">
              {essayQuestions.map((question, index) => (
                <div key={question.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold">#{objectiveQuestions.length + index + 1}</span>
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                          Essay
                        </span>
                        <span className="text-sm text-gray-600">{question.points} poin</span>
                      </div>
                      <p className="text-gray-900">{question.question_text}</p>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleOpenForm(question)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(question.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Hapus"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b sticky top-0 bg-white">
                <h2 className="text-xl font-bold">
                  {editingQuestion ? 'Edit Soal' : 'Tambah Soal Baru'}
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Section & Type */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Section <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.section}
                      onChange={(e) => {
                        const newSection = e.target.value as 'OBJECTIVE' | 'ESSAY'
                        setFormData({
                          ...formData,
                          section: newSection,
                          question_type: newSection === 'ESSAY' ? 'ESSAY' : 'MULTIPLE_CHOICE'
                        })
                      }}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                    >
                      <option value="OBJECTIVE">Objektif</option>
                      <option value="ESSAY">Essay</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Tipe Soal <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.question_type}
                      onChange={(e) => setFormData({ ...formData, question_type: e.target.value as any })}
                      className="w-full px-4 py-2 border rounded-lg"
                      required
                      disabled={formData.section === 'ESSAY'}
                    >
                      {formData.section === 'OBJECTIVE' ? (
                        <>
                          <option value="MULTIPLE_CHOICE">Pilihan Ganda</option>
                          <option value="MULTIPLE_CHOICE_COMPLEX">Pilihan Ganda Kompleks</option>
                          <option value="TRUE_FALSE">Benar/Salah</option>
                        </>
                      ) : (
                        <option value="ESSAY">Essay</option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Question Text */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Pertanyaan <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.question_text}
                    onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border rounded-lg"
                    placeholder="Tulis pertanyaan di sini..."
                    required
                  />
                  
                  {/* Media Upload Buttons & Position */}
                  <div className="mt-2 flex gap-2 items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setMediaTarget('question')
                        setShowMediaModal(true)
                      }}
                      className="text-sm px-3 py-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                    >
                      📷 Tambah Gambar/Video
                    </button>
                    
                    {/* Position Selector - Show only if media exists */}
                    {(formData.question_image_url || formData.question_video_url) && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">Posisi:</span>
                        <select
                          value={formData.question_media_position}
                          onChange={(e) => setFormData({ ...formData, question_media_position: e.target.value as any })}
                          className="text-xs px-2 py-1 border rounded"
                        >
                          <option value="top">⬆️ Atas</option>
                          <option value="bottom">⬇️ Bawah</option>
                          <option value="left">⬅️ Kiri</option>
                          <option value="right">➡️ Kanan</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Preview Question Image */}
                  {formData.question_image_url && (
                    <div className="mt-3 relative inline-block">
                      <img
                        src={formData.question_image_url}
                        alt="Question"
                        className="max-w-xs rounded border"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMedia('image', 'question')}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                  )}

                  {/* Preview Question Video */}
                  {formData.question_video_url && (
                    <div className="mt-3 relative">
                      {formData.question_video_type === 'youtube' ? (
                        <div className="relative">
                          <iframe
                            src={formData.question_video_url}
                            className="w-full h-64 rounded border"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveMedia('video')}
                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <div className="relative">
                          <video
                            src={formData.question_video_url}
                            controls
                            className="w-full max-h-64 rounded border"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveMedia('video')}
                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Options for Multiple Choice */}
                {(formData.question_type === 'MULTIPLE_CHOICE' || formData.question_type === 'MULTIPLE_CHOICE_COMPLEX') && (
                  <div className="space-y-3">
                    <label className="block text-sm font-medium">
                      Pilihan Jawaban <span className="text-red-500">*</span>
                    </label>
                    {['A', 'B', 'C', 'D', 'E'].map((option) => {
                      const optionKey = `option_${option.toLowerCase()}` as keyof typeof formData
                      const imageKey = `option_${option.toLowerCase()}_image_url` as keyof typeof formData
                      
                      return (
                        <div key={option} className="space-y-2">
                          <div className="flex items-center gap-2">
                            {formData.question_type === 'MULTIPLE_CHOICE' ? (
                              <input
                                type="radio"
                                name="correct_answer"
                                value={option}
                                checked={formData.correct_answer === option}
                                onChange={(e) => setFormData({ ...formData, correct_answer: e.target.value })}
                                className="w-4 h-4"
                              />
                            ) : (
                              <input
                                type="checkbox"
                                checked={formData.correct_answers.includes(option)}
                                onChange={() => handleCheckboxChange(option)}
                                className="w-4 h-4"
                              />
                            )}
                            <span className="font-medium w-8">{option}.</span>
                            <input
                              type="text"
                              value={formData[optionKey] as string}
                              onChange={(e) => setFormData({ ...formData, [optionKey]: e.target.value })}
                              className="flex-1 px-4 py-2 border rounded-lg"
                              placeholder={`Opsi ${option}`}
                              required
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setMediaTarget(optionKey as any)
                                setShowMediaModal(true)
                              }}
                              className="text-xs px-2 py-1.5 bg-gray-100 text-gray-600 rounded hover:bg-gray-200"
                              title="Tambah gambar"
                            >
                              🖼️
                            </button>
                          </div>
                          
                          {/* Preview Option Image */}
                          {formData[imageKey] && (
                            <div className="ml-12 relative inline-block">
                              <img
                                src={String(formData[imageKey])}
                                alt={`Option ${option}`}
                                className="max-w-[200px] rounded border"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveMedia('image', optionKey as string)}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-red-600 text-xs"
                              >
                                ×
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                    <p className="text-xs text-gray-500">
                      {formData.question_type === 'MULTIPLE_CHOICE' 
                        ? '* Pilih 1 jawaban yang benar' 
                        : '* Centang semua jawaban yang benar (bisa lebih dari 1)'}
                    </p>
                  </div>
                )}

                {/* True/False */}
                {formData.question_type === 'TRUE_FALSE' && (
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Jawaban Benar <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct_answer"
                          value="TRUE"
                          checked={formData.correct_answer === 'TRUE'}
                          onChange={(e) => setFormData({ ...formData, correct_answer: e.target.value })}
                          className="w-4 h-4"
                        />
                        <span>Benar</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct_answer"
                          value="FALSE"
                          checked={formData.correct_answer === 'FALSE'}
                          onChange={(e) => setFormData({ ...formData, correct_answer: e.target.value })}
                          className="w-4 h-4"
                        />
                        <span>Salah</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Points */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Bobot Nilai <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.points}
                    onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) })}
                    min="1"
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>

                {/* Save to Bank Soal */}
                {!editingQuestion && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.save_to_bank}
                        onChange={(e) => setFormData({ ...formData, save_to_bank: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <span className="text-sm font-medium">
                        💾 Simpan soal ini ke Bank Soal
                      </span>
                    </label>
                    <p className="text-xs text-gray-600 mt-1 ml-6">
                      Soal akan tersimpan di bank soal dan dapat digunakan kembali untuk ujian lain
                    </p>
                  </div>
                )}

                {/* Buttons */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <button
                    type="button"
                    onClick={handleCloseForm}
                    className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Menyimpan...' : editingQuestion ? 'Update Soal' : 'Simpan Soal'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Media Upload Modal */}
        {showMediaModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="p-6 border-b">
                <h3 className="text-lg font-bold">Tambah Media</h3>
              </div>
              
              <div className="p-6 space-y-4">
                {/* Upload Image */}
                <div>
                  <label className="block text-sm font-medium mb-2">📷 Upload Gambar (Max 2MB)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        handleImageUpload(file, mediaTarget)
                        setShowMediaModal(false)
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                    disabled={uploading}
                  />
                </div>

                {/* Upload Video (only for question) */}
                {mediaTarget === 'question' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">🎥 Upload Video (Max 15MB)</label>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) handleVideoUpload(file)
                        }}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                        disabled={uploading}
                      />
                    </div>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white text-gray-500">atau</span>
                      </div>
                    </div>

                    {/* YouTube URL */}
                    <div>
                      <label className="block text-sm font-medium mb-2">🔗 Link YouTube</label>
                      <input
                        type="text"
                        placeholder="https://www.youtube.com/watch?v=..."
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            const input = e.target as HTMLInputElement
                            if (input.value) {
                              handleYouTubeUrl(input.value)
                              input.value = ''
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                        disabled={uploading}
                      />
                      <p className="text-xs text-gray-500 mt-1">Tekan Enter untuk menambahkan</p>
                    </div>
                  </>
                )}

                {uploading && (
                  <div className="text-center py-4">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p className="text-sm text-gray-600 mt-2">Uploading...</p>
                  </div>
                )}
              </div>

              <div className="p-6 border-t flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowMediaModal(false)}
                  className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                  disabled={uploading}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  )
}
