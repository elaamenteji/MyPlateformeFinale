// backend/controllers/notificationController.js
const pool   = require('../config/db');
const bcrypt = require('bcryptjs');
const { sendMail, sendPasswordResetConfirmEmail } = require('../config/mailer');

// ─────────────────────────────────────────────────────────────
// Helper — mail alert lil kol admin actif
// ─────────────────────────────────────────────────────────────
const notifyAdminByMail = async (userNom, userPrenom, userEmail) => {
  try {
    const admins = await pool.query(
      `SELECT u.email, u.prenom FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.nom = 'admin' AND u.statut = 'actif'`
    );
    for (const admin of admins.rows) {
      await sendMail({
        to: admin.email,
        subject: `Demande de réinitialisation — ${userPrenom} ${userNom}`,
        html: `
          <div style="font-family:sans-serif;max-width:500px;margin:auto;padding:32px;border:1px solid #e2e8f0;border-radius:12px">
            <h2 style="color:#6366f1;margin:0 0 16px">MyPlatforme — Notification Admin</h2>
            <p>Bonjour <strong>${admin.prenom || 'Admin'}</strong>,</p>
            <p>Un utilisateur a demandé une réinitialisation de mot de passe :</p>
            <div style="background:#f8fafc;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #6366f1">
              <p style="margin:4px 0"><strong>Nom :</strong> ${userPrenom} ${userNom}</p>
              <p style="margin:4px 0"><strong>Email :</strong> ${userEmail}</p>
            </div>
            <p>Connectez-vous au dashboard pour traiter cette demande.</p>
            <a href="${process.env.CLIENT_URL}/admin"
               style="display:inline-block;margin:16px 0;padding:12px 28px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
              Accéder au Dashboard
            </a>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0"/>
            <p style="color:#94a3b8;font-size:11px">Mitech Tunisie — Gruppo Mastrotto</p>
          </div>
        `,
      });
    }
  } catch (err) {
    console.error('notifyAdminByMail error:', err.message);
  }
};

