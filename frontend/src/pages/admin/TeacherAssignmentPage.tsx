import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  Plus,
  Edit,
  Trash2,
  Search,
  GraduationCap,
  X
} from 'lucide-react'

interface Assignment {
  id: string
  teacher: {
    id: string
    full_name: string
    nuptk: string | null
  }
  subject: {
    id: string
    code: string
    name: string
  }
  class: {
    id: string
    name: string
    level: 'X' | 'XI' | 'XII'
    major: {
      name: string
    }
  }
  academic_year: {
    id: string
    name: string
  }
}

interface GroupedAssignment {
  teacherId: string
  teacherName: string
  subjectId: string
  subjectName: string
  subjectCode: string
  academicYearId: string
  academicYearName: string
  level: 'X' | 'XI' | 'XII'
  classes: Array<{
    id: string
    classId: string
    className: string
    majorName: string
  }>
}

interface Teacher {
  id: string
  username: string
  full_name: string
  nuptk: string | null
}

interface Subject {
  id: string
  code: string
  name: string
}

interface Class {
  id: string
  name: string
  major: {
    id: string
    name: string
  }
}

interface AcademicYear {
  id: string
  name: string
  is_active: boolean
}

export default function TeacherAssignmentPage() {
  const navigate = useNavigate()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [groupedAssignments, setGroupedAssignments] = useState<GroupedAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<GroupedAssignment | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [formLoading, setFormLoading] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  
  // Form data
  const [academicYearId, setAcademicYearId] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [selectedClasses, setSelectedClasses] = useState<string[]>([])
  
  // Dropdown data
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])

  useEffect(() => {
    fetchAssignments()
    fetchDropdownData()
  }, [page, search, limit])

  const fetchDropdownData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      // Fetch teachers
      const teacherRes = await axios.get('/api/users?role=TEACHER&limit=1000', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (teacherRes.data.success) {
        setTeachers(teacherRes.data.data)
      }

      // Fetch subjects
      const subjectRes = await axios.get('/api/subjects?limit=1000', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (subjectRes.data.success) {
        setSubjects(subjectRes.data.data)
      }

      // Fetch classes - hanya ambil yang aktif
      const classRes = await axios.get('/api/classes?limit=1000&is_active=true', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (classRes.data.success) {
        setClasses(classRes.data.data)
      }

      // Fetch academic years
      const yearRes = await axios.get('/api/academic/years?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (yearRes.data.success) {
        setAcademicYears(yearRes.data.data)
        // Set active year as default
        const activeYear = yearRes.data.data.find((y: AcademicYear) => y.is_active)
        if (activeYear) {
          setAcademicYearId(activeYear.id)
        }
      }
    } catch (error: any) {
      console.error('Fetch dropdown error:', error)
      if (error.response?.data) {
        console.error('Error detail:', error.response.data)
      }
    }
  }

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      const url = `/api/teacher-assignments?page=${page}&limit=${limit}&search=${search}&group=true`

      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        // Server returns grouped rows when group=true
        const data = response.data.data || []
        const groups = data.map((g: any) => ({
          teacherId: g.teacher?.id || '',
          teacherName: g.teacher?.full_name || '',
          subjectId: g.subject?.id || '',
          subjectName: g.subject?.name || '',
          subjectCode: g.subject?.code || '',
          academicYearId: g.academic_year?.id || '',
          academicYearName: g.academic_year?.name || '',
          level: g.level || 'X',
          classes: (g.classes || []).map((c: any) => ({ 
            id: c.id || c.assignment_id, 
            classId: c.classId || c.class_id, 
            className: c.className || c.class_name, 
            majorName: c.majorName || c.major_name 
          }))
        }))

        setGroupedAssignments(groups)
        setTotalPages(response.data.meta?.totalPages || 1)
        setTotal(response.data.meta?.total || 0)
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
        navigate('/login')
      } else {
        toast.error('Gagal memuat data assignment')
      }
    } finally {
      setLoading(false)
    }
  }

  const groupAssignmentsBySubjectAndLevel = (data: Assignment[]) => {
    const grouped: { [key: string]: GroupedAssignment } = {}

    data.forEach((assignment) => {
      const key = `${assignment.teacher.id}-${assignment.subject.id}-${assignment.academic_year.id}-${assignment.class.level}`

      if (!grouped[key]) {
        grouped[key] = {
          teacherId: assignment.teacher.id,
          teacherName: assignment.teacher.full_name,
          subjectId: assignment.subject.id,
          subjectName: assignment.subject.name,
          subjectCode: assignment.subject.code,
          academicYearId: assignment.academic_year.id,
          academicYearName: assignment.academic_year.name,
          level: assignment.class.level,
          classes: []
        }
      }

      grouped[key].classes.push({
        id: assignment.id,
        classId: assignment.class.id,
        className: assignment.class.name,
        majorName: assignment.class.major.name
      })
    })

    setGroupedAssignments(Object.values(grouped))
  }

  const openCreateModal = () => {
    setEditId(null)
    setTeacherId('')
    setSubjectId('')
    setSelectedClasses([])
    const activeYear = academicYears.find(y => y.is_active)
    if (activeYear) {
      setAcademicYearId(activeYear.id)
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditId(null)
    setSelectedGroup(null)
  }

  const handleClassToggle = (classId: string) => {
    setSelectedClasses(prev => 
      prev.includes(classId)
        ? prev.filter(id => id !== classId)
        : [...prev, classId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!academicYearId || !teacherId || !subjectId || selectedClasses.length === 0) {
      toast.error('Semua field harus diisi dan minimal pilih 1 kelas')
      return
    }

    setFormLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      if (selectedGroup) {
        // Edit mode: Delete old assignments and create new ones
        const deletePromises = selectedGroup.classes.map(cls =>
          axios.delete(`/api/teacher-assignments/${cls.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        )
        await Promise.all(deletePromises)
      }
      
      // Create assignment for each selected class
      const promises = selectedClasses.map(classId =>
        axios.post('/api/teacher-assignments', {
          academic_year_id: academicYearId,
          teacher_id: teacherId,
          subject_id: subjectId,
          class_id: classId
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
      )

      await Promise.all(promises)
      
      toast.success(selectedGroup 
        ? `Berhasil mengupdate assignment` 
        : `Berhasil menambahkan ${selectedClasses.length} assignment`
      )
      closeModal()
      setSelectedGroup(null)
      fetchAssignments()
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan assignment')
    } finally {
      setFormLoading(false)
    }
  }

  const openDeleteModal = (group: GroupedAssignment) => {
    setSelectedGroup(group)
    setShowDeleteModal(true)
  }

  const closeDeleteModal = () => {
    setShowDeleteModal(false)
    setSelectedGroup(null)
  }

  const handleDeleteGroup = async (forceDelete: boolean = false) => {
    if (!selectedGroup) return

    setDeleteLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      // Delete all assignments in the group
      const deletePromises = selectedGroup.classes.map(cls =>
        axios.delete(
          `/api/teacher-assignments/${cls.id}`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        )
      )

      await Promise.all(deletePromises)
      
      toast.success(`Berhasil menghapus ${selectedGroup.classes.length} assignment`)
      closeDeleteModal()
      fetchAssignments()
    } catch (error: any) {
      console.error('Delete error:', error)
      toast.error(error.response?.data?.message || 'Gagal menghapus assignment')
    } finally {
      setDeleteLoading(false)
    }
  }

  const openEditModal = (group: GroupedAssignment) => {
    setTeacherId(group.teacherId)
    setSubjectId(group.subjectId)
    setAcademicYearId(group.academicYearId)
    setSelectedClasses(group.classes.map(cls => cls.classId))
    setSelectedGroup(group)
    setShowModal(true)
  }

  if (loading) {
    return (
      <AdminLayout breadcrumbs={[
        { label: 'Beranda', href: '/dashboard' },
        { label: 'USER MANAGEMENT' },
        { label: 'Assignment Guru' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'Beranda', href: '/dashboard' },
      { label: 'USER MANAGEMENT' },
      { label: 'Assignment Guru' }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Assignment Guru</h1>
            <p className="text-sm text-gray-600 mt-1">Kelola assignment mengajar guru per mata pelajaran dan kelas</p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah Assignment</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari guru, mata pelajaran, atau kelas..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>
      {/* Table Info */}
      <div className="mb-4 flex items-center justify-between text-sm text-gray-600">
        <div>
          Tampilkan: 
          <select 
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value))
              setPage(1)
            }}
            className="mx-2 px-2 py-1 border border-gray-300 rounded"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
          data
        </div>
        <div>Total: <span className="font-medium">{total} pengampu</span></div>
      </div>
      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tahun Ajaran
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Guru
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mata Pelajaran
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kelas
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {groupedAssignments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    <GraduationCap className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>Belum ada assignment guru</p>
                  </td>
                </tr>
              ) : (
                groupedAssignments.map((group, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {group.academicYearName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {group.teacherName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="font-medium">{group.subjectName}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="flex flex-wrap gap-1">
                        {group.classes.map((cls, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center px-2 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-medium"
                          >
                            {cls.className}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => openEditModal(group)}
                          className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(group)}
                          className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded"
                          title="Hapus"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                Halaman {page} dari {totalPages} (Total: {total} assignment)
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Delete Confirmation */}
      {showDeleteModal && selectedGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 text-center mb-2">
                Hapus Assignment?
              </h3>
              <p className="text-sm text-gray-600 text-center mb-4">
                Anda akan menghapus assignment <strong>{selectedGroup.teacherName}</strong> untuk mata pelajaran <strong>{selectedGroup.subjectName}</strong> di tingkat <strong>{selectedGroup.level}</strong> ({selectedGroup.classes.length} kelas).
              </p>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-xs text-yellow-800">
                  <strong>Perhatian:</strong> Tindakan ini akan menghapus semua assignment di kelas: {selectedGroup.classes.map(c => c.className).join(', ')}
                </p>
              </div>

              <div className="flex flex-col space-y-2">
                <button
                  onClick={() => handleDeleteGroup(false)}
                  disabled={deleteLoading}
                  className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleteLoading ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
                <button
                  onClick={() => handleDeleteGroup(true)}
                  disabled={deleteLoading}
                  className="w-full px-4 py-2 bg-red-800 text-white rounded-lg hover:bg-red-900 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleteLoading ? 'Menghapus...' : 'Hapus Paksa (Tanpa Validasi)'}
                </button>
                <button
                  onClick={closeDeleteModal}
                  disabled={deleteLoading}
                  className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {selectedGroup ? 'Edit Assignment Guru' : 'Tambah Assignment Guru'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-6 max-h-[calc(90vh-180px)] overflow-y-auto space-y-6">
                {!selectedGroup && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">
                      <strong>Catatan:</strong> Guru bisa mengajar lebih dari 1 kelas. Pilih semua kelas yang diajar.
                    </p>
                  </div>
                )}

                {selectedGroup && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-sm text-yellow-700">
                      <strong>Mode Edit:</strong> Anda sedang mengedit assignment. Ubah kelas yang dipilih sesuai kebutuhan.
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tahun Ajaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={academicYearId}
                    onChange={(e) => setAcademicYearId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={!!selectedGroup}
                  >
                    <option value="">Pilih Tahun Ajaran</option>
                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name} {year.is_active && '(Aktif)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Guru <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={teacherId}
                    onChange={(e) => setTeacherId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={!!selectedGroup}
                  >
                    <option value="">Pilih Guru</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.full_name} ({teacher.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mata Pelajaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={!!selectedGroup}
                  >
                    <option value="">Pilih Mata Pelajaran</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.code} - {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Kelas <span className="text-red-500">*</span>
                  </label>
                  <p className="text-xs text-gray-500 mb-3">
                    Pilih satu atau lebih kelas. Guru bisa mengajar lintas tingkat dan kompetensi.
                  </p>
                  <div className="border border-gray-300 rounded-lg p-4 max-h-64 overflow-y-auto space-y-2">
                    {classes.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-4">Tidak ada kelas tersedia</p>
                    ) : (
                      classes.map((cls) => (
                        <label
                          key={cls.id}
                          className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedClasses.includes(cls.id)}
                            onChange={() => handleClassToggle(cls.id)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">
                            {cls.name} - {cls.major.name}
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                  {selectedClasses.length > 0 && (
                    <p className="text-xs text-green-600 mt-2">
                      {selectedClasses.length} kelas dipilih
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t bg-gray-50">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading || selectedClasses.length === 0}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {formLoading ? 'Menyimpan...' : (selectedGroup ? 'Update Assignment' : 'Simpan Assignment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
