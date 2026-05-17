import dotenv from 'dotenv';

dotenv.config();

const numberFromEnv = (key, fallback) => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) ? value : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: numberFromEnv('PORT', 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:4200',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/cancercare',
  redisUrl: process.env.REDIS_URL || '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  bcryptSaltRounds: numberFromEnv('BCRYPT_SALT_ROUNDS', 12),
  cookieSecret: process.env.COOKIE_SECRET || 'dev_cookie_secret',
  encryptionKey: process.env.ENCRYPTION_KEY || '',
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@cancercare.local',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    firstName: process.env.ADMIN_FIRST_NAME || 'Super',
    lastName: process.env.ADMIN_LAST_NAME || 'Admin'
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: numberFromEnv('SMTP_PORT', 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'CancerCare <no-reply@cancercare.local>'
  },
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant'
  },
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxUploadMb: numberFromEnv('MAX_UPLOAD_MB', 5),
  rateLimit: {
    windowMinutes: numberFromEnv('RATE_LIMIT_WINDOW_MINUTES', 15),
    max: numberFromEnv('RATE_LIMIT_MAX', 300)
  },
  contact: {
    email: process.env.CONTACT_EMAIL || 'samarhamdi844@gmail.com',
    phone: process.env.CONTACT_PHONE || '25392134'
  }
};

