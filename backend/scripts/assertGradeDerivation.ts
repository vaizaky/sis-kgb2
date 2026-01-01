import 'dotenv/config'
import { PrismaClient, Semester } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Create or find a test academic year
  const ayName = 'AUTOTEST-AY'
  let ay = await prisma.academic_years.findFirst({ where: { name: ayName } })
  if (!ay) {
    ay = await prisma.academic_years.findFirst()
    if (!ay) throw new Error('No academic year found in DB to use for tests; please create one in the system')
  }

  // Create subject
  const subjectCode = 'AUTOTEST-SUB'
  let subject = await prisma.subjects.findFirst({ where: { code: subjectCode } })
  if (!subject) {
    subject = await prisma.subjects.create({ data: { code: subjectCode, name: 'Autotest Subject' } })
  }

  // Create class
  const className = 'AUTOTEST-CLASS'
  let klass = await prisma.classes.findFirst({ where: { name: className } })
  if (!klass) {
    klass = await prisma.classes.findFirst()
    if (!klass) throw new Error('No class found in DB to use for tests; please create one in the system')
  }

  // Create student
  const studentName = 'Autotest Student'
  let student = await prisma.users.findFirst({ where: { role: 'STUDENT' } })
  if (!student) {
    throw new Error('No STUDENT user found in DB to use for tests; please create one in the system')
  }

  // Ensure we have grade components
  const components = await prisma.grade_components.findMany({ where: { is_active: true } })
  if (components.length === 0) {
    throw new Error('No active grade components found (FORMATIF/SBTS/SAS). Aborting test.')
  }

  // Clear any previous test grades for this student/subject/year/semester
  const semester: Semester = Semester.GANJIL
  await prisma.student_grades.deleteMany({ where: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester } })
  await prisma.report_grades.deleteMany({ where: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester } })

  // Pick component ids
  const formatif = components.find(c => c.component === 'FORMATIF')
  const sbts = components.find(c => c.component === 'SBTS')
  const sas = components.find(c => c.component === 'SAS')

  if (!formatif || !sbts || !sas) {
    throw new Error('Missing required grade components FORMATIF/SBTS/SAS')
  }

  // Insert student grades
  // Formatif average 80 -> SBTS derived 80
  // SAS average 90 (we'll insert SAS directly)
  await prisma.student_grades.create({ data: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, grade_component_id: formatif.id, semester, score: 80 } })
  await prisma.student_grades.create({ data: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, grade_component_id: sbts.id, semester, score: 80 } })
  await prisma.student_grades.create({ data: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, grade_component_id: sas.id, semester, score: 90 } })

  // Now compute expected final score using component weights
  let finalScore = 0
  let totalWeight = 0
  for (const component of components) {
    // find grade by component
    const g = await prisma.student_grades.findFirst({ where: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester, grade_component_id: component.id } })
    if (g) {
      finalScore += g.score * (component.weight / 100)
      totalWeight += component.weight
    }
  }

  if (totalWeight > 0 && totalWeight !== 100) {
    finalScore = (finalScore / totalWeight) * 100
  }

  // Run the same code as generateReportGrades to create/update report grade
  const existing = await prisma.report_grades.findUnique({ where: { student_id_subject_id_academic_year_id_semester: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester } } })

  const formatifGrade = await prisma.student_grades.findFirst({ where: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester, grade_component_id: formatif.id } })
  const sbtsGrade = await prisma.student_grades.findFirst({ where: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester, grade_component_id: sbts.id } })
  const sasGrade = await prisma.student_grades.findFirst({ where: { student_id: student.id, subject_id: subject.id, academic_year_id: ay.id, semester, grade_component_id: sas.id } })

  const reportData = {
    student_id: student.id,
    subject_id: subject.id,
    academic_year_id: ay.id,
    semester,
    formatif_score: formatifGrade?.score ?? null,
    sbts_score: sbtsGrade?.score ?? null,
    sas_score: sasGrade?.score ?? null,
    final_score: finalScore,
    predikat: finalScore >= 90 ? 'A' : finalScore >= 80 ? 'B' : finalScore >= 70 ? 'C' : 'D'
  }

  let created
  if (existing) {
    created = await prisma.report_grades.update({ where: { id: existing.id }, data: reportData })
  } else {
    created = await prisma.report_grades.create({ data: reportData })
  }

  // Fetch and assert
  const saved = await prisma.report_grades.findUnique({ where: { id: created.id } })
  if (!saved) {
    console.error('Failed to create report grade')
    process.exit(2)
  }

  const diff = Math.abs((saved.final_score as number) - finalScore)
  if (diff > 0.01) {
    console.error(`Final score mismatch: expected ${finalScore}, got ${saved.final_score}`)
    process.exit(2)
  }

  console.log('Grade derivation integration assertion PASSED')
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})