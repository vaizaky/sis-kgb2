/**
 * Express Server
 * Main application entry point
 */

import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import routes from './routes';

// Create Express app
const app: Application = express();

// ============================================
// MIDDLEWARE
// ============================================

// Security headers with relaxed CSP for uploads
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false
}));

// CORS
app.use(cors({
  origin: config.cors.origin,
  credentials: true
}));

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files (uploads)
app.use('/uploads', express.static(config.upload.uploadDir));

// ============================================
// ROUTES
// ============================================

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Welcome to SIS KGB2 API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      docs: '/api/docs (coming soon)'
    }
  });
});

// API routes
app.use('/api', routes);

// 404 handler
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ============================================
// ERROR HANDLER
// ============================================

app.use(errorHandler);

// ============================================
// START SERVER
// ============================================

const PORT = config.port;

// Start server and export server instance for tests
export const server = app.listen(PORT, '127.0.0.1', () => {
  console.log('='.repeat(50));
  console.log(`🚀 Server running on port ${PORT} (bound to 127.0.0.1)`);
  console.log(`📝 Environment: ${config.nodeEnv}`);
  console.log(`🔗 API URL: http://127.0.0.1:${PORT}`);
  console.log(`🏥 Health check: http://127.0.0.1:${PORT}/api/health`);
  console.log('='.repeat(50));
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  console.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

export default app;
