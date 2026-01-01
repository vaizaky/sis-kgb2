import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  Search,
  Filter,
  BarChart3,
  Award,
  TrendingUp,
  Download
} from 'lucide-react'

interface Assignment {
  id: string
  subject: {
    id: string
    code: string
    name: string
  }
  class: {
    id: string
    name: string
    level: number
  }
  kkm: number
}

interface AcademicYear {
  id: string
  name: string
  is_active: boolean
}

interface GradeComponent {
  id: string
  name: string
  component: string
  weight: number
}

interface StudentRecap {
  student: {
    id: string
    full_name: string
    nis: string
    nisn: string
  }
  formatif: number | null
  sbts: number | null
  sas: number | null
  final_score: number
  predikat: string
}

export default function GradeRecapPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)

  // Filter states
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [gradeComponents, setGradeComponents] = useState<GradeComponent[]>([])

  const [selectedAcademicYear, setSelectedAcademicYear] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [selectedSemester, setSelectedSemester] = useState<'GANJIL' | 'GENAP'>('GANJIL')
  const [kkm, setKkm] = useState(75)

  // Data states
  const [recapData, setRecapData] = useState<StudentRecap[]>([])

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedAssignment && selectedAcademicYear) {
      fetchRecapData()
    }
  }, [selectedAssignment, selectedAcademicYear, selectedSemester])

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      if (!token) {
        navigate('/login')
        return
      }

      const [academicRes, assignmentRes, componentRes] = await Promise.all([
        axios.get('/api/academic/years?limit=100', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/teacher-assignments?limit=1000', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/grades/components', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      if (academicRes?.data?.success) {
        setAcademicYears(academicRes.data.data)
        const activeYear = academicRes.data.data.find((y: any) => y.is_active)
        if (activeYear) setSelectedAcademicYear(activeYear.id)
      }

      if (assignmentRes?.data?.success) {
        const sortedAssignments = assignmentRes.data.data.sort((a: Assignment, b: Assignment) => {
          return a.class.name.localeCompare(b.class.name)
        })
        setAssignments(sortedAssignments)
      }

      if (componentRes?.data?.success) {
        setGradeComponents(componentRes.data.data)
      }
    } catch (error) {
      console.error('Fetch initial data error:', error)
      toast.error('Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  const fetchRecapData = async () => {
    setSearching(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      // Fetch fresh assignment data to get latest KKM
      const assignmentResponse = await axios.get(
        `/api/teacher-assignments/${selectedAssignment}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (!assignmentResponse.data.success) return

      const assignment = assignmentResponse.data.data

      // Set KKM from fresh assignment data
      setKkm(assignment.kkm)

      // Fetch all student grades for this class, subject, academic year, and semester
      const response = await axios.get('/api/grades/student-grades', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          class_id: assignment.class.id,
          subject_id: assignment.subject.id,
          academic_year_id: selectedAcademicYear,
          semester: selectedSemester,
          limit: 1000
        }
      })

      if (response.data.success) {
        const grades = response.data.data

        // Group grades by student
        const studentGrades: Record<string, any> = {}

        grades.forEach((grade: any) => {
          if (!studentGrades[grade.student_id]) {
            studentGrades[grade.student_id] = {
              student: grade.student,
              formatif: null,
              sbts: null,
              sas: null
            }
          }

          const component = grade.grade_component.component
          if (component === 'FORMATIF') {
            studentGrades[grade.student_id].formatif = grade.score
          } else if (component === 'SBTS') {
            studentGrades[grade.student_id].sbts = grade.score
          } else if (component === 'SAS') {
            studentGrades[grade.student_id].sas = grade.score
          }
        })

        // Calculate final scores and predikat
        const recap: StudentRecap[] = Object.values(studentGrades).map((data: any) => {
          let finalScore = 0
          let totalWeight = 0

          gradeComponents.forEach(component => {
            let score = null
            if (component.component === 'FORMATIF') score = data.formatif
            else if (component.component === 'SBTS') score = data.sbts
            else if (component.component === 'SAS') score = data.sas

            if (score !== null) {
              finalScore += score * (component.weight / 100)
              totalWeight += component.weight
            }
          })

          // Normalize if total weight is not 100
          if (totalWeight > 0 && totalWeight !== 100) {
            finalScore = (finalScore / totalWeight) * 100
          }

          // Calculate predikat
          let predikat = 'D'
          if (finalScore >= 90) predikat = 'A'
          else if (finalScore >= 80) predikat = 'B'
          else if (finalScore >= 70) predikat = 'C'

          return {
            student: data.student,
            formatif: data.formatif,
            sbts: data.sbts,
            sas: data.sas,
            final_score: Math.round(finalScore * 100) / 100,
            predikat
          }
        })

        // Sort by student name
        recap.sort((a, b) => a.student.full_name.localeCompare(b.student.full_name))

        setRecapData(recap)

        if (recap.length === 0) {
          toast('Belum ada nilai untuk filter yang dipilih', { icon: 'ℹ️' })
        }
      }
    } catch (error: any) {
      console.error('Fetch recap error:', error)
      toast.error('Gagal memuat data rekap')
    } finally {
      setSearching(false)
    }
  }

  const getPredikatColor = (predikat: string) => {
    switch (predikat) {
      case 'A':
        return 'bg-green-100 text-green-800'
      case 'B':
        return 'bg-blue-100 text-blue-800'
      case 'C':
        return 'bg-yellow-100 text-yellow-800'
      case 'D':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatistics = () => {
    if (recapData.length === 0) return null

    const avgFinal = recapData.reduce((sum, data) => sum + data.final_score, 0) / recapData.length
    const passed = recapData.filter(data => data.final_score >= kkm).length
    const failed = recapData.length - passed
    const passPercentage = (passed / recapData.length) * 100

    const predikatCount = {
      A: recapData.filter(d => d.predikat === 'A').length,
      B: recapData.filter(d => d.predikat === 'B').length,
      C: recapData.filter(d => d.predikat === 'C').length,
      D: recapData.filter(d => d.predikat === 'D').length
    }

    return {
      avgFinal: Math.round(avgFinal * 100) / 100,
      passed,
      failed,
      passPercentage: Math.round(passPercentage * 100) / 100,
      predikatCount
    }
  }

  const stats = getStatistics()

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Nilai' },
        { label: 'Rekap Nilai' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Nilai' },
      { label: 'Rekap Nilai' }
    ]}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Rekap Nilai</h1>
        <p className="text-sm text-gray-600 mt-1">Lihat rekap nilai siswa per mata pelajaran</p>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center space-x-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Filter Data</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kelas & Mata Pelajaran <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedAssignment}
              onChange={(e) => setSelectedAssignment(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Pilih Kelas & Mata Pelajaran</option>
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.class.name} - {assignment.subject.name} (KKM: {assignment.kkm})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-blue-600 font-medium">Rata-rata</p>
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-700">{stats.avgFinal}</p>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-green-600 font-medium">Lulus</p>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-green-700">{stats.passed}</p>
            <p className="text-xs text-green-600 mt-1">{stats.passPercentage}%</p>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-red-600 font-medium">Tidak Lulus</p>
              <Award className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-2xl font-bold text-red-700">{stats.failed}</p>
            <p className="text-xs text-red-600 mt-1">{100 - stats.passPercentage}%</p>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-purple-600 font-medium">Predikat</p>
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="font-bold text-green-700">A: {stats.predikatCount.A}</span>
              <span className="font-bold text-blue-700">B: {stats.predikatCount.B}</span>
            </div>
            <div className="flex items-center space-x-2 text-xs mt-1">
              <span className="font-bold text-yellow-700">C: {stats.predikatCount.C}</span>
              <span className="font-bold text-red-700">D: {stats.predikatCount.D}</span>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-600 font-medium">KKM</p>
            </div>
            <p className="text-2xl font-bold text-gray-700">{kkm}</p>
          </div>
        </div>
      )}

      {/* Recap Table */}
      {recapData.length > 0 ? (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Rekap Nilai Siswa</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Total: {recapData.length} siswa
                </p>
              </div>
              <button
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                title="Export ke Excel (Coming Soon)"
              >
                <Download className="w-5 h-5" />
                <span>Export</span>
              </button>
            </div>
          </div>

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
                    Formatif<br/>(40%)
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    SBTS<br/>(30%)
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    SAS<br/>(30%)
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nilai Akhir
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Predikat
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recapData.map((data, index) => {
                  const isPass = data.final_score >= kkm

                  return (
                    <tr key={data.student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {data.student.nis || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {data.student.full_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                        {data.formatif !== null ? data.formatif : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                        {data.sbts !== null ? data.sbts : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                        {data.sas !== null ? data.sas : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold ${
                          isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {data.final_score}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold ${getPredikatColor(data.predikat)}`}>
                          {data.predikat}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {isPass ? 'Lulus' : 'Tidak Lulus'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : selectedAssignment ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <BarChart3 className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 mb-2">Belum ada data rekap nilai</p>
          <p className="text-sm text-gray-500">
            Silakan input nilai terlebih dahulu di menu Input Nilai
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Search className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">Pilih kelas dan mata pelajaran untuk melihat rekap</p>
        </div>
      )}
    </TeacherLayout>
  )
}
