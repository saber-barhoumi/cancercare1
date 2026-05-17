import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import adminRoutes from './routes/admin.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import authRoutes from './routes/auth.routes.js';
import chatbotRoutes from './routes/chatbot.routes.js';
import documentRoutes from './routes/document.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import messageRoutes from './routes/message.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import patientRoutes from './routes/patient.routes.js';
import profileRoutes from './routes/profile.routes.js';
import resourceRoutes from './routes/resource.routes.js';
import treatmentRoutes from './routes/treatment.routes.js';
import userRoutes from './routes/user.routes.js';

export const app = express();

app.use(helmet());
app.use(compression());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [env.clientUrl, 'http://localhost:4200', 'http://127.0.0.1:4200', 'http://169.254.6.56:4200'];
    
    // In development, we also allow internal network IPs
    if (env.nodeEnv === 'development' || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(env.cookieSecret));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(
  rateLimit({
    windowMs: env.rateLimit.windowMinutes * 60 * 1000,
    max: env.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false
  })
);

const openApiSpec = {
  openapi: '3.0.0',
  info: { title: 'CancerCare API', version: '1.0.0' },
  servers: [{ url: `http://localhost:${env.port}/api` }],
  paths: {
    '/health': { get: { summary: 'Health check' } },
    '/auth/register': { post: { summary: 'Inscription patient ou médecin' } },
    '/auth/login': { post: { summary: 'Connexion et émission JWT' } }
  }
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'CancerCare API', timestamp: new Date().toISOString() });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use('/uploads', express.static(env.uploadDir));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/treatments', treatmentRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);
