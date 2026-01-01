import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'

interface FormData {
  // Data Akun (WAJIB)
  username: string
  password: string
  full_name: string
  
  // Data Pribadi (Opsional)
  nik: string
  nuptk: string
  nip: string
  gender: 'L' | 'P' | ''
  birth_place: string
  birth_date: string
  mother_name: string
  
  // Data Kontak (Opsional)
  email: string
  phone: string
  address: string
  rt: string
  rw: string
  village: string
  district: string
  sub_district: string
  postal_code: string
  
  // Data Kepegawaian (Opsional)
  teacher_type: string
  employment_status: string
  niy_nigk: string
  sk_appointment: string
  tmt_appointment: string
  institution: string
  sk_cpns: string
  tmt_cpns: string
  sk_pns: string
  tmt_pns: string
  
  is_active: boolean
}

type TabType = 'akun' | 'pribadi' | 'kontak' | 'kepegawaian' | 'upload'

export default function TeacherFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('akun')
  
  const [formData, setFormData] = useState<FormData>({
    username: '',
    password: '',
    full_name: '',
    nik: '',
    nuptk: '',
    nip: '',
    gender: '',
    birth_place: '',
    birth_date: '',
    mother_name: '',
    email: '',
    phone: '',
    address: '',
    rt: '',
    rw: '',
    village: '',
    district: '',
    sub_district: '',
    postal_code: '',
    teacher_type: '',
    employment_status: '',
    niy_nigk: '',
    sk_appointment: '',
    tmt_appointment: '',
    institution: '',
    sk_cpns: '',
    tmt_cpns: '',
    sk_pns: '',
    tmt_pns: '',
    is_active: true
  })

  useEffect(() => {
    if (isEdit) {
      fetchTeacher()
    }
  }, [id])

  const fetchTeacher = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get(
        `/api/users/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        const data = response.data.data
        setFormData({
          username: data.username,
          password: '',
          full_name: data.full_name,
          nik: data.nik || '',
          nuptk: data.nuptk || '',
          nip: data.nip || '',
          gender: data.gender || '',
          birth_place: data.birth_place || '',
          birth_date: data.birth_date ? data.birth_date.split('T')[0] : '',
          mother_name: data.mother_name || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          rt: data.rt || '',
          rw: data.rw || '',
          village: data.village || '',
          district: data.district || '',
          sub_district: data.sub_district || '',
          postal_code: data.postal_code || '',
          teacher_type: data.teacher_type || '',
          employment_status: data.employment_status || '',
          niy_nigk: data.niy_nigk || '',
          sk_appointment: data.sk_appointment || '',
          tmt_appointment: data.tmt_appointment ? data.tmt_appointment.split('T')[0] : '',
          institution: data.institution || '',
          sk_cpns: data.sk_cpns || '',
          tmt_cpns: data.tmt_cpns ? data.tmt_cpns.split('T')[0] : '',
          sk_pns: data.sk_pns || '',
          tmt_pns: data.tmt_pns ? data.tmt_pns.split('T')[0] : '',
          is_active: data.is_active
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data guru')
      navigate('/admin/teachers')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation - hanya Data Akun yang wajib
    if (!formData.username || !formData.full_name) {
      toast.error('Username dan nama lengkap harus diisi')
      setActiveTab('akun')
      return
    }

    if (!isEdit && !formData.password) {
      toast.error('Password harus diisi untuk guru baru')
      setActiveTab('akun')
      return
    }

    if (formData.password && formData.password.length < 6) {
      toast.error('Password minimal 6 karakter')
      setActiveTab('akun')
      return
    }

    setLoading(true)

    try {
      const token = localStorage.getItem('accessToken')
      
      const submitData: any = {
        username: formData.username,
        full_name: formData.full_name,
        role: 'TEACHER',
        is_active: formData.is_active,
        // Data Pribadi
        nik: formData.nik || null,
        nuptk: formData.nuptk || null,
        nip: formData.nip || null,
        gender: formData.gender || null,
        birth_place: formData.birth_place || null,
        birth_date: formData.birth_date || null,
        mother_name: formData.mother_name || null,
        // Data Kontak
        email: formData.email || null,
        phone: formData.phone || null,
        address: formData.address || null,
        rt: formData.rt || null,
        rw: formData.rw || null,
        village: formData.village || null,
        district: formData.district || null,
        sub_district: formData.sub_district || null,
        postal_code: formData.postal_code || null,
        // Data Kepegawaian
        teacher_type: formData.teacher_type || null,
        employment_status: formData.employment_status || null,
        niy_nigk: formData.niy_nigk || null,
        sk_appointment: formData.sk_appointment || null,
        tmt_appointment: formData.tmt_appointment || null,
        institution: formData.institution || null,
        sk_cpns: formData.sk_cpns || null,
        tmt_cpns: formData.tmt_cpns || null,
        sk_pns: formData.sk_pns || null,
        tmt_pns: formData.tmt_pns || null
      }

      if (formData.password) {
        submitData.password = formData.password
      }

      const url = isEdit 
        ? `/api/users/${id}`
        : '/api/users'
      
      const method = isEdit ? 'put' : 'post'

      const response = await axios[method](url, submitData, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        toast.success(isEdit ? 'Data guru berhasil diupdate' : 'Data guru berhasil ditambahkan')
        navigate('/admin/teachers')
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      toast.error(error.response?.data?.message || 'Gagal menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const tabs = [
    { id: 'akun' as TabType, label: 'Data Akun', required: true },
    { id: 'pribadi' as TabType, label: 'Data Pribadi', required: false },
    { id: 'kontak' as TabType, label: 'Data Kontak', required: false },
    { id: 'kepegawaian' as TabType, label: 'Data Kepegawaian', required: false },
    { id: 'upload' as TabType, label: 'Upload File', required: false }
  ]

  return (
    <>
      {/* Overlay Background */}
      <div className="fixed inset-0 bg-black bg-opacity-30 z-50 flex items-center justify-center p-4 overflow-y-auto">
        {/* Modal Container */}
        <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-xl font-bold text-gray-900">Tambah Data Guru</h2>
            <button
              onClick={() => navigate('/admin/teachers')}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b">
            <div className="flex space-x-8 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm transition ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label} {tab.required && <span className="text-red-500">*</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="p-6">
              {/* Tab: Data Akun */}
              {activeTab === 'akun' && (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">
                      <strong>Catatan:</strong> Data ini wajib diisi untuk membuat akun guru.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Username <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        placeholder="Username untuk login"
                        autoComplete="off"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">Username untuk login</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nama Lengkap <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleChange}
                        placeholder="Nama lengkap guru"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Password {!isEdit && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder={isEdit ? 'Kosongkan jika tidak ingin mengubah password' : 'Password untuk login'}
                      autoComplete="new-password"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={!isEdit}
                    />
                  </div>
                </div>
              )}

              {/* Tab: Data Pribadi */}
              {activeTab === 'pribadi' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NIK</label>
                      <input
                        type="text"
                        name="nik"
                        value={formData.nik}
                        onChange={handleChange}
                        placeholder="Nomor Induk Kependudukan"
                        maxLength={16}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NUPTK</label>
                      <input
                        type="text"
                        name="nuptk"
                        value={formData.nuptk}
                        onChange={handleChange}
                        placeholder="Nomor Unik Pendidik dan Tenaga Kependidikan"
                        maxLength={16}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NIP</label>
                      <input
                        type="text"
                        name="nip"
                        value={formData.nip}
                        onChange={handleChange}
                        placeholder="Nomor Induk Pegawai"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Jenis Kelamin</label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Pilih Jenis Kelamin</option>
                        <option value="L">Laki-laki</option>
                        <option value="P">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tempat Lahir</label>
                      <input
                        type="text"
                        name="birth_place"
                        value={formData.birth_place}
                        onChange={handleChange}
                        placeholder="Kota/Kabupaten"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Lahir</label>
                      <input
                        type="date"
                        name="birth_date"
                        value={formData.birth_date}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nama Ibu Kandung</label>
                    <input
                      type="text"
                      name="mother_name"
                      value={formData.mother_name}
                      onChange={handleChange}
                      placeholder="Nama lengkap ibu kandung"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              )}

              {/* Tab: Data Kontak */}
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
                        placeholder="email@example.com"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">No. HP/WA</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Alamat Jalan</label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Nama jalan, nomor rumah"
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">RT</label>
                      <input
                        type="text"
                        name="rt"
                        value={formData.rt}
                        onChange={handleChange}
                        placeholder="001"
                        maxLength={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">RW</label>
                      <input
                        type="text"
                        name="rw"
                        value={formData.rw}
                        onChange={handleChange}
                        placeholder="001"
                        maxLength={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nama Dusun</label>
                      <input
                        type="text"
                        name="village"
                        value={formData.village}
                        onChange={handleChange}
                        placeholder="Nama dusun/lingkungan"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Desa/Kelurahan</label>
                      <input
                        type="text"
                        name="district"
                        value={formData.district}
                        onChange={handleChange}
                        placeholder="Nama desa/kelurahan"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kecamatan</label>
                      <input
                        type="text"
                        name="sub_district"
                        value={formData.sub_district}
                        onChange={handleChange}
                        placeholder="Nama kecamatan"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kode Pos</label>
                      <input
                        type="text"
                        name="postal_code"
                        value={formData.postal_code}
                        onChange={handleChange}
                        placeholder="12345"
                        maxLength={5}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Upload File */}
              {activeTab === 'upload' && (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">
                      <strong>Info:</strong> Upload dokumen pendukung seperti ijazah, sertifikat pelatihan, SK, dll. Format: PDF, JPG, PNG (Max 2MB per file)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Upload Dokumen
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition cursor-pointer">
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        id="file-upload"
                        onChange={(e) => {
                          if (e.target.files) {
                            toast('Fitur upload file akan segera hadir', { icon: 'ℹ️' })
                          }
                        }}
                      />
                      <label htmlFor="file-upload" className="cursor-pointer">
                        <div className="text-gray-400 mb-2">
                          <svg className="mx-auto h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <p className="text-sm text-gray-600">
                          <span className="text-blue-600 font-medium">Klik untuk upload</span> atau drag & drop
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PDF, JPG, PNG hingga 2MB
                        </p>
                      </label>
                    </div>
                  </div>

                  {/* List uploaded files (placeholder) */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Dokumen Terupload</h3>
                    <div className="text-sm text-gray-500 text-center py-8 border border-gray-200 rounded-lg">
                      Belum ada dokumen yang diupload
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Data Kepegawaian */}
              {activeTab === 'kepegawaian' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Jenis PTK</label>
                      <select
                        name="teacher_type"
                        value={formData.teacher_type}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Pilih Jenis PTK</option>
                        <option value="Guru">Guru</option>
                        <option value="Tenaga Administrasi">Tenaga Administrasi</option>
                        <option value="Kepala Sekolah">Kepala Sekolah</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Status Kepegawaian</label>
                      <select
                        name="employment_status"
                        value={formData.employment_status}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Pilih Status</option>
                        <option value="PNS">PNS</option>
                        <option value="PPPK">PPPK</option>
                        <option value="GTY">GTY (Guru Tetap Yayasan)</option>
                        <option value="GTT">GTT (Guru Tidak Tetap)</option>
                        <option value="Honorer">Honorer</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NIY/NIGK</label>
                      <input
                        type="text"
                        name="niy_nigk"
                        value={formData.niy_nigk}
                        onChange={handleChange}
                        placeholder="Nomor Induk Yayasan/GTK"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">SK Pengangkatan</label>
                      <input
                        type="text"
                        name="sk_appointment"
                        value={formData.sk_appointment}
                        onChange={handleChange}
                        placeholder="Nomor SK"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">TMT Pengangkatan</label>
                      <input
                        type="date"
                        name="tmt_appointment"
                        value={formData.tmt_appointment}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Lembaga Pengangkat</label>
                      <input
                        type="text"
                        name="institution"
                        value={formData.institution}
                        onChange={handleChange}
                        placeholder="Nama lembaga"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div className="border-t pt-6">
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">Data PNS (Jika PNS)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">SK CPNS</label>
                        <input
                          type="text"
                          name="sk_cpns"
                          value={formData.sk_cpns}
                          onChange={handleChange}
                          placeholder="Nomor SK CPNS"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">TMT CPNS</label>
                        <input
                          type="date"
                          name="tmt_cpns"
                          value={formData.tmt_cpns}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">SK PNS</label>
                        <input
                          type="text"
                          name="sk_pns"
                          value={formData.sk_pns}
                          onChange={handleChange}
                          placeholder="Nomor SK PNS"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">TMT PNS</label>
                        <input
                          type="date"
                          name="tmt_pns"
                          value={formData.tmt_pns}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
              <button
                type="button"
                onClick={() => {
                  const currentIndex = tabs.findIndex(t => t.id === activeTab)
                  if (currentIndex > 0) {
                    setActiveTab(tabs[currentIndex - 1].id)
                  }
                }}
                disabled={activeTab === 'akun'}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>

              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => navigate('/admin/teachers')}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                
                {activeTab === 'upload' ? (
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Menyimpan...' : 'Simpan Data Guru'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const currentIndex = tabs.findIndex(t => t.id === activeTab)
                      if (currentIndex < tabs.length - 1) {
                        setActiveTab(tabs[currentIndex + 1].id)
                      }
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Selanjutnya
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
