# 🔐 Secure API Key Vault

A secure web application for storing and managing API keys with AES-256-GCM encryption, project-based access control, and audit logging.

## Architecture

```
secure-api-key-vault/
├── backend/          # Express.js REST API
├── frontend/         # Next.js Admin Dashboard
├── docker-compose.yml
└── README.md
```

## Tech Stack

### Backend
- Node.js 24.15.0
- Express.js
- Prisma ORM + MySQL 8
- JWT Authentication
- AES-256-GCM Encryption
- Helmet, CORS, Rate Limiting

### Frontend
- Next.js (App Router)
- TailwindCSS
- Client-side pagination & search

### Infrastructure
- Docker + Docker Compose
- 3 services: mysql, backend, frontend

## Quick Start (Docker)

### Prerequisites
- Docker & Docker Compose installed

### Steps

1. Clone the repository:
```bash
git clone <repo-url>
cd secure-api-key-vault
```

2. Start all services:
```bash
docker compose up --build -d
```

3. Access the application:
- **Frontend Admin Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **MySQL**: localhost:3306

4. Login with default admin credentials:
- **Email**: admin@vault.local
- **Password**: admin123

5. Stop services:
```bash
docker compose down
```

## Manual Setup (Development)

### Backend

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.example .env
```
Edit `.env` with your database credentials and secrets.

4. Run database migrations:
```bash
npx prisma migrate dev
```

5. Seed default admin user:
```bash
node prisma/seed.js
```

6. Start development server:
```bash
npm run dev
```

Backend runs on http://localhost:4000

### Frontend

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.example .env.local
```

4. Start development server:
```bash
npm run dev
```

Frontend runs on http://localhost:3000

## Environment Variables

### Backend (.env)
| Variable | Description | Default |
|----------|-------------|---------|
| PORT | Server port | 4000 |
| DATABASE_URL | MySQL connection string | mysql://root:root@localhost:3306/vaultdb |
| JWT_SECRET | Secret for JWT token signing | (required) |
| MASTER_KEY | 32-byte hex key for AES-256-GCM encryption | (required) |
| CORS_ORIGIN | Allowed CORS origin | http://localhost:3000 |

### Frontend (.env.local)
| Variable | Description | Default |
|----------|-------------|---------|
| NEXT_PUBLIC_API_BASE_URL | Backend API base URL | http://localhost:4000 |

## API Endpoints

### Authentication (Admin)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Admin login |
| POST | /api/auth/logout | Admin logout |
| GET | /api/auth/me | Get current admin info |

### API Keys (Admin Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/api-keys | List all API keys |
| POST | /api/api-keys | Create new API key |
| GET | /api/api-keys/:id | Get API key by ID |
| PUT | /api/api-keys/:id | Update API key |
| DELETE | /api/api-keys/:id | Delete API key |
| POST | /api/api-keys/:id/reveal | Reveal decrypted API key |

### Projects (Admin Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/projects | List all projects |
| POST | /api/projects | Create new project |
| GET | /api/projects/:id | Get project by ID |
| PUT | /api/projects/:id | Update project |
| DELETE | /api/projects/:id | Delete project |

### Access Rules (Admin Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/projects/:projectId/keys | List assigned keys for project |
| POST | /api/projects/:projectId/keys/assign | Assign API key to project |
| POST | /api/projects/:projectId/keys/revoke | Revoke API key from project |

### Vault Retrieval (Project Token Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/vault/keys/:keyName | Retrieve decrypted API key |

### Audit Logs (Admin Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/audit-logs | List audit logs with pagination |

## Security

- **API Key Encryption**: AES-256-GCM with MASTER_KEY from environment
- **Admin Authentication**: JWT-based with bcrypt password hashing
- **Project Access**: Bearer token authentication for vault retrieval
- **Rate Limiting**: 30 requests/minute on vault retrieval endpoint
- **Audit Logging**: All retrieval attempts logged with IP and user agent
- **Security Headers**: Helmet middleware enabled

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@vault.local | admin123 |

**Important**: Change the default password immediately after first login in production.

## Vault Retrieval Usage

External applications can retrieve API keys using the project token:

```bash
curl -H "Authorization: Bearer <project_token>" \
  http://localhost:4000/api/vault/keys/MyApiKeyName
```

Response:
```json
{
  "success": true,
  "message": "API key retrieved",
  "data": {
    "name": "MyApiKeyName",
    "provider": "openai",
    "apiKey": "sk-xxxxxxxxxxxx"
  }
}
```

## License

MIT