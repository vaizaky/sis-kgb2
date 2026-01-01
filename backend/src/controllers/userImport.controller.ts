/**
 * User Import/Export Controller
 * Handle import/export Excel untuk Guru dan Siswa
 */

import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middlewares/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponseHelper } from '../utils/ApiResponse';
import prisma from '../config/database';
import ExcelJS from 'exceljs';
import { parse as csvParse } from 'csv-parse/sync';
import bcrypt from 'bcrypt';
import { config } from '../config/env';

const successResponse = ApiResponseHelper.success;

// Safety limits for Excel import
const MAX_IMPORT_ROWS = 5000;

function sanitizeRowOrThrow(row: any, rowNum: number) {
  for (const key of Object.keys(row)) {
    // Reject dangerous prototype pollution keys
    if (/^__proto__$|^constructor$|^prototype$/i.test(key)) {
      throw ApiError.badRequest(`File Excel mengandung key berbahaya pada baris ${rowNum}`);
    }
    // Reject unreasonably long header names
    if (typeof key === 'string' && key.length > 200) {
      throw ApiError.badRequest(`File Excel mengandung header terlalu panjang pada baris ${rowNum}`);
    }
  }
}

/**
 * @route   GET /api/users/export/teachers
 * @desc    Export data guru ke Excel
 * @access  Private (Admin)
 */
export const exportTeachers = asyncHandler(async (req: AuthRequest, res: Response) => {
  // Get all teachers
  const teachers = await prisma.users.findMany({
    where: { role: 'TEACHER' },
    select: {
      username: true,
      full_name: true,
      nuptk: true,
      email: true,
      phone: true,
      is_active: true
    },
    orderBy: { username: 'asc' }
  });

  // Convert to Excel format
  const data = teachers.map(t => ({
    'Username': t.username,
    'Nama Lengkap': t.full_name,
    'NUPTK': t.nuptk || '',
    'Email': t.email || '',
    'No HP': t.phone || '',
    'Status': t.is_active ? 'Aktif' : 'Tidak Aktif'
  }));

  // Create workbook using ExcelJS
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Data Guru');

  if (data.length > 0) {
    const headers = Object.keys(data[0]);
    ws.addRow(headers);
    for (const row of data) {
      ws.addRow(headers.map(h => (row as any)[h]));
    }
  } else {
    ws.addRow(['No Data']);
  }

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();

  // Set headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=data-guru-${Date.now()}.xlsx`);

  res.send(buffer);
});

/**
 * @route   GET /api/users/export/students
 * @desc    Export data siswa ke Excel
 * @access  Private (Admin)
 */
export const exportStudents = asyncHandler(async (req: AuthRequest, res: Response) => {
  // Determine scope based on role
  let students: any[] = [];  if (req.user?.role === 'ADMIN') {
    // Admin: all students
    students = await prisma.users.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        nisn: true,
        full_name: true,
        nis: true,
        class: {
          select: {
            name: true
          }
        },
        email: true,
        phone: true,
        is_active: true
      },
      orderBy: { nisn: 'asc' }
    });
  } else if (req.user?.role === 'TEACHER') {
    // Teacher: only students in classes assigned to teacher
    const assignments = await prisma.teacher_assignments.findMany({
      where: { teacher_id: req.user.id, is_active: true },
      select: { class_id: true }
    });
    const classIds = assignments.map(a => a.class_id);
    students = await prisma.users.findMany({
      where: { role: 'STUDENT', class_id: { in: classIds } },
      select: {
        id: true,
        nisn: true,
        full_name: true,
        nis: true,
        class: { select: { name: true } },
        email: true,
        phone: true,
        is_active: true
      },
      orderBy: { nisn: 'asc' }
    });
  } else if (req.user?.role === 'STUDENT') {
    // Student: only own record
    students = await prisma.users.findMany({
      where: { role: 'STUDENT', id: req.user.id },
      select: {
        id: true,
        nisn: true,
        full_name: true,
        nis: true,
        class: { select: { name: true } },
        email: true,
        phone: true,
        is_active: true
      }
    });
  } else {
    students = [];
  }

  // Convert to Excel format
  const data = students.map(s => ({
    'NISN': s.nisn || '',
    'Nama Lengkap': s.full_name,
    'NIS': s.nis || '',
    'Kelas': s.class?.name || '',
    'Email': s.email || '',
    'No HP': s.phone || '',
    'Status': s.is_active ? 'Aktif' : 'Tidak Aktif'
  }));

  // Create workbook using ExcelJS
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Data Siswa');

  if (data.length > 0) {
    const headers = Object.keys(data[0]);
    ws.addRow(headers);
    for (const row of data) {
      ws.addRow(headers.map(h => (row as any)[h]));
    }
  } else {
    ws.addRow(['No Data']);
  }

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();

  // Set headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=data-siswa-${Date.now()}.xlsx`);

  res.send(buffer);
});

/**
 * @route   POST /api/users/import/teachers
 * @desc    Import data guru dari Excel
 * @access  Private (Admin)
 */
