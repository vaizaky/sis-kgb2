import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import {
  Save,
  FileText,
  CheckCircle,
  AlertCircle
} from 'lucide-react'

interface GradeComponent {
  id: string
  name: string
  component: string
  weight: number
}

interface Student {
  id: string
  full_name: string
  nisn: string
  nis: string
}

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

interface StudentGrade {
  student_id: string
  nf1?: string
  nf2?: string
  nf3?: string
  nf4?: string
  nf5?: string
  nf6?: string
  score: string
}

export default function GradeInputPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  // Filter states
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [gradeComponents, setGradeComponents] = useState<GradeComponent[]>([])
  
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [selectedComponent, setSelectedComponent] = useState('')
  const [selectedSemester, setSelectedSemester] = useState<'GANJIL' | 'GENAP'>('GANJIL')
  const [kkm, setKkm] = useState(75)
  
  // Data states
  const [students, setStudents] = useState<Student[]>([])
  const [grades, setGrades] = useState<StudentGrade[]>([])
  const [formatifMap, setFormatifMap] = useState<Record<string, number>>({})
  const [sbtsMap, setSbtsMap] = useState<Record<string, number>>({})
  const [sasMap, setSasMap] = useState<Record<string, number>>({})
  const [normatifMap, setNormatifMap] = useState<Record<string, number>>({})

  // Check if selected component is Formatif / SBTS / SAS
  const selectedComponentObj = gradeComponents.find(c => c.id === selectedComponent)
  const isFormatifComponent = selectedComponentObj?.component === 'FORMATIF'
  const isSbtsComponent = selectedComponentObj?.component === 'SBTS'
  const isSasComponent = selectedComponentObj?.component === 'SAS'

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedAssignment) {
      fetchStudents()
    }
  }, [selectedAssignment])

  useEffect(() => {
    if (selectedAssignment && selectedComponent && selectedAcademicYear) {
      fetchExistingGrades()
    }
  }, [selectedAssignment, selectedComponent, selectedAcademicYear, selectedSemester])

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      
      // Fetch academic years, teacher assignments, and grade components in parallel
      const requests = [
        axios.get('/api/academic/years?limit=100', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/teacher-assignments?limit=1000', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/grades/components', { headers: { Authorization: `Bearer ${token}` } })
      ]

      const [academicRes, assignmentRes, componentRes] = await Promise.all(requests)

      if (academicRes?.data?.success) {
        setAcademicYears(academicRes.data.data)
        const activeYear = academicRes.data.data.find((y: any) => y.is_active)
        if (activeYear) setSelectedAcademicYear(activeYear.id)
      }

      if (assignmentRes?.data?.success) {
        // Sort assignments by class name
        const sortedAssignments = assignmentRes.data.data.sort((a: Assignment, b: Assignment) => {
          return a.class.name.localeCompare(b.class.name)
        })
        setAssignments(sortedAssignments)
      }

      if (componentRes?.data?.success) setGradeComponents(componentRes.data.data)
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

      const response = await axios.get(
        `/api/users?role=STUDENT&class_id=${assignment.class.id}&limit=1000`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setStudents(response.data.data)
        // Initialize grades array (now supports NF1..NF6)
        const initialGrades = response.data.data.map((student: Student) => ({
          student_id: student.id,
          nf1: '',
          nf2: '',
          nf3: '',
          nf4: '',
          nf5: '',
          nf6: '',
          score: ''
        }))
        setGrades(initialGrades)
      }
    } catch (error) {
      console.error('Fetch students error:', error)
      toast.error('Gagal memuat data siswa')
    }
  }

  const fetchExistingGrades = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const assignment = assignments.find(a => a.id === selectedAssignment)
      
      if (!assignment) return

      const response = await axios.get(
        `/api/grades/student-grades?class_id=${assignment.class.id}&subject_id=${assignment.subject.id}&academic_year_id=${selectedAcademicYear}&semester=${selectedSemester}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const allGrades = response.data.data as any[]

        // Build maps for FORMATIF / SBTS / SAS so we can display rata-rata columns in SBTS/SAS views
        const newFormatif: Record<string, number> = {}
        const newSbts: Record<string, number> = {}
        const newSas: Record<string, number> = {}
        const newNormatif: Record<string, number> = {}

        allGrades.forEach(g => {
          const comp = g.grade_component?.component
          if (comp === 'FORMATIF') newFormatif[g.student_id] = g.score
          if (comp === 'SBTS') newSbts[g.student_id] = g.score
          if (comp === 'SAS') newSas[g.student_id] = g.score
          if (comp === 'NORMATIF') newNormatif[g.student_id] = g.score
        })

        setFormatifMap(newFormatif)
        setSbtsMap(newSbts)
        setSasMap(newSas)
        setNormatifMap(newNormatif)

        // Update grades array to show existing scores for the selected component
        // Preserve NF1..NF6 values if teacher already entered them (don't clear inputs on fetch)
        const updatedGrades = grades.map(grade => {
          const existing = allGrades.find(
            (g: any) => g.student_id === grade.student_id && g.grade_component_id === selectedComponent
          )
          const prev = grades.find(g => g.student_id === grade.student_id)
          return {
            ...grade,
            score: existing ? existing.score.toString() : '',
            nf1: prev?.nf1 || '',
            nf2: prev?.nf2 || '',
            nf3: prev?.nf3 || '',
            nf4: prev?.nf4 || '',
            nf5: prev?.nf5 || '',
            nf6: prev?.nf6 || ''
          }
        })
        setGrades(updatedGrades)
      }
    } catch (error) {
      console.error('Fetch existing grades error:', error)
    }
  }

  const handleScoreChange = (studentId: string, field: 'score' | 'nf1' | 'nf2' | 'nf3' | 'nf4' | 'nf5' | 'nf6', value: string) => {
    // Validate input
    if (value !== '' && (isNaN(Number(value)) || Number(value) < 0 || Number(value) > 100)) {
      return
    }

    setGrades(prev => prev.map(grade => {
      if (grade.student_id === studentId) {
        const updated = { ...grade, [field]: value }
        
        // Auto-calculate average for Formatif component (NF1-3 -> formatif/sbts)
        if (isFormatifComponent && (field === 'nf1' || field === 'nf2' || field === 'nf3' || field === 'nf4' || field === 'nf5' || field === 'nf6')) {
          const nf1 = field === 'nf1' ? value : updated.nf1 || ''
          const nf2 = field === 'nf2' ? value : updated.nf2 || ''
          const nf3 = field === 'nf3' ? value : updated.nf3 || ''
          const nf4 = field === 'nf4' ? value : updated.nf4 || ''
          const nf5 = field === 'nf5' ? value : updated.nf5 || ''
          const nf6 = field === 'nf6' ? value : updated.nf6 || ''

          // Calculate average of NF1-3 if present
          if (nf1 && nf2 && nf3) {
            const avg = (parseFloat(nf1) + parseFloat(nf2) + parseFloat(nf3)) / 3
            updated.score = avg.toFixed(2)
          } else {
            updated.score = ''
          }

          // Note: Rata-rata NF SAS (NF1-6) is not stored in 'score' but computed on render and saved as SAS when saving
        }
        
        return updated
      }
      return grade
    }))
  }

  const fetchGradeMaps = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const assignment = assignments.find(a => a.id === selectedAssignment)
      if (!assignment) return

      const response = await axios.get(
        `/api/grades/student-grades?class_id=${assignment.class.id}&subject_id=${assignment.subject.id}&academic_year_id=${selectedAcademicYear}&semester=${selectedSemester}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (response.data.success) {
        const allGrades = response.data.data as any[]
        const newFormatif: Record<string, number> = {}
        const newSbts: Record<string, number> = {}
        const newSas: Record<string, number> = {}
        const newNormatif: Record<string, number> = {}

        allGrades.forEach(g => {
          const comp = g.grade_component?.component
          if (comp === 'FORMATIF') newFormatif[g.student_id] = g.score
          if (comp === 'SBTS') newSbts[g.student_id] = g.score
          if (comp === 'SAS') newSas[g.student_id] = g.score
          if (comp === 'NORMATIF') newNormatif[g.student_id] = g.score
        })

        setFormatifMap(newFormatif)
        setSbtsMap(newSbts)
        setSasMap(newSas)
        setNormatifMap(newNormatif)
      }
    } catch (err) {
      console.error('Fetch grade maps error:', err)
    }
  }

  const handleSaveGrades = async () => {
    if (!selectedAcademicYear || !selectedAssignment || !selectedComponent) {
      toast.error('Pilih tahun ajaran, kelas & mata pelajaran, dan komponen nilai terlebih dahulu')
      return
    }

    const assignment = assignments.find(a => a.id === selectedAssignment)
    if (!assignment) return

    // Prepare grades to save
    let gradesPayload: any[] = []

    if (isFormatifComponent) {
      // For formatif, hanya simpan nilai formatif saja (rata-rata NF1-3)
      // SBTS dan SAS akan diinput manual oleh guru saat ujian dilaksanakan
      const anyHaveNF123 = grades.some(g => g.nf1 && g.nf2 && g.nf3)
      if (!anyHaveNF123) {
        toast.error('Untuk komponen Formatif, harap isi semua nilai NF1, NF2, dan NF3 minimal untuk satu siswa')
        return
      }

      grades.forEach(g => {
        if (g.nf1 && g.nf2 && g.nf3) {
          const avg3 = (parseFloat(g.nf1) + parseFloat(g.nf2) + parseFloat(g.nf3)) / 3
          gradesPayload.push({
            student_id: g.student_id,
            subject_id: assignment.subject.id,
            academic_year_id: selectedAcademicYear,
            grade_component_id: selectedComponent,
            semester: selectedSemester,
            score: parseFloat(avg3.toFixed(2))
          })
        }
      })

      if (gradesPayload.length === 0) {
        toast.error('Tidak ada nilai formatif yang valid untuk disimpan')
        return
      }
    } else {
      // Non-formatif: save directly based on score
      const gradesToSave = grades.filter(g => g.score !== '')
      if (gradesToSave.length === 0) {
        toast.error('Tidak ada nilai yang diinput')
        return
      }

      gradesPayload = gradesToSave.map(grade => ({
        student_id: grade.student_id,
        subject_id: assignment.subject.id,
        academic_year_id: selectedAcademicYear,
        grade_component_id: selectedComponent,
        semester: selectedSemester,
        score: parseFloat(grade.score)
      }))
    }

    setSaving(true)

    try {
      const token = localStorage.getItem('accessToken')

      const response = await axios.post(
        '/api/grades/student-grades/bulk',
        { grades: gradesPayload },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const result = response.data.data
        const uniqueStudents = new Set(gradesPayload.map(g => g.student_id)).size
        toast.success(`Berhasil menyimpan nilai untuk ${uniqueStudents} siswa (${result.success} entri tersimpan)`)
        if (result.failed > 0) {
          toast.error(`${result.failed} nilai gagal disimpan`)
        }

        // Refresh only derived maps so NF inputs remain visible for teachers
        await fetchGradeMaps()

        // If user was editing a non-formatif component, refresh the table values
        if (!isFormatifComponent) {
          fetchExistingGrades()
        }
      }
    } catch (error: any) {
      console.error('Save grades error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan nilai')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[
        { label: 'Nilai' },
        { label: 'Input Nilai' }
      ]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  const canShowTable = selectedAcademicYear && selectedAssignment && selectedComponent

  return (
    <TeacherLayout breadcrumbs={[
      { label: 'Nilai' },
      { label: 'Input Nilai' }
    ]}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Input Nilai Siswa</h1>
        <p className="text-sm text-gray-600 mt-1">Input nilai per komponen untuk siswa</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Filter Data</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

          <div className="md:col-span-2 lg:col-span-1">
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

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Komponen Nilai <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedComponent}
              onChange={(e) => setSelectedComponent(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Pilih Komponen</option>
              {gradeComponents.map((component) => (
                <option key={component.id} value={component.id}>
                  {component.name} ({component.weight}%)
                </option>
              ))}
            </select>
          </div>
        </div>

        {!canShowTable && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <p className="text-sm text-yellow-700">
                Pilih semua filter untuk menampilkan tabel input nilai
              </p>
            </div>
          </div>
        )}

        {isFormatifComponent && canShowTable && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-700">
                <p className="font-semibold mb-1">Komponen Formatif (40%)</p>
                <p>Nilai Formatif diambil dari beberapa pengambilan nilai (NF1..NF6). Rata-rata NF SBTS (NF1-3) akan otomatis dihitung dan digunakan untuk gabungan nilai SBTS; Rata-rata NF SAS dihitung dari NF1..NF6 dan digunakan untuk gabungan nilai SAS di setiap semester.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Grade Input Table */}
      {canShowTable && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Daftar Nilai Siswa</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Total: {students.length} siswa | KKM: {kkm}
                </p>
              </div>
              <button
                onClick={handleSaveGrades}
                disabled={saving}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-5 h-5" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Nilai'}</span>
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
                    NISN
                  </th>

                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nama Siswa
                  </th>

                  {isFormatifComponent ? (
                    <>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NF1 (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NF2 (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NF3 (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NF4 (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NF5 (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NF6 (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-blue-50">
                        Rata-rata NF SBTS
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-blue-50">
                        Rata-rata NF SAS
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </>
                  ) : isSbtsComponent ? (
                    <>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-blue-50">
                        Rata-rata NF SBTS
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NILAI SBTS
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </>
                  ) : isSasComponent ? (
                    <>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider bg-blue-50">
                        Rata-rata NF SAS
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NILAI SAS
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Nilai (0-100)
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={isFormatifComponent ? 13 : 6} className="px-6 py-8 text-center text-gray-500">
                      <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p>Tidak ada siswa di kelas ini</p>
                    </td>
                  </tr>
                ) : (
                  students.map((student, index) => {
                    const grade = grades.find(g => g.student_id === student.id)
                    const hasValue = grade && grade.score !== ''
                    const score = grade?.score ? parseFloat(grade.score) : 0
                    const isPass = score >= kkm
                    
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {index + 1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {student.nisn || '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {student.full_name}
                        </td>
                        {isFormatifComponent ? (
                          <>
                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.nf1 || ''}
                                onChange={(e) => handleScoreChange(student.id, 'nf1', e.target.value)}
                                placeholder="0-100"
                                className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </td>
                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.nf2 || ''}
                                onChange={(e) => handleScoreChange(student.id, 'nf2', e.target.value)}
                                placeholder="0-100"
                                className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </td>
                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.nf3 || ''}
                                onChange={(e) => handleScoreChange(student.id, 'nf3', e.target.value)}
                                placeholder="0-100"
                                className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </td>

                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.nf4 || ''}
                                onChange={(e) => handleScoreChange(student.id, 'nf4', e.target.value)}
                                placeholder="0-100"
                                className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </td>

                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.nf5 || ''}
                                onChange={(e) => handleScoreChange(student.id, 'nf5', e.target.value)}
                                placeholder="0-100"
                                className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </td>

                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.nf6 || ''}
                                onChange={(e) => handleScoreChange(student.id, 'nf6', e.target.value)}
                                placeholder="0-100"
                                className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            </td>

                            <td className="px-6 py-4 text-center bg-blue-50">
                              <div className={`font-semibold ${hasValue && !isPass ? 'text-red-600' : 'text-blue-600'}`}>
                                {grade?.score || '-'}
                              </div>
                            </td>

                            <td className="px-6 py-4 text-center bg-blue-50">
                              <div className="font-semibold text-blue-600">
                                { (grade && grade.nf1 && grade.nf2 && grade.nf3 && grade.nf4 && grade.nf5 && grade.nf6)
                                  ? ((parseFloat(grade.nf1) + parseFloat(grade.nf2) + parseFloat(grade.nf3) + parseFloat(grade.nf4) + parseFloat(grade.nf5) + parseFloat(grade.nf6)) / 6).toFixed(2)
                                  : '-' }
                              </div>
                            </td>
                          </>
                        ) : isSbtsComponent ? (
                          <>
                            <td className="px-6 py-4 text-center bg-blue-50">
                              <div className="font-semibold text-blue-600">
                                { formatifMap[student.id] !== undefined ? formatifMap[student.id].toFixed(2) : '-' }
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.score || ''}
                                onChange={(e) => handleScoreChange(student.id, 'score', e.target.value)}
                                placeholder="0-100"
                                className={`w-24 px-3 py-2 border rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                                  hasValue && !isPass ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                }`}
                              />
                            </td>
                          </>
                        ) : isSasComponent ? (
                          <>
                            <td className="px-6 py-4 text-center bg-blue-50">
                              <div className="font-semibold text-blue-600">
                                {/* Menampilkan rata-rata NF SAS dari NF1-6 jika ada di formatif */}
                                {(() => {
                                  // Cari grade formatif untuk siswa ini
                                  const formatifGrade = grades.find(g => g.student_id === student.id)
                                  if (formatifGrade && formatifGrade.nf1 && formatifGrade.nf2 && formatifGrade.nf3 && 
                                      formatifGrade.nf4 && formatifGrade.nf5 && formatifGrade.nf6) {
                                    const avg = (parseFloat(formatifGrade.nf1) + parseFloat(formatifGrade.nf2) + 
                                                parseFloat(formatifGrade.nf3) + parseFloat(formatifGrade.nf4) + 
                                                parseFloat(formatifGrade.nf5) + parseFloat(formatifGrade.nf6)) / 6
                                    return avg.toFixed(2)
                                  }
                                  return '-'
                                })()}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={grade?.score || ''}
                                onChange={(e) => handleScoreChange(student.id, 'score', e.target.value)}
                                placeholder="0-100"
                                className={`w-24 px-3 py-2 border rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                                  hasValue && !isPass ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                }`}
                              />
                            </td>
                          </>
                        ) : (
                          <td className="px-6 py-4 text-center">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={grade?.score || ''}
                              onChange={(e) => handleScoreChange(student.id, 'score', e.target.value)}
                              placeholder="0-100"
                              className={`w-24 px-3 py-2 border rounded-lg text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                                hasValue && !isPass ? 'border-red-300 bg-red-50' : 'border-gray-300'
                              }`}
                            />
                          </td>
                        )}
                        <td className="px-6 py-4 text-center">
                          {hasValue ? (
                            isPass ? (
                              isSbtsComponent ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                  Tuntas
                                </span>
                              ) : isSasComponent ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                  Tercapai
                                </span>
                              ) : (
                                <CheckCircle className="w-5 h-5 text-green-600 mx-auto" />
                              )
                            ) : (
                              isSbtsComponent ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                  Belum Tuntas
                                </span>
                              ) : isSasComponent ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                                  Belum Tercapai
                                </span>
                              ) : (
                                <AlertCircle className="w-5 h-5 text-red-600 mx-auto" />
                              )
                            )
                          ) : (
                            <span className="text-gray-400 text-xs">-</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </TeacherLayout>
  )
}
