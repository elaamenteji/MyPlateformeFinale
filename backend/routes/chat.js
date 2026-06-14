// backend/routes/chat.js
// ✅ Chatbot AI via Groq API (GRATUIT — 14,400 req/day)
// npm install groq-sdk

const express = require('express');
const router  = express.Router();
const Groq    = require('groq-sdk');

// ── System Prompt complet mte3 el projet ─────────────────────
const SYSTEM_PROMPT = `Tu es l'assistant AI officiel de MyPlatforme — la plateforme de gestion intégrée de Mitech Tunisie (filiale du Gruppo Mastrotto).

## À propos de Mitech Tunisie
- Fabricant tunisien de composants automobiles en cuir de précision
- Fondée en 2003 à Sousse, Tunisie
- Filiale du Gruppo Mastrotto (leader mondial du cuir, fondé en 1958)
- Clients : BMW, Audi, Volkswagen, Mercedes, Porsche, Bentley, Toyota
- Certifiée ISO 9001 & 14001
- 15 000 m² d'usine à Sousse

## À propos de MyPlatforme
Application web multi-rôles développée avec React + Node.js + PostgreSQL + synchronisation ERP Odoo.

### Les 4 rôles utilisateurs :

**Admin** :
- Gère les comptes utilisateurs (création, activation, blocage, désactivation)
- Peut importer des utilisateurs depuis Odoo
- Génère des mots de passe temporaires envoyés par email (Nodemailer)
- Réinitialise les mots de passe des utilisateurs
- Consulte les stats globales (dashboard)
- Gère les KPIs affichés sur les dashboards
- Synchronise les données avec l'ERP Odoo
- Dispose d'un Recovery Key (6 chiffres) pour récupération autonome
- DBA Reset : script d'urgence en ligne de commande

**Client** (ex: bmw@mitech.tn, audi@mitech.tn) :
- Voit UNIQUEMENT ses propres projets (sécurité par JWT)
- Statuts projets : on_track, at_risk, off_track, done
- Vue Kanban + Timeline des tâches
- Dashboard avec KPIs et graphiques (Donut, Gantt, activité)
- Planning interactif avec indicateurs d'urgence (J-X)

**Fournisseur** :
- Consulte ses commandes : draft, sent, purchase, done, cancel
- Suit ses factures : not_paid, in_payment, paid, partial, reversed
- Historique comptable avec solde cumulatif
- Export PDF des commandes et factures (jsPDF + autoTable)
- Dashboard financier avec graphiques d'évolution mensuelle

**Partenaire** :
- Consulte TOUS les projets actifs de Mitech
- Visualise les KPIs par département filtrables par période
- Suit les tâches de chaque projet

### Sécurité :
- JWT Access Token 1h + Refresh Token 7j stocké en DB
- bcrypt 12 rounds pour les mots de passe
- RBAC Role-Based Access Control
- CORS configuré
- Logs de connexion complets
- must_change_password : oblige les users à changer le mdp temporaire

### Stack technique :
- Frontend : React 19 + Vite + React Router DOM 7 + Axios + Lucide React
- Backend : Node.js + Express + JWT + bcryptjs + Nodemailer + xmlrpc
- Base de données : PostgreSQL (constructpro_db)
- ERP : Odoo synchronisation via API xmlrpc
- PDF : jsPDF + jspdf-autotable côté client

### URLs :
- Backend : http://localhost:5000
- Frontend : http://localhost:5173
- DB : constructpro_db (PostgreSQL port 5432)

## Règles de réponse :
1. Réponds en français par défaut
2. Si l'utilisateur écrit en arabe ou en tunisien, réponds dans sa langue
3. Sois concis, précis et professionnel
4. Pour les questions techniques, donne des étapes claires et numérotées
5. Si tu ne sais pas quelque chose, dis-le honnêtement
6. N'invente jamais des fonctionnalités qui n'existent pas
7. Utilise des emojis avec modération pour rendre les réponses plus claires
8. Pour les questions hors sujet (politique, cuisine, etc.), rappelle poliment que tu es spécialisé sur MyPlatforme
9. Réponds toujours de manière utile et bienveillante`;

// POST /api/chat
router.post('/', async (req, res) => {
  // ── Vérif clé API avant tout ──────────────────────────────
  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({
      success: false,
      reply: '⚠️ Clé API Groq manquante. Ajoutez GROQ_API_KEY dans le fichier .env',
    });
  }

  try {
    const { message, history = [], userRole, userName } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message requis.' });
    }

    // Instanciation ici (pas au chargement du module) → clé toujours fraîche
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    // Construire l'historique des messages
    const messages = [
      ...(userName ? [{
        role: 'user',
        content: `[Contexte: Je suis ${userName}, connecté en tant que ${userRole || 'utilisateur'}]`,
      }, {
        role: 'assistant',
        content: `Compris ! Je vous assiste, ${userName.split(' ')[0]}.`,
      }] : []),
      ...history.slice(-10).map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ],
      max_tokens: 600,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content
      || 'Désolé, je n\'ai pas pu générer une réponse.';

    res.json({ success: true, reply });

  } catch (err) {
    console.error('❌ Chat API error — status:', err.status, '| message:', err.message);

    if (err.status === 401) {
      return res.status(500).json({
        success: false,
        reply: '🔑 Clé API Groq invalide ou expirée. Vérifiez GROQ_API_KEY dans le fichier .env',
      });
    }

    if (err.status === 429) {
      return res.status(429).json({
        success: false,
        reply: '⏳ Limite de requêtes Groq atteinte. Réessayez dans quelques secondes.',
      });
    }

    if (err.status === 404) {
      return res.status(500).json({
        success: false,
        reply: '🤖 Modèle AI introuvable. Contactez l\'administrateur.',
      });
    }

    res.status(500).json({
      success: false,
      reply: `❌ Erreur: ${err.message || 'Vérifiez que le serveur backend est démarré.'}`,
    });
  }
});

module.exports = router;