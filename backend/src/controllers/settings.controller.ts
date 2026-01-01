import { Response } from 'express'
import { asyncHandler } from '../middlewares/asyncHandler'
import { ApiResponseHelper } from '../utils/ApiResponse'
import { ApiError } from '../utils/ApiError'
import { getProfile, updateProfile } from '../services/schoolProfile.service'
import { AuthRequest } from '../types'

export const getSchoolProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const profile = await getProfile()
  return ApiResponseHelper.success(res, profile, 'School profile retrieved')
})

export const updateSchoolProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required')

  // Only ADMIN allowed to update
  if (req.user.role !== 'ADMIN') throw ApiError.forbidden('Access denied')

  const payload = req.body

  // Basic validation (example)
  if (payload.name && typeof payload.name !== 'string') {
    throw ApiError.badRequest('Invalid name')
  }

  // Validate programs if present
  if (payload.programs && !Array.isArray(payload.programs)) {
    throw ApiError.badRequest('Programs must be an array')
  }

  const updated = await updateProfile(payload)
  return ApiResponseHelper.success(res, updated, 'School profile updated')
})
