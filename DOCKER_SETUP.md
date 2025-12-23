# Docker Setup Guide

This guide explains how to run the Portfolio Analysis Platform using Docker and Docker Compose.

## Prerequisites

- Docker (version 20.10 or higher)
- Docker Compose (version 2.0 or higher)

## Quick Start

### Production Mode

1. **Copy environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file** with your configuration (database passwords, API keys, etc.)

3. **Start all services:**
   ```bash
   docker-compose up -d
   ```

4. **View logs:**
   ```bash
   docker-compose logs -f
   ```

5. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - PostgreSQL: localhost:5432

### Development Mode

1. **Start services in development mode:**
   ```bash
   docker-compose -f docker-compose.dev.yml up -d
   ```

2. **View logs:**
   ```bash
   docker-compose -f docker-compose.dev.yml logs -f
   ```

3. **Access the application:**
   - Frontend: http://localhost:5173 (with hot reload)
   - Backend API: http://localhost:5000 (with hot reload)

## Services

### PostgreSQL Database
- **Image:** postgres:16-alpine
- **Port:** 5432
- **Database:** wafagestion (configurable)
- **User:** postgres (configurable)
- **Password:** postgres (configurable - **change in production!**)
- **Data Persistence:** Stored in Docker volume `postgres_data`

### Backend API
- **Port:** 5000
- **Environment:** Production or Development
- **Dependencies:** PostgreSQL
- **Features:**
  - Automatic database schema initialization
  - File uploads stored in `./backend/uploads`
  - AI integration (OpenAI/Anthropic)

### Frontend
- **Port:** 3000 (production) or 5173 (development)
- **Build:** Vite + React
- **Features:**
  - Nginx server (production)
  - Hot reload (development)

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Database
DB_HOST=postgres
DB_PORT=5432
DB_NAME=wafagestion
DB_USER=postgres
DB_PASSWORD=postgres

# Backend
NODE_ENV=production
PORT=5000
BACKEND_PORT=5000

# Frontend
FRONTEND_PORT=3000

# AI (Optional)
AI_PROVIDER=openai
AI_MODEL=gpt-3.5-turbo
OPENAI_API_KEY=your-key-here
ANTHROPIC_API_KEY=your-key-here
```

## Common Commands

### Start Services
```bash
# Production
docker-compose up -d

# Development
docker-compose -f docker-compose.dev.yml up -d
```

### Stop Services
```bash
# Production
docker-compose down

# Development
docker-compose -f docker-compose.dev.yml down
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### Rebuild Services
```bash
# Production
docker-compose build --no-cache
docker-compose up -d

# Development
docker-compose -f docker-compose.dev.yml build --no-cache
docker-compose -f docker-compose.dev.yml up -d
```

### Access Database
```bash
# Connect to PostgreSQL
docker-compose exec postgres psql -U postgres -d wafagestion

# Or using docker exec
docker exec -it wafagestion-postgres psql -U postgres -d wafagestion
```

### Clean Up
```bash
# Stop and remove containers, networks
docker-compose down

# Remove volumes (⚠️ deletes database data)
docker-compose down -v

# Remove everything including images
docker-compose down --rmi all -v
```

## Database Management

### Initialize Database
The database schema is automatically initialized when the backend starts for the first time.

### Backup Database
```bash
docker-compose exec postgres pg_dump -U postgres wafagestion > backup.sql
```

### Restore Database
```bash
docker-compose exec -T postgres psql -U postgres wafagestion < backup.sql
```

### Reset Database
```bash
# Stop services
docker-compose down

# Remove volume
docker volume rm wafagestion_postgres_data

# Start services (will recreate database)
docker-compose up -d
```

## Troubleshooting

### Port Already in Use
If ports 3000, 5000, or 5432 are already in use, change them in `.env`:
```env
FRONTEND_PORT=3001
BACKEND_PORT=5001
DB_PORT=5433
```

### Database Connection Issues
1. Check if PostgreSQL is healthy:
   ```bash
   docker-compose ps
   ```

2. Check PostgreSQL logs:
   ```bash
   docker-compose logs postgres
   ```

3. Verify environment variables:
   ```bash
   docker-compose exec backend env | grep DB_
   ```

### Backend Not Starting
1. Check backend logs:
   ```bash
   docker-compose logs backend
   ```

2. Verify database is ready:
   ```bash
   docker-compose exec postgres pg_isready -U postgres
   ```

### Frontend Build Issues
1. Rebuild frontend:
   ```bash
   docker-compose build --no-cache frontend
   ```

2. Check build logs:
   ```bash
   docker-compose logs frontend
   ```

## Production Deployment

### Security Checklist
- [ ] Change default database password
- [ ] Use strong passwords for all services
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper CORS settings
- [ ] Use HTTPS (configure reverse proxy)
- [ ] Set up proper firewall rules
- [ ] Regular database backups
- [ ] Monitor logs and resources

### Recommended Production Setup
1. Use a reverse proxy (nginx/traefik) for HTTPS
2. Set up database backups
3. Configure log rotation
4. Use environment-specific `.env` files
5. Enable health checks and monitoring
6. Use Docker secrets for sensitive data

## Support

For issues or questions:
1. Check logs: `docker-compose logs`
2. Verify environment variables
3. Check Docker and Docker Compose versions
4. Review this documentation

