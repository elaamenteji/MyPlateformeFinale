require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const pool    = require('./config/db');

const notificationsRouter = require('./routes/notifications');
const kpisRouter = require('./routes/kpis');

const app = express();

// CORS configuration - restrict to your frontend URL
const allowedOrigins = [
  'http://localhost:3000',      // React dev server
  'http://localhost:5173',      // Vite dev server (if using Vite)
  'http://127.0.0.1:3000',
  // Add your production frontend URL here when deploying:
  // 'https://your-production-domain.com'
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, Postman, curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.warn(`⚠️ CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Accepter les données JSON
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/commandes', require('./routes/commandes'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/notifications', notificationsRouter);
app.use('/api/kpis', kpisRouter);
app.use('/api/projets', require('./routes/projets'));
app.use('/api/fournisseur', require('./routes/fournisseur'));
app.use('/api/partenaire', require('./routes/partenaire'));
app.use('/api/chat', require('./routes/chat'));
// Vérifier que le serveur et la base de données fonctionnent
app.get('/api/myplateforme', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, message: '✅ Serveur OK — PostgreSQL connecté!' });
  } catch {
    res.status(500).json({ success: false, message: '❌ Erreur base de données.' });
  }
});

// Odoo Sync Routes
const odooSyncRoutes = require('./routes/odooSync');
app.use('/api/sync', odooSyncRoutes);

// Démarrer le serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 MyPlatforme Backend — http://localhost:${PORT}`);
});