export const importTeachers = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('File Excel harus diupload');
  }

  // Basic file validation
  const allowedExt = ['xlsx', 'xls', 'csv'];
  const originalName = req.file.originalname || '';
  const ext = originalName.split('.').pop()?.toLowerCase();
  if (!ext || !allowedExt.includes(ext)) {
    throw ApiError.badRequest('Format file tidak didukung. Gunakan .xlsx, .xls atau .csv');
  }
  if (req.file.size > config.upload.maxFileSize) {
    throw ApiError.badRequest('File terlalu besar');
  }

  // Read Excel/CSV file (safe handling)
  let data: any[] = [];
  try {
    if (ext === 'csv') {
      const text = req.file.buffer.toString('utf8');
      data = csvParse(text, { columns: true, skip_empty_lines: true });
    } else {
      const workbook = new ExcelJS.Workbook();
      await (workbook.xlsx as any).load(req.file.buffer as any);
      const worksheet = workbook.worksheets[0];

      // Read header
      const headerValues = (worksheet.getRow(1).values as unknown[]) || [];
      const headerRow = headerValues.slice(1).map((h: any) => String(h ?? '').trim());

      // Read rows
      for (let r = 2; r <= worksheet.rowCount; r++) {
        const row = worksheet.getRow(r);
        const obj: any = {};
        let empty = true;
        for (let c = 0; c < headerRow.length; c++) {
          const key = headerRow[c];
          const cell = row.getCell(c + 1).value;
          const value = (cell && typeof cell === 'object' && 'text' in cell) ? (cell as any).text : cell;
          if (value !== null && value !== undefined && value !== '') empty = false;
          obj[key] = value;
        }
        if (!empty) data.push(obj);
      }
    }
  } catch (err) {
    throw ApiError.badRequest('Gagal membaca file Excel/CSV (mungkin file rusak)');
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw ApiError.badRequest('File Excel kosong atau tidak valid');
  }

  if (data.length > MAX_IMPORT_ROWS) {
    throw ApiError.badRequest(`File Excel terlalu besar (maks ${MAX_IMPORT_ROWS} baris)`);
  }

  const results = {
    success: 0,
    failed: 0,
    errors: [] as any[]
  };

  // Process each row
  for (let i = 0; i < data.length; i++) {
    const row: any = data[i];
    const rowNum = i + 2; // Excel row number (header = 1)

    try {
      sanitizeRowOrThrow(row, rowNum);

      const username = row['Username']?.toString().trim();
      const full_name = row['Nama Lengkap']?.toString().trim();

      if (!username || !full_name) {
        results.failed++;
        results.errors.push({
          row: rowNum,
          error: 'Username dan Nama Lengkap harus diisi'
        });
        continue;
      }

      // Check if username exists
      const exists = await prisma.users.findUnique({
        where: { username }
      });

      if (exists) {
        results.failed++;
        results.errors.push({
          row: rowNum,
          username,
          error: 'Username sudah terdaftar'
        });
        continue;
      }

      // Create user with default password
      const defaultPassword = await bcrypt.hash('password123', 10);

      await prisma.users.create({
        data: {
          username,
          password: defaultPassword,
          full_name,
          role: 'TEACHER',
          nuptk: row['NUPTK']?.toString().trim() || undefined,
          email: row['Email']?.toString().trim() || undefined,
          phone: row['No HP']?.toString().trim() || undefined,
          is_active: true
        }
      });

      results.success++;
    } catch (error: any) {
      results.failed++;
      results.errors.push({
        row: rowNum,
        error: error.message
      });
    }
  }

  return successResponse(
    res,
    results,
    `Import selesai: ${results.success} berhasil, ${results.failed} gagal`
  );
});

/**
 * @route   POST /api/users/import/students
 * @desc    Import data siswa dari Excel
 * @access  Private (Admin)
 */
