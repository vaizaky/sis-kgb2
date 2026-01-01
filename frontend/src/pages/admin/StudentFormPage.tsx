import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'

interface FormData {
  // Data Akun (WAJIB)
  nisn: string // username
  password: string
  nis: string
  full_name: string
  class_id: string
  
  // Data Pribadi (Opsional)
  nik: string
  gender: 'L' | 'P' | ''
  birth_place: string
  birth_date: string
  religion: string
  child_number: string
  siblings_count: string
  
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
  
  // Data Orang Tua (Opsional)
  father_name: string
  father_occupation: string
  father_income: string
  mother_name: string
  mother_occupation: string
  mother_income: string
  guardian_name: string
  guardian_occupation: string
  guardian_phone: string
  
  is_active: boolean
}

type TabType = 'akun' | 'pribadi' | 'kontak' | 'orangtua' | 'upload'

interface Class {
  id: string
  name: string
  major: {
    name: string
  }
}

export default function StudentFormPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('akun')
  const [classes, setClasses] = useState<Class[]>([])
  
  const [formData, setFormData] = useState<FormData>({
    nisn: '',
    password: '',
    nis: '',
    full_name: '',
    class_id: '',
    nik: '',
    gender: '',
    birth_place: '',
    birth_date: '',
    religion: '',
    child_number: '',
    siblings_count: '',
    email: '',
    phone: '',
    address: '',
    rt: '',
    rw: '',
    village: '',
    district: '',
    sub_district: '',
    postal_code: '',
    father_name: '',
    father_occupation: '',
    father_income: '',
    mother_name: '',
    mother_occupation: '',
    mother_income: '',
    guardian_name: '',
    guardian_occupation: '',
    guardian_phone: '',
    is_active: true
  })

  useEffect(() => {
    fetchClasses()
    if (isEdit) {
      fetchStudent()
    }
  }, [id])

  const fetchClasses = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const response = await axios.get('/api/classes?limit=100', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.data.success) {
        setClasses(response.data.data)
      }
    } catch (error) {
      console.error('Fetch classes error:', error)
    }
  }

  const fetchStudent = async () => {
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
          nisn: data.nisn || '',
          password: '',
          nis: data.nis || '',
          full_name: data.full_name,
          class_id: data.class_id || '',
          nik: data.nik || '',
          gender: data.gender || '',
          birth_place: data.birth_place || '',
          birth_date: data.birth_date ? data.birth_date.split('T')[0] : '',
          religion: data.religion || '',
          child_number: data.child_number || '',
          siblings_count: data.siblings_count || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          rt: data.rt || '',
          rw: data.rw || '',
          village: data.village || '',
          district: data.district || '',
          sub_district: data.sub_district || '',
          postal_code: data.postal_code || '',
          father_name: data.father_name || '',
          father_occupation: data.father_occupation || '',
          father_income: data.father_income || '',
          mother_name: data.mother_name || '',
          mother_occupation: data.mother_occupation || '',
          mother_income: data.mother_income || '',
          guardian_name: data.guardian_name || '',
          guardian_occupation: data.guardian_occupation || '',
          guardian_phone: data.guardian_phone || '',
          is_active: data.is_active
        })
      }
    } catch (error: any) {
      console.error('Fetch error:', error)
      toast.error('Gagal memuat data siswa')
      navigate('/admin/students')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation - hanya Data Akun yang wajib
    if (!formData.nisn || !formData.full_name) {
      toast.error('NISN dan nama lengkap harus diisi')
      setActiveTab('akun')
      return
    }

    if (!isEdit && !formData.password) {
      toast.error('Password harus diisi untuk siswa baru')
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
        username: formData.nisn, // NISN sebagai username
        nisn: formData.nisn,
        nis: formData.nis || null,
        full_name: formData.full_name,
        class_id: formData.class_id || null,
        role: 'STUDENT',
        is_active: formData.is_active,
        // Data Pribadi
        nik: formData.nik || null,
        gender: formData.gender || null,
        birth_place: formData.birth_place || null,
        birth_date: formData.birth_date || null,
        religion: formData.religion || null,
        child_number: formData.child_number || null,
        siblings_count: formData.siblings_count || null,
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
        // Data Orang Tua
        father_name: formData.father_name || null,
        father_occupation: formData.father_occupation || null,
        father_income: formData.father_income || null,
        mother_name: formData.mother_name || null,
        mother_occupation: formData.mother_occupation || null,
        mother_income: formData.mother_income || null,
        guardian_name: formData.guardian_name || null,
        guardian_occupation: formData.guardian_occupation || null,
        guardian_phone: formData.guardian_phone || null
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
        toast.success(isEdit ? 'Data siswa berhasil diupdate' : 'Data siswa berhasil ditambahkan')
        navigate('/admin/students')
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
    { id: 'orangtua' as TabType, label: 'Data Orang Tua', required: false },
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
            <h2 className="text-xl font-bold text-gray-900">Tambah Data Siswa</h2>
            <button
              onClick={() => navigate('/admin/students')}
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
            <div className="p-6 max-h-[calc(90vh-200px)] overflow-y-auto">
              {/* Tab: Data Akun */}
              {activeTab === 'akun' && (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-700">
                      <strong>Catatan:</strong> Data ini wajib diisi untuk membuat akun siswa.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        NISN <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="nisn"
                        value={formData.nisn}
                        onChange={handleChange}
                        placeholder="Contoh: 0012345678"
                        autoComplete="off"
                        maxLength={10}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">Nomor Induk Siswa Nasional</p>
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
                        placeholder="Nama lengkap siswa"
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
                      placeholder={isEdit ? 'Kosongkan jika tidak ingin mengubah password' : 'Contoh: password123'}
                      autoComplete="new-password"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={!isEdit}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">NIS</label>
                      <input
                        type="text"
                        name="nis"
                        value={formData.nis}
                        onChange={handleChange}
                        placeholder="Nomor Induk Sekolah"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Kelas</label>
                      <select
                        name="class_id"
                        value={formData.class_id}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Pilih Kelas</option>
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name} - {cls.major.name}
                          </option>
                        ))}
                      </select>
                    </div>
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

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Agama</label>
                      <select
                        name="religion"
                        value={formData.religion}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Pilih Agama</option>
                        <option value="Islam">Islam</option>
                        <option value="Kristen">Kristen</option>
                        <option value="Katolik">Katolik</option>
                        <option value="Hindu">Hindu</option>
                        <option value="Buddha">Buddha</option>
                        <option value="Konghucu">Konghucu</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Anak Ke</label>
                      <input
                        type="number"
                        name="child_number"
                        value={formData.child_number}
                        onChange={handleChange}
                        placeholder="1"
                        min="1"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah Saudara</label>
                      <input
                        type="number"
                        name="siblings_count"
                        value={formData.siblings_count}
                        onChange={handleChange}
                        placeholder="2"
                        min="0"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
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
                      <strong>Info:</strong> Upload dokumen pendukung seperti ijazah, NISN, KK, Akta Kelahiran, dll. Format: PDF, JPG, PNG (Max 2MB per file)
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

              {/* Tab: Data Orang Tua */}
              {activeTab === 'orangtua' && (
                <div className="space-y-6">
                  {/* Data Ayah */}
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
                          placeholder="Nama lengkap ayah"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Ayah</label>
                        <input
                          type="text"
                          name="father_occupation"
                          value={formData.father_occupation}
                          onChange={handleChange}
                          placeholder="Pekerjaan ayah"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Penghasilan Ayah</label>
                        <select
                          name="father_income"
                          value={formData.father_income}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Penghasilan</option>
                          <option value="< 1 juta">{'< 1 juta'}</option>
                          <option value="1-2 juta">1-2 juta</option>
                          <option value="2-5 juta">2-5 juta</option>
                          <option value="5-10 juta">5-10 juta</option>
                          <option value="> 10 juta">{'> 10 juta'}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Data Ibu */}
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
                          placeholder="Nama lengkap ibu"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Ibu</label>
                        <input
                          type="text"
                          name="mother_occupation"
                          value={formData.mother_occupation}
                          onChange={handleChange}
                          placeholder="Pekerjaan ibu"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Penghasilan Ibu</label>
                        <select
                          name="mother_income"
                          value={formData.mother_income}
                          onChange={handleChange}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Pilih Penghasilan</option>
                          <option value="< 1 juta">{'< 1 juta'}</option>
                          <option value="1-2 juta">1-2 juta</option>
                          <option value="2-5 juta">2-5 juta</option>
                          <option value="5-10 juta">5-10 juta</option>
                          <option value="> 10 juta">{'> 10 juta'}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Data Wali */}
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
                          placeholder="Nama lengkap wali"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pekerjaan Wali</label>
                        <input
                          type="text"
                          name="guardian_occupation"
                          value={formData.guardian_occupation}
                          onChange={handleChange}
                          placeholder="Pekerjaan wali"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">No. HP Wali</label>
                        <input
                          type="tel"
                          name="guardian_phone"
                          value={formData.guardian_phone}
                          onChange={handleChange}
                          placeholder="08xxxxxxxxxx"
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
                  onClick={() => navigate('/admin/students')}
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
                    {loading ? 'Menyimpan...' : 'Selanjutnya'}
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
