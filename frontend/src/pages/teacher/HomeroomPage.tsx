import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout' 

type InitialView = 'access' | 'reports' | 'both'

interface HomeroomPageProps {
  initialView?: InitialView
}

export default function HomeroomPage({ initialView = 'both' }: HomeroomPageProps) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [classes, setClasses] = useState<any[]>([])
  const [selectedClass, setSelectedClass] = useState('')
  const [students, setStudents] = useState<any[]>([])
  const [academicYears, setAcademicYears] = useState<any[]>([])
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('')
  const [selectedSemester, setSelectedSemester] = useState('GANJIL' as 'GANJIL'|'GENAP')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')

  // Exam permissions
  const [examType, setExamType] = useState('QUIZ')
  const [permissions, setPermissions] = useState<Record<string, { allowed: boolean; reason?: string }>>({})

  useEffect(() => {
    fetchInitial()
  }, [])
  useEffect(() => {
    if (selectedClass) {
      fetchStudents()
      fetchPermissions()
    }
    // reset to first page when class/filters change
    setPage(1)
  }, [selectedClass, examType, selectedAcademicYear, selectedSemester])

  // Debounce search
  useEffect(() => {
    const id = setTimeout(() => setSearchDebounced(search), 300)
    return () => clearTimeout(id)
  }, [search])

  useEffect(() => {
    if (selectedClass) fetchStudents()
  }, [page, perPage, searchDebounced])

  const fetchInitial = async () => {
    try {
      const token = localStorage.getItem('accessToken')

      // First try to fetch classes where current teacher is homeroom (to auto-select)
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const myClassRes = user?.id ? await axios.get(`/api/classes?homeroom_teacher_id=${user.id}`, { headers: { Authorization: `Bearer ${token}` } }) : null

      // Also fetch academic years and fallback classes list
      const yearsRes = await axios.get('/api/academic/years', { headers: { Authorization: `Bearer ${token}` } })

      if (myClassRes?.data?.success && Array.isArray(myClassRes.data.data) && myClassRes.data.data.length > 0) {
        setClasses(myClassRes.data.data)
        // Prefer homeroom class in active academic year, fallback to first
        const activeClass = myClassRes.data.data.find((c: any) => c.academic_year?.is_active) || myClassRes.data.data[0]
        setSelectedClass(activeClass.id)
      } else {
        // fallback: fetch all classes (for admins or teachers without homeroom)
        const clsRes = await axios.get('/api/classes', { headers: { Authorization: `Bearer ${token}` } })
        if (clsRes.data?.success) {
          setClasses(clsRes.data.data)
          // if teacher has a homeroom class anywhere in the list, auto-select it (prefer active year)
          const myClassList = clsRes.data.data.filter((c: any) => c.homeroom_teacher_id === user?.id)
          const activeClass = myClassList.find((c: any) => c.academic_year?.is_active) || myClassList[0]
          if (activeClass) setSelectedClass(activeClass.id)
        }
      }

      if (yearsRes.data?.success) {
        setAcademicYears(yearsRes.data.data)
        // default to active academic year if available
        const active = yearsRes.data.data.find((y: any) => y.is_active)
        if (active) setSelectedAcademicYear(active.id)
      }
    } catch (error) {
      console.error(error)
      toast.error('Gagal memuat data awal')
    }
  }

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      // role should be uppercase to match backend Role enum
      const url = new URL('/api/users')
      url.searchParams.set('class_id', selectedClass)
      url.searchParams.set('role', 'STUDENT')
      url.searchParams.set('limit', String(perPage))
      url.searchParams.set('page', String(page))
      if (searchDebounced) url.searchParams.set('search', searchDebounced)

      const res = await axios.get(url.toString(), { headers: { Authorization: `Bearer ${token}` } })
      if (res.data?.success) {
        setStudents(res.data.data)
        setTotal(res.data.meta?.total || 0)
      }
    } catch (error) {
        console.error('fetchStudents error:', error)
        const msg = (error as any)?.response?.data?.message || (error as any)?.message || 'Gagal memuat siswa'
        toast.error(msg)
    }
  }

  const fetchPermissions = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      let url = `/api/homeroom/exam-permissions?class_id=${selectedClass}&exam_type=${examType}&semester=${selectedSemester}`
      if (selectedAcademicYear) url += `&academic_year_id=${selectedAcademicYear}`
      const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } })
      if (res.data.success) {
        // backend returns { academic_year, semester, data }
        const rows = Array.isArray(res.data.data) ? res.data.data : (res.data.data?.data || [])
        const map: Record<string, { allowed: boolean; reason?: string }> = {}
        rows.forEach((r: any) => { map[r.student.id] = { allowed: r.allowed, reason: r.reason } })
        setPermissions(map)
      }
    } catch (error) {
      console.error('fetchPermissions error:', error)
      const msg = (error as any)?.response?.data?.message || (error as any)?.message || 'Gagal memuat izin ujian'
      toast.error(msg)
    }
  }

  const handleGenerateReport = async (studentId: string) => {
    if (!selectedAcademicYear) { toast.error('Pilih tahun ajaran'); return }
    try {
      const token = localStorage.getItem('accessToken')
      await axios.post('/api/grades/report-grades/generate', {
        student_id: studentId,
        academic_year_id: selectedAcademicYear,
        semester: selectedSemester
      }, { headers: { Authorization: `Bearer ${token}` } })
      toast.success('Raport berhasil digenerate')
    } catch (error: any) {
      console.error(error)
      toast.error(error.response?.data?.message || 'Gagal generate raport')
    }
  }

  const handleViewReport = async (studentId: string) => {
    if (!selectedAcademicYear) { toast.error('Pilih tahun ajaran'); return }
    try {
      const token = localStorage.getItem('accessToken')
      const res = await axios.get(`/api/grades/report-card?student_id=${studentId}&academic_year_id=${selectedAcademicYear}&semester=${selectedSemester}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.data.success) {
        // open report in new window or modal. For now open new tab with printable route if available
        const w = window.open('', '_blank')
        w?.document.write('<pre>' + JSON.stringify(res.data.data, null, 2) + '</pre>')
      }
    } catch (error: any) {
      console.error(error)
      toast.error('Gagal memuat raport')
    }
  }

  const handleSavePermissions = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      // build permissions payload array
      const permsPayload = Object.entries(permissions).map(([student_id, p]) => ({ student_id, allowed: (p as any).allowed, reason: (p as any).reason }))
      if (permsPayload.length === 0) { toast.success('Tidak ada perubahan'); return }
      await axios.post('/api/homeroom/exam-permissions', { permissions: permsPayload, exam_type: examType, academic_year_id: selectedAcademicYear, semester: selectedSemester }, { headers: { Authorization: `Bearer ${token}` } })

      toast.success('Izin ujian berhasil disimpan')
    } catch (error: any) {
      console.error(error)
      toast.error('Gagal menyimpan izin ujian')
    }
  }

  return (
    <TeacherLayout breadcrumbs={[{ label: 'Akses Ujian' }]}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Akses Ujian{selectedClass ? ` - ${classes.find(c => c.id === selectedClass)?.name || ''}` : ''}</h1>
        <p className="text-sm text-gray-600 mt-1">Kelola akses ujian untuk siswa di kelas Anda — izinkan atau tolak akses serta tambahkan keterangan yang akan terlihat pada akun siswa jika ditolak.</p>
      </div>





      {/* Izin Ujian */}
      {initialView !== 'reports' && (
        <div className="bg-white rounded-lg shadow-md p-6">


          <h2 className="text-lg font-semibold mb-2">Izin Ujian {selectedAcademicYear ? `(${academicYears.find(y => y.id === selectedAcademicYear)?.name || ''})` : '(Tahun Ajaran Aktif)'} - {selectedSemester}</h2>
          <div className="mb-4">
            <div className="flex items-start justify-between mb-4">
              <p className="text-sm text-gray-500">Catatan: Jika wali kelas menolak akses siswa, maka ujian tidak akan terlihat atau dapat diikuti oleh siswa; alasan penolakan akan ditampilkan pada akun siswa.</p>
              <div className="ml-4">
                <button onClick={handleSavePermissions} className="px-3 py-1 bg-blue-600 text-white rounded text-sm">Simpan Izin</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tahun Ajaran</label>
                <select value={selectedAcademicYear} onChange={(e) => setSelectedAcademicYear(e.target.value)} className="w-full px-4 py-2 border rounded">
                  <option value="">Pilih Tahun Ajaran</option>
                  {academicYears.map(y => (<option key={y.id} value={y.id}>{y.name}{y.is_active ? ' (Aktif)' : ''}</option>))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Semester</label>
                <select value={selectedSemester} onChange={(e) => setSelectedSemester(e.target.value as any)} className="w-full px-4 py-2 border rounded">
                  <option value="GANJIL">Ganjil</option>
                  <option value="GENAP">Genap</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Ujian</label>
                <select value={examType} onChange={(e) => setExamType(e.target.value)} className="w-full px-4 py-2 border rounded">
                  <option value="QUIZ">Quiz</option>
                  <option value="SBTS">SBTS</option>
                  <option value="SAS">SAS</option>
                </select>
              </div>
            </div>
          </div>

          {/* Controls: pilih kelas (if needed), tampilkan, cari */}
          <div className="mb-4">
            <div className="flex items-center space-x-4">
              {!selectedClass ? (
                <div className="w-80">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Pilih Kelas</label>
                  <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="w-full px-4 py-2 border rounded">
                    <option value="">Pilih Kelas</option>
                    {classes.map(c => (<option key={c.id} value={c.id}>{c.name}{c.academic_year ? ` - ${c.academic_year.name}` : ''}</option>))}
                  </select>
                </div>
              ) : (
                <div className="text-sm text-gray-700">Kelas: <span className="font-medium">{classes.find(c => c.id === selectedClass)?.name || ''}</span></div>
              )}

              <div className="w-40 flex items-center">
                <label className="text-sm font-medium text-gray-700 mr-3">Tampilkan</label>
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="w-24 px-3 py-2 border rounded">
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={35}>35</option>
                </select>
              </div>

              <div className="flex-1 flex items-center">
                <label className="text-sm font-medium text-gray-700 mr-3">Cari Siswa</label>
                <div className="relative flex-1">
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari NISN atau nama..." className="w-full pl-10 pr-4 py-2 border rounded" />
                  {/* optional search icon */}
                  <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {!selectedClass && (
              <div className="p-6 text-center text-gray-500">Silakan pilih kelas untuk melihat dan mengatur izin ujian.</div>
            )}

            {selectedClass && students.length === 0 && (
              <div className="p-6 text-center text-gray-500">Tidak ada siswa di kelas ini.</div>
            )}

            {selectedClass && students.length > 0 && (
              <>
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-2 text-left">No</th>
                      <th className="px-4 py-2 text-left">NISN</th>
                      <th className="px-4 py-2 text-left">Nama</th>
                      <th className="px-4 py-2 text-left">Izinkan/Tolak</th>
                      <th className="px-4 py-2 text-left">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s: any, i: number) => (
                      <tr key={s.id} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-3">{(page-1)*perPage + i + 1}</td>
                        <td className="px-4 py-3">{s.nisn || '-'}</td>
                        <td className="px-4 py-3">{s.full_name}</td>
                        <td className="px-4 py-3">
                          <label className="inline-flex items-center">
                            <input type="checkbox" checked={permissions[s.id]?.allowed ?? true} onChange={(e) => setPermissions((prev: Record<string, { allowed: boolean; reason?: string }>) => ({ ...prev, [s.id]: { ...(prev[s.id] || { allowed: true }), allowed: e.target.checked } }))} />
                            <span className="ml-2">Izinkan</span>
                          </label>
                        </td>
                        <td className="px-4 py-3">
                          <input placeholder="Keterangan (opsional)" value={permissions[s.id]?.reason || ''} onChange={(e) => setPermissions((prev: Record<string, { allowed: boolean; reason?: string }>) => ({ ...prev, [s.id]: { ...(prev[s.id] || { allowed: true }), reason: e.target.value } }))} className="w-full px-3 py-2 border rounded" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 flex items-center justify-between">
                  <div className="text-sm text-gray-600">Menampilkan {(page-1)*perPage + 1} - {(page-1)*perPage + students.length} dari {total} siswa</div>
                  <div className="flex items-center space-x-2">
                    <button disabled={page <= 1} onClick={() => setPage(page-1)} className="px-3 py-1 border rounded disabled:opacity-50">Prev</button>
                    {[...Array(Math.max(1, Math.ceil(total / perPage)))].map((_, idx) => (
                      <button key={idx} onClick={() => setPage(idx+1)} className={`px-3 py-1 border rounded ${page === idx+1 ? 'bg-blue-600 text-white' : 'bg-white'}`}>{idx+1}</button>
                    ))}
                    <button disabled={page >= Math.ceil(total / perPage)} onClick={() => setPage(page+1)} className="px-3 py-1 border rounded disabled:opacity-50">Next</button>
                  </div>
                </div>
              </>
            )}
          </div>


        </div>
      )}
    </TeacherLayout>
  )
}
