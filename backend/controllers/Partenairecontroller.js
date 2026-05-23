// backend/controllers/partenaireController.js
const pool = require('../config/db');

// ============================================================
// GET /api/partenaire/mes-projets
// Partenaire yshuf KOL projets Mitech
// ============================================================
const getMesProjets = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.date_start,
        p.date                AS date_fin,
        p.description,
        p.last_update_status,
        p.priority,
        p.odoo_id,
        p.last_sync_at,
        COUNT(t.id)           AS total_tasks,
        COUNT(CASE WHEN LOWER(t.stage_id) = 'done' THEN 1 END) AS done_tasks
      FROM project_project p
      LEFT JOIN project_task t ON t.project_id = p.id
      WHERE p.active = true
      GROUP BY p.id
      ORDER BY p.date_start DESC NULLS LAST`
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('getMesProjets (partenaire) error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ============================================================
// GET /api/partenaire/projets/:id/tasks
// ============================================================
const getProjetTasks = async (req, res) => {
  try {
    const { id } = req.params;
    const check = await pool.query(
      `SELECT id FROM project_project WHERE id = $1 AND active = true`,
      [id]
    );
    if (check.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Projet introuvable' });

    const result = await pool.query(
      `SELECT id, name, stage_id, priority, date_deadline, description
       FROM project_task
       WHERE project_id = $1
       ORDER BY date_deadline ASC NULLS LAST`,
      [id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('getProjetTasks (partenaire) error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ============================================================
// GET /api/partenaire/kpis
// ✅ FIX: yqra men kpis_departement
// ============================================================
const getKpis = async (req, res) => {
  try {
    const { departement, periode } = req.query;

    let query = `SELECT * FROM kpis_departement WHERE 1=1`;
    const params = [];

    if (departement) { query += ` AND departement = $${params.length + 1}`; params.push(departement); }
    if (periode)     { query += ` AND periode = $${params.length + 1}`;     params.push(periode); }

    query += ` ORDER BY departement, indicateur`;

    const result = await pool.query(query, params);

    const grouped = {};
    result.rows.forEach(row => {
      if (!grouped[row.departement]) grouped[row.departement] = [];
      grouped[row.departement].push(row);
    });

    res.json({ success: true, data: grouped, raw: result.rows });
  } catch (err) {
    console.error('getKpis error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ============================================================
// GET /api/partenaire/kpis/periodes
// ✅ FIX: yqra men kpis_departement
// ============================================================
const getKpiPeriodes = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT periode FROM kpis_departement ORDER BY periode DESC`
    );
    res.json({ success: true, data: result.rows.map(r => r.periode) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ============================================================
// GET /api/partenaire/stats
// ============================================================
const getStats = async (req, res) => {
  try {
    const projets = await pool.query(
      `SELECT
        COUNT(*)                                                       AS total,
        COUNT(CASE WHEN last_update_status = 'on_track'  THEN 1 END)  AS on_track,
        COUNT(CASE WHEN last_update_status = 'at_risk'   THEN 1 END)  AS at_risk,
        COUNT(CASE WHEN last_update_status = 'off_track' THEN 1 END)  AS off_track,
        COUNT(CASE WHEN last_update_status = 'done'      THEN 1 END)  AS done
       FROM project_project WHERE active = true`
    );

    const tasks = await pool.query(
      `SELECT
        COUNT(*)                                                                        AS total,
        COUNT(CASE WHEN LOWER(stage_id) = 'done' THEN 1 END)                           AS done,
        COUNT(CASE WHEN date_deadline < NOW() AND LOWER(stage_id) != 'done' THEN 1 END) AS en_retard
       FROM project_task`
    );

    res.json({
      success: true,
      data: {
        projets: projets.rows[0],
        tasks:   tasks.rows[0],
      }
    });
  } catch (err) {
    console.error('getStats (partenaire) error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ============================================================
// GET /api/partenaire/notifications
// ============================================================
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { rows } = await pool.query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY created_at DESC 
       LIMIT 50`,
      [userId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getNotifications (partenaire) error:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

module.exports = {
  getMesProjets,
  getProjetTasks,
  getKpis,
  getKpiPeriodes,
  getStats,
  getNotifications,
};