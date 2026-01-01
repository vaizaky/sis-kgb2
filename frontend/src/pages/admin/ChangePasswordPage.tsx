import { useState } from 'react'
import axios from 'axios'
import AdminLayout from '../../components/layout/AdminLayout'
import toast from 'react-hot-toast'

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: any) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi password tidak cocok')
      return
    }
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const res = await axios.post('/api/auth/change-password', { currentPassword, newPassword }, { headers: { Authorization: `Bearer ${token}` } })
      if (res.data.success) {
        toast.success('Password berhasil diubah')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err?.response?.data?.message || 'Gagal mengubah password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminLayout breadcrumbs={[{ label: 'Pengaturan' }, { label: 'Ubah Password' }]}>
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Ubah Password</h1>
          <p className="text-sm text-gray-600 mt-1">Ganti password akun Anda (masukkan password lama untuk verifikasi)</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 max-w-md">
          <div className="mb-4">
            <label className="text-sm font-medium text-gray-500">Password Saat Ini</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
          </div>
          <div className="mb-4">
            <label className="text-sm font-medium text-gray-500">Password Baru</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
          </div>
          <div className="mb-4">
            <label className="text-sm font-medium text-gray-500">Konfirmasi Password Baru</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
          </div>
          <div className="flex space-x-3">
            <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">{loading ? 'Menyimpan...' : 'Simpan'}</button>
            <button type="button" onClick={() => { setCurrentPassword(''); setNewPassword(''); setConfirmPassword('') }} className="px-4 py-2 border rounded-lg">Batal</button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
