# INTAM SOLUTIONS – Enterprise Monorepo

# LIVE -> https://intam-offical.vercel.app

# pdf (Complete Look) -> https://drive.google.com/file/d/1nsemsfRkxalI7vSYM5A4__6djelRxtpn/view?usp=drive_link

A production-grade full-stack web platform for **INTAM SOLUTIONS**, built with
Next.js (frontend) and NestJS (backend).

## 📁 Repository Structure

```
intam-official/
├── frontend/          # Next.js 14 + React 18 + TypeScript
├── backend/           # NestJS + Node.js + TypeScript + PostgreSQL
├── docs/              # Architecture, API, and developer guides
├── infrastructure/    # Docker, Nginx, deployment scripts
├── .github/           # GitHub Actions CI/CD workflows
├── .gitignore
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 20
- pnpm ≥ 9 (or npm/yarn)
- PostgreSQL ≥ 15
- Docker & Docker Compose (optional)

### Development

```bash
# Frontend
cd frontend
npm install
npm run dev        # http://localhost:3000

# Backend
cd backend
npm install
npm run start:dev  # http://localhost:4000
```

### Docker (Full Stack)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up
```

## 🏗 Architecture

| Layer         | Technology                       |
|---------------|----------------------------------|
| Frontend      | Next.js 14, React 18, TypeScript |
| Backend API   | NestJS, TypeScript               |
| Database      | PostgreSQL + TypeORM             |
| Auth          | JWT + Refresh tokens             |
| File Storage  | Local / AWS S3                   |
| CI/CD         | GitHub Actions                   |
| Deployment    | Docker + Nginx                   |

## 📄 Documentation

- [Architecture Overview](docs/architecture/overview.md)
- [API Reference](docs/api/README.md)
- [Developer Guide](docs/guides/developer-guide.md)
- [Folder Structure](docs/architecture/folder-structure.md)
