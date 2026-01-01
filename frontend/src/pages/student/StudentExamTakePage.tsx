import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import {
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Send,
  Shield
} from 'lucide-react'

interface Question {
  id: string
  question_text: string
  question_type: 'MULTIPLE_CHOICE' | 'ESSAY' | 'TRUE_FALSE' | 'MULTIPLE_CHOICE_COMPLEX'
  question_image_url: string | null
  question_video_url: string | null
  option_a: string | null
  option_b: string | null
  option_c: string | null
  option_d: string | null
  option_e: string | null
  option_a_image_url: string | null
  option_b_image_url: string | null
  option_c_image_url: string | null
  option_d_image_url: string | null
  option_e_image_url: string | null
  points: number
  order_number: number
  section: 'OBJECTIVE' | 'ESSAY'
  correct_answer: any
}

interface Exam {
  id: string
  title: string
  description: string
  type: string
  duration: number
  start_time: string
  end_time: string
  subject: {
    name: string
  }
  questions: Question[]
}

export default function StudentExamTakePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  
  // Exam data
  const [exam, setExam] = useState<Exam | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  
  // Timer
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [examStartTime, setExamStartTime] = useState<Date | null>(null)
  
  // Lockdown & Violations
  const [violations, setViolations] = useState(0)
  const [showViolationWarning, setShowViolationWarning] = useState(false)
  const [lastViolationType, setLastViolationType] = useState('')
  
  // Submission
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const violationTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch exam data
  useEffect(() => {
    if (id) {
      fetchExam()
    }
  }, [id])

  // Check fullscreen status
  const [isFullscreen, setIsFullscreen] = useState(false)
  
  useEffect(() => {
    const checkFullscreen = () => {
      const isFS = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      )
      setIsFullscreen(isFS)
    }
    
    checkFullscreen()
    document.addEventListener('fullscreenchange', checkFullscreen)
    document.addEventListener('webkitfullscreenchange', checkFullscreen)
    document.addEventListener('mozfullscreenchange', checkFullscreen)
    
    return () => {
      document.removeEventListener('fullscreenchange', checkFullscreen)
      document.removeEventListener('webkitfullscreenchange', checkFullscreen)
      document.removeEventListener('mozfullscreenchange', checkFullscreen)
    }
  }, [])
  
  const enterFullscreen = async () => {
    const elem = document.documentElement
    try {
      if (elem.requestFullscreen) {
        await elem.requestFullscreen()
      } else if ((elem as any).webkitRequestFullscreen) {
        await (elem as any).webkitRequestFullscreen()
      } else if ((elem as any).mozRequestFullScreen) {
        await (elem as any).mozRequestFullScreen()
      } else if ((elem as any).msRequestFullscreen) {
        await (elem as any).msRequestFullscreen()
      }
      setIsFullscreen(true)
    } catch (err) {
      console.error('Fullscreen error:', err)
      toast.error('Gagal masuk fullscreen. Coba tekan F11 pada keyboard!')
    }
  }

  // Setup lockdown when exam is loaded
  useEffect(() => {
    if (exam && !loading) {
      setupLockdown()
      startTimer()
    }

    return () => {
      cleanupLockdown()
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
      }
    }
  }, [exam, loading])

  const hasAutoSubmitted = useRef(false)

  const handleAutoSubmit = useCallback(async (reason: string) => {
    // Prevent multiple auto-submits
    if (hasAutoSubmitted.current || submitting) {
      console.log('⚠️ Already submitted or submitting, skipping')
      return
    }
    
    hasAutoSubmitted.current = true
    console.log('🚨 AUTO SUBMIT TRIGGERED:', reason)
    
    // Cleanup lockdown immediately
    cleanupLockdown()
    
    // Show notification
    toast.error(`Ujian otomatis disubmit: ${reason}`, { duration: 3000 })
    
    setSubmitting(true)
    const token = localStorage.getItem('accessToken')
    const user = JSON.parse(localStorage.getItem('user') || '{}')

    const formattedAnswers: Record<string, any> = {}
    exam?.questions.forEach(q => {
      formattedAnswers[q.id] = answers[q.id] || null
    })

    try {
      await axios.post(
        `/api/exams/${id}/answers`,
        {
          student_id: user.id,
          answers: formattedAnswers,
          is_final_submit: true
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      
      // Navigate immediately regardless of response
      navigate('/student/exams', { replace: true })
    } catch (error: any) {
      console.error('Error auto-submitting:', error)
      // Still navigate even if submit fails
      navigate('/student/exams', { replace: true })
    }
  }, [submitting, exam, answers, id, navigate])

  // Auto-submit when time runs out
  useEffect(() => {
    if (timeRemaining <= 0 && examStartTime && !hasAutoSubmitted.current) {
      handleAutoSubmit('Waktu habis')
    }
  }, [timeRemaining, examStartTime, handleAutoSubmit])

  // Auto-submit on 4th violation
  useEffect(() => {
    if (violations >= 4 && examStartTime && !hasAutoSubmitted.current) {
      console.log('🚨 AUTO SUBMIT TRIGGERED! Violations:', violations)
      handleAutoSubmit('Terlalu banyak pelanggaran')
    }
  }, [violations, examStartTime, handleAutoSubmit])

  const fetchExam = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      console.log('🔍 Fetching exam:', id)

      // Use the startExam endpoint which includes validation
      // Add timestamp to prevent caching + force fresh data
      const response = await axios.get(
        `/api/exams/${id}/start?student_id=${user.id}&_t=${Date.now()}`,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          } 
        }
      )

      console.log('✅ Exam data received:', response.data)

      if (response.data.success) {
        const examData = response.data.data
        
        setExam(examData)
        setTimeRemaining(examData.duration * 60) // Convert to seconds
      }
    } catch (error: any) {
      console.error('❌ Error fetching exam:', error.response?.data || error)
      const errorMessage = error.response?.data?.message || 'Gagal memuat ujian'
      toast.error(errorMessage)
      navigate('/student/exams')
    } finally {
      setLoading(false)
    }
  }

  const setupLockdown = () => {
    // Fullscreen already requested from button click
    // Just setup event listeners

    // Prevent context menu
    document.addEventListener('contextmenu', preventContextMenu)
    
    // Prevent keyboard shortcuts
    document.addEventListener('keydown', preventKeyboardShortcuts)
    
    // Detect fullscreen changes
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
    document.addEventListener('mozfullscreenchange', handleFullscreenChange)
    document.addEventListener('MSFullscreenChange', handleFullscreenChange)
    
    // Detect visibility changes (tab switching)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // Detect window blur (switching to other apps)
    window.addEventListener('blur', handleWindowBlur)
    
    // Prevent copy/paste
    document.addEventListener('copy', preventCopyPaste)
    document.addEventListener('paste', preventCopyPaste)
    document.addEventListener('cut', preventCopyPaste)
    
    // Disable text selection
    document.body.style.userSelect = 'none'
    document.body.style.webkitUserSelect = 'none'
  }

  const cleanupLockdown = () => {
    document.removeEventListener('contextmenu', preventContextMenu)
    document.removeEventListener('keydown', preventKeyboardShortcuts)
    document.removeEventListener('fullscreenchange', handleFullscreenChange)
    document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
    document.removeEventListener('mozfullscreenchange', handleFullscreenChange)
    document.removeEventListener('MSFullscreenChange', handleFullscreenChange)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('blur', handleWindowBlur)
    document.removeEventListener('copy', preventCopyPaste)
    document.removeEventListener('paste', preventCopyPaste)
    document.removeEventListener('cut', preventCopyPaste)
    
    document.body.style.userSelect = ''
    document.body.style.webkitUserSelect = ''
    
    exitFullscreen()
  }

  const requestFullscreen = () => {
    const elem = document.documentElement
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(() => {
        recordViolation('Gagal masuk fullscreen')
      })
    } else if ((elem as any).webkitRequestFullscreen) {
      (elem as any).webkitRequestFullscreen()
    } else if ((elem as any).mozRequestFullScreen) {
      (elem as any).mozRequestFullScreen()
    } else if ((elem as any).msRequestFullscreen) {
      (elem as any).msRequestFullscreen()
    }
  }

  const exitFullscreen = () => {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {})
    } else if ((document as any).webkitExitFullscreen) {
      (document as any).webkitExitFullscreen()
    } else if ((document as any).mozCancelFullScreen) {
      (document as any).mozCancelFullScreen()
    } else if ((document as any).msExitFullscreen) {
      (document as any).msExitFullscreen()
    }
  }

  const preventContextMenu = (e: MouseEvent) => {
    e.preventDefault()
    return false
  }

  const preventKeyboardShortcuts = (e: KeyboardEvent) => {
    console.log('🔑 Key pressed:', e.key, 'Alt:', e.altKey, 'Ctrl:', e.ctrlKey)
    
    // Prevent F11, Esc, Ctrl+W, Ctrl+T, Alt+Tab, etc.
    const forbiddenKeys = [
      'F11', 'Escape', 'F5', 'F12',
      'PrintScreen', 'Home', 'End'
    ]
    
    const forbiddenCombos = [
      e.ctrlKey && e.key === 'w', // Close tab
      e.ctrlKey && e.key === 't', // New tab
      e.ctrlKey && e.key === 'n', // New window
      e.ctrlKey && e.shiftKey && e.key === 'n', // New incognito
      e.ctrlKey && e.key === 'r', // Refresh
      e.ctrlKey && e.shiftKey && e.key === 'i', // Dev tools
      e.ctrlKey && e.shiftKey && e.key === 'j', // Dev tools
      e.ctrlKey && e.shiftKey && e.key === 'c', // Inspect
      e.ctrlKey && e.key === 'u', // View source
      e.ctrlKey && e.key === 's', // Save
      e.ctrlKey && e.key === 'p', // Print
      e.altKey && e.key === 'Tab', // Switch app
      e.altKey && e.key === 'F4', // Close window
      e.metaKey && e.key === 'w', // Mac close
      e.metaKey && e.key === 't', // Mac new tab
    ]

    if (forbiddenKeys.includes(e.key) || forbiddenCombos.some(combo => combo)) {
      console.log('⛔ Forbidden key detected!', e.key)
      e.preventDefault()
      e.stopPropagation()
      recordViolation(`Tombol terlarang: ${e.key}`)
      return false
    }
  }

  const preventCopyPaste = (e: Event) => {
    e.preventDefault()
    recordViolation('Copy/Paste tidak diizinkan')
    return false
  }

  const handleFullscreenChange = () => {
    const isCurrentlyFullscreen = !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).mozFullScreenElement ||
      (document as any).msFullscreenElement
    )

    console.log('📺 Fullscreen changed:', isCurrentlyFullscreen, 'Exam started:', !!examStartTime)

    if (!isCurrentlyFullscreen && examStartTime) {
      console.log('⛔ Exited fullscreen - recording violation')
      recordViolation('Keluar dari fullscreen')
      // Try to re-enter fullscreen
      setTimeout(() => {
        requestFullscreen()
      }, 100)
    }
  }

  const handleVisibilityChange = () => {
    console.log('👁️ Visibility changed:', document.hidden, 'Exam started:', !!examStartTime)
    if (document.hidden && examStartTime) {
      console.log('⛔ Tab hidden - recording violation')
      recordViolation('Berpindah tab')
    }
  }

  const handleWindowBlur = () => {
    console.log('🪟 Window blur, Exam started:', !!examStartTime)
    if (examStartTime) {
      console.log('⛔ Window blur - recording violation')
      recordViolation('Berpindah aplikasi')
    }
  }

  const recordViolation = (type: string) => {
    console.log('🚨 VIOLATION RECORDED:', type)
    
    setViolations(prev => {
      const newCount = prev + 1
      console.log('📊 Violation count:', newCount)
      
      setLastViolationType(type)
      setShowViolationWarning(true)

      // Auto-hide warning after 5 seconds
      if (violationTimeoutRef.current) {
        clearTimeout(violationTimeoutRef.current)
      }
      violationTimeoutRef.current = setTimeout(() => {
        setShowViolationWarning(false)
      }, 5000)

      // Show toast
      if (newCount < 4) {
        toast.error(`Pelanggaran ${newCount}/3: ${type}`, {
          duration: 5000,
          icon: '⚠️'
        })
      } else {
        toast.error(`PELANGGARAN KE-4! Ujian akan disubmit otomatis!`, {
          duration: 5000,
          icon: '🚨'
        })
      }

      return newCount
    })
  }

  const startTimer = () => {
    setExamStartTime(new Date())
    
    timerIntervalRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 0) {
          if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const getTimeColor = () => {
    const percentage = (timeRemaining / (exam!.duration * 60)) * 100
    if (percentage <= 10) return 'text-red-600'
    if (percentage <= 25) return 'text-orange-600'
    return 'text-green-600'
  }

  const handleAnswerChange = (questionId: string, answer: any) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1)
    }
  }

  const handleNextQuestion = () => {
    if (exam && currentQuestionIndex < exam.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
    }
  }

  const handleQuestionNavigation = (index: number) => {
    setCurrentQuestionIndex(index)
  }

  const handleSubmitClick = () => {
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmit = async () => {
    setShowSubmitConfirm(false)
    await submitExam(false)
  }

  const submitExam = async (isAutoSubmit: boolean) => {
    if (submitting) return

    try {
      setSubmitting(true)
      const token = localStorage.getItem('accessToken')
      const user = JSON.parse(localStorage.getItem('user') || '{}')

      // Format answers
      const formattedAnswers: Record<string, any> = {}
      exam?.questions.forEach(q => {
        formattedAnswers[q.id] = answers[q.id] || null
      })

      const response = await axios.post(
        `/api/exams/${id}/answers`,
        {
          student_id: user.id,
          answers: formattedAnswers,
          is_final_submit: true
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        cleanupLockdown()
        toast.success(
          isAutoSubmit 
            ? 'Ujian telah disubmit otomatis' 
            : 'Ujian berhasil dikumpulkan!',
          { duration: 5000 }
        )
        navigate('/student/exams')
      }
    } catch (error: any) {
      console.error('Error submitting exam:', error)
      toast.error(error.response?.data?.message || 'Gagal mengumpulkan ujian')
      setSubmitting(false)
    }
  }

  // Fullscreen Gate - MUST enter fullscreen before starting exam
  if (!isFullscreen) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-8 text-center">
          <div className="mb-6">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-12 h-12 text-red-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Mode Fullscreen Diperlukan
            </h1>
            <p className="text-gray-600">
              Untuk menjaga integritas ujian, Anda harus masuk mode fullscreen
            </p>
          </div>

          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 text-left">
            <h3 className="font-bold text-yellow-800 mb-2">Peraturan Ujian:</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>✓ Ujian akan berjalan dalam mode fullscreen</li>
              <li>✓ Jangan keluar dari fullscreen atau buka tab lain</li>
              <li>✓ Anda memiliki 3x kesempatan pelanggaran</li>
              <li>✓ Pelanggaran ke-4 akan otomatis submit ujian</li>
            </ul>
          </div>

          <button
            onClick={enterFullscreen}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 text-lg mb-4"
          >
            <Shield className="w-6 h-6" />
            Masuk Fullscreen & Mulai Ujian
          </button>

          <p className="text-sm text-gray-500">
            Atau tekan <kbd className="px-2 py-1 bg-gray-200 rounded">F11</kbd> pada keyboard
          </p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading ujian...</div>
      </div>
    )
  }

  if (!exam) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Ujian tidak ditemukan</div>
      </div>
    )
  }

  const currentQuestion = exam.questions[currentQuestionIndex]
  const answeredCount = Object.keys(answers).length
  const totalQuestions = exam.questions.length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Bar - Fixed */}
      <div className="fixed top-0 left-0 right-0 bg-white shadow-lg z-50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Exam Info */}
            <div>
              <h1 className="text-lg font-bold text-gray-900">{exam.title}</h1>
              <p className="text-sm text-gray-600">{exam.subject.name}</p>
            </div>

            {/* Timer */}
            <div className={`flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg ${getTimeColor()}`}>
              <Clock className="w-5 h-5" />
              <span className="text-xl font-bold font-mono">{formatTime(timeRemaining)}</span>
            </div>

            {/* Violations */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-gray-600" />
                <span className="text-sm text-gray-600">
                  Pelanggaran: <span className={violations >= 3 ? 'text-red-600 font-bold' : 'font-medium'}>{violations}/3</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Violation Warning */}
      {showViolationWarning && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-red-600 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3">
            <AlertTriangle className="w-6 h-6" />
            <div>
              <p className="font-bold">PELANGGARAN {violations}/3!</p>
              <p className="text-sm">{lastViolationType}</p>
              {violations >= 3 && (
                <p className="text-sm font-bold mt-1">Pelanggaran berikutnya = AUTO SUBMIT!</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="pt-24 pb-32 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Question Navigation - Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-md p-4 sticky top-24">
                <h3 className="font-bold text-gray-900 mb-3">Navigasi Soal</h3>
                <div className="grid grid-cols-5 gap-2">
                  {exam.questions.map((q, index) => (
                    <button
                      key={q.id}
                      onClick={() => handleQuestionNavigation(index)}
                      className={`
                        w-10 h-10 rounded-lg font-medium text-sm transition-all
                        ${currentQuestionIndex === index
                          ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                          : answers[q.id]
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }
                      `}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Dijawab:</span>
                    <span className="font-bold text-gray-900">{answeredCount}/{totalQuestions}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Question Content */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-lg shadow-md p-6">
                {/* Question Header */}
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                  <div>
                    <span className="text-sm text-gray-600">Soal {currentQuestionIndex + 1} dari {totalQuestions}</span>
                    <span className="ml-3 px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                      {currentQuestion.section === 'OBJECTIVE' ? 'Pilihan Ganda' : 'Essay'}
                    </span>
                    <span className="ml-2 text-sm text-gray-600">({currentQuestion.points} poin)</span>
                  </div>
                </div>

                {/* Question Text */}
                <div className="mb-6">
                  <p className="text-lg text-gray-900 whitespace-pre-wrap leading-relaxed">
                    {currentQuestion.question_text}
                  </p>
                  
                  {/* Question Image */}
                  {currentQuestion.question_image_url && (
                    <div className="mt-4">
                      <img
                        src={`${currentQuestion.question_image_url}`}
                        alt="Question"
                        className="max-w-full h-auto rounded-lg border border-gray-200"
                      />
                    </div>
                  )}

                  {/* Question Video */}
                  {currentQuestion.question_video_url && (
                    <div className="mt-4">
                      <video
                        src={`${currentQuestion.question_video_url}`}
                        controls
                        className="max-w-full h-auto rounded-lg border border-gray-200"
                      />
                    </div>
                  )}
                </div>

                {/* Answer Options */}
                <div className="space-y-3">
                  {currentQuestion.question_type === 'MULTIPLE_CHOICE' && (
                    <>
                      {['a', 'b', 'c', 'd', 'e'].map((option) => {
                        const optionKey = `option_${option}` as keyof Question
                        const optionImageKey = `option_${option}_image_url` as keyof Question
                        const optionText = currentQuestion[optionKey]
                        const optionImage = currentQuestion[optionImageKey]
                        
                        if (!optionText) return null

                        return (
                          <label
                            key={option}
                            className={`
                              flex items-start p-4 border-2 rounded-lg cursor-pointer transition-all
                              ${answers[currentQuestion.id] === option
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                              }
                            `}
                          >
                            <input
                              type="radio"
                              name={`question-${currentQuestion.id}`}
                              value={option}
                              checked={answers[currentQuestion.id] === option}
                              onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                              className="mt-1 mr-3"
                            />
                            <div className="flex-1">
                              <span className="text-gray-900">{optionText as string}</span>
                              {optionImage && (
                                <img
                                  src={`${optionImage}`}
                                  alt="Option"
                                  className="mt-2 max-w-xs h-auto rounded border border-gray-200"
                                />
                              )}
                            </div>
                          </label>
                        )
                      })}
                    </>
                  )}

                  {currentQuestion.question_type === 'TRUE_FALSE' && (
                    <>
                      <label className={`
                        flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all
                        ${answers[currentQuestion.id] === 'true'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                        }
                      `}>
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value="true"
                          checked={answers[currentQuestion.id] === 'true'}
                          onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                          className="mr-3"
                        />
                        <span className="text-gray-900">Benar</span>
                      </label>
                      <label className={`
                        flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all
                        ${answers[currentQuestion.id] === 'false'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                        }
                      `}>
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value="false"
                          checked={answers[currentQuestion.id] === 'false'}
                          onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                          className="mr-3"
                        />
                        <span className="text-gray-900">Salah</span>
                      </label>
                    </>
                  )}

                  {currentQuestion.question_type === 'ESSAY' && (
                    <textarea
                      value={answers[currentQuestion.id] || ''}
                      onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                      rows={8}
                      placeholder="Tulis jawaban Anda di sini..."
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                    />
                  )}

                  {currentQuestion.question_type === 'MULTIPLE_CHOICE_COMPLEX' && (
                    <div className="space-y-2">
                      {['a', 'b', 'c', 'd', 'e'].map((option) => {
                        const optionKey = `option_${option}` as keyof Question
                        const optionText = currentQuestion[optionKey]
                        
                        if (!optionText) return null

                        const selectedOptions = answers[currentQuestion.id] || []

                        return (
                          <label
                            key={option}
                            className={`
                              flex items-start p-4 border-2 rounded-lg cursor-pointer transition-all
                              ${selectedOptions.includes(option)
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                              }
                            `}
                          >
                            <input
                              type="checkbox"
                              value={option}
                              checked={selectedOptions.includes(option)}
                              onChange={(e) => {
                                const newSelected = e.target.checked
                                  ? [...selectedOptions, option]
                                  : selectedOptions.filter((o: string) => o !== option)
                                handleAnswerChange(currentQuestion.id, newSelected)
                              }}
                              className="mt-1 mr-3"
                            />
                            <div>
                              <span className="text-gray-900">{optionText as string}</span>
                            </div>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation - Fixed */}
      <div className="fixed bottom-0 left-0 right-0 bg-white shadow-lg border-t border-gray-200 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={handlePreviousQuestion}
              disabled={currentQuestionIndex === 0}
              className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Sebelumnya</span>
            </button>

            <div className="text-center">
              <p className="text-sm text-gray-600">
                Soal {currentQuestionIndex + 1} dari {totalQuestions}
              </p>
              <p className="text-xs text-gray-500">
                {answeredCount} soal terjawab
              </p>
            </div>

            {currentQuestionIndex < totalQuestions - 1 ? (
              <button
                onClick={handleNextQuestion}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <span>Selanjutnya</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmitClick}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                <Send className="w-5 h-5" />
                <span>Kumpulkan Ujian</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-8 h-8 text-orange-500" />
              <h2 className="text-xl font-bold text-gray-900">Konfirmasi Pengumpulan</h2>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                Apakah Anda yakin ingin mengumpulkan ujian?
              </p>
              <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Soal:</span>
                  <span className="font-medium">{totalQuestions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Terjawab:</span>
                  <span className="font-medium">{answeredCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Belum Dijawab:</span>
                  <span className="font-medium text-red-600">{totalQuestions - answeredCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Waktu Tersisa:</span>
                  <span className="font-medium">{formatTime(timeRemaining)}</span>
                </div>
              </div>
              {answeredCount < totalQuestions && (
                <p className="text-orange-600 text-sm mt-3">
                  ⚠️ Masih ada {totalQuestions - answeredCount} soal yang belum dijawab!
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Mengumpulkan...' : 'Ya, Kumpulkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
