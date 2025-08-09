// Production deployment configuration
const config = {
  // Backend API URL (will be replaced during deployment)
  API_URL: process.env.NODE_ENV === 'production' 
    ? process.env.NEXT_PUBLIC_API_URL || 'https://your-api-domain.com'
    : 'http://localhost:3001',
    
  // Frontend URL for CORS
  FRONTEND_URL: process.env.NODE_ENV === 'production'
    ? process.env.NEXT_PUBLIC_FRONTEND_URL || 'https://your-frontend-domain.com'
    : 'http://localhost:3000',
    
  // Database configuration
  DATABASE: {
    provider: 'postgresql',
    // Connection pooling settings for production
    pool: {
      min: 2,
      max: 10,
      acquireTimeoutMillis: 60000,
      createTimeoutMillis: 30000,
      destroyTimeoutMillis: 5000,
      idleTimeoutMillis: 900000,
      reapIntervalMillis: 1000,
      createRetryIntervalMillis: 200,
    }
  },
  
  // Rate limiting configuration
  RATE_LIMITS: {
    general: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100 // requests per window
    },
    chat: {
      windowMs: 1 * 60 * 1000, // 1 minute
      max: 10 // requests per window
    }
  },
  
  // Cache configuration
  CACHE: {
    ttl: 300, // 5 minutes
    checkperiod: 320 // cleanup interval
  },
  
  // Performance settings
  PERFORMANCE: {
    compression: true,
    helmet: true,
    cors: true,
    bodyLimit: '10mb'
  }
};

module.exports = config;
