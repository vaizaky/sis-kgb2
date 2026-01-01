import request from 'supertest'
import app, { server } from '../../src/server'
import prisma from '../../src/config/database'
import bcrypt from 'bcrypt'
import { JwtHelper } from '../../src/utils/jwt'

describe('Settings (School Profile) and Auth (Change Password) integration', () => {
  let admin: any, teacher: any, normal: any
  let adminToken: string, teacherToken: string, normalToken: string

  beforeAll(async () => {
    // cleanup remnants
    await prisma.users.deleteMany({ where: { username: { in: ['tmp-admin-settings', 'tmp-teacher-settings', 'tmp-normal-settings'] } } })

    const pw = await bcrypt.hash('password123', 10)
    admin = await prisma.users.create({ data: { username: 'tmp-admin-settings', password: pw, full_name: 'Tmp Admin', role: 'ADMIN', email: 'tmp-admin@example.com', is_active: true } })
    teacher = await prisma.users.create({ data: { username: 'tmp-teacher-settings', password: pw, full_name: 'Tmp Teacher', role: 'TEACHER', email: 'tmp-teacher@example.com', is_active: true } })
    normal = await prisma.users.create({ data: { username: 'tmp-normal-settings', password: pw, full_name: 'Tmp Normal', role: 'STUDENT', email: 'tmp-normal@example.com', is_active: true } })

    adminToken = JwtHelper.generateAccessToken({ id: admin.id, username: admin.username, email: admin.email, role: admin.role, full_name: admin.full_name })
    teacherToken = JwtHelper.generateAccessToken({ id: teacher.id, username: teacher.username, email: teacher.email, role: teacher.role, full_name: teacher.full_name })
    normalToken = JwtHelper.generateAccessToken({ id: normal.id, username: normal.username, email: normal.email, role: normal.role, full_name: normal.full_name })
  })

  afterAll(async () => {
    // cleanup
    await prisma.users.deleteMany({ where: { username: { in: ['tmp-admin-settings', 'tmp-teacher-settings', 'tmp-normal-settings'] } } })

    if (server && typeof (server as any).close === 'function') {
      await new Promise<void>((resolve) => (server as any).close(resolve))
    }

    await prisma.$disconnect()
  })

  test('GET /api/settings/school requires authentication', async () => {
    await request(app)
      .get('/api/settings/school')
      .expect(401)

    const res = await request(app)
      .get('/api/settings/school')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)

    expect(res.body.success).toBe(true)
    expect(res.body.data).toBeDefined()
  })

  test('PUT /api/settings/school allowed for ADMIN only', async () => {
    // Teacher attempt -> forbidden
    await request(app)
      .put('/api/settings/school')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Bad Update' })
      .expect(403)

    // Student attempt -> forbidden
    await request(app)
      .put('/api/settings/school')
      .set('Authorization', `Bearer ${normalToken}`)
      .send({ name: 'Bad Update' })
      .expect(403)

    // Admin should succeed
    const res = await request(app)
      .put('/api/settings/school')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Integration School', address: 'Jl Test 1' })
      .expect(200)

    expect(res.body.success).toBe(true)
    expect(res.body.data.name).toBe('Integration School')
  })

  test('POST /api/auth/change-password validates and changes password', async () => {
    // wrong current password
    await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${normalToken}`)
      .send({ currentPassword: 'wrong', newPassword: 'newpassword123' })
      .expect(401)

    // short new password
    await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${normalToken}`)
      .send({ currentPassword: 'password123', newPassword: 'short' })
      .expect(400)

    // success
    await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${normalToken}`)
      .send({ currentPassword: 'password123', newPassword: 'newpassword456' })
      .expect(200)

    // login with new password should succeed
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: normal.username, password: 'newpassword456' })
      .expect(200)

    expect(loginRes.body.success).toBe(true)
  })
})
