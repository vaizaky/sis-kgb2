import prisma from '../src/config/database'

async function main(){
  const classes = await prisma.classes.findMany({ where: { homeroom_teacher_id: { not: null } }, include: { students: { select: { id: true, full_name: true } }, academic_year: true } })
  console.log(`Found ${classes.length} classes with homeroom assigned`)
  classes.forEach((c) => {
    console.log(`Class ${c.name} (${c.academic_year?.name}) - homeroom: ${c.homeroom_teacher_id} - students: ${c.students.length}`)
  })
}

main().catch((e)=>{ console.error(e); process.exit(1) }).finally(()=>process.exit(0))
