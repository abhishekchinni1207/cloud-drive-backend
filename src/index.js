// 🔴 MUST BE FIRST — NO EXCEPTIONS
import './config/env.js';

import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth.routes.js';
import protectedRoutes from './routes/protected.routes.js';
import filesRoutes from './routes/files.routes.js';
import foldersRoutes from './routes/folders.routes.js';
import sharesRoutes from './routes/shares.routes.js';
import publicRoutes from './routes/public.routes.js';
import starsRoutes from './routes/stars.routes.js';
import searchRoutes from './routes/search.routes.js';
import recentRoutes from './routes/recent.routes.js';
import trashRoutes from './routes/trash.routes.js';




const app = express();

app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'http://localhost:5173',
      'https://cloud-drive-frontend-kappa.vercel.app',
    ];

    // allow server-to-server / curl / Postman
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('CORS not allowed'));
  },
  allowedHeaders: ['Content-Type', 'Authorization'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));



app.use(express.json());



// Routes
app.use('/api/auth', authRoutes);
app.use('/api/protected', protectedRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/folders', foldersRoutes);
app.use('/api/shares', sharesRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/stars', starsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/recent', recentRoutes);
app.use('/api/trash', trashRoutes);



app.get('/', (req, res) => {
  res.json({ message: 'Cloud Drive Backend Running 🚀' });
});


app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
