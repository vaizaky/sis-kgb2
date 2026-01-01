import { useEffect, useState } from 'react'
import axios from 'axios'
import AdminLayout from '../../components/layout/AdminLayout'
import toast from 'react-hot-toast'

export default function SchoolProfilePage() {
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [profile, setProfile] = useState<any>({})
  const [saving, setSaving] = useState(false)

  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const canEdit = user?.role === 'ADMIN'

  const [programsText, setProgramsText] = useState('')

  useEffect(() => {
    fetch()
  }, [])

  const fetch = async () => {
    try {
      const token = localStorage.getItem('accessToken')
      const res = await axios.get('/api/settings/school', { headers: { Authorization: `Bearer ${token}` } })
      if (res.data.success) {
        setProfile(res.data.data || {})
        setProgramsText((res.data.data?.programs || []).join('\n'))
      }
    } catch (err: any) {
      console.error(err)
      toast.error('Gagal memuat profil sekolah')
    } finally {
      setLoading(false)
    }
  }

  const save = async () => {
    try {
      setSaving(true)
      const token = localStorage.getItem('accessToken')
      const payload = {
        ...profile,
        programs: programsText.split('\n').map((s) => s.trim()).filter(Boolean)
      }
      const res = await axios.put('/api/settings/school', payload, { headers: { Authorization: `Bearer ${token}` } })
      if (res.data.success) {
        setProfile(res.data.data)
        setProgramsText((res.data.data?.programs || []).join('\n'))
        toast.success('Profil sekolah disimpan')
        setEditing(false)
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err?.response?.data?.message || 'Gagal menyimpan profil')
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    setTimeout(() => window.print(), 100)
  }

  if (loading) {
    return (
      <AdminLayout breadcrumbs={[{ label: 'Pengaturan' }, { label: 'Profil Sekolah' }]}> 
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout breadcrumbs={[{ label: 'Pengaturan' }, { label: 'Profil Sekolah' }]}>
      <div>
        <div className="mb-6 flex items-center justify-between print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Profil Sekolah</h1>
            <p className="text-sm text-gray-600 mt-1">Informasi umum sekolah yang akan tampil pada dokumen</p>
          </div>
          <div className="flex space-x-3">
            {canEdit ? (
              <button onClick={() => setEditing(!editing)} className="px-4 py-2 border rounded-lg">{editing ? 'Batal' : 'Edit'}</button>
            ) : (
              <button disabled className="px-4 py-2 border rounded-lg opacity-50" title="Hanya ADMIN yang dapat mengubah profil">Edit</button>
            )}
            <button onClick={handlePrint} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Print A4</button>
            {canEdit ? (
              <button onClick={save} disabled={!editing || saving} className="px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan'}</button>
            ) : (
              <button disabled className="px-4 py-2 bg-green-600 text-white rounded-lg opacity-50" title="Hanya ADMIN yang dapat menyimpan">Simpan</button>
            )}
          </div>
        </div>

        {/* Print-only formatted A4 document */}
        <div className="print-only" aria-hidden="true">
          <div className="print-header">
            <img src="/logo-kgb2.png" alt="logo" className="print-logo" />
            <div className="print-title">PROFIL SEKOLAH</div>
          </div>
          <div className="print-content">
            <ol className="print-list">
              <li><span className="label">1 Nama Sekolah</span><span className="value">: {profile.name || '-'}</span></li>
              <li><span className="label">2 Nomer Statistik Sekolah (NSS)</span><span className="value">: {profile.nss || '-'}</span></li>
              <li><span className="label">3 NPSN</span><span className="value">: {profile.npsn || '-'}</span></li>
              <li><span className="label">4 Status</span><span className="value">: {profile.status || '-'}</span></li>
              <li><span className="label">5 Alamat Sekolah</span><span className="value">: </span>
                <div className="value-block">
                  <div className="sub-item"><span className="sub-label">Kampus A</span><span className="sub-value">: {profile.address_campus_a || '-'}</span></div>
                  <div className="sub-item"><span className="sub-label">Kampus B</span><span className="sub-value">: {profile.address_campus_b || '-'}</span></div>
                  <div className="sub-item"><span className="sub-label">Kecamatan</span><span className="sub-value">: {profile.district || '-'}</span></div>
                  <div className="sub-item"><span className="sub-label">Kabupaten / Kota</span><span className="sub-value">: {profile.city || '-'}</span></div>
                  <div className="sub-item"><span className="sub-label">Provinsi</span><span className="sub-value">: {profile.province || '-'}</span></div>
                  <div className="sub-item"><span className="sub-label">Kode Pos</span><span className="sub-value">: {profile.postal_code || '-'}</span></div>
                </div>
              </li>
              <li><span className="label">6 Telepon & Faksimili</span><span className="value">: {profile.phone || '-'}{profile.fax ? ' / ' + profile.fax : ''}</span></li>
              <li><span className="label">7 SK Pendirian Sekolah</span><span className="value">: {profile.sk_pendirian || '-'}</span></li>
              <li><span className="label">8 Alamat Email</span><span className="value">: {profile.email || '-'}</span></li>
              <li><span className="label">9 Website</span><span className="value">: {profile.website || '-'}</span></li>
              <li><span className="label">10 Status Akreditasi</span><span className="value">: {profile.accreditation || '-'}</span></li>
              <li><span className="label">11 Tanggal Akreditasi</span><span className="value">: {profile.accreditation_date || '-'}</span></li>
              <li><span className="label">12 Waktu KBM di Sekolah</span><span className="value">: {profile.kbm_time || '-'}</span></li>
              <li><span className="label">13 Nama Kepala Sekolah</span><span className="value">: {profile.principal_name || '-'}</span></li>
              <li><span className="label">14 SK Kepala Sekolah</span><span className="value">: {profile.sk_principal || '-'}</span></li>
              <li><span className="label">15 Tanggal SK</span><span className="value">: {profile.sk_principal_date || '-'}</span></li>
              <li><span className="label">16 Kompetensi Keahlian</span><span className="value">: </span>
                <div className="value-block">
                  {(profile.programs || []).map((p: string, idx: number) => (
                    <div key={idx}>{idx + 1}. {p}</div>
                  ))}
                </div>
              </li>
            </ol>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow print:shadow-none p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Nama Sekolah</label>
              {editing ? (
                <input value={profile.name || ''} onChange={(e) => setProfile({...profile, name: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.name || '-'}</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">NSS</label>
              {editing ? (
                <input value={profile.nss || ''} onChange={(e) => setProfile({...profile, nss: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.nss || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">NPSN</label>
              {editing ? (
                <input value={profile.npsn || ''} onChange={(e) => setProfile({...profile, npsn: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.npsn || '-'}</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Status</label>
              {editing ? (
                <input value={profile.status || ''} onChange={(e) => setProfile({...profile, status: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.status || '-'}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-500">Alamat Lengkap</label>
              {editing ? (
                <textarea value={profile.address || ''} onChange={(e) => setProfile({...profile, address: e.target.value})} rows={2} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.address || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Alamat Kampus A</label>
              {editing ? (
                <input value={profile.address_campus_a || ''} onChange={(e) => setProfile({...profile, address_campus_a: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.address_campus_a || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Alamat Kampus B</label>
              {editing ? (
                <input value={profile.address_campus_b || ''} onChange={(e) => setProfile({...profile, address_campus_b: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.address_campus_b || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Kecamatan</label>
              {editing ? (
                <input value={profile.district || ''} onChange={(e) => setProfile({...profile, district: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.district || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Kabupaten / Kota</label>
              {editing ? (
                <input value={profile.city || ''} onChange={(e) => setProfile({...profile, city: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.city || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Provinsi</label>
              {editing ? (
                <input value={profile.province || ''} onChange={(e) => setProfile({...profile, province: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.province || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Kode Pos</label>
              {editing ? (
                <input value={profile.postal_code || ''} onChange={(e) => setProfile({...profile, postal_code: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.postal_code || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Telepon</label>
              {editing ? (
                <input value={profile.phone || ''} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.phone || '-'}</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Faksimili</label>
              {editing ? (
                <input value={profile.fax || ''} onChange={(e) => setProfile({...profile, fax: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.fax || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">SK Pendirian Sekolah</label>
              {editing ? (
                <input value={profile.sk_pendirian || ''} onChange={(e) => setProfile({...profile, sk_pendirian: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.sk_pendirian || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Tanggal Akreditasi</label>
              {editing ? (
                <input value={profile.accreditation_date || ''} onChange={(e) => setProfile({...profile, accreditation_date: e.target.value})} type="date" className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.accreditation_date || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Waktu KBM di Sekolah</label>
              {editing ? (
                <input value={profile.kbm_time || ''} onChange={(e) => setProfile({...profile, kbm_time: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.kbm_time || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Email</label>
              {editing ? (
                <input value={profile.email || ''} onChange={(e) => setProfile({...profile, email: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.email || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Website</label>
              {editing ? (
                <input value={profile.website || ''} onChange={(e) => setProfile({...profile, website: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.website || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Nama Kepala Sekolah</label>
              {editing ? (
                <input value={profile.principal_name || ''} onChange={(e) => setProfile({...profile, principal_name: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.principal_name || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">SK Kepala Sekolah</label>
              {editing ? (
                <input value={profile.sk_principal || ''} onChange={(e) => setProfile({...profile, sk_principal: e.target.value})} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.sk_principal || '-'}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Tanggal SK Kepala Sekolah</label>
              {editing ? (
                <input value={profile.sk_principal_date || ''} onChange={(e) => setProfile({...profile, sk_principal_date: e.target.value})} type="date" className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <p className="mt-1 text-gray-900">{profile.sk_principal_date || '-'}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-500">Kompetensi Keahlian (satu per baris)</label>
              {editing ? (
                <textarea value={programsText} onChange={(e) => setProgramsText(e.target.value)} rows={4} className="mt-1 w-full border rounded px-3 py-2" />
              ) : (
                <div className="mt-1 text-gray-900">{(profile.programs || []).length > 0 ? (profile.programs || []).map((p: string, idx: number) => <div key={idx}>{idx+1}. {p}</div>) : '-'}</div>
              )}
            </div>
          </div>
        </div>

        <style>{`
          @media print { 
            @page { size: A4 portrait; margin: 8mm }
            html, body { background: #fff !important; color: #000 !important }
            .print\:hidden { display: none !important }
            /* Ensure printable block is clean and compact */
            body * { visibility: hidden !important }
            .print-only, .print-only * { visibility: visible !important }
            .print-only { position: absolute; left: 0; top: 0; width: calc(100% - 16mm); box-sizing: border-box; padding: 6mm 8mm !important; margin: 0 auto !important }
            .print-header { text-align: center; margin-bottom: 6px }
            .print-logo { width: 70px; height: auto; display: block; margin: 0 auto 6px }
            .print-title { font-size: 13.5pt; font-weight: 700; margin-bottom: 4px }
            .print-content { font-size: 9.5pt; line-height: 1.4 }
            .print-list { counter-reset: item; list-style: none; padding-left: 0; margin: 0 }
            .print-list li { margin: 6px 0; display: block }
            .print-list .label { display: inline-block; width: 30%; vertical-align: top; font-weight: 600 }
            .print-list .value { display: inline-block; width: 68% }
            .print-list .value-block { margin-top: 4px; margin-left: 32% }
            .sub-item { display: flex; gap: 6px; margin-bottom: 2px }
            .sub-label { width: 90px; font-weight: 700 }
            .sub-value { flex: 1 }
            .no-print { display: none !important }
            body { -webkit-print-color-adjust: exact }
          }
          @media screen {
            .print-only { display: none }
          }
        `}</style>
      </div>
    </AdminLayout>
  )
}
