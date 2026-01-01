import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import axios from 'axios'
import { User, Lock } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  // Array of images from kegiatan folder
  const images = [
    '/kegiatan/foto1.jpeg',
    '/kegiatan/foto2.jpeg',
    '/kegiatan/foto3.jpeg',
    '/kegiatan/foto4.jpeg',
    '/kegiatan/foto5.jpeg',
    '/kegiatan/foto6.jpeg',
    '/kegiatan/foto7.jpeg',
    '/kegiatan/foto8.jpeg',
  ]

  // Auto slide images
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length)
    }, 3000)

    return () => clearInterval(interval)
  }, [images.length])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!username || !password) {
      toast.error('Username dan password harus diisi')
      return
    }

    setLoading(true)

    try {
      const response = await axios.post('/api/auth/login', {
        username,
        password
      })

      if (response.data.success) {
        localStorage.setItem('accessToken', response.data.data.accessToken)
        localStorage.setItem('user', JSON.stringify(response.data.data.user))
        
        const userRole = response.data.data.user.role
        
        toast.success('Login berhasil!')
        
        // Redirect based on role
        if (userRole === 'ADMIN') {
          navigate('/dashboard')
        } else if (userRole === 'TEACHER') {
          navigate('/teacher/dashboard')
        } else if (userRole === 'STUDENT') {
          navigate('/student/dashboard')
        } else {
          navigate('/dashboard')
        }
      }
    } catch (error: any) {
      console.error('Login error:', error)
      toast.error(error.response?.data?.message || 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 px-4 py-8 relative overflow-hidden">
      {/* Background circles decoration */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full opacity-20 -translate-x-1/2 -translate-y-1/2"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-400 rounded-full opacity-20 translate-x-1/2 translate-y-1/2"></div>

      <div className="max-w-5xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden relative z-10">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Left Side - Login Form */}
          <div className="p-8 md:p-12 flex flex-col justify-center">
            {/* Logo & Title */}
            <div className="text-center mb-8">
              <img 
                src="/logo-kgb2.png" 
                alt="Logo SMKS KGB2" 
                className="w-24 h-24 mx-auto mb-4"
              />
              <h1 className="text-2xl font-bold text-blue-700">SMKS Karya Guna Bhakti 2</h1>
              <p className="text-gray-600 text-sm mt-1">Sistem Integrasi Sekolah (SIS)</p>
            </div>

            {/* Welcome Text */}
            <div className="text-center mb-6">
              <h2 className="text-xl font-semibold text-gray-800">Selamat Datang</h2>
              <p className="text-gray-600 text-sm mt-1">Silakan login untuk melanjutkan</p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                    placeholder="Masukkan username Anda"
                    disabled={loading}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                    placeholder="Masukkan password Anda"
                    disabled={loading}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg"
              >
                {loading ? 'Loading...' : 'LOGIN'}
              </button>
            </form>

            {/* Footer Text */}
            <p className="text-center text-sm text-gray-500 mt-6">
              Hubungi administrator untuk mendapatkan akun
            </p>
          </div>

          {/* Right Side - Image Slider */}
          <div className="relative bg-gradient-to-br from-blue-500 to-blue-700 p-8 md:p-12 flex items-center justify-center">
            <div className="relative w-full h-full min-h-[400px] rounded-xl overflow-hidden shadow-xl">
              {images.map((image, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 transition-opacity duration-1000 ${
                    index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <img
                    src={image}
                    alt={`Kegiatan Sekolah ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-6">
                    <h3 className="text-white text-xl font-semibold">Kegiatan Sekolah</h3>
                  </div>
                </div>
              ))}

              {/* Dots Indicator */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                {images.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === currentImageIndex 
                        ? 'bg-white w-8' 
                        : 'bg-white/50 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute bottom-4 left-0 right-0 text-center text-white text-sm">
        <p>© 2025 Sistem Integrasi Sekolah</p>
        <p className="text-xs mt-1">by tripleone. All right reserved</p>
      </div>
    </div>
  )
}
