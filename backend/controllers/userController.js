const bcrypt = require('bcryptjs');
const pool   = require('../config/db');
const { sendMail } = require('../config/mailer');

// ── LISTE TOUS LES UTILISATEURS (Admin only) ──
const getAll = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, nom, prenom, email, telephone,
              statut, avatar_url, role, role_label,
              created_at, updated_at
       FROM v_users
       WHERE role != 'admin'
       ORDER BY created_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── PROFIL PERSONNEL ──
const getMe = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, nom, prenom, email, telephone,
              statut, avatar_url, role, role_label, created_at
       FROM v_users WHERE id=$1`,
      [req.user.id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── CRÉER UN UTILISATEUR ──
const create = async (req, res) => {
  const { nom, prenom, email, mot_de_passe, telephone, role_id } = req.body;
  if (!nom || !prenom || !email || !mot_de_passe || !role_id)
    return res.status(400).json({ success: false, message: 'Champs obligatoires manquants.' });
  try {
    const exists = await pool.query('SELECT id FROM users WHERE email=$1', [email.toLowerCase()]);
    if (exists.rows.length)
      return res.status(409).json({ success: false, message: 'Email déjà utilisé.' });
    const hash = await bcrypt.hash(mot_de_passe, 12);
    const { rows } = await pool.query(
      `INSERT INTO users (nom, prenom, email, mot_de_passe, telephone, role_id, statut)
       VALUES ($1,$2,$3,$4,$5,$6,'inactif') RETURNING id`,
      [nom, prenom, email.toLowerCase(), hash, telephone || null, role_id]
    );
    res.status(201).json({ success: true, message: 'Utilisateur créé.', id: rows[0].id });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── ACTIVER / BLOQUER ──
const updateStatut = async (req, res) => {
  const { statut } = req.body;
  if (!['actif', 'inactif', 'bloque'].includes(statut))
    return res.status(400).json({ success: false, message: 'Statut invalide.' });
  try {
    const { rowCount } = await pool.query(
      'UPDATE users SET statut=$1 WHERE id=$2',
      [statut, req.params.id]
    );
    if (!rowCount)
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    res.json({ success: true, message: `Statut mis à jour : ${statut}` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── MODIFIER PROFIL (Self-service) ──
const updateProfil = async (req, res) => {
  const { nom, prenom, telephone } = req.body;
  try {
    await pool.query(
      'UPDATE users SET nom=$1, prenom=$2, telephone=$3 WHERE id=$4',
      [nom, prenom, telephone, req.user.id]
    );
    res.json({ success: true, message: 'Profil mis à jour.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── MODIFIER EMAIL (Self-service) ──
const updateEmail = async (req, res) => {
  const { email, mot_de_passe } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email requis.' });
  if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email))
    return res.status(400).json({ success: false, message: 'Email invalide.' });
  try {
    const { rows } = await pool.query('SELECT mot_de_passe FROM users WHERE id=$1', [req.user.id]);
    const ok = await bcrypt.compare(mot_de_passe, rows[0].mot_de_passe);
    if (!ok) return res.status(400).json({ success: false, message: 'Mot de passe incorrect.' });
    const exists = await pool.query('SELECT id FROM users WHERE email=$1 AND id!=$2', [email.toLowerCase(), req.user.id]);
    if (exists.rows.length) return res.status(409).json({ success: false, message: 'Email déjà utilisé.' });
    await pool.query('UPDATE users SET email=$1, recovery_key=NULL WHERE id=$2', [email.toLowerCase(), req.user.id]);
    res.json({ success: true, message: 'Email mis à jour.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── MODIFIER EMAIL D'UN USER (Par admin) AVEC MOT DE PASSE DANS L'EMAIL ──
const updateEmailByAdmin = async (req, res) => {
  const { email, newPassword } = req.body;
  
  console.log('📧 updateEmailByAdmin - email reçu:', email);
  console.log('🔑 newPassword reçu:', newPassword);
  
  if (!email || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email))
    return res.status(400).json({ success: false, message: 'Email invalide.' });
  
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Mot de passe invalide (min 6 caractères).' });
  }
  
  try {
    const exists = await pool.query(
      'SELECT id FROM users WHERE email=$1 AND id!=$2',
      [email.toLowerCase(), req.params.id]
    );
    if (exists.rows.length)
      return res.status(409).json({ success: false, message: 'Email déjà utilisé.' });

    const hashed = await bcrypt.hash(newPassword, 12);

    const { rows, rowCount } = await pool.query(
      'UPDATE users SET email=$1, mot_de_passe=$2, must_change_password=true WHERE id=$3 RETURNING nom, prenom',
      [email.toLowerCase(), hashed, req.params.id]
    );
    if (!rowCount)
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });

    const prenomUser = rows[0]?.prenom || 'Cher client';
    const nomUser = rows[0]?.nom || '';

    // ✅ EMAIL AVEC MOT DE PASSE
    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Vos identifiants mis à jour</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f6f8ff; margin: 0; padding: 0; }
          .container { max-width: 550px; margin: 0 auto; padding: 24px; }
          .card { background: #ffffff; border-radius: 24px; padding: 32px; box-shadow: 0 8px 32px rgba(13,16,51,0.08); border: 1px solid #e8ecf8; }
          .logo { text-align: center; margin-bottom: 24px; }
          .logo img { height: 55px; }
          h2 { color: #0d1033; font-size: 22px; font-weight: 700; margin-bottom: 12px; text-align: center; }
          .info-box { background: #f8faff; border-radius: 16px; padding: 20px; margin: 24px 0; border: 1px solid #e8ecf8; }
          .info-row { display: flex; align-items: center; gap: 12px; background: #ffffff; padding: 12px 16px; border-radius: 12px; border: 1px solid #e8ecf8; margin-bottom: 12px; }
          .info-row:last-child { margin-bottom: 0; }
          .label { font-size: 13px; color: #4b5280; width: 80px; }
          .value { font-size: 14px; font-weight: 600; color: #0d1033; }
          .password-value { font-size: 16px; font-weight: 700; color: #6366f1; font-family: monospace; letter-spacing: 1px; background: #f0f3ff; padding: 6px 14px; border-radius: 10px; display: inline-block; }
          .security-box { background: #fef2f2; border-radius: 12px; padding: 14px; margin: 24px 0; border-left: 4px solid #ef4444; }
          .security-box p { margin: 0; font-size: 12px; color: #dc2626; line-height: 1.5; }
          .btn { display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 12px; font-size: 14px; font-weight: 600; box-shadow: 0 4px 12px rgba(99,102,241,0.4); text-align: center; }
          .footer { text-align: center; margin-top: 24px; padding-top: 24px; border-top: 1px solid #e8ecf8; font-size: 11px; color: #9399b8; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="card">
            <div class="logo">
              <img src="http://localhost:3000/logo_mitech.png" alt="Mitech" />
            </div>
            
            <h2>🔐 Vos identifiants ont été mis à jour</h2>
            
            <p style="color: #4b5280; font-size: 14px; line-height: 1.6; text-align: center;">
              Bonjour <strong>${prenomUser} ${nomUser}</strong>,<br />
              Un administrateur a récemment modifié vos identifiants de connexion.
            </p>
            
            <div class="info-box">
              <div class="info-row">
                <span class="label">📧 Email :</span>
                <span class="value">${email}</span>
              </div>
              <div class="info-row">
                <span class="label">🔑 Mot de passe :</span>
                <span class="password-value">${newPassword}</span>
              </div>
            </div>
            
            <div class="security-box">
              <p>⚠️ <strong>Recommandation :</strong> Nous vous conseillons de modifier ce mot de passe lors de votre première connexion.</p>
            </div>
            
            <div style="text-align: center;">
              <a href="http://localhost:3000/login" class="btn">
                🔗 Se connecter à la plateforme
              </a>
            </div>
            
            <div class="footer">
              <p>Cet email a été envoyé automatiquement par l'administrateur de Mitech Tunisie.<br />
              Merci de ne pas y répondre.</p>
              <p>© 2026 Mitech Tunisie - Plateforme de gestion intégrée</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Envoi de l'email
    await sendMail({
      to: email,
      subject: '🔐 Vos identifiants ont été mis à jour — Mitech TN',
      html: emailHtml,
    });

    console.log('✅ Email envoyé avec succès à', email);
    console.log('   - Mot de passe inclus:', newPassword);

    res.json({ success: true, message: 'Email et mot de passe mis à jour. Un email a été envoyé.' });
  } catch (err) {
    console.error('❌ Erreur updateEmailByAdmin:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── LOGS DE CONNEXION ──
const getLogs = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT l.*, u.nom || ' ' || u.prenom AS user_nom, u.email
       FROM logs_connexion l
       JOIN users u ON u.id = l.user_id
       ORDER BY l.created_at DESC
       LIMIT 100`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── STATS DASHBOARD ──
const getStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE u.statut = 'actif')    AS actifs,
        COUNT(*) FILTER (WHERE u.statut = 'inactif')  AS inactifs,
        COUNT(*) FILTER (WHERE u.statut = 'bloque')   AS bloques,
        COUNT(*) FILTER (WHERE r.nom = 'client')      AS clients,
        COUNT(*) FILTER (WHERE r.nom = 'fournisseur') AS fournisseurs,
        COUNT(*) FILTER (WHERE r.nom = 'partenaire')  AS partenaires,
        COUNT(*) FILTER (WHERE r.nom = 'admin')       AS admins,
        COUNT(*) AS total
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `);
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAll, getMe, create, updateStatut, updateProfil,
  updateEmail, updateEmailByAdmin, getLogs, getStats,
};