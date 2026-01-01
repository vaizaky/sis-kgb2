import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { autoGradeExam, autoIntegrateExamScore } from '../src/controllers/exam.controller'

const prisma = new PrismaClient()

async function main() {
  const examId = process.argv[2]
  if (!examId) {
    console.error('Usage: ts-node regradeAndReport.ts <exam_id>')
    process.exit(1)
  }

  const exam = await prisma.exams.findUnique({
    where: { id: examId },
    include: { child_exams: { select: { id: true } }, subject: true }
  })

  if (!exam) {
    console.error('Exam not found')
    process.exit(1)
  }

  const examIds = [exam.id, ...exam.child_exams.map(c => c.id)]

  const answers = await prisma.exam_answers.findMany({ where: { exam_id: { in: examIds } } })
  if (answers.length === 0) {
    console.log('No submissions found for exam or its children')
    process.exit(0)
  }

  const studentIds = Array.from(new Set(answers.map(a => a.student_id)))

  console.log(`Found ${answers.length} answers from ${studentIds.length} students across exams: ${examIds.join(', ')}`)

  for (const studentId of studentIds) {
    console.log('\n== Processing student:', studentId)

    // Show existing student_grades for the subject
    const before = await prisma.student_grades.findMany({
      where: {
        student_id: studentId,
        subject_id: exam.subject_id
      }
    })

    console.log('Before student_grades:', before)

    // For each exam of this student, grade & integrate
    const studentAnswers = answers.filter(a => a.student_id === studentId)
    for (const ans of studentAnswers) {
      try {
        await autoGradeExam(ans.exam_id, studentId)
        await autoIntegrateExamScore(ans.exam_id, studentId)
      } catch (err) {
        console.error('Error while grading/integrating:', err)
      }
    }

    const after = await prisma.student_grades.findMany({
      where: {
        student_id: studentId,
        subject_id: exam.subject_id
      }
    })

    console.log('After student_grades:', after)
  }

  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
