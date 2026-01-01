import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { BookOpen, Download, FileText, Calendar } from 'lucide-react'

interface Material {
  id: string
  title: string
  description: string
  content: string
  file_url: string
  file_name: string
  file_size: number
  file_type: string
  is_published: boolean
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

export default function StudentMaterialsPage() {
  const [loading, setLoading] = useState(true)
  const [materials, setMaterials] = useState<Material[]>([])
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')

  useEffect(() => {
    fetchMaterials()
  }, [])

  useEffect(() => {
    filterMaterials()
  }, [searchQuery, selectedSubject, materials])

  const fetchMaterials = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      
      const response = await axios.get('/api/materials', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        // Filter only published materials for student's class
        const studentClassId = user.class_id
        const publishedMaterials = response.data.data.filter((m: Material) => 
          m.is_published && m.class_id === studentClassId
        )
        setMaterials(publishedMaterials)
        setFilteredMaterials(publishedMaterials)
      }
    } catch (error: any) {
      console.error('Error fetching materials:', error)
      toast.error('Gagal memuat materi')
    } finally {
      setLoading(false)
    }
  }

  const filterMaterials = () => {
    let filtered = materials

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(m => m.subject.name === selectedSubject)
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(m =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.subject.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredMaterials(filtered)
  }

  const handleDownload = (material: Material) => {
    if (material.file_url) {
      window.open(material.file_url, '_blank')
      toast.success('Mengunduh file...')
    } else {
      toast.error('File tidak tersedia')
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  const getUniqueSubjects = () => {
    const subjects = materials.map(m => m.subject.name)
    return Array.from(new Set(subjects))
  }

  if (loading) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Pembelajaran' }, { label: 'Materi' }]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Pembelajaran' }, { label: 'Materi' }]}>
      <div>
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Materi Pembelajaran</h1>
          <p className="text-gray-600">Akses dan download materi yang dibagikan oleh guru</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cari Materi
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
          </div>

          {/* Results Count */}
          <div className="mt-4 text-sm text-gray-600">
            Menampilkan {filteredMaterials.length} dari {materials.length} materi
          </div>
        </div>

        {/* Materials List */}
        {filteredMaterials.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Materi</h3>
            <p className="text-gray-600">
              {searchQuery || selectedSubject !== 'all'
                ? 'Tidak ada materi yang sesuai dengan filter'
                : 'Belum ada materi yang dibagikan oleh guru'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredMaterials.map((material) => (
              <div key={material.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Title & Subject */}
                    <div className="flex items-center gap-3 mb-2">
                      <BookOpen className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-bold text-gray-900">{material.title}</h3>
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                        {material.subject.name}
                      </span>
                    </div>

                    {/* Description */}
                    {material.description && (
                      <p className="text-gray-600 mb-3 ml-8">{material.description}</p>
                    )}

                    {/* Content Preview */}
                    {material.content && (
                      <div className="ml-8 mb-3 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-700 line-clamp-3">{material.content}</p>
                      </div>
                    )}

                    {/* Meta Info */}
                    <div className="flex items-center gap-4 text-sm text-gray-500 ml-8">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(material.created_at)}</span>
                      </div>
                      <span>•</span>
                      <span>👨‍🏫 {material.teacher.full_name}</span>
                      {material.file_name && (
                        <>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <FileText className="w-4 h-4" />
                            <span>{formatFileSize(material.file_size)}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Download Button */}
                  {material.file_url && (
                    <button
                      onClick={() => handleDownload(material)}
                      className="ml-4 flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
