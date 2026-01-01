import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { Award, TrendingUp, BookOpen, BarChart3 } from 'lucide-react'

interface Grade {
  id: string
  student_id: string
  subject_id: string
  grade_component_id: string
  score: number
  created_at: string
  subject: {
    name: string
  }
  gradeComponent: {
    name: string
    weight: number
  }
}

interface SubjectGrade {
  subject: string
  grades: {
    component: string
    weight: number
    score: number
  }[]
  finalScore: number
  average: number
}

interface Summary {
  totalSubjects: number
  averageScore: number
  highestScore: number
  lowestScore: number
}

export default function StudentGradesPage() {
  const [loading, setLoading] = useState(true)
  const [grades, setGrades] = useState<Grade[]>([])
  const [subjectGrades, setSubjectGrades] = useState<SubjectGrade[]>([])
  const [summary, setSummary] = useState<Summary>({
    totalSubjects: 0,
    averageScore: 0,
    highestScore: 0,
    lowestScore: 0
  })
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [selectedSemester, setSelectedSemester] = useState('all')

  useEffect(() => {
    fetchGrades()
  }, [])

  useEffect(() => {
    processGrades()
  }, [grades, selectedSubject, selectedSemester])

  const fetchGrades = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      // Fetch grades - use correct endpoint with student_id filter
      const response = await axios.get(`/api/grades/student-grades?student_id=${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setGrades(response.data.data)
      }
    } catch (error: any) {
      console.error('Error fetching grades:', error)
      toast.error('Gagal memuat data nilai')
    } finally {
      setLoading(false)
    }
  }

  const processGrades = () => {
    let filteredGrades = grades

    // Filter by subject
    if (selectedSubject !== 'all') {
      filteredGrades = filteredGrades.filter(g => g.subject.name === selectedSubject)
    }

    // Group by subject
    const grouped = filteredGrades.reduce((acc, grade) => {
      const subjectName = grade.subject.name
      if (!acc[subjectName]) {
        acc[subjectName] = []
      }
      acc[subjectName].push(grade)
      return acc
    }, {} as Record<string, Grade[]>)

    // Calculate final scores
    const processed: SubjectGrade[] = Object.entries(grouped).map(([subject, subjectGrades]) => {
      const gradesByComponent = subjectGrades.map(g => ({
        component: g.gradeComponent.name,
        weight: g.gradeComponent.weight,
        score: g.score
      }))

      // Calculate weighted average (final score)
      const totalWeight = gradesByComponent.reduce((sum, g) => sum + g.weight, 0)
      const finalScore = totalWeight > 0
        ? gradesByComponent.reduce((sum, g) => sum + (g.score * g.weight), 0) / totalWeight
        : 0

      // Calculate simple average
      const average = gradesByComponent.length > 0
        ? gradesByComponent.reduce((sum, g) => sum + g.score, 0) / gradesByComponent.length
        : 0

      return {
        subject,
        grades: gradesByComponent,
        finalScore: Math.round(finalScore * 100) / 100,
        average: Math.round(average * 100) / 100
      }
    })

    setSubjectGrades(processed)

    // Calculate summary
    if (processed.length > 0) {
      const finalScores = processed.map(s => s.finalScore)
      setSummary({
        totalSubjects: processed.length,
        averageScore: Math.round((finalScores.reduce((a, b) => a + b, 0) / finalScores.length) * 100) / 100,
        highestScore: Math.max(...finalScores),
        lowestScore: Math.min(...finalScores)
      })
    } else {
      setSummary({
        totalSubjects: 0,
        averageScore: 0,
        highestScore: 0,
        lowestScore: 0
      })
    }
  }

  const getGradeColor = (score: number) => {
    if (score >= 90) return 'text-green-600'
    if (score >= 80) return 'text-blue-600'
    if (score >= 70) return 'text-yellow-600'
    if (score >= 60) return 'text-orange-600'
    return 'text-red-600'
  }

  const getGradeBadge = (score: number) => {
    if (score >= 90) return { label: 'A', color: 'bg-green-100 text-green-800' }
    if (score >= 80) return { label: 'B', color: 'bg-blue-100 text-blue-800' }
    if (score >= 70) return { label: 'C', color: 'bg-yellow-100 text-yellow-800' }
    if (score >= 60) return { label: 'D', color: 'bg-orange-100 text-orange-800' }
    return { label: 'E', color: 'bg-red-100 text-red-800' }
  }

  const getUniqueSubjects = () => {
    const subjects = grades.map(g => g.subject.name)
    return Array.from(new Set(subjects))
  }

  if (loading) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Nilai' }, { label: 'Nilai Saya' }]}>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Nilai' }, { label: 'Nilai Saya' }]}>
      <div>
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Nilai Saya</h1>
          <p className="text-gray-600">Lihat nilai Anda per mata pelajaran</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Total Mata Pelajaran</p>
                <p className="text-3xl font-bold text-gray-900">{summary.totalSubjects}</p>
              </div>
              <BookOpen className="w-10 h-10 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Rata-rata Nilai</p>
                <p className={`text-3xl font-bold ${getGradeColor(summary.averageScore)}`}>
                  {summary.averageScore.toFixed(1)}
                </p>
              </div>
              <BarChart3 className="w-10 h-10 text-purple-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Nilai Tertinggi</p>
                <p className="text-3xl font-bold text-green-600">{summary.highestScore.toFixed(1)}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-1">Nilai Terendah</p>
                <p className="text-3xl font-bold text-red-600">{summary.lowestScore.toFixed(1)}</p>
              </div>
              <Award className="w-10 h-10 text-red-500" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            {/* Semester Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Semester
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Semua Semester</option>
                <option value="1">Semester 1</option>
                <option value="2">Semester 2</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grades List */}
        {subjectGrades.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Nilai</h3>
            <p className="text-gray-600">
              {selectedSubject !== 'all'
                ? 'Tidak ada nilai untuk mata pelajaran yang dipilih'
                : 'Belum ada nilai yang diinput oleh guru'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {subjectGrades.map((subjectGrade, index) => {
              const badge = getGradeBadge(subjectGrade.finalScore)
              
              return (
                <div key={index} className="bg-white rounded-lg shadow-md overflow-hidden">
                  {/* Subject Header */}
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <BookOpen className="w-6 h-6 text-white" />
                        <h3 className="text-xl font-bold text-white">{subjectGrade.subject}</h3>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-blue-100 text-sm">Nilai Akhir</p>
                          <p className="text-3xl font-bold text-white">{subjectGrade.finalScore}</p>
                        </div>
                        <span className={`px-4 py-2 rounded-lg text-lg font-bold ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Grades Table */}
                  <div className="p-6">
                    <div className="overflow-x-auto">
                      <table className="min-w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                              Komponen Nilai
                            </th>
                            <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                              Bobot
                            </th>
                            <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                              Nilai
                            </th>
                            <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                              Kontribusi
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {subjectGrade.grades.map((grade, idx) => {
                            const contribution = (grade.score * grade.weight) / 100
                            return (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm text-gray-900">
                                  {grade.component}
                                </td>
                                <td className="px-4 py-3 text-center text-sm text-gray-600">
                                  {grade.weight}%
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span className={`text-lg font-bold ${getGradeColor(grade.score)}`}>
                                    {grade.score}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-center text-sm text-gray-600">
                                  {contribution.toFixed(2)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                        <tfoot className="border-t-2 border-gray-300">
                          <tr className="bg-gray-50">
                            <td className="px-4 py-3 text-sm font-bold text-gray-900">
                              Total
                            </td>
                            <td className="px-4 py-3 text-center text-sm font-bold text-gray-900">
                              {subjectGrade.grades.reduce((sum, g) => sum + g.weight, 0)}%
                            </td>
                            <td className="px-4 py-3 text-center text-sm font-bold text-gray-900">
                              Rata-rata: {subjectGrade.average}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`text-lg font-bold ${getGradeColor(subjectGrade.finalScore)}`}>
                                {subjectGrade.finalScore}
                              </span>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Grade Legend */}
        {subjectGrades.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mt-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Keterangan Nilai</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded font-bold">A</span>
                <span className="text-sm text-gray-600">90 - 100 (Sangat Baik)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded font-bold">B</span>
                <span className="text-sm text-gray-600">80 - 89 (Baik)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded font-bold">C</span>
                <span className="text-sm text-gray-600">70 - 79 (Cukup)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded font-bold">D</span>
                <span className="text-sm text-gray-600">60 - 69 (Kurang)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-red-100 text-red-800 rounded font-bold">E</span>
                <span className="text-sm text-gray-600">0 - 59 (Sangat Kurang)</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
