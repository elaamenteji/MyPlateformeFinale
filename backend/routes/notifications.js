// backend/routes/notifications.js
const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middlewares/auth');
const {
  createResetRequest,
  getNotifications,
  traiterNotification,
  marquerLue,  // ✅ ADDED
} = require('../controllers/notificationController');

// PUBLIC — el client yb3ath email (pas de token)
router.post('/reset-request', createResetRequest);

// ✅ NEW - USER get own notifications
router.get('/mine', verifyToken, getNotifications);

// ADMIN uniquement
router.get('/', verifyToken, checkRole('admin'), getNotifications);
router.post('/:id/traiter', verifyToken, checkRole('admin'), traiterNotification);

// ✅ NEW - USER mark as read
router.patch('/:id/lire', verifyToken, marquerLue);

module.exports = router;