import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  Plus,
  FileText,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Download,
  Upload,
  X,
  Search,
  Filter,
  Calendar,
  Users,
  CheckCircle,
  Clock
} from 'lucide-react'

interface Assignment {
  id: string
  title: string
  description: string | null
  file_url: string | null
  file_name: string | null
  deadline: string
  allow_resubmit: boolean
  max_score: number
  is_published: boolean
  created_at: string
  class: {
    id: string
    name: string
  }
  subject: {
    id: string
    name: string
  }
  _count?: {
    submissions: number
  }
}

interface TeacherAssignment {
  id: string
  subject: {
    id: string
    name: string
  }
  class: {
    id: string
    name: string
  }
}

export default function AssignmentsPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [teacherAssignments, setTeacherAssignments] = useState<TeacherAssignment[]>([])
  const [filteredAssignments, setFilteredAssignments] = useState<Assignment[]>([])
  
  // Filter states
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  
  // Modal states
  const [showModal, setShowModal] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null)
  const [uploading, setUploading] = useState(false)
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    class_id: '',
    subject_id: '',
    deadline_date: '',
    deadline_time: '',
    allow_resubmit: false,
    max_score: 100,
    file: null as File | null,
    is_published: false
  })

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    filterAssignments()
  }, [assignments, selectedAssignment, searchQuery])

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      const [assignmentsRes, teacherAssignmentsRes] = await Promise.all([
        axios.get('/api/assignments?limit=1000', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/teacher-assignments?limit=1000', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (assignmentsRes.data.success) {
        setAssignments(assignmentsRes.data.data)
      }

      if (teacherAssignmentsRes.data.success) {
        const sortedAssignments = teacherAssignmentsRes.data.data.sort((a: TeacherAssignment, b: TeacherAssignment) => {
          return a.class.name.localeCompare(b.class.name)
        })
        setTeacherAssignments(sortedAssignments)
      }
    } catch (error) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  const filterAssignments = () => {
    let filtered = [...assignments]

    // Filter by assignment (class + subject)
    if (selectedAssignment) {
      const assignment = teacherAssignments.find(a => a.id === selectedAssignment)
      if (assignment) {
        filtered = filtered.filter(
          a => a.class.id === assignment.class.id && a.subject.id === assignment.subject.id
        )
      }
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(a =>
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredAssignments(filtered)
  }

  const handleOpenModal = (assignment?: Assignment) => {
    if (assignment) {
      setEditingAssignment(assignment)
      // Format deadline for date and time inputs
      const deadlineDate = new Date(assignment.deadline)
      const formattedDate = deadlineDate.toISOString().slice(0, 10) // YYYY-MM-DD
      const formattedTime = deadlineDate.toTimeString().slice(0, 5) // HH:MM
      
      setFormData({
        title: assignment.title,
        description: assignment.description || '',
        class_id: assignment.class.id,
        subject_id: assignment.subject.id,
        deadline_date: formattedDate,
        deadline_time: formattedTime,
        allow_resubmit: assignment.allow_resubmit,
        max_score: assignment.max_score,
        file: null,
        is_published: assignment.is_published
      })
    } else {
      setEditingAssignment(null)
      // Set default deadline to 7 days from now at 23:59
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 7)
      const formattedDate = tomorrow.toISOString().slice(0, 10)
      
      setFormData({
        title: '',
        description: '',
        class_id: '',
        subject_id: '',
        deadline_date: formattedDate,
        deadline_time: '23:59',
        allow_resubmit: false,
        max_score: 100,
        file: null,
        is_published: false
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingAssignment(null)
    setFormData({
      title: '',
      description: '',
      class_id: '',
      subject_id: '',
      deadline_date: '',
      deadline_time: '',
      allow_resubmit: false,
      max_score: 100,
      file: null,
      is_published: false
    })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Ukuran file maksimal 10MB')
        return
      }

      setFormData(prev => ({ ...prev, file }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title || !formData.class_id || !formData.subject_id || !formData.deadline_date || !formData.deadline_time) {
      toast.error('Judul, kelas, mata pelajaran, tanggal dan waktu deadline harus diisi')
      return
    }

    // Combine date and time
    const deadlineDateTime = `${formData.deadline_date}T${formData.deadline_time}:00`

    setUploading(true)

    try {
      const token = localStorage.getItem('accessToken')
      const submitData = new FormData()

      submitData.append('title', formData.title)
      submitData.append('description', formData.description)
      submitData.append('class_id', formData.class_id)
      submitData.append('subject_id', formData.subject_id)
      submitData.append('deadline', new Date(deadlineDateTime).toISOString())
      submitData.append('allow_resubmit', formData.allow_resubmit.toString())
      submitData.append('max_score', formData.max_score.toString())
      submitData.append('is_published', formData.is_published.toString())

      if (formData.file) {
        submitData.append('file', formData.file)
      }

      let response
      if (editingAssignment) {
        response = await axios.put(
          `/api/assignments/${editingAssignment.id}`,
          submitData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        )
      } else {
        response = await axios.post(
          '/api/assignments',
          submitData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        )
      }

      if (response.data.success) {
        toast.success(editingAssignment ? 'Tugas berhasil diupdate' : 'Tugas berhasil ditambahkan')
        handleCloseModal()
        fetchInitialData()
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan tugas')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus tugas ini?')) return

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.delete(`/api/assignments/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success('Tugas berhasil dihapus')
        fetchInitialData()
      }
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus tugas')
    }
  }

  const handleTogglePublish = async (assignment: Assignment) => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.put(
        `/api/assignments/${assignment.id}`,
        { is_published: !assignment.is_published },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success(assignment.is_published ? 'Tugas disembunyikan' : 'Tugas dipublikasikan')
        fetchInitialData()
      }
    } catch (error: any) {
      console.error('Toggle publish error:', error)
      toast.error(error.response?.data?.message || 'Gagal mengubah status publikasi')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const isDeadlinePassed = (deadline: string) => {
    return new Date(deadline) < new Date()
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Tugas' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Pembelajaran' },
      { label: 'Tugas' }
    ]}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tugas</h1>
          <p className="text-sm text-gray-600 mt-1">Kelola tugas untuk siswa</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Tugas</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Filter className="w-4 h-4 inline mr-1" />
              Filter Kelas & Mata Pelajaran
            </label>
            <select
              value={selectedAssignment}
              onChange={(e) => setSelectedAssignment(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Semua Kelas & Mata Pelajaran</option>
              {teacherAssignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.class.name} - {assignment.subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Search className="w-4 h-4 inline mr-1" />
              Cari Tugas
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari berdasarkan judul atau deskripsi..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Assignments List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Daftar Tugas ({filteredAssignments.length})
          </h2>
        </div>

        {filteredAssignments.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-500 mb-2">Belum ada tugas</p>
            <p className="text-sm text-gray-400">Klik tombol "Tambah Tugas" untuk membuat tugas baru</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredAssignments.map((assignment) => {
              const deadlinePassed = isDeadlinePassed(assignment.deadline)
              
              return (
                <div key={assignment.id} className="p-6 hover:bg-gray-50 transition">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{assignment.title}</h3>
                        {assignment.is_published ? (
                          <span className="px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                            Published
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
                            Draft
                          </span>
                        )}
                        {deadlinePassed && (
                          <span className="px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded-full">
                            Deadline Lewat
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                        <span className="font-medium">{assignment.class.name}</span>
                        <span>•</span>
                        <span>{assignment.subject.name}</span>
                        <span>•</span>
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>Deadline: {formatDate(assignment.deadline)}</span>
                        </span>
                      </div>

                      {assignment.description && (
                        <p className="text-sm text-gray-600 mb-3">{assignment.description}</p>
                      )}

                      <div className="flex items-center space-x-4 text-sm">
                        <span className="flex items-center space-x-1 text-gray-500">
                          <Users className="w-4 h-4" />
                          <span>{assignment._count?.submissions || 0} submission</span>
                        </span>
                        <span className="flex items-center space-x-1 text-gray-500">
                          <CheckCircle className="w-4 h-4" />
                          <span>Max Score: {assignment.max_score}</span>
                        </span>
                        {assignment.allow_resubmit && (
                          <span className="text-blue-600 text-xs">Resubmit diizinkan</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() => navigate(`/teacher/assignments/${assignment.id}/submissions`)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                        title="Lihat Submissions"
                      >
                        <Users className="w-5 h-5" />
                      </button>

                      <button
                        onClick={() => handleTogglePublish(assignment)}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                        title={assignment.is_published ? 'Sembunyikan' : 'Publikasikan'}
                      >
                        {assignment.is_published ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>

                      {assignment.file_url && (
                        <a
                          href={assignment.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Download"
                        >
                          <Download className="w-5 h-5" />
                        </a>
                      )}

                      <button
                        onClick={() => handleOpenModal(assignment)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Edit"
                      >
                        <Edit className="w-5 h-5" />
                      </button>

                      <button
                        onClick={() => handleDelete(assignment.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Hapus"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-gray-900">
                {editingAssignment ? 'Edit Tugas' : 'Tambah Tugas Baru'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Kelas & Mata Pelajaran <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.class_id && formData.subject_id ? 
                    teacherAssignments.find(a => a.class.id === formData.class_id && a.subject.id === formData.subject_id)?.id || '' 
                    : ''}
                  onChange={(e) => {
                    const assignment = teacherAssignments.find(a => a.id === e.target.value)
                    if (assignment) {
                      setFormData(prev => ({
                        ...prev,
                        class_id: assignment.class.id,
                        subject_id: assignment.subject.id
                      }))
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Pilih Kelas & Mata Pelajaran</option>
                  {teacherAssignments.map((assignment) => (
                    <option key={assignment.id} value={assignment.id}>
                      {assignment.class.name} - {assignment.subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Judul Tugas <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contoh: Tugas Membuat Jaringan LAN"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deskripsi Tugas
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Jelaskan detail tugas yang harus dikerjakan siswa..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Deadline <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Tanggal</label>
                    <input
                      type="date"
                      value={formData.deadline_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, deadline_date: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Waktu</label>
                    <input
                      type="time"
                      value={formData.deadline_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, deadline_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nilai Maksimal
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.max_score}
                  onChange={(e) => setFormData(prev => ({ ...prev, max_score: parseInt(e.target.value) }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Upload className="w-4 h-4 inline mr-1" />
                  Upload File Tugas (Opsional)
                </label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  File soal atau instruksi tugas. Maksimal 10MB
                </p>
                {formData.file && (
                  <p className="text-sm text-green-600 mt-2">
                    File dipilih: {formData.file.name}
                  </p>
                )}
                {editingAssignment?.file_name && !formData.file && (
                  <p className="text-sm text-gray-600 mt-2">
                    File saat ini: {editingAssignment.file_name}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="allow_resubmit"
                  checked={formData.allow_resubmit}
                  onChange={(e) => setFormData(prev => ({ ...prev, allow_resubmit: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="allow_resubmit" className="text-sm font-medium text-gray-700">
                  Izinkan siswa mengumpulkan ulang
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_published"
                  checked={formData.is_published}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_published: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_published" className="text-sm font-medium text-gray-700">
                  Publikasikan tugas (siswa dapat melihat)
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? 'Menyimpan...' : editingAssignment ? 'Update Tugas' : 'Simpan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </TeacherLayout>
  )
}
