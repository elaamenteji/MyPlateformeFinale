const router = require('express').Router();
const { verifyToken, checkRole } = require('../middlewares/auth');
const ctrl = require('../controllers/userController');

// ── Profil personnel ──
router.get('/me',         verifyToken, ctrl.getMe);
router.put('/profil',     verifyToken, ctrl.updateProfil);
router.put('/email',      verifyToken, ctrl.updateEmail);

// ── Stats dashboard (admin) ──
router.get('/stats',      verifyToken, checkRole('admin'), ctrl.getStats);

// ── Liste tous les utilisateurs (admin) ──
router.get('/',           verifyToken, checkRole('admin'), ctrl.getAll);

// ── Logs connexion (admin) ──
router.get('/logs',       verifyToken, checkRole('admin'), ctrl.getLogs);

// ── Créer un utilisateur (admin) ──
router.post('/',          verifyToken, checkRole('admin'), ctrl.create);

// ── Activer / Bloquer (admin) ──
router.patch('/:id/statut', verifyToken, checkRole('admin'), ctrl.updateStatut);

// ── Modifier email d'un user (admin) ──
router.patch('/:id/email',  verifyToken, checkRole('admin'), ctrl.updateEmailByAdmin);

// ── Check rôle par email (public) ──
const pool = require('../config/db');
router.get('/check-role', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ role: null });
  try {
    const { rows } = await pool.query(
      `SELECT r.nom AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = $1`,
      [email.toLowerCase().trim()]
    );
    if (!rows.length) return res.json({ role: 'user' });
    res.json({ role: rows[0].role });
  } catch {
    res.json({ role: 'user' });
  }
});

module.exports = router;