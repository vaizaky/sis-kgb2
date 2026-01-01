const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const studentIdsArg = process.argv[2] || ''
  const studentIds = studentIdsArg.split(',').filter(Boolean)

  if (studentIds.length === 0) {
    console.log('No student ids provided. Usage: node cleanupDummy.js <id1,id2,...>')
    process.exit(1)
  }

  console.log('Deleting exam_permissions for student ids:', studentIds)
  const del = await prisma.exam_permissions.deleteMany({ where: { student_id: { in: studentIds } } })
  console.log('Deleted', del.count, 'exam_permissions')

  await prisma.$disconnect()
}

main().catch((e) => {
  console.error('Error:', e)
  process.exit(1)
})
