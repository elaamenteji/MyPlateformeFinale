// backend/routes/notifications.js
const express = require('express');
const router  = express.Router();
const { verifyToken, checkRole } = require('../middlewares/auth');
const {
  createResetRequest,
  getNotifications,
  getMyNotifications,
  traiterNotification,
  marquerLue,
} = require('../controllers/notificationController');

// ✅ PUBLIC — user yibaat reset request (mich connecté)
router.post('/reset-request', createResetRequest);

// ✅ /mine lazem tiji QBEL /:id sinon Express yqraha ka id
router.get('/mine', verifyToken, getMyNotifications);

// ✅ Admin — kol notifications mteaou
router.get('/', verifyToken, checkRole('admin'), getNotifications);

// ✅ Admin — traiter reset password
router.post('/:id/traiter', verifyToken, checkRole('admin'), traiterNotification);

// ✅ User — marquer notification comme lue
router.patch('/:id/lire', verifyToken, marquerLue);

module.exports = router;