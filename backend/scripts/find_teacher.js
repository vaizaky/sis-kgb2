const {PrismaClient} = require('@prisma/client');
(async () => {
  const prisma = new PrismaClient()
  try {
    const u = await prisma.user.findFirst({ where: { role: 'TEACHER' } })
    console.log(JSON.stringify(u, null, 2))
  } catch (e) {
    console.error(e)
  } finally {
    await prisma.$disconnect()
  }
})()