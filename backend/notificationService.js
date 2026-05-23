// backend/notificationService.js
const pool = require('./config/db');

// ─────────────────────────────────────────────────────────────
// Helper — crée une notification si elle n'existe pas déjà
// ─────────────────────────────────────────────────────────────
async function createNotif({ type, titre, message, user_id, metadata = {} }) {
  try {
    // Evite les doublons (même type + même user + même ref dans metadata)
    const ref = metadata.odoo_id || metadata.ref || null;
    if (ref) {
      const exists = await pool.query(
        `SELECT id FROM notifications
         WHERE type = $1 AND user_id = $2
         AND (metadata->>'odoo_id' = $3 OR metadata->>'ref' = $3)
         AND statut != 'traitee'`,
        [type, user_id, String(ref)]
      );
      if (exists.rows.length > 0) return; // déjà envoyée
    }

    await pool.query(
      `INSERT INTO notifications (type, titre, message, user_id, statut, metadata)
       VALUES ($1, $2, $3, $4, 'non_lue', $5)`,
      [type, titre, message, user_id, JSON.stringify(metadata)]
    );
    console.log(`🔔 Notif → ${type} | user=${user_id}`);
  } catch (e) {
    console.error('createNotif error:', e.message);
  }
}

// ─────────────────────────────────────────────────────────────
// PROJETS — notifie client + partenaire après sync
// ─────────────────────────────────────────────────────────────
async function notifyNewProjects(syncedProjects) {
  for (const projet of syncedProjects) {
    // Notifie le CLIENT (partner_id)
    if (projet.partner_id) {
      await createNotif({
        type: 'nouveau_projet',
        titre: `📁 Nouveau projet : ${projet.name}`,
        message: `Un nouveau projet vous a été associé : "${projet.name}".`,
        user_id: projet.partner_id,
        metadata: { odoo_id: String(projet.odoo_id), projet_name: projet.name }
      });
    }

    // Alerte date livraison dans 7 jours
    if (projet.partner_id && projet.date) {
      const daysLeft = Math.ceil((new Date(projet.date) - new Date()) / (1000 * 60 * 60 * 24));
      if (daysLeft >= 0 && daysLeft <= 7) {
        await createNotif({
          type: 'alerte_livraison',
          titre: `⚠️ Livraison dans ${daysLeft} jour(s) : ${projet.name}`,
          message: `La date de livraison du projet "${projet.name}" est dans ${daysLeft} jour(s).`,
          user_id: projet.partner_id,
          metadata: { odoo_id: `livraison_${projet.odoo_id}`, projet_name: projet.name, days_left: daysLeft }
        });
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────
// TÂCHES — notifie client après sync
// ─────────────────────────────────────────────────────────────
async function notifyNewTasks(syncedTasks) {
  for (const task of syncedTasks) {
    // Récupère le partner_id du projet
    if (!task.project_id) continue;
    try {
      const { rows } = await pool.query(
        `SELECT partner_id, name FROM project_project WHERE id = $1`,
        [task.project_id]
      );
      if (!rows[0]?.partner_id) continue;

      await createNotif({
        type: 'nouvelle_tache',
        titre: `✅ Nouvelle tâche : ${task.name}`,
        message: `Une nouvelle tâche "${task.name}" a été ajoutée au projet "${rows[0].name}".`,
        user_id: rows[0].partner_id,
        metadata: { odoo_id: String(task.odoo_id), task_name: task.name, projet_name: rows[0].name }
      });

      // Alerte deadline dans 3 jours
      if (task.date_deadline) {
        const daysLeft = Math.ceil((new Date(task.date_deadline) - new Date()) / (1000 * 60 * 60 * 24));
        if (daysLeft >= 0 && daysLeft <= 3) {
          await createNotif({
            type: 'alerte_deadline',
            titre: `⏰ Tâche urgente dans ${daysLeft} jour(s) : ${task.name}`,
            message: `La tâche "${task.name}" est due dans ${daysLeft} jour(s).`,
            user_id: rows[0].partner_id,
            metadata: { odoo_id: `deadline_${task.odoo_id}`, task_name: task.name, days_left: daysLeft }
          });
        }
      }
    } catch (e) {
      console.error('notifyNewTasks error:', e.message);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// COMMANDES — notifie fournisseur après sync
// ─────────────────────────────────────────────────────────────
async function notifyNewOrders(syncedOrders) {
  for (const order of syncedOrders) {
    if (!order.partner_id) continue;

    await createNotif({
      type: 'nouvelle_commande',
      titre: `🛒 Nouvelle commande : ${order.name}`,
      message: `Une nouvelle commande "${order.name}" d'un montant de ${Number(order.amount_total).toLocaleString('fr-FR')} TND vous a été assignée.`,
      user_id: order.partner_id,
      metadata: { odoo_id: String(order.odoo_id), order_name: order.name, montant: order.amount_total }
    });
  }
}

// ─────────────────────────────────────────────────────────────
// FACTURES — notifie fournisseur après sync
// ─────────────────────────────────────────────────────────────
async function notifyNewInvoices(syncedInvoices) {
  for (const inv of syncedInvoices) {
    if (!inv.partner_id) continue;

    // Nouvelle facture
    await createNotif({
      type: 'nouvelle_facture',
      titre: `🧾 Nouvelle facture : ${inv.name}`,
      message: `Une nouvelle facture "${inv.name}" d'un montant de ${Number(inv.amount_total).toLocaleString('fr-FR')} TND a été émise.`,
      user_id: inv.partner_id,
      metadata: { odoo_id: String(inv.odoo_id), invoice_name: inv.name, montant: inv.amount_total }
    });

    // Facture en retard
    if (inv.invoice_date_due && inv.payment_state === 'not_paid') {
      const daysLate = Math.ceil((new Date() - new Date(inv.invoice_date_due)) / (1000 * 60 * 60 * 24));
      if (daysLate > 0) {
        await createNotif({
          type: 'facture_en_retard',
          titre: `🔴 Facture en retard de ${daysLate} jour(s) : ${inv.name}`,
          message: `La facture "${inv.name}" de ${Number(inv.amount_residual).toLocaleString('fr-FR')} TND est en retard de ${daysLate} jour(s).`,
          user_id: inv.partner_id,
          metadata: { odoo_id: `retard_${inv.odoo_id}`, invoice_name: inv.name, days_late: daysLate }
        });
      }
    }

    // Facture due dans 3 jours
    if (inv.invoice_date_due && inv.payment_state === 'not_paid') {
      const daysDue = Math.ceil((new Date(inv.invoice_date_due) - new Date()) / (1000 * 60 * 60 * 24));
      if (daysDue >= 0 && daysDue <= 3) {
        await createNotif({
          type: 'alerte_echeance',
          titre: `⚠️ Échéance dans ${daysDue} jour(s) : ${inv.name}`,
          message: `La facture "${inv.name}" arrive à échéance dans ${daysDue} jour(s). Montant dû : ${Number(inv.amount_residual).toLocaleString('fr-FR')} TND.`,
          user_id: inv.partner_id,
          metadata: { odoo_id: `echeance_${inv.odoo_id}`, invoice_name: inv.name, days_due: daysDue }
        });
      }
    }

    // Paiement partiel reçu
    if (inv.payment_state === 'partial') {
      await createNotif({
        type: 'paiement_partiel',
        titre: `💰 Acompte reçu : ${inv.name}`,
        message: `Un paiement partiel a été reçu pour la facture "${inv.name}". Reste dû : ${Number(inv.amount_residual).toLocaleString('fr-FR')} TND.`,
        user_id: inv.partner_id,
        metadata: { odoo_id: `partial_${inv.odoo_id}`, invoice_name: inv.name, reste: inv.amount_residual }
      });
    }

    // Facture payée intégralement
    if (inv.payment_state === 'paid') {
      await createNotif({
        type: 'facture_payee',
        titre: `✅ Facture réglée : ${inv.name}`,
        message: `La facture "${inv.name}" a été intégralement réglée. Merci !`,
        user_id: inv.partner_id,
        metadata: { odoo_id: `paid_${inv.odoo_id}`, invoice_name: inv.name }
      });
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Récupère les nouvelles données après sync pour les notifier
// ─────────────────────────────────────────────────────────────
async function notifyAfterSync() {
  try {
    // Projets récemment synchés (dernière heure)
    const { rows: projets } = await pool.query(
      `SELECT id, name, partner_id, odoo_id, date
       FROM project_project
       WHERE last_sync_at >= NOW() - INTERVAL '1 hour'
       AND partner_id IS NOT NULL`
    );
    await notifyNewProjects(projets);

    // Tâches récemment synchées
    const { rows: taches } = await pool.query(
      `SELECT id, name, project_id, odoo_id, date_deadline
       FROM project_task
       WHERE last_sync_at >= NOW() - INTERVAL '1 hour'`
    );
    await notifyNewTasks(taches);

    // Commandes récemment synchées
    const { rows: commandes } = await pool.query(
      `SELECT id, name, partner_id, odoo_id, amount_total
       FROM purchase_order
       WHERE last_sync_at >= NOW() - INTERVAL '1 hour'
       AND partner_id IS NOT NULL`
    );
    await notifyNewOrders(commandes);

    // Factures récemment synchées
    const { rows: factures } = await pool.query(
      `SELECT id, name, partner_id, odoo_id, amount_total,
              amount_residual, payment_state, invoice_date_due
       FROM account_move
       WHERE last_sync_at >= NOW() - INTERVAL '1 hour'
       AND partner_id IS NOT NULL`
    );
    await notifyNewInvoices(factures);

    console.log('✅ Notifications post-sync générées');
  } catch (e) {
    console.error('notifyAfterSync error:', e.message);
  }
}

module.exports = {
  notifyAfterSync,
  notifyNewProjects,
  notifyNewTasks,
  notifyNewOrders,
  notifyNewInvoices,
  createNotif
};