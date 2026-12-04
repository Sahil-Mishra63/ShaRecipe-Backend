import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import connectDB from './config/database.js';
import authRoutes from './routes/auth.routes.js'

dotenv.config();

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

//start server
const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server is running on port http://localhost:${PORT}`);
    });
};

startServer();


