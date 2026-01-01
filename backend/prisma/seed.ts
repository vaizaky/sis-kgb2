/**
 * Database Seeder
 * Seed initial data untuk development
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // ============================================
  // 1. SEED ADMIN USER
  // ============================================
  console.log('👤 Seeding admin user...');
  
  const adminPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.users.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@kgb2.sch.id',
      password: adminPassword,
      role: 'ADMIN',
      full_name: 'Administrator',
      is_active: true
    }
  });
  
  console.log('✅ Admin user created:', admin.username);

  // ============================================
  // 2. SEED GRADE COMPONENTS
  // ============================================
  console.log('📊 Seeding grade components...');
  
  const gradeComponents = [
    {
      name: 'Formatif',
      component: 'FORMATIF',
      weight: 40,
      description: 'Penilaian harian/tugas'
    },
    {
      name: 'SBTS (Sumatif Tengah Semester)',
      component: 'SBTS',
      weight: 30,
      description: 'Ujian tengah semester'
    },
    {
      name: 'SAS (Sumatif Akhir Semester)',
      component: 'SAS',
      weight: 30,
      description: 'Ujian akhir semester'
    }
  ];

  for (const component of gradeComponents) {
    await prisma.grade_components.upsert({
      where: { component: component.component as any },
      update: {},
      create: component as any
    });
  }
  
  console.log('✅ Grade components created');

  // ============================================
  // 3. SEED MAJORS (JURUSAN)
  // ============================================
  console.log('🎓 Seeding majors...');
  
  const majors = [
    {
      code: 'TKJ',
      name: 'Teknik Komputer dan Jaringan',
      description: 'Program keahlian yang mempelajari tentang komputer dan jaringan'
    },
    {
      code: 'MP',
      name: 'Manajemen Perkantoran',
      description: 'Program keahlian yang mempelajari tentang administrasi perkantoran'
    },
    {
      code: 'AK',
      name: 'Akuntansi',
      description: 'Program keahlian yang mempelajari tentang akuntansi dan keuangan'
    },
    {
      code: 'MANLOG',
      name: 'Manajemen Logistik',
      description: 'Program keahlian yang mempelajari tentang manajemen logistik dan supply chain'
    }
  ];

  for (const major of majors) {
    await prisma.majors.upsert({
      where: { code: major.code },
      update: {},
      create: major
    });
  }
  
  console.log('✅ Majors created');

  // ============================================
  // 4. SEED ACADEMIC YEAR
  // ============================================
  console.log('📅 Seeding academic year...');
  
  const academicYear = await prisma.academic_years.upsert({
    where: { name: '2024/2025' },
    update: {},
    create: {
      name: '2024/2025',
      semester1_start: new Date('2024-07-15'),
      semester1_end: new Date('2024-12-20'),
      semester2_start: new Date('2025-01-06'),
      semester2_end: new Date('2025-06-20'),
      is_active: true
    }
  });
  
  console.log('✅ Academic year created:', academicYear.name);

  // ============================================
  // 5. SEED SAMPLE SUBJECTS
  // ============================================
  console.log('📚 Seeding sample subjects...');
  
  const subjects = [
    // Mata Pelajaran Umum
    { code: 'MTK', name: 'Matematika', category: 'UMUM' },
    { code: 'BIND', name: 'Bahasa Indonesia', category: 'UMUM' },
    { code: 'BING', name: 'Bahasa Inggris', category: 'UMUM' },
    { code: 'PAI', name: 'Pendidikan Agama Islam', category: 'UMUM' },
    { code: 'PJOK', name: 'Pendidikan Jasmani Olahraga dan Kesehatan', category: 'UMUM' },
    { code: 'PKN', name: 'Pendidikan Kewarganegaraan', category: 'UMUM' },
    
    // Mata Pelajaran Produktif TKJ
    { code: 'PWPB', name: 'Pemrograman Web dan Perangkat Bergerak', category: 'PRODUKTIF' },
    { code: 'PPB', name: 'Pemrograman Berorientasi Objek', category: 'PRODUKTIF' },
    { code: 'BD', name: 'Basis Data', category: 'PRODUKTIF' },
    { code: 'SKJ', name: 'Sistem Komputer dan Jaringan', category: 'PRODUKTIF' },
    
    // Muatan Lokal
    { code: 'BJW', name: 'Bahasa Jawa', category: 'MUATAN_LOKAL' }
  ];

  for (const subject of subjects) {
    await prisma.subjects.upsert({
      where: { code: subject.code },
      update: {},
      create: subject as any
    });
  }
  
  console.log('✅ Sample subjects created');

  // ============================================
  // 6. SEED SAMPLE TEACHER
  // ============================================
  console.log('👨‍🏫 Seeding sample teacher...');
  
  const teacherPassword = await bcrypt.hash('teacher123', 10);
  
  const teacher = await prisma.users.upsert({
    where: { username: 'guru001' },
    update: {},
    create: {
      username: 'guru001',
      email: 'guru001@kgb2.sch.id',
      password: teacherPassword,
      role: 'TEACHER',
      full_name: 'Budi Santoso, S.Pd',
      nuptk: '1234567890123456',
      nik: '3201010101900001',
      gender: 'LAKI_LAKI',
      birth_place: 'Jakarta',
      birth_date: new Date('1990-01-01'),
      religion: 'ISLAM',
      phone: '081234567890',
      teacher_status: 'PNS',
      last_education: 'S1 Pendidikan Teknik Informatika',
      study_field: 'Teknik Informatika',
      is_active: true
    }
  });
  
  console.log('✅ Sample teacher created:', teacher.username);

  // ============================================
  // 7. SEED SAMPLE STUDENT
  // ============================================
  console.log('👨‍🎓 Seeding sample student...');
  
  const studentPassword = await bcrypt.hash('student123', 10);
  
  const student = await prisma.users.upsert({
    where: { username: 'siswa001' },
    update: {},
    create: {
      username: 'siswa001',
      email: 'siswa001@kgb2.sch.id',
      password: studentPassword,
      role: 'STUDENT',
      full_name: 'Ahmad Rizki',
      nisn: '0012345678',
      nis: '2024001',
      nik: '3201010101080001',
      gender: 'LAKI_LAKI',
      birth_place: 'Bogor',
      birth_date: new Date('2008-01-01'),
      religion: 'ISLAM',
      phone: '081234567891',
      address: 'Jl. Raya Bogor No. 123',
      father_name: 'Bapak Ahmad',
      mother_name: 'Ibu Siti',
      student_status: 'AKTIF',
      entry_date: new Date('2024-07-15'),
      is_active: true
    }
  });
  
  console.log('✅ Sample student created:', student.username);

  console.log('');
  console.log('='.repeat(50));
  console.log('✅ Database seeding completed successfully!');
  console.log('='.repeat(50));
  console.log('');
  console.log('📝 Default credentials:');
  console.log('');
  console.log('Admin:');
  console.log('  Username: admin');
  console.log('  Password: admin123');
  console.log('');
  console.log('Teacher:');
  console.log('  Username: guru001');
  console.log('  Password: teacher123');
  console.log('');
  console.log('Student:');
  console.log('  Username: siswa001');
  console.log('  Password: student123');
  console.log('');
  console.log('='.repeat(50));
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
