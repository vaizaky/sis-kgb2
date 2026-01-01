-- Insert Grade Components
INSERT INTO grade_components (id, name, component, weight, description, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Formatif', 'FORMATIF', 40, 'Nilai Formatif (Tugas, Kuis, Praktik)', true, NOW(), NOW()),
  (gen_random_uuid(), 'SBTS (Sumatif Tengah Semester)', 'SBTS', 30, 'Nilai Sumatif Tengah Semester / UTS', true, NOW(), NOW()),
  (gen_random_uuid(), 'SAS (Sumatif Akhir Semester)', 'SAS', 30, 'Nilai Sumatif Akhir Semester / UAS', true, NOW(), NOW())
ON CONFLICT (component) DO UPDATE SET
  name = EXCLUDED.name,
  weight = EXCLUDED.weight,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();
