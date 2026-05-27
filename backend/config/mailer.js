const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

// ── Header commun ─────────────────────────────────────────────
const emailHeader = () => `
  <div style="text-align:center;padding:28px 0 20px;border-bottom:1px solid #e8ecf8;">
    <span style="font-size:22px;font-weight:800;color:#0d1033;letter-spacing:-0.5px;">
      Mitech <span style="color:#6366f1;">Tunisie</span>
    </span>
    <div style="font-size:10px;color:#9399b8;margin-top:4px;letter-spacing:1.5px;text-transform:uppercase;">
      Gruppo Mastrotto
    </div>
  </div>
`;

// ── Footer commun ─────────────────────────────────────────────
const emailFooter = () => `
  <div style="margin-top:32px;padding-top:20px;border-top:1px solid #e8ecf8;text-align:center;">
    <p style="color:#9399b8;font-size:11px;margin:0;">
      © ${new Date().getFullYear()} Mitech Tunisie — Gruppo Mastrotto
    </p>
    <p style="color:#c8cce8;font-size:10px;margin:4px 0 0;">
      Cet email a été envoyé automatiquement, merci de ne pas y répondre.
    </p>
  </div>
`;

// ── Wrapper global ────────────────────────────────────────────
const emailWrapper = (content) => `
  <!DOCTYPE html>
  <html>
  <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;padding:0;background:#f6f8ff;font-family:'Segoe UI',Arial,sans-serif;">
    <div style="max-width:520px;margin:32px auto;background:#ffffff;border-radius:16px;border:1px solid #e8ecf8;overflow:hidden;box-shadow:0 4px 24px rgba(13,16,51,0.08);">
      <div style="padding:0 32px 32px;">
        ${emailHeader()}
        <div style="padding-top:24px;">
          ${content}
        </div>
        ${emailFooter()}
      </div>
    </div>
  </body>
  </html>
`;

