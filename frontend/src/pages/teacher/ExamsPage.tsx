import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'

interface Exam {
  id: string
  title: string
  type: 'QUIZ' | 'SBTS' | 'SAS'
  subject: {
    name: string
  }
  class: {
    id: string
    name: string
  }
  start_time: string
  end_time: string
  is_published: boolean
  question_count: number
  participant_count: number
  parent_exam: {
    id: string
    title: string
  } | null
  child_exams: Array<{
    id: string
    class: {
      id: string
      name: string
    }
  }>
}

interface AvailableClass {
  id: string
  name: string
  level: string
  major: {
    code: string
    name: string
  }
  student_count: number
}

export default function ExamsPage() {
  const navigate = useNavigate()
  const [exams, setExams] = useState<Exam[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({
    type: '',
    is_published: ''
  })
  
  // Copy exam states
  const [showCopyModal, setShowCopyModal] = useState(false)
  const [copyingExam, setCopyingExam] = useState<Exam | null>(null)
  const [availableClasses, setAvailableClasses] = useState<AvailableClass[]>([])
  const [selectedClasses, setSelectedClasses] = useState<string[]>([])
  const [copyQuestions, setCopyQuestions] = useState(true)
  const [copying, setCopying] = useState(false)

  useEffect(() => {
    fetchExams()
  }, [filter])

  const fetchExams = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      
      const params = new URLSearchParams()
      params.append('teacher_id', user.id)
      if (filter.type) params.append('type', filter.type)
      if (filter.is_published) params.append('is_published', filter.is_published)

      const response = await axios.get(
        `/api/exams?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      setExams(response.data.data)
    } catch (error) {
      console.error('Error fetching exams:', error)
      toast.error('Gagal memuat data ujian')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenCopyModal = async (exam: Exam) => {
    setCopyingExam(exam)
    setSelectedClasses([])
    setCopyQuestions(true)
    setShowCopyModal(true)

    // Fetch available classes
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/exams/${exam.id}/available-classes`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setAvailableClasses(response.data.data.available_classes)
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal memuat daftar kelas')
    }
  }

  const handleCopyExam = async () => {
    if (selectedClasses.length === 0) {
      toast.error('Pilih minimal 1 kelas tujuan')
      return
    }

    if (!copyingExam) return

    setCopying(true)

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.post(
        `/api/exams/${copyingExam.id}/copy`,
        {
          target_class_ids: selectedClasses,
          copy_questions: copyQuestions
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const result = response.data.data
        toast.success(`Ujian berhasil dicopy ke ${result.success} kelas`)
        
        if (result.failed > 0) {
          console.log('Copy errors:', result.errors)
        }

        setShowCopyModal(false)
        fetchExams()
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal copy ujian')
    } finally {
      setCopying(false)
    }
  }

  const handleToggleClass = (classId: string) => {
    setSelectedClasses(prev =>
      prev.includes(classId)
        ? prev.filter(id => id !== classId)
        : [...prev, classId]
    )
  }

  const handleSelectAll = () => {
    if (selectedClasses.length === availableClasses.length) {
      setSelectedClasses([])
    } else {
      setSelectedClasses(availableClasses.map(c => c.id))
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus ujian ini?')) return

    try {
      const token = localStorage.getItem('accessToken')
      await axios.delete(`/api/exams/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Ujian berhasil dihapus')
      fetchExams()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus ujian')
    }
  }

  const handleTogglePublish = async (id: string) => {
    try {
      const token = localStorage.getItem('accessToken')
      await axios.patch(
        `/api/exams/${id}/publish`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
      toast.success('Status publikasi berhasil diubah')
      fetchExams()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal mengubah status publikasi')
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'QUIZ':
        return 'bg-blue-100 text-blue-800'
      case 'SBTS':
        return 'bg-yellow-100 text-yellow-800'
      case 'SAS':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Group exams by parent (untuk tampilan linked exams)
  const groupedExams = exams.reduce((acc, exam) => {
    // Skip child exams, akan ditampilkan di parent
    if (exam.parent_exam) return acc

    // Jika exam ini adalah parent, gabungkan dengan child_exams
    if (exam.child_exams && exam.child_exams.length > 0) {
      // Sort classes by name untuk urutan yang benar
      const allClasses = [exam.class, ...exam.child_exams.map(c => c.class)].sort((a, b) => 
        a.name.localeCompare(b.name, 'id', { numeric: true })
      )
      acc.push({
        ...exam,
        allClasses,
        isGrouped: true
      })
    } else {
      acc.push({
        ...exam,
        allClasses: [exam.class],
        isGrouped: false
      })
    }

    return acc
  }, [] as Array<Exam & { allClasses: Array<{ id: string; name: string }>; isGrouped: boolean }>)

  // Format class names untuk tampilan
  const formatClassNames = (classes: Array<{ id: string; name: string }>) => {
    if (classes.length === 1) {
      return classes[0].name
    }

    // Extract base name dan numbers
    // Contoh: ["XII TKJ 1", "XII TKJ 2", "XII TKJ 3"] -> "XII TKJ 1-3"
    const firstClass = classes[0].name
    const lastClass = classes[classes.length - 1].name

    // Coba extract pattern "XII TKJ 1"
    const match = firstClass.match(/^(.+)\s+(\d+)$/)
    if (match) {
      const baseName = match[1] // "XII TKJ"
      const firstNum = match[2] // "1"
      
      const lastMatch = lastClass.match(/^(.+)\s+(\d+)$/)
      if (lastMatch && lastMatch[1] === baseName) {
        const lastNum = lastMatch[2]
        return `${baseName} ${firstNum}-${lastNum}`
      }
    }

    // Fallback: tampilkan semua
    return classes.map(c => c.name).join(', ')
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Ujian' }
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
      { label: 'Ujian' }
    ]}>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Manajemen Ujian</h1>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/teacher/question-bank')}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            💾 Lihat Bank Soal
          </button>
          <button
            onClick={() => navigate('/teacher/exams/create')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + Buat Ujian Baru
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Jenis Ujian</label>
            <select
              value={filter.type}
              onChange={(e) => setFilter({ ...filter, type: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Semua</option>
              <option value="QUIZ">Quiz</option>
              <option value="SBTS">SBTS</option>
              <option value="SAS">SAS</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select
              value={filter.is_published}
              onChange={(e) => setFilter({ ...filter, is_published: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Semua</option>
              <option value="true">Published</option>
              <option value="false">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Exams List */}
      {exams.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-500">Belum ada ujian. Klik "Buat Ujian Baru" untuk memulai.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Judul
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Jenis
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Mata Pelajaran
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Kelas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Jadwal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Soal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Peserta
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {groupedExams.map((exam) => (
                <tr key={exam.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{exam.title}</div>
                    {exam.isGrouped && (
                      <div className="text-xs text-blue-600 mt-1">
                        🔗 Linked ({exam.allClasses.length} kelas)
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(exam.type)}`}>
                      {exam.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {exam.subject.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div className="font-medium">{formatClassNames(exam.allClasses)}</div>
                    {exam.isGrouped && (
                      <div className="text-xs text-gray-500 mt-1">
                        {exam.allClasses.map(c => c.name).join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div>{formatDate(exam.start_time)}</div>
                    <div className="text-xs">s/d {formatDate(exam.end_time)}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-center">
                    {exam.question_count}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-center">
                    {exam.participant_count}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        exam.is_published
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {exam.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="flex gap-2">
                      <button
                        onClick={() => navigate(`/teacher/exams/${exam.id}/questions`)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Kelola Soal"
                      >
                        📋
                      </button>
                      <button
                        onClick={() => navigate(`/teacher/exams/${exam.id}/edit`)}
                        className="text-yellow-600 hover:text-yellow-800"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleOpenCopyModal(exam)}
                        className="text-cyan-600 hover:text-cyan-800"
                        title="Copy ke Kelas Lain"
                      >
                        📑
                      </button>
                      <button
                        onClick={() => handleTogglePublish(exam.id)}
                        className="text-green-600 hover:text-green-800"
                        title={exam.is_published ? 'Unpublish' : 'Publish'}
                      >
                        {exam.is_published ? '👁️' : '🚀'}
                      </button>
                      <button
                        onClick={() => navigate(`/teacher/exams/${exam.id}/results`)}
                        className="text-purple-600 hover:text-purple-800"
                        title="Hasil"
                      >
                        📊
                      </button>
                      <button
                        onClick={() => handleDelete(exam.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Hapus"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Copy Exam Modal */}
      {showCopyModal && copyingExam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b sticky top-0 bg-white">
              <h2 className="text-xl font-bold">Copy Ujian ke Kelas Lain</h2>
              <p className="text-sm text-gray-600 mt-1">
                {copyingExam.title} - {copyingExam.class.name}
              </p>
            </div>

            <div className="p-6 space-y-4">
              {/* Copy Questions Option */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={copyQuestions}
                    onChange={(e) => setCopyQuestions(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm font-medium">
                    Copy soal juga ({copyingExam.question_count} soal)
                  </span>
                </label>
                <p className="text-xs text-gray-600 mt-1 ml-6">
                  Jika tidak dicentang, hanya info ujian yang dicopy (tanpa soal)
                </p>
              </div>

              {/* Available Classes */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">
                    Pilih Kelas Tujuan <span className="text-red-500">*</span>
                  </label>
                  <button
                    onClick={handleSelectAll}
                    className="text-xs text-blue-600 hover:text-blue-800"
                  >
                    {selectedClasses.length === availableClasses.length ? 'Unselect All' : 'Select All'}
                  </button>
                </div>

                {availableClasses.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Tidak ada kelas yang tersedia untuk copy ujian ini
                  </div>
                ) : (
                  <div className="border rounded-lg divide-y max-h-64 overflow-y-auto">
                    {availableClasses.map((cls) => (
                      <label
                        key={cls.id}
                        className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedClasses.includes(cls.id)}
                          onChange={() => handleToggleClass(cls.id)}
                          className="w-4 h-4"
                        />
                        <div className="flex-1">
                          <div className="font-medium">{cls.name}</div>
                          <div className="text-xs text-gray-500">
                            {cls.major.name} • {cls.student_count} siswa
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Count */}
              {selectedClasses.length > 0 && (
                <div className="text-sm text-gray-600">
                  {selectedClasses.length} kelas dipilih
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-6 border-t bg-gray-50 flex justify-end gap-2">
              <button
                onClick={() => setShowCopyModal(false)}
                disabled={copying}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                onClick={handleCopyExam}
                disabled={copying || selectedClasses.length === 0}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copying ? 'Copying...' : `Copy ke ${selectedClasses.length} Kelas`}
              </button>
            </div>
          </div>
        </div>
      )}
    </TeacherLayout>
  )
}