import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import LoginPage from './pages/auth/LoginPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import AcademicYearPage from './pages/admin/AcademicYearPage'
import AcademicYearFormPage from './pages/admin/AcademicYearFormPage'
import MajorPage from './pages/admin/MajorPage'
import MajorFormPage from './pages/admin/MajorFormPage'
import SubjectPage from './pages/admin/SubjectPage'
import SubjectFormPage from './pages/admin/SubjectFormPage'
import ClassPage from './pages/admin/ClassPage'
import ClassFormPage from './pages/admin/ClassFormPage'
import TrainingClassPage from './pages/admin/TrainingClassPage'
import TeacherPage from './pages/admin/TeacherPage'
import TeacherFormPage from './pages/admin/TeacherFormPage'
import StudentPage from './pages/admin/StudentPage'
import StudentFormPage from './pages/admin/StudentFormPage'
import TeacherAssignmentPage from './pages/admin/TeacherAssignmentPage'
import TeacherAssignmentFormPage from './pages/admin/TeacherAssignmentFormPage'
import ExportImportPage from './pages/admin/ExportImportPage'
import GradeInputPage from './pages/teacher/GradeInputPage'
import AdminGradeInputPage from './pages/admin/GradeInputPage'
import GradeRecapPage from './pages/teacher/GradeRecapPage'
import TeacherDashboardPage from './pages/teacher/TeacherDashboardPage'
import AttendanceInputPage from './pages/teacher/AttendanceInputPage'
import AttendanceHistoryPage from './pages/teacher/AttendanceHistoryPage'
import AttendanceRecapPage from './pages/teacher/AttendanceRecapPage'
import ReportCardPage from './pages/admin/ReportCardPage'
import MaterialsPage from './pages/teacher/MaterialsPage'
import AssignmentsPage from './pages/teacher/AssignmentsPage'
import AssignmentSubmissionsPage from './pages/teacher/AssignmentSubmissionsPage'
import ExamsPage from './pages/teacher/ExamsPage'
import ExamFormPage from './pages/teacher/ExamFormPage'
import ExamResultsPage from './pages/teacher/ExamResultsPage'
import ExamQuestionsPage from './pages/teacher/ExamQuestionsPage'
import QuestionBankPage from './pages/teacher/QuestionBankPage'
import StudentDashboardPage from './pages/student/StudentDashboardPage'
import StudentMaterialsPage from './pages/student/StudentMaterialsPage'
import StudentAssignmentsPage from './pages/student/StudentAssignmentsPage'
import StudentExamsPage from './pages/student/StudentExamsPage'
import StudentExamTakePage from './pages/student/StudentExamTakePage'
import StudentAttendancePage from './pages/student/StudentAttendancePage'
import StudentGradesPage from './pages/student/StudentGradesPage'
import TeacherProfilePage from './pages/teacher/TeacherProfilePage'
import TeacherProfileViewPage from './pages/teacher/TeacherProfileViewPage'
import StudentProfilePage from './pages/student/StudentProfilePage'
import StudentProfileViewPage from './pages/student/StudentProfileViewPage'
import HomeroomPage from './pages/teacher/HomeroomPage'
import SchoolProfilePage from './pages/admin/SchoolProfilePage'
import ChangePasswordPage from './pages/admin/ChangePasswordPage'

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/admin/academic-years" element={<AcademicYearPage />} />
          <Route path="/admin/academic-years/create" element={<AcademicYearFormPage />} />
          <Route path="/admin/academic-years/edit/:id" element={<AcademicYearFormPage />} />
          <Route path="/admin/majors" element={<MajorPage />} />
          <Route path="/admin/majors/create" element={<MajorFormPage />} />
          <Route path="/admin/majors/edit/:id" element={<MajorFormPage />} />
          <Route path="/admin/subjects" element={<SubjectPage />} />
          <Route path="/admin/subjects/create" element={<SubjectFormPage />} />
          <Route path="/admin/subjects/edit/:id" element={<SubjectFormPage />} />
          <Route path="/admin/classes" element={<ClassPage />} />
          <Route path="/admin/classes/create" element={<ClassFormPage />} />
          <Route path="/admin/classes/edit/:id" element={<ClassFormPage />} />
          <Route path="/admin/training-classes" element={<TrainingClassPage />} />
          <Route path="/admin/teachers" element={<TeacherPage />} />
          <Route path="/admin/teachers/create" element={<TeacherFormPage />} />
          <Route path="/admin/teachers/edit/:id" element={<TeacherFormPage />} />
          <Route path="/admin/students" element={<StudentPage />} />
          <Route path="/admin/students/create" element={<StudentFormPage />} />
          <Route path="/admin/students/edit/:id" element={<StudentFormPage />} />
          <Route path="/admin/teacher-assignments" element={<TeacherAssignmentPage />} />
          <Route path="/admin/teacher-assignments/create" element={<TeacherAssignmentFormPage />} />
          <Route path="/admin/teacher-assignments/edit/:id" element={<TeacherAssignmentFormPage />} />
          <Route path="/admin/export-import" element={<ExportImportPage />} />
          <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
          <Route path="/teacher/materials" element={<MaterialsPage />} />
          <Route path="/teacher/assignments" element={<AssignmentsPage />} />
          <Route path="/teacher/assignments/:id/submissions" element={<AssignmentSubmissionsPage />} />
          <Route path="/teacher/attendance/input" element={<AttendanceInputPage />} />
          <Route path="/teacher/attendance/history" element={<AttendanceHistoryPage />} />
          <Route path="/teacher/attendance/recap" element={<AttendanceRecapPage />} />
          <Route path="/teacher/grades/input" element={<GradeInputPage />} />
          <Route path="/teacher/grades/recap" element={<GradeRecapPage />} />
          <Route path="/teacher/exams" element={<ExamsPage />} />
          <Route path="/teacher/exams/create" element={<ExamFormPage />} />
          <Route path="/teacher/exams/:id/edit" element={<ExamFormPage />} />
          <Route path="/teacher/exams/:id/questions" element={<ExamQuestionsPage />} />
          <Route path="/teacher/exams/:id/results" element={<ExamResultsPage />} />
          <Route path="/teacher/question-bank" element={<QuestionBankPage />} />
          <Route path="/teacher/profile" element={<TeacherProfilePage />} />
          <Route path="/teacher/profile/view" element={<TeacherProfileViewPage />} />
          <Route path="/teacher/homeroom" element={<HomeroomPage />} />
          <Route path="/teacher/homeroom/access" element={<HomeroomPage initialView="access" />} />
          <Route path="/teacher/homeroom/reports" element={<HomeroomPage initialView="reports" />} />
          <Route path="/admin/grades/input" element={<AdminGradeInputPage />} />
          <Route path="/admin/report-cards" element={<ReportCardPage />} />
          <Route path="/admin/settings/school" element={<SchoolProfilePage />} />
          <Route path="/admin/settings/change-password" element={<ChangePasswordPage />} />
          <Route path="/settings/change-password" element={<ChangePasswordPage />} />
          
          {/* Student Routes */}
          <Route path="/student/dashboard" element={<StudentDashboardPage />} />
          <Route path="/student/materials" element={<StudentMaterialsPage />} />
          <Route path="/student/assignments" element={<StudentAssignmentsPage />} />
          <Route path="/student/exams" element={<StudentExamsPage />} />
          <Route path="/student/exams/:id/take" element={<StudentExamTakePage />} />
          <Route path="/student/attendance" element={<StudentAttendancePage />} />
          <Route path="/student/grades" element={<StudentGradesPage />} />
          <Route path="/student/profile" element={<StudentProfilePage />} />
          <Route path="/student/profile/view" element={<StudentProfileViewPage />} />
          
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </QueryClientProvider>
  )
}

export default App
