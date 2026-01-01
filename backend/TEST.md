# Testing Backend API

## Server Status
✅ Server running di: http://localhost:3000

## Default Credentials

### Admin
- Username: `admin`
- Password: `admin123`

### Teacher
- Username: `guru001`
- Password: `teacher123`

### Student
- Username: `siswa001`
- Password: `student123`

## API Endpoints

### 1. Health Check
```bash
curl http://localhost:3000/api/health
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "...",
      "username": "admin",
      "email": "admin@kgb2.sch.id",
      "role": "ADMIN",
      "full_name": "Administrator"
    },
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

### 3. Get Profile (Protected)
```bash
# Ganti YOUR_TOKEN dengan accessToken dari login
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Register New User (Admin Only)
```bash
# Ganti YOUR_ADMIN_TOKEN dengan accessToken admin
curl -X POST http://localhost:3000/api/auth/register \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newuser",
    "email": "newuser@kgb2.sch.id",
    "password": "password123",
    "full_name": "New User",
    "role": "TEACHER"
  }'
```

### 5. Refresh Token
```bash
# Ganti YOUR_REFRESH_TOKEN dengan refreshToken dari login
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"YOUR_REFRESH_TOKEN"}'
```

### 6. Logout
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Database Info

Database sudah berisi data awal:
- ✅ 3 Users (admin, guru001, siswa001)
- ✅ 3 Grade Components (Formatif 40%, SBTS 30%, SAS 30%)
- ✅ 4 Majors (TKJ, MP, AK, MANLOG)
- ✅ 1 Academic Year (2024/2025)
- ✅ 11 Sample Subjects

## Testing dengan Postman/Insomnia

1. Import collection atau buat request manual
2. Login dulu untuk dapat token
3. Copy accessToken
4. Gunakan token di header: `Authorization: Bearer YOUR_TOKEN`

## User Management API (Admin Only)

### Get User Stats
```bash
curl -X GET http://localhost:3000/api/users/stats \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Get All Users
```bash
curl -X GET "http://localhost:3000/api/users?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Get User by ID
```bash
curl -X GET http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Create User
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newteacher",
    "email": "newteacher@kgb2.sch.id",
    "password": "password123",
    "full_name": "New Teacher Name",
    "role": "TEACHER",
    "nuptk": "1234567890123456",
    "phone": "081234567890"
  }'
```

### Update User
```bash
curl -X PUT http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Updated Name",
    "phone": "081234567899"
  }'
```

### Delete User
```bash
curl -X DELETE http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## Academic Year API

### Get Active Academic Year (All Roles)
```bash
curl -X GET http://localhost:3000/api/academic/years/active \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get All Academic Years (Admin)
```bash
curl -X GET "http://localhost:3000/api/academic/years?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Create Academic Year (Admin)
```bash
curl -X POST http://localhost:3000/api/academic/years \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "2025/2026",
    "semester1_start": "2025-07-15",
    "semester1_end": "2025-12-20",
    "semester2_start": "2026-01-06",
    "semester2_end": "2026-06-20",
    "is_active": false
  }'
```

### Update Academic Year (Admin)
```bash
curl -X PUT http://localhost:3000/api/academic/years/YEAR_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "2025/2026 Updated"
  }'
```

### Activate Academic Year (Admin)
```bash
curl -X POST http://localhost:3000/api/academic/years/YEAR_ID/activate \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Delete Academic Year (Admin)
```bash
curl -X DELETE http://localhost:3000/api/academic/years/YEAR_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## Troubleshooting

### Server tidak running?
```bash
cd /var/www/sis-kgb2/backend
npm run dev
```

### Cek database
```bash
cd /var/www/sis-kgb2/backend
npx prisma studio
```
Buka browser: http://localhost:5555
