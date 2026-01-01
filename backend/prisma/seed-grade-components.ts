import { PrismaClient, GradeComponent } from '@prisma/client'

const prisma = new PrismaClient()

async function seedGradeComponents() {
  console.log('🌱 Seeding grade components...')

  const components = [
    {
      name: 'Formatif',
      component: GradeComponent.FORMATIF,
      weight: 40,
      description: 'Nilai Formatif (Tugas, Kuis, Praktik)'
    },
    {
      name: 'SBTS (Sumatif Tengah Semester)',
      component: GradeComponent.SBTS,
      weight: 30,
      description: 'Nilai Sumatif Tengah Semester / UTS'
    },
    {
      name: 'SAS (Sumatif Akhir Semester)',
      component: GradeComponent.SAS,
      weight: 30,
      description: 'Nilai Sumatif Akhir Semester / UAS'
    }
  ]

  for (const component of components) {
    await prisma.grade_components.upsert({
      where: { component: component.component },
      update: {
        name: component.name,
        weight: component.weight,
        description: component.description,
        is_active: true
      },
      create: component
    })
    console.log(`✅ Created/Updated: ${component.name}`)
  }

  console.log('✨ Grade components seeding completed!')
}

seedGradeComponents()
  .catch((e) => {
    console.error('❌ Error seeding grade components:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
