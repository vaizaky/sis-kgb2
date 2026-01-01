import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  FileText,
  Download,
  Eye,
  Search,
  Award,
  Calendar,
  User
} from 'lucide-react'

interface Student {
  id: string
  full_name: string
  nisn: string
  nis: string
  class?: {
    name: string
    major: {
      name: string
    }
  }
}

interface ReportGrade {
  id: string
  subject: {
    name: string
    code: string
    category: string
  }
  formatif_score: number | null
  sbts_score: number | null
  sas_score: number | null
  final_score: number
  predikat: string
  competency_desc: string | null
}

interface AcademicYear {
  id: string
  name: string
  is_active: boolean
}

interface Class {
  id: string
  name: string
}

export default function ReportCardPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [loadingReport, setLoadingReport] = useState(false)
  
  // Filter states
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [students, setStudents] = useState<Student[]>([])
  
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('')
  const [selectedSemester, setSelectedSemester] = useState<'GANJIL' | 'GENAP'>('GANJIL')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedStudent, setSelectedStudent] = useState('')
  const [search, setSearch] = useState('')
  
  // Report data
  const [reportCard, setReportCard] = useState<any>(null)
  const [showReportModal, setShowReportModal] = useState(false)

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedClass) {
      fetchStudents()
    }
  }, [selectedClass, search])

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      // Fetch academic years
      const academicRes = await axios.get('/api/academic/years?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (academicRes.data.success) {
        setAcademicYears(academicRes.data.data)
        const activeYear = academicRes.data.data.find((y: any) => y.is_active)
        if (activeYear) setSelectedAcademicYear(activeYear.id)
      }

      // Fetch classes
      const classRes = await axios.get('/api/classes?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (classRes.data.success) {
        setClasses(classRes.data.data)
      }
    } catch (error) {
      console.error('Fetch initial data error:', error)
      toast.error('Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/users?role=STUDENT&class_id=${selectedClass}&search=${search}&limit=100`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setStudents(response.data.data)
      }
    } catch (error) {
      console.error('Fetch students error:', error)
      toast.error('Gagal memuat data siswa')
    }
  }

  const handleViewReport = async (studentId: string) => {
    if (!selectedAcademicYear) {
      toast.error('Pilih tahun ajaran terlebih dahulu')
      return
    }

    setLoadingReport(true)
    setSelectedStudent(studentId)

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/grades/report-card?student_id=${studentId}&academic_year_id=${selectedAcademicYear}&semester=${selectedSemester}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setReportCard(response.data.data)
        setShowReportModal(true)
      }
    } catch (error: any) {
      console.error('Fetch report card error:', error)
      toast.error(error.response?.data?.message || 'Gagal memuat raport')
    } finally {
      setLoadingReport(false)
    }
  }

  const handleGenerateReport = async (studentId: string) => {
    if (!selectedAcademicYear) {
      toast.error('Pilih tahun ajaran terlebih dahulu')
      return
    }

    setLoadingReport(true)

    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.post(
        '/api/grades/report-grades/generate',
        {
          student_id: studentId,
          academic_year_id: selectedAcademicYear,
          semester: selectedSemester
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        toast.success('Raport berhasil digenerate')
        handleViewReport(studentId)
      }
    } catch (error: any) {
      console.error('Generate report error:', error)
      toast.error(error.response?.data?.message || 'Gagal generate raport')
    } finally {
      setLoadingReport(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout breadcrumbs={[
        { label: 'NILAI & RAPORT' },
        { label: 'Raport Siswa' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'NILAI & RAPORT' },
      { label: 'Raport Siswa' }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Raport Siswa</h1>
        <p className="text-sm text-gray-600 mt-1">Lihat dan cetak raport siswa per semester</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Filter Data</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tahun Ajaran <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
              Semester <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value as 'GANJIL' | 'GENAP')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="GANJIL">Ganjil</option>
              <option value="GENAP">Genap</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kelas <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Pilih Kelas</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedClass && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Cari siswa (nama, NISN, NIS)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        )}
      </div>

      {/* Students List */}
      {selectedClass && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Daftar Siswa</h2>
            <p className="text-sm text-gray-600 mt-1">Total: {students.length} siswa</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    NISN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    NIS
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nama Siswa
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
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p>Tidak ada siswa di kelas ini</p>
                    </td>
                  </tr>
                ) : (
                  students.map((student, index) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {student.nisn || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {student.nis || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {student.full_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {student.class?.name || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => handleGenerateReport(student.id)}
                            disabled={loadingReport && selectedStudent === student.id}
                            className="flex items-center space-x-1 px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                            title="Generate Raport"
                          >
                            <Award className="w-4 h-4" />
                            <span>Generate</span>
                          </button>
                          <button
                            onClick={() => handleViewReport(student.id)}
                            disabled={loadingReport && selectedStudent === student.id}
                            className="flex items-center space-x-1 px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                            title="Lihat Raport"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Lihat</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && reportCard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">RAPORT SISWA</h2>
                  <p className="text-sm opacity-90 mt-1">
                    {reportCard.academic_year?.name} - Semester {reportCard.semester === 'GANJIL' ? 'Ganjil' : 'Genap'}
                  </p>
                </div>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="p-2 hover:bg-white/20 rounded-lg transition"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[calc(90vh-200px)] overflow-y-auto">
              {/* Student Info */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Nama Siswa</p>
                    <p className="font-semibold text-gray-900">{reportCard.student.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">NISN</p>
                    <p className="font-semibold text-gray-900">{reportCard.student.nisn || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Kelas</p>
                    <p className="font-semibold text-gray-900">{reportCard.student.class?.name || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Rata-rata</p>
                    <p className="font-semibold text-blue-600 text-lg">{reportCard.average.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Grades Table */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Nilai Mata Pelajaran</h3>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-300">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">No</th>
                        <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Mata Pelajaran</th>
                        <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">Formatif</th>
                        <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">SBTS</th>
                        <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">SAS</th>
                        <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">Nilai Akhir</th>
                        <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">Predikat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportCard.grades.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                            Belum ada nilai
                          </td>
                        </tr>
                      ) : (
                        reportCard.grades.map((grade: ReportGrade, index: number) => (
                          <tr key={grade.id} className="hover:bg-gray-50">
                            <td className="border border-gray-300 px-4 py-2 text-sm">{index + 1}</td>
                            <td className="border border-gray-300 px-4 py-2 text-sm">{grade.subject.name}</td>
                            <td className="border border-gray-300 px-4 py-2 text-center text-sm">
                              {grade.formatif_score?.toFixed(0) || '-'}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-center text-sm">
                              {grade.sbts_score?.toFixed(0) || '-'}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-center text-sm">
                              {grade.sas_score?.toFixed(0) || '-'}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">
                              {grade.final_score.toFixed(0)}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-center">
                              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                                grade.predikat === 'A' ? 'bg-green-100 text-green-800' :
                                grade.predikat === 'B' ? 'bg-blue-100 text-blue-800' :
                                grade.predikat === 'C' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {grade.predikat}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Attendance */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Kehadiran</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-700">Hadir</p>
                    <p className="text-2xl font-bold text-green-800">{reportCard.attendance.hadir}</p>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">Sakit</p>
                    <p className="text-2xl font-bold text-blue-800">{reportCard.attendance.sakit}</p>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-sm text-yellow-700">Izin</p>
                    <p className="text-2xl font-bold text-yellow-800">{reportCard.attendance.izin}</p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-sm text-red-700">Alpha</p>
                    <p className="text-2xl font-bold text-red-800">{reportCard.attendance.alpha}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end space-x-3">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition"
              >
                Tutup
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Download className="w-5 h-5" />
                <span>Cetak PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
