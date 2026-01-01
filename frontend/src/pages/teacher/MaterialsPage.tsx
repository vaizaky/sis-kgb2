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
  Filter
} from 'lucide-react'

interface Material {
  id: string
  title: string
  description: string | null
  content: string | null
  file_url: string | null
  file_name: string | null
  file_size: number | null
  file_type: string | null
  is_published: boolean
  created_at: string
  updated_at: string
  class: {
    id: string
    name: string
  }
  subject: {
    id: string
    name: string
  }
}

interface Assignment {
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

export default function MaterialsPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [materials, setMaterials] = useState<Material[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([])
  
  // Filter states
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  
  // Modal states
  const [showModal, setShowModal] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const [uploading, setUploading] = useState(false)
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    content: '',
    class_id: '',
    subject_id: '',
    file: null as File | null,
    is_published: false
  })

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    filterMaterials()
  }, [materials, selectedAssignment, searchQuery])

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      const [assignmentsRes, materialsRes] = await Promise.all([
        axios.get('/api/teacher-assignments?limit=1000', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/materials?limit=1000', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (assignmentsRes.data.success) {
        const sortedAssignments = assignmentsRes.data.data.sort((a: Assignment, b: Assignment) => {
          return a.class.name.localeCompare(b.class.name)
        })
        setAssignments(sortedAssignments)
      }

      if (materialsRes.data.success) {
        setMaterials(materialsRes.data.data)
      }
    } catch (error) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  const filterMaterials = () => {
    let filtered = [...materials]

    // Filter by assignment (class + subject)
    if (selectedAssignment) {
      const assignment = assignments.find(a => a.id === selectedAssignment)
      if (assignment) {
        filtered = filtered.filter(
          m => m.class.id === assignment.class.id && m.subject.id === assignment.subject.id
        )
      }
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(m =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredMaterials(filtered)
  }

  const handleOpenModal = (material?: Material) => {
    if (material) {
      setEditingMaterial(material)
      setFormData({
        title: material.title,
        description: material.description || '',
        content: material.content || '',
        class_id: material.class.id,
        subject_id: material.subject.id,
        file: null,
        is_published: material.is_published
      })
    } else {
      setEditingMaterial(null)
      setFormData({
        title: '',
        description: '',
        content: '',
        class_id: '',
        subject_id: '',
        file: null,
        is_published: false
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingMaterial(null)
    setFormData({
      title: '',
      description: '',
      content: '',
      class_id: '',
      subject_id: '',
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

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
        'image/jpg'
      ]

      if (!allowedTypes.includes(file.type)) {
        toast.error('Tipe file tidak didukung. Gunakan PDF, PPT, DOCX, atau gambar')
        return
      }

      setFormData(prev => ({ ...prev, file }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title || !formData.class_id || !formData.subject_id) {
      toast.error('Judul, kelas, dan mata pelajaran harus diisi')
      return
    }

    setUploading(true)

    try {
      const token = localStorage.getItem('accessToken')
      const submitData = new FormData()

      submitData.append('title', formData.title)
      submitData.append('description', formData.description)
      submitData.append('content', formData.content)
      submitData.append('class_id', formData.class_id)
      submitData.append('subject_id', formData.subject_id)
      submitData.append('is_published', formData.is_published.toString())

      if (formData.file) {
        submitData.append('file', formData.file)
      }

      let response
      if (editingMaterial) {
        response = await axios.put(
          `/api/materials/${editingMaterial.id}`,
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
          '/api/materials',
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
        toast.success(editingMaterial ? 'Materi berhasil diupdate' : 'Materi berhasil ditambahkan')
        handleCloseModal()
        fetchInitialData()
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan materi')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus materi ini?')) return

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.delete(`/api/materials/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success('Materi berhasil dihapus')
        fetchInitialData()
      }
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus materi')
    }
  }

  const handleTogglePublish = async (material: Material) => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.put(
        `/api/materials/${material.id}`,
        { is_published: !material.is_published },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success(material.is_published ? 'Materi disembunyikan' : 'Materi dipublikasikan')
        fetchInitialData()
      }
    } catch (error: any) {
      console.error('Toggle publish error:', error)
      toast.error(error.response?.data?.message || 'Gagal mengubah status publikasi')
    }
  }

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '-'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Pembelajaran' },
        { label: 'Materi Ajar' }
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
      { label: 'Materi Ajar' }
    ]}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Materi Ajar</h1>
          <p className="text-sm text-gray-600 mt-1">Kelola materi pembelajaran untuk siswa</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Materi</span>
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
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.class.name} - {assignment.subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Search className="w-4 h-4 inline mr-1" />
              Cari Materi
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

      {/* Materials List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Daftar Materi ({filteredMaterials.length})
          </h2>
        </div>

        {filteredMaterials.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-500 mb-2">Belum ada materi</p>
            <p className="text-sm text-gray-400">Klik tombol "Tambah Materi" untuk membuat materi baru</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredMaterials.map((material) => (
              <div key={material.id} className="p-6 hover:bg-gray-50 transition">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{material.title}</h3>
                      {material.is_published ? (
                        <span className="px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                          Published
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
                          Draft
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                      <span className="font-medium">{material.class.name}</span>
                      <span>•</span>
                      <span>{material.subject.name}</span>
                      <span>•</span>
                      <span>{formatDate(material.created_at)}</span>
                    </div>

                    {material.description && (
                      <p className="text-sm text-gray-600 mb-3">{material.description}</p>
                    )}

                    {material.file_name && (
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <FileText className="w-4 h-4" />
                        <span>{material.file_name}</span>
                        <span>({formatFileSize(material.file_size)})</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => handleTogglePublish(material)}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                      title={material.is_published ? 'Sembunyikan' : 'Publikasikan'}
                    >
                      {material.is_published ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>

                    {material.file_url && (
                      <a
                        href={material.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Download"
                      >
                        <Download className="w-5 h-5" />
                      </a>
                    )}

                    <button
                      onClick={() => handleOpenModal(material)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Edit"
                    >
                      <Edit className="w-5 h-5" />
                    </button>

                    <button
                      onClick={() => handleDelete(material.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Hapus"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-gray-900">
                {editingMaterial ? 'Edit Materi' : 'Tambah Materi Baru'}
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
                    assignments.find(a => a.class.id === formData.class_id && a.subject.id === formData.subject_id)?.id || '' 
                    : ''}
                  onChange={(e) => {
                    const assignment = assignments.find(a => a.id === e.target.value)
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
                  {assignments.map((assignment) => (
                    <option key={assignment.id} value={assignment.id}>
                      {assignment.class.name} - {assignment.subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Judul Materi <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contoh: Pengenalan Jaringan Komputer"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deskripsi
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Deskripsi singkat tentang materi ini..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Konten Materi
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={5}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Isi konten materi di sini..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Upload className="w-4 h-4 inline mr-1" />
                  Upload File (Opsional)
                </label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Format: PDF, PPT, DOCX, atau gambar. Maksimal 10MB
                </p>
                {formData.file && (
                  <p className="text-sm text-green-600 mt-2">
                    File dipilih: {formData.file.name} ({formatFileSize(formData.file.size)})
                  </p>
                )}
                {editingMaterial?.file_name && !formData.file && (
                  <p className="text-sm text-gray-600 mt-2">
                    File saat ini: {editingMaterial.file_name}
                  </p>
                )}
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
                  Publikasikan materi (siswa dapat melihat)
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
                  {uploading ? 'Menyimpan...' : editingMaterial ? 'Update Materi' : 'Simpan Materi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </TeacherLayout>
  )
}
