# Production Setup Guide

## Environment Variables Required

Create a `.env` file in the `server/` directory with the following variables:

```env
# Database Configuration (PostgreSQL)
DATABASE_URL="postgresql://username:password@host:port/database_name"

# OpenAI API Configuration
OPENAI_API_KEY="your_openai_api_key_here"

# Server Configuration
PORT=3001
NODE_ENV=production

# Frontend URL for CORS (production)
FRONTEND_URL="https://your-frontend-domain.com"
```

## Database Setup (PostgreSQL)

### Option 1: Supabase (Recommended)
1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > Database
3. Copy the connection string and add it to `DATABASE_URL`

### Option 2: Railway
1. Create a new project at [railway.app](https://railway.app)
2. Add a PostgreSQL service
3. Copy the connection string from the service variables

### Option 3: Neon
1. Create a new project at [neon.tech](https://neon.tech)
2. Copy the connection string from the dashboard

## Deployment Steps

### 1. Database Migration
```bash
cd server
npx prisma migrate deploy
npx prisma generate
```

### 2. Build and Start
```bash
# Install dependencies
npm install

# Start production server
npm run start:prod
```

### 3. Health Checks
- Server health: `GET /health`
- Database health: `GET /health/db`
- Analytics: `GET /api/analytics`

## Production Features

### ✅ Performance Optimizations
- **Rate Limiting**: 100 requests/15min general, 10 requests/min for chat
- **Caching**: Target person cached for 5 minutes
- **Database Indexing**: Optimized queries with proper indexes
- **Connection Pooling**: Configured for high concurrency

### ✅ Security Features
- **Helmet.js**: Security headers
- **Input Validation**: All inputs sanitized and validated
- **CORS**: Configured for production domains
- **Request Logging**: Morgan for access logs

### ✅ Real-time Features
- **Server-Sent Events**: Real-time admin panel updates (3-second intervals)
- **Analytics Dashboard**: Usage statistics and completion rates
- **Health Monitoring**: System and database health endpoints

### ✅ Scalability Features
- **Compression**: Response compression enabled
- **Graceful Shutdown**: Proper cleanup on server termination
- **Error Handling**: Comprehensive error logging and responses

## Expected Performance
- **Concurrent Users**: 100+ simultaneous connections
- **Daily Users**: 500+ users supported
- **Response Time**: <200ms for cached queries, <500ms for database queries
- **Uptime**: 99.9% with proper hosting

## Monitoring Endpoints

### Health Check
```bash
curl https://your-api-domain.com/health
```

### Database Health
```bash
curl https://your-api-domain.com/health/db
```

### Usage Analytics
```bash
curl https://your-api-domain.com/api/analytics
```

## Recommended Hosting

### Backend (API)
- **Railway**: Easy PostgreSQL + Node.js deployment
- **Render**: Free tier with automatic deployments
- **Heroku**: Reliable with PostgreSQL add-on
- **DigitalOcean App Platform**: Scalable with managed database

### Frontend
- **Vercel**: Optimized for Next.js (recommended)
- **Netlify**: Easy deployment with form handling
- **Cloudflare Pages**: Fast global CDN

### Database
- **Supabase**: PostgreSQL with real-time features
- **Neon**: Serverless PostgreSQL with branching
- **Railway**: Managed PostgreSQL with backups

## Production Checklist

- [ ] Environment variables configured
- [ ] Database migrated and connected
- [ ] OpenAI API key added
- [ ] CORS origins updated for production domain
- [ ] Health checks responding
- [ ] Rate limiting tested
- [ ] SSL certificate configured
- [ ] Domain DNS configured
- [ ] Monitoring/logging setup
- [ ] Backup strategy implemented
