import request from 'supertest';
import app, { server } from '../../src/server';
import prisma from '../../src/config/database';
import bcrypt from 'bcrypt';
import { JwtHelper } from '../../src/utils/jwt';
import ExcelJS from 'exceljs';

// Binary parser for supertest to receive raw buffer
function binaryParser(res: any, callback: any) {
  res.setEncoding('binary');
  let data = '';
  res.on('data', (chunk: any) => { data += chunk; });
  res.on('end', () => callback(null, Buffer.from(data, 'binary')));
}

// Helper to create temp user
async function createUser(role: any, username: string) {
  // ensure idempotent: remove any leftover users with same username
  await prisma.users.deleteMany({ where: { username } });
  const password = await bcrypt.hash('password123', 10);
  const user = await prisma.users.create({
    data: {
      username,
      password,
      full_name: `Test ${username}`,
      role,
      email: `${username}@example.com`,
      is_active: true
    }
  });
  return user;
}

// Helper to cleanup user by id
async function deleteUserById(id: string) {
  await prisma.users.deleteMany({ where: { id } });
}

// Helper to create class and assignment
async function createClassWithTeacher(teacherId: string, className: string) {
  const academicYear = await prisma.academic_years.findFirst();
  const major = await prisma.majors.findFirst();
  const subject = await prisma.subjects.findFirst();
  if (!academicYear || !major || !subject) throw new Error('DB missing required seed data');

  // remove existing class with same name+academic year to avoid unique constraint
  await prisma.classes.deleteMany({ where: { name: className, academic_year_id: academicYear.id } });

  const cls = await prisma.classes.create({ data: { name: className, level: 'X', academic_year_id: academicYear.id, major_id: major.id } });
  await prisma.teacher_assignments.create({ data: { teacher_id: teacherId, class_id: cls.id, subject_id: subject.id, academic_year_id: academicYear.id } });
  return cls;
}

