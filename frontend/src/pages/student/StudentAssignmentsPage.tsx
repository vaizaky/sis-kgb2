import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { ClipboardList, Calendar, Clock, Upload, FileText, CheckCircle, XCircle } from 'lucide-react'

interface Assignment {
  id: string
  title: string
  description: string
  deadline: string
  file_url: string
  file_name: string
  created_at: string
  class_id: string
  subject: {
    name: string
  }
  class: {
    name: string
  }
  teacher: {
    full_name: string
  }
}

interface Submission {
  id: string
  assignment_id: string
  content: string
  file_url: string
  file_name: string
  submitted_at: string
  score: number | null
  feedback: string | null
}

export default function StudentAssignmentsPage() {
  const [loading, setLoading] = useState(true)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [filteredAssignments, setFilteredAssignments] = useState<Assignment[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all') // all, submitted, not-submitted
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)
  const [submitContent, setSubmitContent] = useState('')
  const [submitFile, setSubmitFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    filterAssignments()
  }, [searchQuery, selectedSubject, statusFilter, assignments, submissions])

  const fetchData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      // Fetch assignments
      const assignmentsRes = await axios.get('/api/assignments', {
        headers: { Authorization: `Bearer ${token}` }
      })

      // Fetch submissions
      const submissionsRes = await axios.get('/api/submissions', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (assignmentsRes.data.success) {
        // Filter assignments by student's class
        const studentClassId = user.class_id
        const classAssignments = assignmentsRes.data.data.filter((a: Assignment) => 
          a.class_id === studentClassId
        )
        setAssignments(classAssignments)
        setFilteredAssignments(classAssignments)
      }

      setSubmissions(submissionsRes.data.data || [])
    } catch (error: any) {
      console.error('Error fetching data:', error)
      toast.error('Gagal memuat tugas')
    } finally {
      setLoading(false)
    }
  }

  const filterAssignments = () => {
    let filtered = assignments

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(a => a.subject.name === selectedSubject)
    }

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(a => {
        const isSubmitted = submissions.some(s => s.assignment_id === a.id)
        return statusFilter === 'submitted' ? isSubmitted : !isSubmitted
      })
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(a =>
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.subject.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredAssignments(filtered)
  }

  const getSubmission = (assignmentId: string) => {
    return submissions.find(s => s.assignment_id === assignmentId)
  }

  const isSubmitted = (assignmentId: string) => {
    return submissions.some(s => s.assignment_id === assignmentId)
  }

  const isOverdue = (deadline: string) => {
    return new Date(deadline) < new Date()
  }

  const formatDeadline = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const diffTime = deadlineDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return 'Terlewat'
    if (diffDays === 0) return 'Hari ini'
    if (diffDays === 1) return 'Besok'
    return `${diffDays} hari lagi`
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getDeadlineColor = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const diffTime = deadlineDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return 'bg-gray-500'
    if (diffDays <= 1) return 'bg-red-500'
    if (diffDays <= 3) return 'bg-orange-500'
    return 'bg-green-500'
  }

  const getUniqueSubjects = () => {
    const subjects = assignments.map(a => a.subject.name)
    return Array.from(new Set(subjects))
  }

  const handleOpenSubmitModal = (assignment: Assignment) => {
    setSelectedAssignment(assignment)
    setSubmitContent('')
    setSubmitFile(null)
    setShowSubmitModal(true)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      // Max 10MB
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Ukuran file maksimal 10MB')
        return
      }
      setSubmitFile(file)
    }
  }

  const handleSubmit = async () => {
    if (!selectedAssignment) return

    if (!submitContent && !submitFile) {
      toast.error('Isi jawaban atau upload file')
      return
    }

    try {
      setSubmitting(true)
      const token = localStorage.getItem('accessToken')
      const formData = new FormData()

      formData.append('assignment_id', selectedAssignment.id)
      formData.append('content', submitContent)
      if (submitFile) {
        formData.append('file', submitFile)
      }

      const response = await axios.post('/api/submissions', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.data.success) {
        toast.success('Tugas berhasil dikumpulkan!')
      }
      setShowSubmitModal(false)
      fetchData()
    } catch (error: any) {
      console.error('Error submitting assignment:', error)
      toast.error(error.response?.data?.message || 'Gagal mengumpulkan tugas')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownload = (fileUrl: string) => {
    if (fileUrl) {
      window.open(fileUrl, '_blank')
      toast.success('Mengunduh file...')
    }
  }

  if (loading) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Pembelajaran' }, { label: 'Tugas' }]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Pembelajaran' }, { label: 'Tugas' }]}>
      <div>
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Tugas</h1>
          <p className="text-gray-600">Lihat dan kumpulkan tugas dari guru</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cari Tugas
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul atau mata pelajaran..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Subject Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mata Pelajaran
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Mata Pelajaran</option>
                {getUniqueSubjects().map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Status</option>
                <option value="not-submitted">Belum Dikumpulkan</option>
                <option value="submitted">Sudah Dikumpulkan</option>
              </select>
            </div>
          </div>

          {/* Results Count */}
          <div className="mt-4 text-sm text-gray-600">
            Menampilkan {filteredAssignments.length} dari {assignments.length} tugas
          </div>
        </div>

        {/* Assignments List */}
        {filteredAssignments.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <ClipboardList className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Tugas</h3>
            <p className="text-gray-600">
              {searchQuery || selectedSubject !== 'all' || statusFilter !== 'all'
                ? 'Tidak ada tugas yang sesuai dengan filter'
                : 'Belum ada tugas yang diberikan oleh guru'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredAssignments.map((assignment) => {
              const submission = getSubmission(assignment.id)
              const submitted = isSubmitted(assignment.id)
              const overdue = isOverdue(assignment.deadline)

              return (
                <div key={assignment.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {/* Title & Subject */}
                      <div className="flex items-center gap-3 mb-2">
                        <ClipboardList className="w-5 h-5 text-orange-600" />
                        <h3 className="text-lg font-bold text-gray-900">{assignment.title}</h3>
                        <span className="px-3 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                          {assignment.subject.name}
                        </span>
                        {submitted && (
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Sudah Dikumpulkan
                          </span>
                        )}
                        {!submitted && overdue && (
                          <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            Terlewat
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      {assignment.description && (
                        <p className="text-gray-600 mb-3 ml-8">{assignment.description}</p>
                      )}

                      {/* Meta Info */}
                      <div className="flex items-center gap-4 text-sm text-gray-500 ml-8 mb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>Diberikan: {formatDate(assignment.created_at)}</span>
                        </div>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span className={`font-medium ${overdue ? 'text-red-600' : ''}`}>
                            Deadline: {formatDate(assignment.deadline)}
                          </span>
                        </div>
                        <span>•</span>
                        <span>👨‍🏫 {assignment.teacher.full_name}</span>
                      </div>

                      {/* Deadline Badge */}
                      <div className="ml-8 mb-3">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 text-white text-xs font-medium rounded ${getDeadlineColor(assignment.deadline)}`}>
                          <Clock className="w-3 h-3" />
                          {formatDeadline(assignment.deadline)}
                        </span>
                      </div>

                      {/* Assignment File */}
                      {assignment.file_url && (
                        <div className="ml-8 mb-3">
                          <button
                            onClick={() => handleDownload(assignment.file_url)}
                            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
                          >
                            <FileText className="w-4 h-4" />
                            <span>Download File Tugas: {assignment.file_name}</span>
                          </button>
                        </div>
                      )}

                      {/* Submission Info */}
                      {submission && (
                        <div className="ml-8 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm font-medium text-green-900 mb-1">Jawaban Anda:</p>
                          {submission.content && (
                            <p className="text-sm text-gray-700 mb-2">{submission.content}</p>
                          )}
                          {submission.file_url && (
                            <button
                              onClick={() => handleDownload(submission.file_url)}
                              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
                            >
                              <FileText className="w-4 h-4" />
                              <span>{submission.file_name}</span>
                            </button>
                          )}
                          <p className="text-xs text-gray-500 mt-2">
                            Dikumpulkan: {formatDate(submission.submitted_at)}
                          </p>
                          {submission.score !== null && (
                            <div className="mt-2 pt-2 border-t border-green-300">
                              <p className="text-sm font-medium text-green-900">
                                Nilai: {submission.score}
                              </p>
                              {submission.feedback && (
                                <p className="text-sm text-gray-700 mt-1">
                                  Feedback: {submission.feedback}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Submit Button */}
                    {!submitted && !overdue && (
                      <button
                        onClick={() => handleOpenSubmitModal(assignment)}
                        className="ml-4 flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Kumpulkan</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Submit Modal */}
        {showSubmitModal && selectedAssignment && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  Kumpulkan Tugas: {selectedAssignment.title}
                </h2>

                {/* Content Input */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jawaban (Opsional)
                  </label>
                  <textarea
                    value={submitContent}
                    onChange={(e) => setSubmitContent(e.target.value)}
                    rows={6}
                    placeholder="Tulis jawaban Anda di sini..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>

                {/* File Upload */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload File (Opsional)
                  </label>
                  <input
                    type="file"
                    onChange={handleFileChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                  {submitFile && (
                    <p className="text-sm text-gray-600 mt-2">
                      File terpilih: {submitFile.name} ({(submitFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">Maksimal 10MB</p>
                </div>

                {/* Buttons */}
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowSubmitModal(false)}
                    disabled={submitting}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || (!submitContent && !submitFile)}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Mengumpulkan...' : 'Kumpulkan Tugas'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
