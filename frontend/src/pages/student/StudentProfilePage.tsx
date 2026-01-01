import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import StudentLayout from '../../components/layout/StudentLayout'
import { Camera, Save, Eye } from 'lucide-react'

interface FormData {
  username: string
  full_name: string
  nisn: string
  nis: string
  nik: string
  gender: string
  birth_place: string
  birth_date: string
  religion: string
  phone: string
  email: string
  address: string
  rt: string
  rw: string
  village: string
  district: string
  city: string
  province: string
  postal_code: string
  father_name: string
  father_nik: string
  father_job: string
  father_education: string
  father_income: string
  mother_name: string
  mother_nik: string
  mother_job: string
  mother_education: string
  mother_income: string
  guardian_name: string
  guardian_phone: string
  student_status: string
  entry_date: string
  exit_date: string
  is_kip_recipient: boolean
  kip_number: string
  photo_url: string
  current_password: string
  new_password: string
  confirm_password: string
}

type TabType = 'pribadi' | 'kontak' | 'orangtua' | 'siswa' | 'foto' | 'berkas' | 'password'

export default function StudentProfilePage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('pribadi')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [documents, setDocuments] = useState<any[]>([])
  const [uploadingDoc, setUploadingDoc] = useState(false)
  
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  
  const [formData, setFormData] = useState<FormData>({
    username: '',
    full_name: '',
    nisn: '',
    nis: '',
    nik: '',
    gender: '',
    birth_place: '',
    birth_date: '',
    religion: '',
    phone: '',
    email: '',
    address: '',
    rt: '',
    rw: '',
    village: '',
    district: '',
    city: '',
    province: '',
    postal_code: '',
    father_name: '',
    father_nik: '',
    father_job: '',
    father_education: '',
    father_income: '',
    mother_name: '',
    mother_nik: '',
    mother_job: '',
    mother_education: '',
    mother_income: '',
    guardian_name: '',
    guardian_phone: '',
    student_status: '',
    entry_date: '',
    exit_date: '',
    is_kip_recipient: false,
    kip_number: '',
    photo_url: '',
    current_password: '',
    new_password: '',
    confirm_password: ''
  })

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
        const data = response.data.data
        // Update localStorage with fresh data
        localStorage.setItem('user', JSON.stringify(data))
        // Notify other components (sidebar) that user data changed
        window.dispatchEvent(new Event('user:updated'))
        setFormData({
          username: data.username || '',
          full_name: data.full_name || '',
          nisn: data.nisn || '',
          nis: data.nis || '',
          nik: data.nik || '',
          gender: data.gender || '',
          birth_place: data.birth_place || '',
          birth_date: data.birth_date ? data.birth_date.split('T')[0] : '',
          religion: data.religion || '',
          phone: data.phone || '',
          email: data.email || '',
          address: data.address || '',
          rt: data.rt || '',
          rw: data.rw || '',
          village: data.village || '',
          district: data.district || '',
          city: data.city || '',
          province: data.province || '',
          postal_code: data.postal_code || '',
          father_name: data.father_name || '',
          father_nik: data.father_nik || '',
          father_job: data.father_job || '',
          father_education: data.father_education || '',
          father_income: data.father_income || '',
          mother_name: data.mother_name || '',
          mother_nik: data.mother_nik || '',
          mother_job: data.mother_job || '',
          mother_education: data.mother_education || '',
          mother_income: data.mother_income || '',
          guardian_name: data.guardian_name || '',
          guardian_phone: data.guardian_phone || '',
          student_status: data.student_status || '',
          entry_date: data.entry_date ? data.entry_date.split('T')[0] : '',
          exit_date: data.exit_date ? data.exit_date.split('T')[0] : '',
          is_kip_recipient: data.is_kip_recipient || false,
          kip_number: data.kip_number || '',
          photo_url: data.photo_url || '',
          current_password: '',
          new_password: '',
          confirm_password: ''
        })
        if (data.photo_url) {
          setPhotoPreview(`${data.photo_url}`)
        }
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data profile')
    } finally {
      setLoading(false)
    }
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Ukuran file maksimal 2MB')
        return
      }
      if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
        toast.error('Format file harus JPG, JPEG, atau PNG')
        return
      }
      setPhotoFile(file)
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.new_password) {
      if (!formData.current_password) {
        toast.error('Password lama harus diisi')
        setActiveTab('password')
        return
      }
      if (formData.new_password.length < 8) {
        toast.error('Password baru minimal 8 karakter')
        setActiveTab('password')
        return
      }
      if (formData.new_password !== formData.confirm_password) {
        toast.error('Konfirmasi password tidak cocok')
        setActiveTab('password')
        return
      }
    }

    setSaving(true)

    try {
      const token = localStorage.getItem('accessToken')
      let photoUrl = formData.photo_url

      if (photoFile) {
        const formDataPhoto = new FormData()
        formDataPhoto.append('file', photoFile)

        const uploadRes = await axios.post('/api/upload', formDataPhoto, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        })

        if (uploadRes.data.success) {
          photoUrl = uploadRes.data.data.url
        }
      }

      const submitData: any = {
        full_name: formData.full_name,
        nisn: formData.nisn || null,
        nis: formData.nis || null,
        nik: formData.nik || null,
        gender: formData.gender || null,
        birth_place: formData.birth_place || null,
        birth_date: formData.birth_date || null,
        religion: formData.religion || null,
        phone: formData.phone || null,
        email: formData.email || null,
        address: formData.address || null,
        rt: formData.rt || null,
        rw: formData.rw || null,
        village: formData.village || null,
        district: formData.district || null,
        city: formData.city || null,
        province: formData.province || null,
        postal_code: formData.postal_code || null,
        father_name: formData.father_name || null,
        father_nik: formData.father_nik || null,
        father_job: formData.father_job || null,
        father_education: formData.father_education || null,
        father_income: formData.father_income || null,
        mother_name: formData.mother_name || null,
        mother_nik: formData.mother_nik || null,
        mother_job: formData.mother_job || null,
        mother_education: formData.mother_education || null,
        mother_income: formData.mother_income || null,
        guardian_name: formData.guardian_name || null,
        guardian_phone: formData.guardian_phone || null,
        student_status: formData.student_status || null,
        entry_date: formData.entry_date || null,
        exit_date: formData.exit_date || null,
        is_kip_recipient: formData.is_kip_recipient,
        kip_number: formData.kip_number || null,
        photo_url: photoUrl
      }

      // HANYA kirim password jika ada dan valid
      if (formData.new_password && formData.new_password.trim()) {
        submitData.password = formData.new_password
      }

      const response = await axios.put(
        `/api/users/${user.id}`,
        submitData,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (response.data.success) {
        toast.success('Profile berhasil diupdate')
        const updatedUser = { ...user, full_name: formData.full_name }
        localStorage.setItem('user', JSON.stringify(updatedUser))
        setFormData(prev => ({
          ...prev,
          current_password: '',
          new_password: '',
          confirm_password: ''
        }))
        setPhotoFile(null)
        fetchProfile()
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 5MB')
      return
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Format file harus JPG, JPEG, PNG, atau PDF')
      return
    }

    setUploadingDoc(true)
    try {
      const token = localStorage.getItem('accessToken')
      const formData = new FormData()
      formData.append('file', file)

      const response = await axios.post('/api/upload/document', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.data.success) {
        const newDoc = {
          id: Date.now(),
          name: response.data.data.originalName,
          url: response.data.data.url,
          size: response.data.data.size,
          type: response.data.data.type,
          uploadedAt: new Date().toISOString()
        }
        setDocuments(prev => [...prev, newDoc])
        toast.success('Dokumen berhasil diupload')
        e.target.value = ''
      }
    } catch (error: any) {
      console.error('Upload error:', error)
      toast.error('Gagal upload dokumen')
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleDeleteDocument = (docId: number) => {
    if (confirm('Hapus dokumen ini?')) {
      setDocuments(prev => prev.filter(doc => doc.id !== docId))
      toast.success('Dokumen dihapus')
    }
  }

  const tabs = [
    { id: 'pribadi' as TabType, label: 'Data Pribadi' },
    { id: 'kontak' as TabType, label: 'Data Kontak' },
    { id: 'orangtua' as TabType, label: 'Data Orang Tua' },
    { id: 'siswa' as TabType, label: 'Data Siswa' },
    { id: 'foto' as TabType, label: 'Foto Profile' },
    { id: 'berkas' as TabType, label: 'Upload Berkas' },
    { id: 'password' as TabType, label: 'Ubah Password' }
  ]

  if (loading) {
    return (
      <StudentLayout breadcrumbs={[{ label: 'Profile' }]}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout breadcrumbs={[{ label: 'Profile' }]}>
      <div>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profile Saya</h1>
            <p className="text-sm text-gray-600 mt-1">Kelola informasi profile dan keamanan akun Anda</p>
          </div>
          <button
            onClick={() => navigate('/student/profile/view')}
            className="flex items-center space-x-2 px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition"
          >
            <Eye className="w-4 h-4" />
            <span>Lihat Profile</span>
          </button>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="border-b">
            <div className="flex space-x-8 px-6 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="p-6">
              {activeTab === 'pribadi' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NISN</label>
                      <input
                        type="text"
                        value={formData.nisn}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nama Lengkap *</label>
                      <input
                        type="text"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NIS</label>
                      <input
                        type="text"
                        value={formData.nis}
                        disabled
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NIK</label>
                      <input
                        type="text"
                        name="nik"
                        value={formData.nik}
                        onChange={handleChange}
                        maxLength={16}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Kelamin</label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Pilih Jenis Kelamin</option>
                        <option value="LAKI_LAKI">Laki-laki</option>
                        <option value="PEREMPUAN">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Agama</label>
                      <select
                        name="religion"
                        value={formData.religion}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Pilih Agama</option>
                        <option value="ISLAM">Islam</option>
                        <option value="KRISTEN">Kristen</option>
                        <option value="KATOLIK">Katolik</option>
                        <option value="HINDU">Hindu</option>
                        <option value="BUDDHA">Buddha</option>
                        <option value="KONGHUCU">Konghucu</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tempat Lahir</label>
                      <input
                        type="text"
                        name="birth_place"
                        value={formData.birth_place}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Lahir</label>
                      <input
                        type="date"
                        name="birth_date"
                        value={formData.birth_date}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'kontak' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">No. HP/WA</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Alamat</label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">RT</label>
                      <input
                        type="text"
                        name="rt"
                        value={formData.rt}
                        onChange={handleChange}
                        maxLength={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">RW</label>
                      <input
                        type="text"
                        name="rw"
                        value={formData.rw}
                        onChange={handleChange}
                        maxLength={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Desa/Kelurahan</label>
                      <input
                        type="text"
                        name="village"
                        value={formData.village}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kecamatan</label>
                      <input
                        type="text"
                        name="district"
                        value={formData.district}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kota/Kabupaten</label>
                      <input
                        type="text"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Provinsi</label>
                      <input
                        type="text"
                        name="province"
                        value={formData.province}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kode Pos</label>
                      <input
                        type="text"
                        name="postal_code"
                        value={formData.postal_code}
                        onChange={handleChange}
                        maxLength={5}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'orangtua' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Ayah</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nama Ayah</label>
                        <input
                          type="text"
                          name="father_name"
                          value={formData.father_name}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">NIK Ayah</label>
                        <input
                          type="text"
                          name="father_nik"
                          value={formData.father_nik}
                          onChange={handleChange}
                          maxLength={16}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Ayah</label>
                        <input
                          type="text"
                          name="father_job"
                          value={formData.father_job}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pendidikan Ayah</label>
                        <input
                          type="text"
                          name="father_education"
                          value={formData.father_education}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Penghasilan Ayah</label>
                        <input
                          type="text"
                          name="father_income"
                          value={formData.father_income}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-6">
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Ibu</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nama Ibu</label>
                        <input
                          type="text"
                          name="mother_name"
                          value={formData.mother_name}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">NIK Ibu</label>
                        <input
                          type="text"
                          name="mother_nik"
                          value={formData.mother_nik}
                          onChange={handleChange}
                          maxLength={16}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Ibu</label>
                        <input
                          type="text"
                          name="mother_job"
                          value={formData.mother_job}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pendidikan Ibu</label>
                        <input
                          type="text"
                          name="mother_education"
                          value={formData.mother_education}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Penghasilan Ibu</label>
                        <input
                          type="text"
                          name="mother_income"
                          value={formData.mother_income}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-6">
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">Data Wali (Jika Ada)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nama Wali</label>
                        <input
                          type="text"
                          name="guardian_name"
                          value={formData.guardian_name}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">No. HP Wali</label>
                        <input
                          type="tel"
                          name="guardian_phone"
                          value={formData.guardian_phone}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'siswa' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Status Siswa</label>
                      <select
                        name="student_status"
                        value={formData.student_status}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Pilih Status</option>
                        <option value="AKTIF">Aktif</option>
                        <option value="LULUS">Lulus</option>
                        <option value="PINDAH">Pindah</option>
                        <option value="KELUAR">Keluar</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Masuk</label>
                      <input
                        type="date"
                        name="entry_date"
                        value={formData.entry_date}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Keluar</label>
                      <input
                        type="date"
                        name="exit_date"
                        value={formData.exit_date}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nomor KIP</label>
                      <input
                        type="text"
                        name="kip_number"
                        value={formData.kip_number}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="is_kip_recipient"
                      checked={formData.is_kip_recipient}
                      onChange={handleChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label className="ml-2 text-sm text-gray-700">Penerima KIP (Kartu Indonesia Pintar)</label>
                  </div>
                </div>
              )}

              {activeTab === 'foto' && (
                <div className="space-y-6">
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <div className="w-40 h-40 rounded-full overflow-hidden bg-gray-200 border-4 border-white shadow-lg">
                        {photoPreview ? (
                          <img src={photoPreview} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <Camera className="w-16 h-16" />
                          </div>
                        )}
                      </div>
                      <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-3 rounded-full cursor-pointer hover:bg-blue-700 shadow-lg">
                        <Camera className="w-5 h-5" />
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="text-sm text-gray-600 mt-4">Foto formal dengan latar belakang putih/biru</p>
                    <p className="text-xs text-gray-500">Format: JPG, JPEG, PNG (Max 2MB)</p>
                  </div>
                </div>
              )}

              {activeTab === 'berkas' && (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">
                      <strong>Info:</strong> Upload dokumen pendukung seperti Akta Kelahiran, KK, KTP, Ijazah, dll. Format: JPG, JPEG, PNG, PDF (Max 5MB per file)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Upload Dokumen</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition cursor-pointer">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleDocumentUpload}
                        disabled={uploadingDoc}
                        className="hidden"
                        id="doc-upload"
                      />
                      <label htmlFor="doc-upload" className="cursor-pointer">
                        <div className="text-gray-400 mb-2">
                          <svg className="mx-auto h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <p className="text-sm text-gray-600">
                          {uploadingDoc ? 'Mengupload...' : <><span className="text-blue-600 font-medium">Klik untuk upload</span> atau drag & drop</>}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">PDF, JPG, JPEG, PNG hingga 5MB</p>
                      </label>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Dokumen Terupload ({documents.length})</h3>
                    {documents.length === 0 ? (
                      <div className="text-sm text-gray-500 text-center py-8 border border-gray-200 rounded-lg">
                        Belum ada dokumen yang diupload
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {documents.map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                            <div className="flex items-center space-x-3 flex-1">
                              <div className="flex-shrink-0">
                                {doc.type === 'application/pdf' ? (
                                  <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                                  </svg>
                                ) : (
                                  <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                                  </svg>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">{doc.name}</p>
                                <p className="text-xs text-gray-500">{(doc.size / 1024).toFixed(2)} KB</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <a
                                href={`${doc.url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                              >
                                Lihat
                              </a>
                              <button
                                type="button"
                                onClick={() => handleDeleteDocument(doc.id)}
                                className="text-red-600 hover:text-red-700 text-sm font-medium"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'password' && (
                <div className="space-y-6 max-w-md mx-auto">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-sm text-yellow-700">
                      <strong>Perhatian:</strong> Kosongkan jika tidak ingin mengubah password
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Password Lama</label>
                    <input
                      type="password"
                      name="current_password"
                      value={formData.current_password}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Password Baru</label>
                    <input
                      type="password"
                      name="new_password"
                      value={formData.new_password}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">Minimal 8 karakter</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Konfirmasi Password Baru</label>
                    <input
                      type="password"
                      name="confirm_password"
                      value={formData.confirm_password}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t bg-gray-50">
              <button
                type="button"
                onClick={() => navigate('/student/dashboard')}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </StudentLayout>
  )
}