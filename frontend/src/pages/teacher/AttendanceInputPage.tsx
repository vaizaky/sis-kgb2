import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  Save,
  Calendar,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  MinusCircle
} from 'lucide-react'

interface Assignment {
  id: string
  subject: {
    id: string
    name: string
    code: string
  }
  class: {
    id: string
    name: string
    level: number
  }
}

interface Student {
  id: string
  full_name: string
  nis: string
  nisn: string
}

interface AttendanceRecord {
  student_id: string
  status: 'HADIR' | 'SAKIT' | 'IZIN' | 'ALPHA'
  notes: string
}

export default function AttendanceInputPage() {
  const navigate = useNavigate()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceRecord>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchAssignments()
  }, [])

  useEffect(() => {
    if (selectedAssignment) {
      fetchStudents()
    }
  }, [selectedAssignment])

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      const response = await axios.get('/api/teacher-assignments', {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 1000 }
      })

      if (response.data.success) {
        // Sort assignments by class name
        const sortedAssignments = response.data.data.sort((a: Assignment, b: Assignment) => {
          return a.class.name.localeCompare(b.class.name)
        })
        setAssignments(sortedAssignments)
      }
    } catch (error: any) {
      console.error('Fetch assignments error:', error)
      toast.error('Gagal memuat data assignment')
    } finally {
      setLoading(false)
    }
  }

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const assignment = assignments.find(a => a.id === selectedAssignment)
      
      if (!assignment) return

      const response = await axios.get('/api/users', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          role: 'STUDENT',
          class_id: assignment.class.id,
          limit: 1000
        }
      })

      if (response.data.success) {
        const studentList = response.data.data
        setStudents(studentList)

        // Initialize attendance records with default HADIR status
        const initialRecords: Record<string, AttendanceRecord> = {}
        studentList.forEach((student: Student) => {
          initialRecords[student.id] = {
            student_id: student.id,
            status: 'HADIR',
            notes: ''
          }
        })
        setAttendanceRecords(initialRecords)

        // Check if attendance already exists for this date
        await checkExistingAttendance(assignment.class.id, assignment.subject.id)
      }
    } catch (error: any) {
      console.error('Fetch students error:', error)
      toast.error('Gagal memuat data siswa')
    }
  }

  const checkExistingAttendance = async (classId: string, subjectId: string) => {
    try {
      const token = localStorage.getItem('accessToken')
      
      const response = await axios.get('/api/attendances', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          class_id: classId,
          subject_id: subjectId,
          date: selectedDate,
          limit: 1000
        }
      })

      if (response.data.success && response.data.data.length > 0) {
        // Update records with existing attendance
        const existingRecords: Record<string, AttendanceRecord> = {}
        response.data.data.forEach((attendance: any) => {
          existingRecords[attendance.student_id] = {
            student_id: attendance.student_id,
            status: attendance.status,
            notes: attendance.notes || ''
          }
        })
        setAttendanceRecords(prev => ({ ...prev, ...existingRecords }))
        toast('Data absensi untuk tanggal ini sudah ada, Anda dapat mengubahnya', { icon: 'ℹ️' })
      }
    } catch (error) {
      console.error('Check existing attendance error:', error)
    }
  }

  const handleStatusChange = (studentId: string, status: 'HADIR' | 'SAKIT' | 'IZIN' | 'ALPHA') => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }))
  }

  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        notes
      }
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedAssignment) {
      toast.error('Pilih kelas dan mata pelajaran terlebih dahulu')
      return
    }

    if (!selectedDate) {
      toast.error('Pilih tanggal terlebih dahulu')
      return
    }

    setSaving(true)

    try {
      const token = localStorage.getItem('accessToken')
      const assignment = assignments.find(a => a.id === selectedAssignment)

      if (!assignment) {
        toast.error('Assignment tidak ditemukan')
        return
      }

      const attendanceData = Object.values(attendanceRecords)

      const response = await axios.post(
        '/api/attendances/bulk',
        {
          class_id: assignment.class.id,
          subject_id: assignment.subject.id,
          date: selectedDate,
          attendances: attendanceData
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success('Absensi berhasil disimpan')
      }
    } catch (error: any) {
      console.error('Save attendance error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan absensi')
    } finally {
      setSaving(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'HADIR':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'SAKIT':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />
      case 'IZIN':
        return <MinusCircle className="w-5 h-5 text-blue-600" />
      case 'ALPHA':
        return <XCircle className="w-5 h-5 text-red-600" />
      default:
        return null
    }
  }

  const getStatusCount = () => {
    const counts = {
      HADIR: 0,
      SAKIT: 0,
      IZIN: 0,
      ALPHA: 0
    }

    Object.values(attendanceRecords).forEach(record => {
      counts[record.status]++
    })

    return counts
  }

  const statusCounts = getStatusCount()

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Absensi' },
        { label: 'Input Absensi' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Absensi' },
      { label: 'Input Absensi' }
    ]}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Input Absensi</h1>
        <p className="text-sm text-gray-600 mt-1">Input kehadiran siswa per kelas dan mata pelajaran</p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Filter Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Select Assignment */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kelas & Mata Pelajaran <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedAssignment}
                onChange={(e) => setSelectedAssignment(e.target.value)}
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

            {/* Select Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tanggal <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>
        </div>

        {/* Statistics */}
        {students.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-600 font-medium">Hadir</p>
                  <p className="text-2xl font-bold text-green-700">{statusCounts.HADIR}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-yellow-600 font-medium">Sakit</p>
                  <p className="text-2xl font-bold text-yellow-700">{statusCounts.SAKIT}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-yellow-600" />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 font-medium">Izin</p>
                  <p className="text-2xl font-bold text-blue-700">{statusCounts.IZIN}</p>
                </div>
                <MinusCircle className="w-8 h-8 text-blue-600" />
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-600 font-medium">Alpha</p>
                  <p className="text-2xl font-bold text-red-700">{statusCounts.ALPHA}</p>
                </div>
                <XCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </div>
        )}

        {/* Student List */}
        {students.length > 0 ? (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      No
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      NIS
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nama Siswa
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status Kehadiran
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Catatan
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map((student, index) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.nis || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {student.full_name}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center space-x-2">
                          {(['HADIR', 'SAKIT', 'IZIN', 'ALPHA'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => handleStatusChange(student.id, status)}
                              className={`p-2 rounded-lg transition ${
                                attendanceRecords[student.id]?.status === status
                                  ? status === 'HADIR'
                                    ? 'bg-green-100 border-2 border-green-500'
                                    : status === 'SAKIT'
                                    ? 'bg-yellow-100 border-2 border-yellow-500'
                                    : status === 'IZIN'
                                    ? 'bg-blue-100 border-2 border-blue-500'
                                    : 'bg-red-100 border-2 border-red-500'
                                  : 'bg-gray-100 border-2 border-transparent hover:border-gray-300'
                              }`}
                              title={status}
                            >
                              {getStatusIcon(status)}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <input
                          type="text"
                          value={attendanceRecords[student.id]?.notes || ''}
                          onChange={(e) => handleNotesChange(student.id, e.target.value)}
                          placeholder="Catatan (opsional)"
                          className="w-full px-3 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Submit Button */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Total: <span className="font-semibold">{students.length}</span> siswa
                </p>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-5 h-5" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Absensi'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : selectedAssignment ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Users className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">Tidak ada siswa di kelas ini</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">Pilih kelas dan mata pelajaran untuk memulai</p>
          </div>
        )}
      </form>
    </TeacherLayout>
  )
}