// ── Generic sendMail ──────────────────────────────────────────
const sendMail = async ({ to, subject, html }) => {
  if (!to) {
    console.error('❌ Destinataire email manquant');
    return { success: false, error: 'Destinataire manquant' };
  }
  try {
    const info = await transporter.sendMail({
      from: `Mitech Tunisie <${process.env.MAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`✅ Email envoyé à ${to}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Erreur envoi email:', error.message);
    return { success: false, error: error.message };
  }
};

// ── Welcome email ─────────────────────────────────────────────
const sendWelcomeEmail = async (toEmail, prenom, mdps) => {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0d1033;">
      Bienvenue sur MyPlatforme 👋
    </h2>
    <p style="color:#4b5280;font-size:14px;margin:0 0 20px;line-height:1.6;">
      Bonjour <strong>${prenom}</strong>, votre compte a été créé avec succès.
      Voici vos identifiants de connexion :
    </p>
    <div style="background:#f8faff;border-radius:12px;padding:20px;border:1px solid #e8ecf8;margin-bottom:20px;">
      <div style="margin-bottom:12px;">
        <div style="font-size:11px;color:#9399b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">📧 Email</div>
        <div style="font-size:14px;color:#0d1033;font-weight:600;">${toEmail}</div>
      </div>
      <div>
        <div style="font-size:11px;color:#9399b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">🔑 Mot de passe</div>
        <div style="font-family:monospace;font-size:16px;font-weight:700;color:#6366f1;letter-spacing:1px;background:#f0f3ff;padding:8px 14px;border-radius:8px;display:inline-block;">${mdps}</div>
      </div>
    </div>
    <div style="background:#fffbeb;border-radius:10px;padding:12px 16px;border-left:3px solid #f59e0b;margin-bottom:24px;">
      <p style="margin:0;font-size:12px;color:#92400e;">
        ⚠️ Vous serez invité à changer votre mot de passe lors de votre première connexion.
      </p>
    </div>
    <a href="${process.env.CLIENT_URL}/login"
       style="display:block;text-align:center;padding:14px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">
      Accéder à MyPlatforme →
    </a>
  `);
  await transporter.sendMail({
    from: `Mitech Tunisie <${process.env.MAIL_USER}>`,
    to: toEmail,
    subject: '🎉 Bienvenue sur MyPlatforme — Vos identifiants',
    html,
  });
};

// ── Reset link (admin forgot password) ───────────────────────
const sendResetLinkEmail = async (toEmail, resetLink, prenom) => {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0d1033;">
      Réinitialisation du mot de passe 🔐
    </h2>
    <p style="color:#4b5280;font-size:14px;margin:0 0 24px;line-height:1.6;">
      Bonjour <strong>${prenom}</strong>, vous avez demandé une réinitialisation
      de votre mot de passe. Cliquez sur le bouton ci-dessous pour continuer.
    </p>
    <a href="${resetLink}"
       style="display:block;text-align:center;padding:14px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;margin-bottom:20px;">
      🔗 Réinitialiser mon mot de passe
    </a>
    <div style="background:#fef2f2;border-radius:10px;padding:12px 16px;border-left:3px solid #ef4444;margin-bottom:8px;">
      <p style="margin:0;font-size:12px;color:#991b1b;">
        ⏱️ Ce lien expire dans <strong>15 minutes</strong>.
      </p>
    </div>
    <p style="font-size:12px;color:#9399b8;text-align:center;">
      Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.
    </p>
  `);
  await transporter.sendMail({
    from: `Mitech Tunisie <${process.env.MAIL_USER}>`,
    to: toEmail,
    subject: '🔐 Réinitialisation de votre mot de passe — Mitech',
    html,
  });
};

// ── Email update ──────────────────────────────────────────────
const sendEmailUpdateNotification = async (toEmail, prenom, newPassword) => {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0d1033;">
      Vos identifiants ont été mis à jour 🔒
    </h2>
    <p style="color:#4b5280;font-size:14px;margin:0 0 20px;line-height:1.6;">
      Bonjour <strong>${prenom}</strong>, un administrateur a récemment modifié
      vos identifiants de connexion.
    </p>
    <div style="background:#f8faff;border-radius:12px;padding:20px;border:1px solid #e8ecf8;margin-bottom:20px;">
      <div style="margin-bottom:12px;">
        <div style="font-size:11px;color:#9399b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">📧 Email</div>
        <div style="font-size:14px;color:#0d1033;font-weight:600;">${toEmail}</div>
      </div>
      <div>
        <div style="font-size:11px;color:#9399b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">🔑 Mot de passe</div>
        <div style="font-family:monospace;font-size:16px;font-weight:700;color:#6366f1;letter-spacing:1px;background:#f0f3ff;padding:8px 14px;border-radius:8px;display:inline-block;">${newPassword}</div>
      </div>
    </div>
    <a href="${process.env.CLIENT_URL}/login"
       style="display:block;text-align:center;padding:14px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">
      Se connecter →
    </a>
  `);
  await sendMail({
    to: toEmail,
    subject: '🔒 Vos identifiants ont été mis à jour — MyPlatforme',
    html,
  });
};

// ── Password reset confirm ────────────────────────────────────
const sendPasswordResetConfirmEmail = async (toEmail, prenom, newPassword) => {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0d1033;">
      Mot de passe réinitialisé ✅
    </h2>
    <p style="color:#4b5280;font-size:14px;margin:0 0 20px;line-height:1.6;">
      Bonjour <strong>${prenom}</strong>, votre demande de réinitialisation a été
      traitée par l'administrateur.
    </p>
    <div style="background:#f8faff;border-radius:12px;padding:20px;border:1px solid #e8ecf8;margin-bottom:20px;">
      <div style="margin-bottom:12px;">
        <div style="font-size:11px;color:#9399b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">📧 Email</div>
        <div style="font-size:14px;color:#0d1033;font-weight:600;">${toEmail}</div>
      </div>
      <div>
        <div style="font-size:11px;color:#9399b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">🔑 Nouveau mot de passe</div>
        <div style="font-family:monospace;font-size:16px;font-weight:700;color:#10b981;letter-spacing:1px;background:#ecfdf5;padding:8px 14px;border-radius:8px;display:inline-block;">${newPassword}</div>
      </div>
    </div>
    <div style="background:#fffbeb;border-radius:10px;padding:12px 16px;border-left:3px solid #f59e0b;margin-bottom:24px;">
      <p style="margin:0;font-size:12px;color:#92400e;">
        ⚠️ Vous serez invité à changer ce mot de passe à votre prochaine connexion.
      </p>
    </div>
    <a href="${process.env.CLIENT_URL}/login"
       style="display:block;text-align:center;padding:14px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">
      Se connecter →
    </a>
  `);
  await sendMail({
    to: toEmail,
    subject: '✅ Mot de passe réinitialisé — MyPlatforme',
    html,
  });
};

module.exports = {
  sendMail,
  sendWelcomeEmail,
  sendResetLinkEmail,
  sendEmailUpdateNotification,
  sendPasswordResetConfirmEmail,
};