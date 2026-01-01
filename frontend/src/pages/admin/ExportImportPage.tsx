import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import AdminLayout from '../../components/layout/AdminLayout'
import {
  Download,
  Upload,
  FileSpreadsheet,
  Users,
  GraduationCap,
  AlertCircle
} from 'lucide-react'

export default function ExportImportPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [teacherFile, setTeacherFile] = useState<File | null>(null)
  const [studentFile, setStudentFile] = useState<File | null>(null)

  const handleExport = async (type: 'teachers' | 'students') => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      
      const response = await axios.get(
        `/api/users/export/${type}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      )

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `data-${type === 'teachers' ? 'guru' : 'siswa'}-${Date.now()}.xlsx`)
      document.body.appendChild(link)
      link.click()
      link.remove()

      toast.success(`Data ${type === 'teachers' ? 'guru' : 'siswa'} berhasil diexport`)
    } catch (error: any) {
      console.error('Export error:', error)
      toast.error('Gagal export data')
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadTemplate = async (type: 'teachers' | 'students') => {
    try {
      const token = localStorage.getItem('accessToken')
      
      const response = await axios.get(
        `/api/users/template/${type}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      )

      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `template-import-${type === 'teachers' ? 'guru' : 'siswa'}.xlsx`)
      document.body.appendChild(link)
      link.click()
      link.remove()

      toast.success('Template berhasil didownload')
    } catch (error: any) {
      console.error('Download template error:', error)
      toast.error('Gagal download template')
    }
  }

  const handleImport = async (type: 'teachers' | 'students') => {
    const file = type === 'teachers' ? teacherFile : studentFile

    if (!file) {
      toast.error('Pilih file Excel terlebih dahulu')
      return
    }

    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      
      const formData = new FormData()
      formData.append('file', file)

      const response = await axios.post(
        `/api/users/import/${type}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      )

      if (response.data.success) {
        const result = response.data.data
        toast.success(
          `Import selesai: ${result.success} berhasil, ${result.failed} gagal`,
          { duration: 5000 }
        )

        if (result.errors.length > 0) {
          console.log('Import errors:', result.errors)
        }

        // Reset file
        if (type === 'teachers') {
          setTeacherFile(null)
        } else {
          setStudentFile(null)
        }
      }
    } catch (error: any) {
      console.error('Import error:', error)
      toast.error(error.response?.data?.message || 'Gagal import data')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminLayout breadcrumbs={[
      { label: 'USER MANAGEMENT' },
      { label: 'Export/Import' }
    ]}>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Export/Import Data</h1>
          <p className="text-sm text-gray-600 mt-1">
            Export data ke Excel atau import data dari Excel secara massal
          </p>
        </div>

        {/* Info Alert */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-1">Catatan Penting:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Password default untuk import: <strong>password123</strong></li>
                <li>Format file: Excel (.xlsx)</li>
                <li>Download template terlebih dahulu untuk melihat format yang benar</li>
                <li>Pastikan data sudah sesuai sebelum import</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Export/Import Guru */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
            <div className="flex items-center space-x-3">
              <GraduationCap className="w-6 h-6 text-white" />
              <h2 className="text-lg font-semibold text-white">Data Guru</h2>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Export Section */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Export Data</h3>
              <button
                onClick={() => handleExport('teachers')}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                <Download className="w-5 h-5" />
                <span>Export Data Guru ke Excel</span>
              </button>
              <p className="text-xs text-gray-500 mt-2">
                Export semua data guru (Username, Nama Lengkap, NUPTK, Email, No HP)
              </p>
            </div>

            <div className="border-t pt-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Import Data</h3>
              
              <div className="space-y-4">
                <div>
                  <button
                    onClick={() => handleDownloadTemplate('teachers')}
                    className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                    <span>Download Template</span>
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    Download template Excel untuk import data guru
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload File Excel
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => setTeacherFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {teacherFile && (
                    <p className="text-xs text-green-600 mt-2">
                      File dipilih: {teacherFile.name}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleImport('teachers')}
                  disabled={loading || !teacherFile}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="w-5 h-5" />
                  <span>{loading ? 'Mengimport...' : 'Import Data Guru'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Export/Import Siswa */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4">
            <div className="flex items-center space-x-3">
              <Users className="w-6 h-6 text-white" />
              <h2 className="text-lg font-semibold text-white">Data Siswa</h2>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Export Section */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Export Data</h3>
              <button
                onClick={() => handleExport('students')}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                <Download className="w-5 h-5" />
                <span>Export Data Siswa ke Excel</span>
              </button>
              <p className="text-xs text-gray-500 mt-2">
                Export semua data siswa (NISN, Nama Lengkap, NIS, Kelas, Email, No HP)
              </p>
            </div>

            <div className="border-t pt-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Import Data</h3>
              
              <div className="space-y-4">
                <div>
                  <button
                    onClick={() => handleDownloadTemplate('students')}
                    className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                    <span>Download Template</span>
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    Download template Excel untuk import data siswa
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload File Excel
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => setStudentFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                  />
                  {studentFile && (
                    <p className="text-xs text-green-600 mt-2">
                      File dipilih: {studentFile.name}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleImport('students')}
                  disabled={loading || !studentFile}
                  className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="w-5 h-5" />
                  <span>{loading ? 'Mengimport...' : 'Import Data Siswa'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