// ─────────────────────────────────────────────
// POST /api/notifications/reset-request
// PUBLIC — el user yibaat demande reset
// ─────────────────────────────────────────────
exports.createResetRequest = async (req, res) => {
  const { email } = req.body;
  console.log('📨 reset-request reçu pour:', email);

  if (!email)
    return res.status(400).json({ success: false, message: 'Email requis.' });

  try {
    const userResult = await pool.query(
      `SELECT u.id, u.nom, u.prenom, u.email
       FROM users u
       WHERE u.email = $1 AND u.statut = 'actif'`,
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.json({
        success: true,
        message: "Votre demande a été envoyée à l'administrateur.",
      });
    }

    const user = userResult.rows[0];

    // Vérifier pas de demande déjà en attente
    const existing = await pool.query(
      `SELECT id FROM notifications
       WHERE user_id = (
         SELECT u.id FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE r.nom = 'admin' AND u.statut = 'actif'
         LIMIT 1
       )
       AND type = 'reset_password_request'
       AND statut = 'non_lue'
       AND metadata->>'demandeur_id' = $1`,
      [user.id]
    );

    if (existing.rows.length > 0) {
      return res.json({
        success: true,
        message: "Votre demande a déjà été envoyée. L'admin va vous contacter.",
      });
    }

    // ✅ Notif lil KOL admin actif
    const adminResults = await pool.query(
      `SELECT u.id FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.nom = 'admin' AND u.statut = 'actif'`
    );

    console.log('✅ Admins found:', adminResults.rows.length);

    for (const admin of adminResults.rows) {
      await pool.query(
        `INSERT INTO notifications (type, titre, message, user_id, metadata)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          'reset_password_request',
          `Demande de récupération : ${user.prenom} ${user.nom}`,
          `L'utilisateur ${user.prenom} ${user.nom} (${user.email}) a demandé une réinitialisation de mot de passe.`,
          admin.id,
          JSON.stringify({
            user_id:          user.id,
            user_email:       user.email,
            user_nom:         user.nom,
            user_prenom:      user.prenom,
            demandeur_id:     user.id,
            demandeur_email:  user.email,
            demandeur_nom:    user.nom,
            demandeur_prenom: user.prenom,
          }),
        ]
      );
      console.log('✅ Notif inserted for admin:', admin.id);
    }

    // Log
    await pool.query(
      `INSERT INTO logs_connexion (user_id, action, detail, ip_address)
       VALUES ($1, 'failed_attempt', 'Demande reset password', $2)`,
      [user.id, req.ip]
    );

    // Mail lil kol admin
    await notifyAdminByMail(user.nom, user.prenom, user.email);
    console.log('✅ Mail sent to admins');

    return res.json({
      success: true,
      message: "Votre demande a été envoyée à l'administrateur.",
    });

  } catch (err) {
    console.error('createResetRequest error:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ─────────────────────────────────────────────
// GET /api/notifications  (admin)
// ─────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  console.log('🔍 getNotifications called, user:', req.user?.id);
  try {
    const result = await pool.query(
      `SELECT
         n.*,
         n.metadata->>'demandeur_prenom' AS demandeur_prenom,
         n.metadata->>'demandeur_nom'    AS demandeur_nom,
         n.metadata->>'demandeur_email'  AS demandeur_email,
         n.metadata->>'demandeur_id'     AS demandeur_id
       FROM notifications n
       WHERE n.user_id = $1
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    console.log('🔍 notifications found:', result.rows.length);

    const unreadCount = result.rows.filter(n => n.statut === 'non_lue').length;

    res.json({ success: true, data: result.rows, unreadCount });

  } catch (err) {
    console.error('getNotifications error:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ─────────────────────────────────────────────
// GET /api/notifications/mine  (user)
// ─────────────────────────────────────────────
exports.getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { rows } = await pool.query(
      `SELECT * FROM notifications
       WHERE user_id = $1
         AND type NOT IN ('reset_password_request', 'reset_password')
       ORDER BY created_at DESC
       LIMIT 50`,
      [userId]
    );
    const unreadCount = rows.filter(n => n.statut === 'non_lue').length;
    res.json({ success: true, data: rows, unreadCount });
  } catch (err) {
    console.error('getMyNotifications error:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ─────────────────────────────────────────────
// POST /api/notifications/:id/traiter
// ADMIN — reset password + marque notif traitée
// ─────────────────────────────────────────────
exports.traiterNotification = async (req, res) => {
  const { id }          = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6)
    return res.status(400).json({ success: false, message: 'Mot de passe trop court (minimum 6 caractères).' });

  try {
    const notifResult = await pool.query(
      `SELECT n.*,
              n.metadata->>'demandeur_id'     AS target_user_id,
              n.metadata->>'demandeur_email'  AS target_email,
              n.metadata->>'demandeur_prenom' AS target_prenom,
              n.metadata->>'demandeur_nom'    AS target_nom
       FROM notifications n
       WHERE n.id = $1`,
      [id]
    );

    if (notifResult.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Notification introuvable.' });

    const notif = notifResult.rows[0];

    if (notif.statut === 'traitee')
      return res.status(400).json({ success: false, message: 'Déjà traitée.' });

    const targetUserId = notif.target_user_id;
    const targetEmail  = notif.target_email;
    const targetPrenom = notif.target_prenom;

    console.log('🔍 targetEmail:', targetEmail, '| targetPrenom:', targetPrenom);

    // Hash nouveau password
    const hash = await bcrypt.hash(newPassword, 12);

    // Update user
    await pool.query(
      `UPDATE users SET mot_de_passe = $1, must_change_password = TRUE WHERE id = $2`,
      [hash, targetUserId]
    );

    // Supprimer refresh tokens
    await pool.query(
      `DELETE FROM refresh_tokens WHERE user_id = $1`,
      [targetUserId]
    );

    // Marquer traitée
    await pool.query(
      `UPDATE notifications SET statut = 'traitee' WHERE id = $1`,
      [id]
    );

    // Log
    await pool.query(
      `INSERT INTO logs_connexion (user_id, action, detail, ip_address)
       VALUES ($1, 'password_change', 'Reset par admin via notification', $2)`,
      [targetUserId, req.ip]
    );

    // Mail lil user bel mdps jdid
    try {
      await sendPasswordResetConfirmEmail(targetEmail, targetPrenom, newPassword);
      console.log('✅ Mail sent to user:', targetEmail);
    } catch (mailErr) {
      console.error('Mail user reset error:', mailErr.message);
    }

    res.json({
      success: true,
      message: `Mot de passe réinitialisé. Email envoyé à ${targetEmail}.`,
    });

  } catch (err) {
    console.error('traiterNotification error:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ─────────────────────────────────────────────
// PATCH /api/notifications/:id/lire
// ─────────────────────────────────────────────
exports.marquerLue = async (req, res) => {
  try {
    await pool.query(
      `UPDATE notifications SET statut = 'lue' WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('marquerLue error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};