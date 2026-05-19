// frontend/src/pages/ForgotPassword.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000';

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mailSent, setMailSent] = useState(false);
  const [mailLoading, setMailLoading] = useState(false);
  const [mailError, setMailError] = useState('');

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/auth/verify-recovery-key`, {
        email,
        recoveryCode: code,
      });
      if (res.data.success) {
        localStorage.setItem('resetToken', res.data.resetToken);
        navigate('/reset-password');
      }
    } catch (err) {
      const msg = err.response?.data?.message || '';
      setError(msg || 'Code incorrect.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMail = async () => {
    if (!email.trim()) {
      setMailError('Entrez votre email d\'abord.');
      return;
    }
    setMailError('');
    setMailLoading(true);
    try {
      await axios.post(`${API}/api/auth/forgot-password-admin`, { email });
      setMailSent(true);
    } catch {
      setMailError('Erreur lors de l\'envoi. Réessayez.');
    } finally {
      setMailLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100%', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>
      
      {/* ━━━━ PARTIE GAUCHE - FORMULAIRE ━━━━ */}
      <div style={{ width: '38%', height: '100vh', display: 'flex', flexDirection: 'column', padding: '48px 56px', background: 'white' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'auto' }}>
          <img 
            src="/logo_mitech.png" 
            alt="Mitech" 
            style={{ height: 44, objectFit: 'contain' }} 
            onError={e => e.target.style.display = 'none'}
          />
          <span 
            onClick={() => navigate('/')} 
            style={{ fontSize: 12, color: '#94a3b8', cursor: 'pointer' }}
          >
            ← Retour à l'accueil
          </span>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          
          <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.15em', marginBottom: 10 }}>
            MITECH TUNISIE
          </p>
          <h1 style={{ fontSize: 42, fontWeight: 300, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.1 }}>
            Mot de passe oublié ?
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 32 }}>
            Utilisez votre code de récupération ou recevez un lien par email.
          </p>

          {/* ── SUCCESS mail envoyé ── */}
          {mailSent ? (
            <>
              <div style={{
                background: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: 16,
                padding: '24px',
                textAlign: 'center',
                marginBottom: 20,
              }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📬</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#15803d', marginBottom: 8 }}>
                  Email envoyé !
                </div>
                <div style={{ fontSize: 13, color: '#166534', lineHeight: 1.6 }}>
                  Un lien de réinitialisation a été envoyé à<br />
                  <strong>{email}</strong>
                </div>
                <div style={{
                  marginTop: 14,
                  padding: '8px 14px',
                  background: '#dcfce7',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#166534',
                }}>
                   Ce lien expire dans <strong>15 minutes</strong>
                </div>
              </div>
              <button 
                onClick={() => navigate('/login')} 
                style={{
                  width: '100%',
                  padding: '14px 0',
                  background: 'transparent',
                  color: '#64748b',
                  border: 'none',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ← Retour au login
              </button>
            </>
          ) : (
            <>
              {/* ── Section 1: Code secours ── */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 16,
                padding: '20px',
                marginBottom: 20,
              }}>
                

                <form onSubmit={handleVerify}>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 6, fontWeight: 500 }}>
                      Adresse e-mail
                    </label>
                    <input
                      type="email"
                      placeholder="votre@email.com"
                      value={email}
                      onChange={e => { setEmail(e.target.value); setMailSent(false); }}
                      required
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        fontSize: 13,
                        outline: 'none',
                        boxSizing: 'border-box',
                        color: '#0f172a',
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 6, fontWeight: 500 }}>
                      Code de récupération (6 chiffres)
                    </label>
                    <input
                      type="text"
                      placeholder="_ _ _ _ _ _"
                      value={code}
                      onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      maxLength={6}
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        fontSize: 24,
                        fontWeight: 700,
                        letterSpacing: '0.5em',
                        textAlign: 'center',
                        outline: 'none',
                        boxSizing: 'border-box',
                        color: '#1e293b',
                        fontFamily: 'monospace',
                      }}
                    />
                  </div>

                  {error && (
                    <div style={{
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: 8,
                      padding: '10px 14px',
                      fontSize: 12,
                      color: '#dc2626',
                      marginBottom: 16,
                      textAlign: 'center',
                    }}>
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || code.length !== 6}
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: code.length === 6 ? '#1a1f2c' : '#94a3b8',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: code.length === 6 ? 'pointer' : 'not-allowed',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {loading ? 'Vérification...' : 'Vérifier le code →'}
                  </button>
                </form>
              </div>

              {/* Séparateur */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0' }}>
                <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                <span style={{ fontSize: 12, color: '#94a3b8' }}>ou</span>
                <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
              </div>

              {/* ── Section 2: Email ── */}
              <div style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 16,
                padding: '20px',
                marginBottom: 20,
              }}>
               

                <p style={{ fontSize: 12, color: '#475569', marginBottom: 16, lineHeight: 1.5 }}>
                  Recevez un lien de réinitialisation valable <strong>15 minutes</strong> sur votre email.
                </p>

                {mailError && (
                  <div style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 8,
                    padding: '10px 14px',
                    fontSize: 12,
                    color: '#dc2626',
                    marginBottom: 16,
                  }}>
                    {mailError}
                  </div>
                )}

                <button
                  onClick={handleSendMail}
                  disabled={mailLoading}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: mailLoading ? '#94a3b8' : '#1a1f2c',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: mailLoading ? 'not-allowed' : 'pointer',
                    letterSpacing: '0.05em',
                  }}
                >
                  {mailLoading ? 'Envoi en cours...' : ' Envoyer le lien par email'}
                </button>
              </div>

              {/* Retour */}
              <button 
                onClick={() => navigate('/login')} 
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'transparent',
                  color: '#64748b',
                  border: 'none',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ← Retour au login
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 'auto' }}>
          <p style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="16" r="1"/>
              <rect x="3" y="10" width="18" height="12" rx="2"/>
              <path d="M7 10V7a5 5 0 0 1 10 0v3"/>
            </svg>
            Connexion sécurisée · © 2026 Mitech Tunisie
          </p>
        </div>
      </div>

      {/* ━━━━ PARTIE DROITE - PHOTO ━━━━ */}
      <div style={{ width: '62%', height: '100vh', position: 'relative', overflow: 'hidden' }}>
        <img 
          src="/car_interior1.jpg" 
          alt="Mitech" 
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} 
        />
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.18)' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 56px 52px' }}>
          <h2 style={{ fontSize: 40, fontWeight: 500, color: 'white', margin: '0 0 12px', lineHeight: 1.2 }}>
            Excellence &amp; Précision
          </h2>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', fontWeight: 300, maxWidth: 420, margin: 0 }}>
            Plateforme de gestion intégrée pour les équipes Mitech Tunisie.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;