describe('User Import/Export (integration)', () => {
  let admin: any, teacher: any, student: any;
  let adminToken: string, teacherToken: string, studentToken: string;

  beforeAll(async () => {
    // Create temporary users
    admin = await createUser('ADMIN', 'tmp-admin');
    teacher = await createUser('TEACHER', 'tmp-teacher');
    student = await createUser('STUDENT', 'tmp-student');

    adminToken = JwtHelper.generateAccessToken({ id: admin.id, username: admin.username, email: admin.email, role: admin.role, full_name: admin.full_name });
    teacherToken = JwtHelper.generateAccessToken({ id: teacher.id, username: teacher.username, email: teacher.email, role: teacher.role, full_name: teacher.full_name });
    studentToken = JwtHelper.generateAccessToken({ id: student.id, username: student.username, email: student.email, role: student.role, full_name: student.full_name });
  });

  afterAll(async () => {
    // cleanup created users
    await deleteUserById(admin.id);
    await deleteUserById(teacher.id);
    await deleteUserById(student.id);

    // close server to avoid open handles
    if (server && typeof (server as any).close === 'function') {
      await new Promise<void>((resolve) => (server as any).close(resolve));
    }

    await prisma.$disconnect();
  });

  test('ADMIN can export students (all)', async () => {
    // create two temporary students
    const s1 = await createUser('STUDENT', 'tmp-s1');
    const s2 = await createUser('STUDENT', 'tmp-s2');

    const res = await request(app)
      .get('/api/users/export/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .parse(binaryParser)
      .expect(200)
      .expect('Content-Type', /spreadsheet/);

    // buffer parse with exceljs
    const workbook = new ExcelJS.Workbook();
    await (workbook.xlsx as any).load(res.body as any);
    const worksheet = workbook.worksheets[0];
    const rows = worksheet.getSheetValues();
    expect(rows.length).toBeGreaterThan(1);

    // cleanup
    await deleteUserById(s1.id);
    await deleteUserById(s2.id);
  });

  test('TEACHER can export only students from their classes', async () => {
    // create class and assign teacher
    const cls = await createClassWithTeacher(teacher.id, 'TMPCLASS1');
    // create student in this class and another student in other class
    await prisma.users.deleteMany({ where: { username: 'tmp-s-in' } });
    const sIn = await prisma.users.create({ data: { username: 'tmp-s-in', password: await bcrypt.hash('x',10), full_name: 'in', role: 'STUDENT', class_id: cls.id, is_active: true } });
    const sOut = await createUser('STUDENT', 'tmp-s-out');

    const res = await request(app)
      .get('/api/users/export/students')
      .set('Authorization', `Bearer ${teacherToken}`)
      .parse(binaryParser)
      .expect(200)
      .expect('Content-Type', /spreadsheet/);

    const workbook = new ExcelJS.Workbook();
    await (workbook.xlsx as any).load(res.body as any);
    const worksheet = workbook.worksheets[0];
    const text = worksheet.getSheetValues().flat().join(' ');
    expect(text).toContain(sIn.full_name);
    expect(text).not.toContain(sOut.full_name);

    // cleanup
    await deleteUserById(sIn.id);
    await deleteUserById(sOut.id);
    await prisma.teacher_assignments.deleteMany({ where: { teacher_id: teacher.id } });
    await prisma.classes.deleteMany({ where: { id: cls.id } });
  });

  test('STUDENT can export their own data only', async () => {
    const res = await request(app)
      .get('/api/users/export/students')
      .set('Authorization', `Bearer ${studentToken}`)
      .parse(binaryParser)
      .expect(200)
      .expect('Content-Type', /spreadsheet/);

    const workbook = new ExcelJS.Workbook();
    await (workbook.xlsx as any).load(res.body as any);
    const worksheet = workbook.worksheets[0];
    const text = worksheet.getSheetValues().flat().join(' ');
    expect(text).toContain(student.full_name);
  });

  test('ADMIN can import students and created users are removed after test', async () => {
    // prepare workbook
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Sheet1');
    ws.addRow(['NISN', 'Nama Lengkap', 'NIS', 'Kelas', 'Email', 'No HP']);
    ws.addRow(['99990001', 'Imported S1', '9999', '', 'imp1@example.com', '081234']);
    const buffer = await workbook.xlsx.writeBuffer();

    const res = await request(app)
      .post('/api/users/import/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from(buffer), { filename: 'import.xlsx' })
      .expect(200);

    expect(res.body.success).toBe(true);
    const created = await prisma.users.findUnique({ where: { username: '99990001' } });
    expect(created).toBeTruthy();

    // cleanup created
    if (created) await prisma.users.delete({ where: { id: created.id } });
  });

  test('TEACHER import students only into their classes (reject others)', async () => {
    // create class and assign teacher
    const cls = await createClassWithTeacher(teacher.id, 'TMPCLASS2');

    // prepare workbook with one row assigned to TMPCLASS2 and one to ANOTHER
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Sheet1');
    ws.addRow(['NISN', 'Nama Lengkap', 'NIS', 'Kelas', 'Email', 'No HP']);
    ws.addRow(['11110001', 'Teacher Import Allowed', '1111', 'TMPCLASS2', 't1@example.com', '081234']);
    ws.addRow(['22220002', 'Teacher Import Forbidden', '2222', 'OTHERCLASS', 't2@example.com', '081234']);
    const buffer = await workbook.xlsx.writeBuffer();

    const res = await request(app)
      .post('/api/users/import/students')
      .set('Authorization', `Bearer ${teacherToken}`)
      .attach('file', Buffer.from(buffer), { filename: 'import.xlsx' })
      .expect(200);

    expect(res.body.success).toBe(true);
    // check results: one success and one failed
    expect(res.body.data.success).toBe(1);
    expect(res.body.data.failed).toBe(1);

    // cleanup created user
    const created = await prisma.users.findUnique({ where: { username: '11110001' } });
    if (created) await prisma.users.delete({ where: { id: created.id } });

    // cleanup
    await prisma.teacher_assignments.deleteMany({ where: { teacher_id: teacher.id } });
    await prisma.classes.deleteMany({ where: { id: cls.id } });
  });
});