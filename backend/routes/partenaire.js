// backend/routes/partenaire.js
const express = require('express');
const router  = express.Router();

const {
  getMesProjets,
  getProjetTasks,
  getKpis,
  getKpiPeriodes,
  getStats,
  getNotifications,
} = require('../controllers/partenaireController');

const { verifyToken, checkRole } = require('../middlewares/auth');

const auth = [verifyToken, checkRole('partenaire')];

// ── Stats dashboard
router.get('/stats',             ...auth, getStats);

// ── Projets
router.get('/mes-projets',       ...auth, getMesProjets);
router.get('/projets/:id/tasks', ...auth, getProjetTasks);

// ── KPIs — /periodes AVANT /kpis sinon Express yqraha ghalet
router.get('/kpis/periodes',     ...auth, getKpiPeriodes);
router.get('/kpis',              ...auth, getKpis);

// ── Notifications
router.get('/notifications',     ...auth, getNotifications);

module.exports = router;