import AdminLayout from '../../components/layout/AdminLayout'
import { Building2 } from 'lucide-react'

export default function TrainingClassPage() {
  return (
    <AdminLayout breadcrumbs={[
      { label: 'Beranda', href: '/dashboard' },
      { label: 'MASTER DATA' },
      { label: 'Kelas Training' }
    ]}>
      <div className="flex flex-col items-center justify-center py-24">
        <div className="p-6 bg-white rounded-lg shadow-md text-center w-full max-w-xl">
          <div className="flex items-center justify-center mb-4">
            <div className="p-3 bg-yellow-100 rounded-full">
              <Building2 className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Kelas Training</h1>
          <p className="text-sm text-gray-600">Menu ini sedang dalam pengembangan. Mohon cek kembali nanti.</p>
        </div>
      </div>
    </AdminLayout>
  )
}