export const importStudents = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('File Excel harus diupload');
  }

  // Basic file validation
  const allowedExt = ['xlsx', 'xls', 'csv'];
  const originalName = req.file.originalname || '';
  const ext = originalName.split('.').pop()?.toLowerCase();
  if (!ext || !allowedExt.includes(ext)) {
    throw ApiError.badRequest('Format file tidak didukung. Gunakan .xlsx, .xls atau .csv');
  }
  if (req.file.size > config.upload.maxFileSize) {
    throw ApiError.badRequest('File terlalu besar');
  }

  // Read Excel/CSV file (safe handling)
  let data: any[] = [];
  try {
    if (ext === 'csv') {
      const text = req.file.buffer.toString('utf8');
      data = csvParse(text, { columns: true, skip_empty_lines: true });
    } else {
      const workbook = new ExcelJS.Workbook();
      await (workbook.xlsx as any).load(req.file.buffer as any);
      const worksheet = workbook.worksheets[0];

      // Read header
      const headerValues = (worksheet.getRow(1).values as unknown[]) || [];
      const headerRow = headerValues.slice(1).map((h: any) => String(h ?? '').trim());

      // Read rows
      for (let r = 2; r <= worksheet.rowCount; r++) {
        const row = worksheet.getRow(r);
        const obj: any = {};
        let empty = true;
        for (let c = 0; c < headerRow.length; c++) {
          const key = headerRow[c];
          const cell = row.getCell(c + 1).value;
          const value = (cell && typeof cell === 'object' && 'text' in cell) ? (cell as any).text : cell;
          if (value !== null && value !== undefined && value !== '') empty = false;
          obj[key] = value;
        }
        if (!empty) data.push(obj);
      }
    }
  } catch (err) {
    throw ApiError.badRequest('Gagal membaca file Excel/CSV (mungkin file rusak)');
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw ApiError.badRequest('File Excel kosong atau tidak valid');
  }

  if (data.length > MAX_IMPORT_ROWS) {
    throw ApiError.badRequest(`File Excel terlalu besar (maks ${MAX_IMPORT_ROWS} baris)`);
  }

  const results = {
    success: 0,
    failed: 0,
    errors: [] as any[]
  };

  // Get all classes for mapping
  const classes = await prisma.classes.findMany({
    select: { id: true, name: true }
  });
  const classMap = new Map(classes.map(c => [c.name, c.id]));

  // If the requester is a teacher, fetch classes assigned to the teacher for restriction checks
  let teacherClassIds = new Set<string>();
  if (req.user?.role === 'TEACHER') {
    const assignments = await prisma.teacher_assignments.findMany({
      where: { teacher_id: req.user.id, is_active: true },
      select: { class_id: true }
    });
    teacherClassIds = new Set(assignments.map(a => a.class_id));
  }

  // Process each row
  for (let i = 0; i < data.length; i++) {
    const row: any = data[i];
    const rowNum = i + 2;

    try {
      sanitizeRowOrThrow(row, rowNum);

      const nisn = row['NISN']?.toString().trim();
      const full_name = row['Nama Lengkap']?.toString().trim();
      const className = row['Kelas']?.toString().trim();

      if (!nisn || !full_name) {
        results.failed++;
        results.errors.push({
          row: rowNum,
          error: 'NISN dan Nama Lengkap harus diisi'
        });
        continue;
      }

      // Check if NISN exists
      const exists = await prisma.users.findFirst({
        where: { nisn }
      });

      if (exists) {
        results.failed++;
        results.errors.push({
          row: rowNum,
          nisn,
          error: 'NISN sudah terdaftar'
        });
        continue;
      }

      // Get class_id
      let class_id = undefined;
      if (className) {
        class_id = classMap.get(className);
        if (!class_id) {
          results.failed++;
          results.errors.push({
            row: rowNum,
            nisn,
            error: `Kelas "${className}" tidak ditemukan`
          });
          continue;
        }

        // If requester is TEACHER, ensure the class belongs to the teacher
        if (req.user?.role === 'TEACHER' && !teacherClassIds.has(class_id)) {
          results.failed++;
          results.errors.push({
            row: rowNum,
            nisn,
            error: `Kelas "${className}" tidak berada di pengawasan Anda`
          });
          continue;
        }
      }

      // Create user with default password
      const defaultPassword = await bcrypt.hash('password123', 10);

      await prisma.users.create({
        data: {
          username: nisn, // NISN as username
          password: defaultPassword,
          full_name,
          role: 'STUDENT',
          nisn,
          nis: row['NIS']?.toString().trim() || undefined,
          class_id,
          email: row['Email']?.toString().trim() || undefined,
          phone: row['No HP']?.toString().trim() || undefined,
          is_active: true
        }
      });

      results.success++;
    } catch (error: any) {
      results.failed++;
      results.errors.push({
        row: rowNum,
        error: error.message
      });
    }
  }

  return successResponse(
    res,
    results,
    `Import selesai: ${results.success} berhasil, ${results.failed} gagal`
  );
});

/**
 * @route   GET /api/users/template/teachers
 * @desc    Download template Excel untuk import guru
 * @access  Private (Admin)
 */
export const downloadTeacherTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = [
    {
      'Username': 'KGB2G001',
      'Nama Lengkap': 'Contoh Nama Guru',
      'NUPTK': '1234567890123456',
      'Email': 'guru@example.com',
      'No HP': '081234567890'
    }
  ];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Template Guru');

  const headers = Object.keys(data[0]);
  ws.addRow(headers);
  for (const row of data) {
    ws.addRow(headers.map(h => (row as any)[h]));
  }

  const buffer = await workbook.xlsx.writeBuffer();

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=template-import-guru.xlsx');

  res.send(buffer);
});

/**
 * @route   GET /api/users/template/students
 * @desc    Download template Excel untuk import siswa
 * @access  Private (Admin)
 */
export const downloadStudentTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = [
    {
      'NISN': '0012345678',
      'Nama Lengkap': 'Contoh Nama Siswa',
      'NIS': '12345',
      'Kelas': 'X AK 1',
      'Email': 'siswa@example.com',
      'No HP': '081234567890'
    }
  ];

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Template Siswa');

  const headers = Object.keys(data[0]);
  ws.addRow(headers);
  for (const row of data) {
    ws.addRow(headers.map(h => (row as any)[h]));
  }

  const buffer = await workbook.xlsx.writeBuffer();

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=template-import-siswa.xlsx');

  res.send(buffer);
});
