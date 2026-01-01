import request from 'supertest'
import app, { server } from '../../src/server'
import prisma from '../../src/config/database'
import bcrypt from 'bcrypt'
import { JwtHelper } from '../../src/utils/jwt'

describe('School Profile fields (integration)', () => {
  let admin: any, adminToken: string

  beforeAll(async () => {
    await prisma.users.deleteMany({ where: { username: 'tmp-admin-profile' } })
    const pw = await bcrypt.hash('password123', 10)
    admin = await prisma.users.create({ data: { username: 'tmp-admin-profile', password: pw, full_name: 'Tmp Admin Profile', role: 'ADMIN', is_active: true } })
    adminToken = JwtHelper.generateAccessToken({ id: admin.id, username: admin.username, email: admin.email, role: admin.role, full_name: admin.full_name })
  })

  afterAll(async () => {
    await prisma.users.deleteMany({ where: { username: 'tmp-admin-profile' } })
    if (server && typeof (server as any).close === 'function') {
      await new Promise<void>((resolve) => (server as any).close(resolve))
    }
    await prisma.$disconnect()
  })

  test('PUT /api/settings/school accepts full payload and GET returns it', async () => {
    const payload = {
      name: 'SMK Contoh Full',
      nss: '34206504072',
      npsn: '20223112',
      status: 'Swasta',
      address_campus_a: 'Jalan Anggrek 1 No. 47, Duren Jaya, Bekasi Timur, Kota Bekasi, 17111',
      address_campus_b: 'Jalan H. Ujan No. 102, Duren Jaya, Bekasi Timur, Kota Bekasi, 17111',
      district: 'Bekasi Timur',
      city: 'Kota Bekasi',
      province: 'Jawa Barat',
      postal_code: '17111',
      phone: '0813-8103-9799 / 0812-1162-5618',
      sk_pendirian: '421/311-Dik2 Tanggal 15 Februari 2007',
      email: 'informasi@smkkgb2.sch.id',
      website: 'www.smkkgb2.sch.id',
      accreditation: 'Terakreditasi A (Unggul)',
      accreditation_date: '2021-12-08',
      kbm_time: 'Pagi',
      principal_name: 'Yulia Venny Susanti, S.E., M.M.',
      sk_principal: 'Skep, 105/YP-TDB/K/VII/2009',
      sk_principal_date: '2009-07-13',
      programs: ['Teknik Komputer dan Jaringan', 'Akuntansi', 'Manajemen Perkantoran', 'Manajemen Logistik']
    }

    await request(app)
      .put('/api/settings/school')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(200)

    const res = await request(app)
      .get('/api/settings/school')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)

    expect(res.body.data.name).toBe(payload.name)
    expect(res.body.data.nss).toBe(payload.nss)
    expect(res.body.data.programs.length).toBe(4)
  })
})