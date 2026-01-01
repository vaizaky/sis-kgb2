import { Request, Response } from 'express'
import { PrismaClient, GradeComponent } from '@prisma/client'

const prisma = new PrismaClient()

export const seedGradeComponents = async (req: Request, res: Response) => {
  try {
    const components = [
      {
        name: 'Formatif',
        component: GradeComponent.FORMATIF,
        weight: 40,
        description: 'Nilai Formatif (Tugas, Kuis, Praktik)',
        is_active: true
      },
      {
        name: 'SBTS (Sumatif Tengah Semester)',
        component: GradeComponent.SBTS,
        weight: 30,
        description: 'Nilai Sumatif Tengah Semester / UTS',
        is_active: true
      },
      {
        name: 'SAS (Sumatif Akhir Semester)',
        component: GradeComponent.SAS,
        weight: 30,
        description: 'Nilai Sumatif Akhir Semester / UAS',
        is_active: true
      }
    ]

    const results = []
    for (const component of components) {
      const result = await prisma.grade_components.upsert({
        where: { component: component.component },
        update: {
          name: component.name,
          weight: component.weight,
          description: component.description,
          is_active: component.is_active
        },
        create: component
      })
      results.push(result)
    }

    res.json({
      success: true,
      message: 'Grade components seeded successfully',
      data: results
    })
  } catch (error) {
    console.error('Seed grade components error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to seed grade components',
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
