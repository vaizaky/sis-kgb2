import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const examId = process.argv[2]
  if (!examId) {
    console.error('Usage: tsx scripts/checkExamData.ts <exam_id>')
    process.exit(1)
  }

  const exam = await prisma.exams.findUnique({
    where: { id: examId },
    include: { child_exams: { select: { id: true } } }
  })

  if (!exam) {
    console.error('Exam not found')
    process.exit(1)
  }

  const examIds = [exam.id, ...exam.child_exams.map(c => c.id)]

  console.log('Exam IDs to inspect:', examIds.join(', '))

  const answers = await prisma.exam_answers.findMany({ where: { exam_id: { in: examIds } } })
  console.log('Total answers found:', answers.length)

  const distinctExamIds = Array.from(new Set(answers.map(a => a.exam_id)))
  console.log('Distinct exam_ids with answers:', distinctExamIds.join(', '))

  const scores = await prisma.exam_scores.findMany({
    where: { exam_id: { in: examIds } },
    select: { id: true, exam_id: true, student_id: true, score: true, percentage: true, graded_at: true }
  })

  console.log('Exam scores found:', scores.length)
  for (const s of scores) {
    console.log(s)
  }

  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})