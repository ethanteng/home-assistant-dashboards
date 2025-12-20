// Express server entry point

import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';

// Configure dotenv to load .env from project root (one level up from backend/)
// process.cwd() is the backend/ directory when running npm run dev
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });
import healthRoutes from './routes/health';
import discoverRoutes from './routes/discover';
import serviceRoutes from './routes/service';
import pinsRoutes from './routes/pins';
import cameraRoutes from './routes/camera';
import { basicAuth } from './middleware/auth';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Middleware
app.use(cors());
app.use(express.json());
app.use(basicAuth);

// Debug: Log all API requests
app.use('/api', (req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// API routes
app.use('/api/health', healthRoutes);
app.use('/api/discover', discoverRoutes);
app.use('/api/service', serviceRoutes);
app.use('/api/pins', pinsRoutes);
app.use('/api/camera', cameraRoutes); // Existing routes for backward compatibility
app.use('/api/cameras', cameraRoutes); // New routes: /api/cameras/:id/snapshot and /api/cameras/:id/stream

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `Cannot ${req.method} ${req.path}` });
});

// Serve static frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendPath = path.join(__dirname, '../frontend/dist');
  app.use(express.static(frontendPath));
  
  // Serve index.html for all non-API routes (SPA routing)
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`HA_BASE_URL: ${process.env.HA_BASE_URL || 'not set'}`);
  console.log(`HA_TOKEN: ${process.env.HA_TOKEN ? 'set' : 'not set'}`);
});

