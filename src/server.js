
import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';

import connectDB from './config/database.js';

import authRoutes from './routes/auth.routes.js';
import recipeRoutes from './routes/recipe.routes.js';
import ratingRoutes from './routes/rating.routes.js';
import commentRoutes from './routes/comment.routes.js';
import adminRoutes from './routes/admin.routes.js';
import profileRoutes from './routes/profile.routes.js';
import mealPlanRoutes from './routes/mealPlan.routes.js';
import recommendationRoutes from './routes/recommendation.routes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Allow local Angular development and the deployed frontend.
const allowedOrigins = (
  process.env.CLIENT_URL || 'http://localhost:4200'
)
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

// Middleware
app.use(helmet());

app.use(cors({
  origin: (origin, callback) => {
    // Requests without an Origin header include tools such as Postman.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true
}));

app.use(express.json());

// Basic test route
app.get('/', (req, res) => {
  res.send('SHARECIPE backend is running');
});

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Backend is healthy',
    timestamp: new Date()
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/meal-plans', mealPlanRoutes);
app.use('/api/recommendations', recommendationRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must be less than 10MB.'
        : err.message
    });
  }

  if (err.message?.startsWith('CORS blocked')) {
    return res.status(403).json({
      success: false,
      message: 'This origin is not allowed.'
    });
  }

  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Something went wrong.'
    });
  }

  next();
});

// Start server after database connection succeeds.
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`SHARECIPE backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start SHARECIPE backend:', error);
    process.exit(1);
  }
};

startServer();
