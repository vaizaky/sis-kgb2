import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { Download, Edit, User, Phone, Users, GraduationCap } from 'lucide-react'

export default function StudentProfileViewPage() {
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
    setTimeout(() => {
      window.print()
      setExporting(false)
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
      <StudentLayout breadcrumbs={[{ label: 'Profile' }, { label: 'Lihat Profile' }]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </StudentLayout>
    )
  }

  if (!profileData) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Profile' }, { label: 'Lihat Profile' }]}>
        <div className="text-center py-12">
          <p className="text-gray-500">Data profile tidak ditemukan</p>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Profile' }, { label: 'Lihat Profile' }]}>
      <div>
        {/* Header Actions */}
        <div className="mb-6 flex items-center justify-between print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profile Siswa</h1>
            <p className="text-sm text-gray-600 mt-1">Tampilan lengkap data profile Anda</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => navigate('/student/profile')}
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

        {/* Profile Content */}
        <div className="bg-white rounded-lg shadow print:shadow-none">
          {/* Header Profile */}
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
                <p className="text-sm text-gray-600 mt-1">NISN: {profileData.nisn || '-'}</p>
                <p className="text-sm text-gray-600">NIS: {profileData.nis || '-'}</p>
                {profileData.class && (
                  <p className="text-sm text-gray-600">
                    Kelas: {profileData.class.name} - {profileData.class.major?.name}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                    {profileData.student_status || 'Status Belum Diisi'}
                  </span>
                  {profileData.is_kip_recipient && (
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                      Penerima KIP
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
                <label className="text-sm font-medium text-gray-500">NISN</label>
                <p className="text-gray-900">{profileData.nisn || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Nama Lengkap</label>
                <p className="text-gray-900">{profileData.full_name || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">NIS</label>
                <p className="text-gray-900">{profileData.nis || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">NIK</label>
                <p className="text-gray-900">{profileData.nik || '-'}</p>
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

          {/* Data Orang Tua */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-2 mb-4">
              <Users className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Data Orang Tua</h3>
            </div>
            
            {/* Data Ayah */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Data Ayah</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Nama Ayah</label>
                  <p className="text-gray-900">{profileData.father_name || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">NIK Ayah</label>
                  <p className="text-gray-900">{profileData.father_nik || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Pekerjaan</label>
                  <p className="text-gray-900">{profileData.father_job || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Pendidikan</label>
                  <p className="text-gray-900">{profileData.father_education || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Penghasilan</label>
                  <p className="text-gray-900">{profileData.father_income || '-'}</p>
                </div>
              </div>
            </div>

            {/* Data Ibu */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Data Ibu</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Nama Ibu</label>
                  <p className="text-gray-900">{profileData.mother_name || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">NIK Ibu</label>
                  <p className="text-gray-900">{profileData.mother_nik || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Pekerjaan</label>
                  <p className="text-gray-900">{profileData.mother_job || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Pendidikan</label>
                  <p className="text-gray-900">{profileData.mother_education || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Penghasilan</label>
                  <p className="text-gray-900">{profileData.mother_income || '-'}</p>
                </div>
              </div>
            </div>

            {/* Data Wali */}
            {(profileData.guardian_name || profileData.guardian_phone) && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Data Wali</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Nama Wali</label>
                    <p className="text-gray-900">{profileData.guardian_name || '-'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">No. HP Wali</label>
                    <p className="text-gray-900">{profileData.guardian_phone || '-'}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Data Siswa */}
          <div className="p-6 border-b">
            <div className="flex items-center space-x-2 mb-4">
              <GraduationCap className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Data Siswa</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Status Siswa</label>
                <p className="text-gray-900">{profileData.student_status || '-'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Tanggal Masuk</label>
                <p className="text-gray-900">{formatDate(profileData.entry_date)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Tanggal Keluar</label>
                <p className="text-gray-900">{formatDate(profileData.exit_date)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Penerima KIP</label>
                <p className="text-gray-900">{profileData.is_kip_recipient ? 'Ya' : 'Tidak'}</p>
              </div>
              {profileData.is_kip_recipient && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Nomor KIP</label>
                  <p className="text-gray-900">{profileData.kip_number || '-'}</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 bg-gray-50 print:hidden">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Terakhir diupdate: {formatDate(profileData.updated_at)}
              </p>
              <button
                onClick={() => navigate('/student/profile')}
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
            
            /* Hide print:hidden elements and ALL breadcrumbs */
            .print\\:hidden,
            nav,
            nav *,
            [aria-label="Breadcrumb"],
            [aria-label="Breadcrumb"] *,
            main > nav,
            main > div > nav,
            main nav,
            main nav *,
            ol,
            ul {
              display: none !important;
              visibility: hidden !important;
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
    </StudentLayout>
  )
}
