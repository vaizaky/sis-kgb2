import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'

const prisma = new PrismaClient()

/**
 * Get all questions from bank with filters
 */
export const getQuestionBank = async (req: Request, res: Response) => {
  try {
    const { 
      created_by, 
      subject_id, 
      exam_type, 
      class_level, 
      question_type, 
      section,
      search 
    } = req.query

    const where: any = {}
    
    if (created_by) where.created_by = created_by as string
    if (subject_id) where.subject_id = subject_id as string
    if (exam_type) where.exam_type = exam_type as any
    if (class_level) where.class_level = class_level as any
    if (question_type) where.question_type = question_type as any
    if (section) where.section = section as any
    if (search) {
      where.question_text = {
        contains: search as string,
        mode: 'insensitive'
      }
    }

    const questions = await prisma.question_bank.findMany({
      where,
      include: {
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    })

    return ApiResponseHelper.success(res, questions, 'Question bank retrieved successfully')
  } catch (error) {
    console.error('Get question bank error:', error)
    throw new ApiError(500, 'Failed to retrieve question bank')
  }
}

/**
 * Get question bank by ID
 */
export const getQuestionBankById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const question = await prisma.question_bank.findUnique({
      where: { id },
      include: {
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        }
      }
    })

    if (!question) {
      throw new ApiError(404, 'Question not found in bank')
    }

    return ApiResponseHelper.success(res, question, 'Question retrieved successfully')
  } catch (error) {
    console.error('Get question bank by ID error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to retrieve question')
  }
}

/**
 * Delete question from bank
 */
export const deleteQuestionBank = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    // Check if question exists
    const question = await prisma.question_bank.findUnique({
      where: { id }
    })

    if (!question) {
      throw new ApiError(404, 'Question not found in bank')
    }

    // Delete question
    await prisma.question_bank.delete({
      where: { id }
    })

    return ApiResponseHelper.success(res, null, 'Question deleted from bank successfully')
  } catch (error) {
    console.error('Delete question bank error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to delete question from bank')
  }
}

/**
 * Update question in bank
 */
export const updateQuestionBank = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const {
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      option_e,
      correct_answer,
      points,
      tags,
      difficulty,
      notes
    } = req.body

    // Check if question exists
    const existingQuestion = await prisma.question_bank.findUnique({
      where: { id }
    })

    if (!existingQuestion) {
      throw new ApiError(404, 'Question not found in bank')
    }

    // Update question
    const question = await prisma.question_bank.update({
      where: { id },
      data: {
        question_text: question_text || undefined,
        option_a: option_a !== undefined ? option_a : undefined,
        option_b: option_b !== undefined ? option_b : undefined,
        option_c: option_c !== undefined ? option_c : undefined,
        option_d: option_d !== undefined ? option_d : undefined,
        option_e: option_e !== undefined ? option_e : undefined,
        correct_answer: correct_answer !== undefined ? correct_answer : undefined,
        points: points !== undefined ? points : undefined,
        tags: tags !== undefined ? tags : undefined,
        difficulty: difficulty !== undefined ? difficulty : undefined,
        notes: notes !== undefined ? notes : undefined
      },
      include: {
        subject: {
          select: {
            id: true,
            code: true,
            name: true
          }
        }
      }
    })

    return ApiResponseHelper.success(res, question, 'Question updated successfully')
  } catch (error) {
    console.error('Update question bank error:', error)
    if (error instanceof ApiError) throw error
    throw new ApiError(500, 'Failed to update question')
  }
}
