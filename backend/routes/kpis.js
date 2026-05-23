// backend/routes/kpis.js
const express = require('express');
const router  = express.Router();
const { verifyToken, checkRole } = require('../middlewares/auth');
const ctrl = require('../controllers/kpisController');

// ✅ FIXED: All routes restricted to admin
router.get('/periodes', verifyToken, checkRole('admin'), ctrl.getPeriodes);
router.get('/',         verifyToken, checkRole('admin'), ctrl.getAll);
router.post('/',        verifyToken, checkRole('admin'), ctrl.create);
router.put('/:id',      verifyToken, checkRole('admin'), ctrl.update);
router.delete('/:id',   verifyToken, checkRole('admin'), ctrl.remove);

module.exports = router;