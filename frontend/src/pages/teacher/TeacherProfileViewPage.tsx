import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import TeacherLayout from '../../components/layout/TeacherLayout'
import { FileText, Download, Edit, User, Phone, Briefcase, FileCheck } from 'lucide-react'

export default function TeacherProfileViewPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [profileData, setProfileData] = useState<any>(null)
  const [exporting, setExporting] = useState(false)
  
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(`/api/users/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setProfileData(response.data.data)
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data profile')
    } finally {
      setLoading(false)
    }
  }

  const handleExportPDF = () => {
    setExporting(true)
    
    // Hide breadcrumb before print
    const breadcrumbs = document.querySelectorAll('nav[aria-label="Breadcrumb"], nav ol, nav ul')
    breadcrumbs.forEach(el => {
      (el as HTMLElement).style.display = 'none'
    })
    
    // Trigger browser print dialog
    setTimeout(() => {
      window.print()
      
      // Show breadcrumb after print
      setTimeout(() => {
        breadcrumbs.forEach(el => {
          (el as HTMLElement).style.display = ''
        })
        setExporting(false)
      }, 100)
    }, 100)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
  }

  const formatGender = (gender: string) => {
    if (gender === 'LAKI_LAKI') return 'Laki-laki'
    if (gender === 'PEREMPUAN') return 'Perempuan'
    return '-'
  }

  if (loading) {
    return (
      <TeacherLayout breadcrumbs={[{ label: 'Profile' }, { label: 'Lihat Profile' }]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </TeacherLayout>
    )
  }

  if (!profileData) {
    return (
      <TeacherLayout breadcrumbs={[{ label: 'Profile' }, { label: 'Lihat Profile' }]}>
        <div className="text-center py-12">
          <p className="text-gray-500">Data profile tidak ditemukan</p>
        </div>
      </TeacherLayout>
    )
  }

  return (
    <TeacherLayout breadcrumbs={[{ label: 'Profile' }, { label: 'Lihat Profile' }]}>
      <div>
        {/* Header Actions - Hidden saat print */}
        <div className="mb-6 flex items-center justify-between print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profile Guru</h1>
            <p className="text-sm text-gray-600 mt-1">Tampilan lengkap data profile Anda</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => navigate('/teacher/profile')}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              <Edit className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{exporting ? 'Menyiapkan...' : 'Export PDF'}</span>
            </button>
          </div>
        </div>

        {/* Profile Content - Optimized untuk print */}
        <div className="bg-white rounded-lg shadow print:shadow-none">
          {/* Header Profile dengan Foto */}
          <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50 print:bg-white">
            <div className="flex items-start space-x-6">
              <div className="flex-shrink-0">
                {profileData.photo_url ? (
                  <img
                    src={`${profileData.photo_url}`}
                    alt="Profile"
                    className="w-32 h-32 rounded-lg object-cover border-4 border-white shadow-lg"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-lg bg-gray-200 flex items-center justify-center border-4 border-white shadow-lg">
                    <User className="w-16 h-16 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900">{profileData.full_name || '-'}</h2>
                <p className="text-sm text-gray-600 mt-1">NUPTK: {profileData.nuptk || '-'}</p>
                <p className="text-sm text-gray-600">NIK: {profileData.nik || '-'}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                    {profileData.teacher_status || 'Status Belum Diisi'}
                  </span>
                  {profileData.is_active && (
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                      Aktif
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Data Pribadi */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-2 mb-4">
              <User className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Data Pribadi</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Username</label>
                <p className="text-gray-900">{profileData.username || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Nama Lengkap</label>
                <p className="text-gray-900">{profileData.full_name || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">NIK</label>
                <p className="text-gray-900">{profileData.nik || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">NUPTK</label>
                <p className="text-gray-900">{profileData.nuptk || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Jenis Kelamin</label>
                <p className="text-gray-900">{formatGender(profileData.gender)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Agama</label>
                <p className="text-gray-900">{profileData.religion || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Tempat Lahir</label>
                <p className="text-gray-900">{profileData.birth_place || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Tanggal Lahir</label>
                <p className="text-gray-900">{formatDate(profileData.birth_date)}</p>
              </div>
            </div>
          </div>

          {/* Data Kontak */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-2 mb-4">
              <Phone className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Data Kontak</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-gray-900">{profileData.email || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">No. HP/WA</label>
                <p className="text-gray-900">{profileData.phone || '-'}</p>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-500">Alamat Lengkap</label>
                <p className="text-gray-900">{profileData.address || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">RT / RW</label>
                <p className="text-gray-900">{profileData.rt || '-'} / {profileData.rw || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Desa/Kelurahan</label>
                <p className="text-gray-900">{profileData.village || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Kecamatan</label>
                <p className="text-gray-900">{profileData.district || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Kota/Kabupaten</label>
                <p className="text-gray-900">{profileData.city || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Provinsi</label>
                <p className="text-gray-900">{profileData.province || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Kode Pos</label>
                <p className="text-gray-900">{profileData.postal_code || '-'}</p>
              </div>
            </div>
          </div>

          {/* Data Kepegawaian */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-2 mb-4">
              <Briefcase className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Data Kepegawaian</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Status Kepegawaian</label>
                <p className="text-gray-900">{profileData.teacher_status || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Pangkat/Golongan</label>
                <p className="text-gray-900">{profileData.rank || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Tanggal Pengangkatan</label>
                <p className="text-gray-900">{formatDate(profileData.appointment_date)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">SK Pengangkatan</label>
                <p className="text-gray-900">{profileData.appointment_sk || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Pendidikan Terakhir</label>
                <p className="text-gray-900">{profileData.last_education || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Bidang Studi</label>
                <p className="text-gray-900">{profileData.study_field || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Sertifikat Pendidik</label>
                <p className="text-gray-900">{profileData.educator_cert || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Nomor Sertifikat</label>
                <p className="text-gray-900">{profileData.cert_number || '-'}</p>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-500">Tugas Tambahan</label>
                <p className="text-gray-900">{profileData.additional_task || '-'}</p>
              </div>
            </div>
          </div>

          {/* Footer - Hidden saat print */}
          <div className="p-6 bg-gray-50 print:hidden">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Terakhir diupdate: {formatDate(profileData.updated_at)}
              </p>
              <button
                onClick={() => navigate('/teacher/profile')}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                Edit Profile →
              </button>
            </div>
          </div>
        </div>

        {/* Print Styles */}
        <style>{`
          @media print {
            @page {
              size: A4;
              margin: 1cm;
            }
            
            * {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
            
            /* Hide everything first */
            body > * {
              display: none !important;
            }
            
            /* Show only the root app container */
            #root {
              display: block !important;
            }
            
            /* Hide sidebar and navigation in root */
            #root > div > aside,
            #root > div > nav,
            #root aside,
            #root nav {
              display: none !important;
            }
            
            /* Show main content */
            #root main,
            #root > div > main {
              display: block !important;
              margin: 0 !important;
              padding: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
            }
            
            /* Hide print:hidden elements */
            .print\\:hidden {
              display: none !important;
            }
            
            /* Hide breadcrumb specifically - target the first child of main that is NOT the profile card */
            main > div:first-child:not(:last-child),
            main > div:first-child nav,
            main > div:first-child ol,
            main > div:first-child ul {
              display: none !important;
              visibility: hidden !important;
              height: 0 !important;
              overflow: hidden !important;
            }
            
            /* Show profile card */
            main > div,
            main > div > div {
              display: block !important;
              width: 100% !important;
              margin: 0 !important;
            }
            
            /* Remove decorative styles */
            .shadow, .shadow-lg {
              box-shadow: none !important;
            }
            
            .rounded-lg {
              border-radius: 0 !important;
            }
            
            .bg-gray-50 {
              background: white !important;
            }
          }
        `}</style>
      </div>
    </TeacherLayout>
  )
}
