import prisma from '../src/config/database'

async function main() {
  const examId = process.argv[2]
  if (!examId) {
    console.error('Usage: tsx scripts/debugExamSubmissions.ts <examId>')
    process.exit(1)
  }

  console.log('Exam ID:', examId)

  const exam = await prisma.exams.findUnique({
    where: { id: examId },
    include: {
      class: { select: { id: true, name: true } },
      child_exams: { select: { id: true, class: { select: { id: true, name: true } } } },
      questions: { select: { id: true, points: true } },
      subject: { select: { id: true, name: true } }
    }
  })

  console.log('Exam:', exam ? { id: exam.id, title: exam.title, class: exam.class } : null)

  if (!exam) process.exit(1)

  const examIds = [exam.id, ...exam.child_exams.map((ce: { id: string }) => ce.id)]
  console.log('Exam IDs:', examIds)

  // submitted_at is non-nullable in the schema, so avoid filtering by `not: null`
  const allExamAnswers = await prisma.exam_answers.findMany({
    where: {
      exam_id: { in: examIds }
    },
    include: { student: { select: { id: true, full_name: true, nisn: true, nis: true, class: { select: { id: true, name: true } } } }, exam: { select: { id: true, class: { select: { id: true, name: true } } } } }
  })

  console.log('AllExamAnswers count:', allExamAnswers.length)
  console.log('AllExamAnswers sample:', allExamAnswers[0] || null)

  const allExamScores = await prisma.exam_scores.findMany({ where: { exam_id: { in: examIds } }, include: { student: { select: { id: true, full_name: true } } } })
  console.log('AllExamScores count:', allExamScores.length)

  const classIds = [exam.class.id, ...exam.child_exams.map(ce => ce.class.id)]
  console.log('Class IDs:', classIds)

  const allStudents = await prisma.users.findMany({ where: { class_id: { in: classIds }, role: 'STUDENT', is_active: true }, select: { id: true, full_name: true, nisn: true, nis: true, class: { select: { id: true, name: true } } }, orderBy: [{ class: { name: 'asc' } }, { full_name: 'asc' }] })
  console.log('AllStudents count:', allStudents.length)
  console.log('First student sample:', allStudents[0] || null)

  process.exit(0)
}

main().catch((e) => { console.error('Error in script:', e); process.exit(1) })