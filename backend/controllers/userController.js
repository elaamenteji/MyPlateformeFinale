const bcrypt = require('bcryptjs');
const pool   = require('../config/db');
const { sendEmailUpdateNotification } = require('../config/mailer');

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
    const exists = await pool.query(
      'SELECT id FROM users WHERE email=$1 AND id!=$2',
      [email.toLowerCase(), req.user.id]
    );
    if (exists.rows.length)
      return res.status(409).json({ success: false, message: 'Email déjà utilisé.' });
    await pool.query(
      'UPDATE users SET email=$1, recovery_key=NULL WHERE id=$2',
      [email.toLowerCase(), req.user.id]
    );
    res.json({ success: true, message: 'Email mis à jour.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

// ── MODIFIER EMAIL D'UN USER (Par admin) ──
const updateEmailByAdmin = async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email))
    return res.status(400).json({ success: false, message: 'Email invalide.' });

  if (!newPassword || newPassword.length < 6)
    return res.status(400).json({ success: false, message: 'Mot de passe invalide (min 6 caractères).' });

  try {
    const exists = await pool.query(
      'SELECT id FROM users WHERE email=$1 AND id!=$2',
      [email.toLowerCase(), req.params.id]
    );
    if (exists.rows.length)
      return res.status(409).json({ success: false, message: 'Email déjà utilisé.' });

    const hashed = await bcrypt.hash(newPassword, 12);

    const { rows, rowCount } = await pool.query(
      `UPDATE users
       SET email=$1, mot_de_passe=$2, must_change_password=true
       WHERE id=$3
       RETURNING nom, prenom`,
      [email.toLowerCase(), hashed, req.params.id]
    );

    if (!rowCount)
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });

    const prenom = rows[0]?.prenom || 'Cher utilisateur';

    // ✅ template propre depuis mailer.js
    try {
      await sendEmailUpdateNotification(email, prenom, newPassword);
    } catch (mailErr) {
      console.error('Mail update error:', mailErr.message);
    }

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