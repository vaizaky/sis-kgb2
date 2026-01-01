/**
 * Seed Subjects (Mata Pelajaran)
 * 40 mata pelajaran sesuai data sekolah
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const subjects = [
  // UMUM (Mata Pelajaran Wajib Nasional)
  { code: 'MATH', name: 'Matematika', category: 'UMUM' },
  { code: 'PKNP', name: 'Pendidikan Pancasila', category: 'UMUM' },
  { code: 'BIND', name: 'Bahasa Indonesia', category: 'UMUM' },
  { code: 'BING', name: 'Bahasa Inggris', category: 'UMUM' },
  { code: 'PABP', name: 'Pendidikan Agama dan Budi Pekerti', category: 'UMUM' },
  { code: 'HIST', name: 'Sejarah', category: 'UMUM' },
  { code: 'SENI', name: 'Seni dan Budaya', category: 'UMUM' },
  { code: 'PJOK', name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', category: 'UMUM' },
  { code: 'PIPA', name: 'Projek Ilmu Pengetahuan Alam', category: 'UMUM' },
  { code: 'PIPS', name: 'Projek Ilmu Pengetahuan Sosial', category: 'UMUM' },
  
  // PRODUKTIF - Informatika
  { code: 'PA01', name: 'Informatika', category: 'PRODUKTIF' },
  { code: 'PA02', name: 'Kreativitas, Inovasi dan Kewirausahaan', category: 'PRODUKTIF' },
  { code: 'PA03', name: 'Koding dan Kecerdasan Artifisial', category: 'PRODUKTIF' },
  
  // PRODUKTIF - Teknik Komputer dan Jaringan (TKJ)
  { code: 'JK01', name: 'Dasar-dasar Teknik Komputer dan Jaringan', category: 'PRODUKTIF' },
  { code: 'JK02', name: 'Basic Network System Administrasi', category: 'PRODUKTIF' },
  { code: 'JK03', name: 'Network Client Server', category: 'PRODUKTIF' },
  { code: 'JK04', name: 'Network System', category: 'PRODUKTIF' },
  { code: 'JK05', name: 'Network Automation', category: 'PRODUKTIF' },
  { code: 'JK06', name: 'MikroTik Associate Class', category: 'PRODUKTIF' },
  { code: 'JK07', name: 'MikroTik Advance Class', category: 'PRODUKTIF' },
  
  // PRODUKTIF - Manajemen Perkantoran (MP)
  { code: 'MP01', name: 'Manajemen Perkantoran', category: 'PRODUKTIF' },
  { code: 'MP02', name: 'Manajemen Perkantoran (Kearsipan)', category: 'PRODUKTIF' },
  { code: 'MP03', name: 'Manajemen Perkantoran (Hubungan Masyarakat)', category: 'PRODUKTIF' },
  { code: 'MP04', name: 'Manajemen Perkantoran (Keuangan)', category: 'PRODUKTIF' },
  { code: 'MP05', name: 'Manajemen Perkantoran (Event Organizer)', category: 'PRODUKTIF' },
  { code: 'MP06', name: 'Manajemen Perkantoran (Sumber Daya Manusia)', category: 'PRODUKTIF' },
  { code: 'MP07', name: 'Dasar-dasar Pemasaran', category: 'PRODUKTIF' },
  { code: 'MP08', name: 'Dasar-dasar Manajemen Perkantoran dan Layanan Bisnis', category: 'PRODUKTIF' },
  { code: 'MP09', name: 'Manajemen Perkantoran (Komunikasi Bisnis)', category: 'PRODUKTIF' },
  
  // PRODUKTIF - Akuntansi (AK)
  { code: 'AK01', name: 'Dasar-dasar Akuntansi dan Keuangan Lembaga', category: 'PRODUKTIF' },
  { code: 'AK02', name: 'Dasar-dasar Akuntansi dan Keuangan Lembaga (Etika Profesi)', category: 'PRODUKTIF' },
  { code: 'AK03', name: 'Akuntansi (Pajak)', category: 'PRODUKTIF' },
  { code: 'AK04', name: 'Akuntansi (Accurate)', category: 'PRODUKTIF' },
  { code: 'AK05', name: 'Akuntansi Perusahaan Jasa, Dagang, dan Manufaktur', category: 'PRODUKTIF' },
  { code: 'AK06', name: 'Akuntansi Keuangan', category: 'PRODUKTIF' },
  { code: 'AK07', name: 'Aplikasi Pengolah Angka', category: 'PRODUKTIF' },
  { code: 'AK08', name: 'Spreadsheet', category: 'PRODUKTIF' },
  
  // MUATAN LOKAL
  { code: 'BSUN', name: 'Bahasa Sunda', category: 'MUATAN_LOKAL' },
  { code: 'BJEP', name: 'Bahasa Jepang', category: 'MUATAN_LOKAL' },
];

async function seedSubjects() {
  console.log('🌱 Seeding subjects...');

  for (const subject of subjects) {
    await prisma.subjects.upsert({
      where: { code: subject.code },
      update: {},
      create: {
        code: subject.code,
        name: subject.name,
        category: subject.category as any,
        is_active: true,
      },
    });
  }

  console.log(`✅ ${subjects.length} subjects seeded successfully!`);
}

seedSubjects()
  .catch((e) => {
    console.error('❌ Error seeding subjects:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
