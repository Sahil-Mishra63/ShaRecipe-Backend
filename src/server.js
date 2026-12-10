import express from 'express';
import 'dotenv/config';
import cors from 'cors';
import helmet from 'helmet';
import connectDB from './config/database.js';
import authRoutes from './routes/auth.routes.js'
import recipeRoutes from './routes/recipe.routes.js';
import ratingRoutes from './routes/rating.routes.js';
import commentRoutes from './routes/comment.routes.js';
import multer from 'multer';
import adminRoutes from './routes/admin.routes.js';
import profileRoutes from './routes/profile.routes.js';

// dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

//middleware
app.use(helmet());

app.use(cors({
    origin: 'http://localhost:4200', //frontend url
}));

app.use(express.json());

//test route
app.get('/', (req, res) => {
    res.send('Sharecipe backend is running');
});

//Health check

app.get('/api/health', (req,res) => {
    res.json({
        success: true,
        message: 'Backend is Healthy',
        timestamp: new Date()
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/profile', profileRoutes);

//start server
const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server is running on port http://localhost:${PORT}`);
    });
};

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must be less than 10MB.'
        : err.message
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

startServer();


