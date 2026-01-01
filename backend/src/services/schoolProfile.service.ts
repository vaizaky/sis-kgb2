import fs from 'fs/promises'
import path from 'path'

const PROFILE_PATH = path.join(__dirname, '../../config/school-profile.json')

export interface SchoolProfile {
  name?: string
  nss?: string
  npsn?: string
  status?: string
  address?: string
  address_campus_a?: string
  address_campus_b?: string
  district?: string
  city?: string
  province?: string
  postal_code?: string
  phone?: string
  fax?: string
  sk_pendirian?: string
  sk_date?: string
  email?: string
  website?: string
  accreditation?: string
  accreditation_date?: string
  kbm_time?: string
  principal_name?: string
  sk_principal?: string
  sk_principal_date?: string
  programs?: string[]
  logo_url?: string
}

const ensureFile = async () => {
  try {
    await fs.access(PROFILE_PATH)
  } catch (err) {
    // create dir & file
    await fs.mkdir(path.dirname(PROFILE_PATH), { recursive: true })
    await fs.writeFile(PROFILE_PATH, JSON.stringify({}, null, 2), 'utf8')
  }
}

export const getProfile = async (): Promise<SchoolProfile> => {
  await ensureFile()
  const content = await fs.readFile(PROFILE_PATH, 'utf8')
  try {
    return JSON.parse(content || '{}')
  } catch (err) {
    return {}
  }
}

export const updateProfile = async (payload: SchoolProfile): Promise<SchoolProfile> => {
  await ensureFile()
  const current = await getProfile()
  const merged = { ...current, ...payload }
  await fs.writeFile(PROFILE_PATH, JSON.stringify(merged, null, 2), 'utf8')
  return merged
}
