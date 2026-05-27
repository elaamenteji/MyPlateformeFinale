// backend/controllers/kpisController.js
const pool = require('../config/db');

// ✅ TABLE: kpis_departement (mich kpis)

// GET /api/kpis
const getAll = async (req, res) => {
  try {
    const { departement, periode } = req.query;
    let query = `SELECT * FROM kpis_departement WHERE 1=1`;
    const params = [];
    if (departement) { query += ` AND departement = $${params.length+1}`; params.push(departement); }
    if (periode)     { query += ` AND periode = $${params.length+1}`;     params.push(periode); }
    query += ` ORDER BY departement, indicateur`;
    const { rows } = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('kpis getAll:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// GET /api/kpis/periodes
const getPeriodes = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT DISTINCT periode FROM kpis_departement ORDER BY periode DESC`
    );
    res.json({ success: true, data: rows.map(r => r.periode) });
  } catch (err) {
    console.error('kpis getPeriodes:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// POST /api/kpis
const create = async (req, res) => {
  try {
    const { departement, indicateur, valeur, unite, periode } = req.body;
    if (!departement || !indicateur || valeur === undefined || !periode)
      return res.status(400).json({ success: false, message: 'Champs requis manquants.' });
    const { rows } = await pool.query(
      `INSERT INTO kpis_departement (departement, indicateur, valeur, unite, periode)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [departement, indicateur, Number.parseFloat(valeur), unite || '', periode]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('kpis create:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// PUT /api/kpis/:id
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { departement, indicateur, valeur, unite, periode } = req.body;
    const { rows } = await pool.query(
      `UPDATE kpis_departement SET departement=$1, indicateur=$2, valeur=$3, unite=$4, periode=$5, updated_at=NOW()
       WHERE id=$6 RETURNING *`,
      [departement, indicateur, Number.parseFloat(valeur), unite || '', periode, id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'KPI introuvable.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('kpis update:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// DELETE /api/kpis/:id
const remove = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `DELETE FROM kpis_departement WHERE id=$1 RETURNING id`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'KPI introuvable.' });
    res.json({ success: true, message: 'KPI supprimé.' });
  } catch (err) {
    console.error('kpis delete:', err.message);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

module.exports = { getAll, getPeriodes, create, update, remove };