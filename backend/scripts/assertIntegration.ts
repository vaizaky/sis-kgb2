import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const examId = process.argv[2]
  if (!examId) {
    console.error('Usage: tsx scripts/assertIntegration.ts <exam_id>')
    process.exit(1)
  }

  const exam = await prisma.exams.findUnique({ where: { id: examId }, include: { child_exams: { select: { id: true } }, subject: true, class: { select: { academic_year_id: true } } } })
  if (!exam) {
    console.error('Exam not found')
    process.exit(1)
  }

  const examIds = [exam.id, ...exam.child_exams.map(c => c.id)]

  const scores = await prisma.exam_scores.findMany({ where: { exam_id: { in: examIds } } })
  let failed = false

  for (const s of scores) {
    const sg = await prisma.student_grades.findFirst({
      where: {
        student_id: s.student_id,
        academic_year_id: exam.class.academic_year_id,
        subject_id: exam.subject_id
      }
    })

    if (!sg) {
      console.error(`Missing student_grades for student ${s.student_id} (exam ${s.exam_id})`)
      failed = true
      continue
    }

    // Compare rounded percentage to stored score (grade stores absolute percentage)
    if (Math.round(sg.score) !== Math.round(s.percentage)) {
      console.error(`Mismatch for student ${s.student_id}: exam percentage ${s.percentage} != student_grades ${sg.score}`)
      failed = true
    }
  }

  if (failed) {
    console.error('Integration assertion FAILED')
    process.exit(2)
  }

  console.log('Integration assertion PASSED')
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})