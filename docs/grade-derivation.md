# Grade Derivation (NF1..NF6 → FORMATIF / SBTS / SAS)

Summary:

- Formatif input now supports NF1..NF6 in the teacher and admin `Input Nilai` pages.
- When the selected component is `FORMATIF`:
  - Teachers can input NF1..NF6 per student.
  - If NF1, NF2, NF3 are present for a student, the system calculates the average of NF1..NF3 and saves it as the `FORMATIF` score and also *derives* and saves an `SBTS` record with the same value (if an SBTS component exists for the subject).
  - If NF1..NF6 are present for a student, the system calculates the average of NF1..NF6 and saves it as a `SAS` record (if a SAS component exists for the subject).
- When the selected component is `SBTS` or `SAS`, the UI shows derived averages (from previously-saved FORMATIF / SBTS / NORMATIF entries) in a read-only column to help teachers review prior values.

Implementation notes:

- Frontend:
  - Teacher and Admin pages: `frontend/src/pages/teacher/GradeInputPage.tsx` and `frontend/src/pages/admin/GradeInputPage.tsx`
  - Added NF1..NF6 fields in `StudentGrade` model and the UI inputs
  - Added `formatifMap`, `sbtsMap`, `sasMap`, `normatifMap` to show derived averages
  - Save logic for `FORMATIF` builds a bulk payload that includes derived SBTS/SAS records when NF values are present

- Backend:
  - No schema changes required; derived SBTS/SAS are stored as separate `student_grades` records using existing components
  - Report generation reads `FORMATIF`, `SBTS`, and `SAS` entries to populate `report_grades`

Testing:

- Added an integration assertion script: `backend/scripts/assertGradeDerivation.ts`
  - This script validates that inserted `student_grades` entries yield the expected `report_grades.final_score` calculation.
  - Run: `npm run assert:grade-derivation` (from `backend` folder)

Notes & Next steps:

- Consider UX adjustments to clarify to teachers that SBTS/SAS are auto-derived from Formatif inputs.
- Consider adding explicit validation for NF inputs (e.g. required NF1..NF3 for formative saves) in the API (currently validated on frontend).
- Add automated end-to-end tests that exercise the full HTTP path from teacher input → bulk grades endpoint → report generation endpoint to fully cover regressions.
