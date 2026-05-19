// frontend/src/pages/ResetPassword.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import axios from 'axios';

const API = 'http://localhost:5000';

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [nouveau,   setNouveau]  = useState('');
  const [confirm,   setConfirm]  = useState('');
  const [showPass,  setShowPass] = useState(false);
  const [showPass2, setShowPass2]= useState(false);
  const [error,     setError]    = useState('');
  const [loading,   setLoading]  = useState(false);
  const [success,   setSuccess]  = useState(false);

  const urlToken   = searchParams.get('token');
  const localToken = localStorage.getItem('resetToken');

  const tokenType   = urlToken ? 'email' : localToken ? 'recovery' : null;
  const activeToken = urlToken || localToken;

  useEffect(() => {
    if (!urlToken && !localToken) {
      navigate('/forgot-password');
    }
  }, [urlToken, localToken, navigate]);

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');

    if (nouveau.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (nouveau !== confirm) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      let res;

      if (tokenType === 'email') {
        res = await axios.post(`${API}/api/auth/reset-password-email`, {
          token: urlToken,
          nouveau,
        });
      } else {
        res = await axios.post(`${API}/api/auth/reset-password-token`, {
          resetToken: localToken,
          nouveau,
        });
      }

      if (res.data.success) {
        localStorage.removeItem('resetToken');
        setSuccess(true);
        setTimeout(() => navigate('/login'), 3000);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur serveur.';
      if (msg.includes('expiré') || msg.includes('invalide')) {
        setError('Ce lien a expiré ou est invalide. Veuillez recommencer.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Page de succès
  if (success) {
    return (
      <div style={{ display: 'flex', height: '100vh', width: '100%', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>
        <div style={{ width: '38%', height: '100vh', display: 'flex', flexDirection: 'column', padding: '48px 56px', background: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'auto' }}>
            <img src="/logo_mitech.png" alt="Mitech" style={{ height: 44, objectFit: 'contain' }} onError={e => e.target.style.display = 'none'} />
            <span onClick={() => navigate('/')} style={{ fontSize: 12, color: '#94a3b8', cursor: 'pointer' }}>← Retour à l'accueil</span>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <CheckCircle size={32} color="#16a34a" />
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 500, color: '#0f172a', marginBottom: 8 }}>
              Mot de passe modifié !
            </h2>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: '1.5rem' }}>
              Vous allez être redirigé vers la page de connexion...
            </p>
            <div style={{ width: '100%', height: 4, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', background: '#16a34a', borderRadius: 4, animation: 'progress 3s linear forwards' }} />
            </div>
          </div>
          <div style={{ marginTop: 'auto' }}>
            <p style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="16" r="1"/><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>
              </svg>
              Connexion sécurisée · © 2026 Mitech Tunisie
            </p>
          </div>
        </div>
        <div style={{ width: '62%', height: '100vh', position: 'relative', overflow: 'hidden' }}>
          <img src="/car_interior1.jpg" alt="Mitech" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.18)' }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 56px 52px' }}>
            <h2 style={{ fontSize: 40, fontWeight: 500, color: 'white', margin: '0 0 12px', lineHeight: 1.2 }}>Excellence &amp; Précision</h2>
            <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', fontWeight: 300, maxWidth: 420, margin: 0 }}>Plateforme de gestion intégrée pour les équipes Mitech Tunisie.</p>
          </div>
        </div>
        <style>{`@keyframes progress { from { width: 0% } to { width: 100% } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100%', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>
      {/* ━━━━ PARTIE GAUCHE - FORMULAIRE ━━━━ */}
      <div style={{ width: '38%', height: '100vh', display: 'flex', flexDirection: 'column', padding: '48px 56px', background: 'white' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'auto' }}>
          <img src="/logo_mitech.png" alt="Mitech" style={{ height: 44, objectFit: 'contain' }} onError={e => e.target.style.display = 'none'} />
          <span onClick={() => navigate('/')} style={{ fontSize: 12, color: '#94a3b8', cursor: 'pointer' }}>← Retour à l'accueil</span>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          
          <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.15em', marginBottom: 10 }}>
            MITECH TUNISIE
          </p>
          <h1 style={{ fontSize: 42, fontWeight: 300, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.1 }}>
            Nouveau mot de passe
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 32 }}>
            Choisissez un mot de passe sécurisé (min. 8 caractères).
          </p>

          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            marginBottom: 24, padding: '5px 14px',
            background: tokenType === 'email' ? '#eff6ff' : '#f0fdf4',
            border: `1px solid ${tokenType === 'email' ? '#bfdbfe' : '#86efac'}`,
            borderRadius: 30, fontSize: 11.5, fontWeight: 500,
            color: tokenType === 'email' ? '#1d4ed8' : '#15803d',
            width: 'fit-content',
          }}>
            {tokenType === 'email' ? '📧 Via lien email' : '🔑 Via code de récupération'}
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: '#dc2626', marginBottom: 20 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleReset} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            
            <div>
              <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>
                Nouveau mot de passe
              </label>
              <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #cbd5e1', paddingBottom: 8, gap: 10 }}>
                <Lock size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
                <input 
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={nouveau}
                  onChange={e => setNouveau(e.target.value)}
                  required
                  style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#0f172a', background: 'transparent' }}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {nouveau.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', gap: 5, marginBottom: 5 }}>
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} style={{
                        flex: 1, height: 3, borderRadius: 3,
                        background: nouveau.length >= i * 2
                          ? i <= 1 ? '#ef4444' : i <= 2 ? '#f97316' : i <= 3 ? '#eab308' : '#16a34a'
                          : '#e2e8f0',
                      }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 11, color: nouveau.length < 4 ? '#ef4444' : nouveau.length < 6 ? '#f97316' : nouveau.length < 8 ? '#eab308' : '#16a34a' }}>
                    {nouveau.length < 4 ? 'Très faible' : nouveau.length < 6 ? 'Faible' : nouveau.length < 8 ? 'Moyen' : 'Fort ✓'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>
                Confirmer le mot de passe
              </label>
              <div style={{ display: 'flex', alignItems: 'center', borderBottom: `1px solid ${confirm && nouveau !== confirm ? '#fca5a5' : '#cbd5e1'}`, paddingBottom: 8, gap: 10 }}>
                <Lock size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
                <input 
                  type={showPass2 ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  required
                  style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#0f172a', background: 'transparent' }}
                />
                <button type="button" onClick={() => setShowPass2(!showPass2)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}>
                  {showPass2 ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirm && nouveau !== confirm && (
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 6 }}>
                  Les mots de passe ne correspondent pas.
                </p>
              )}
              {confirm && nouveau === confirm && confirm.length > 0 && (
                <p style={{ fontSize: 12, color: '#16a34a', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle size={12} /> Les mots de passe correspondent.
                </p>
              )}
            </div>

            <button 
              type="submit" 
              disabled={loading || nouveau !== confirm || nouveau.length < 8}
              style={{ 
                background: loading || nouveau !== confirm || nouveau.length < 8 ? '#94a3b8' : '#1a1f2c',
                color: 'white', border: 'none', padding: '14px 0',
                fontSize: 14, fontWeight: 600, letterSpacing: '0.05em',
                cursor: loading || nouveau !== confirm || nouveau.length < 8 ? 'not-allowed' : 'pointer',
                opacity: loading || nouveau !== confirm || nouveau.length < 8 ? 0.7 : 1,
                marginTop: 8
              }}
            >
              {loading ? 'Enregistrement...' : 'Enregistrer le nouveau mot de passe'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{
                background: 'transparent', color: '#64748b',
                border: 'none', padding: '10px 0',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              ← Retour au login
            </button>
          </form>
        </div>

        <div style={{ marginTop: 'auto' }}>
          <p style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="16" r="1"/><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>
            </svg>
            Connexion sécurisée · © 2026 Mitech Tunisie
          </p>
        </div>
      </div>

      {/* ━━━━ PARTIE DROITE - PHOTO ━━━━ */}
      <div style={{ width: '62%', height: '100vh', position: 'relative', overflow: 'hidden' }}>
        <img src="/car_interior1.jpg" alt="Mitech" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.18)' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 56px 52px' }}>
          <h2 style={{ fontSize: 40, fontWeight: 500, color: 'white', margin: '0 0 12px', lineHeight: 1.2 }}>Excellence &amp; Précision</h2>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', fontWeight: 300, maxWidth: 420, margin: 0 }}>Plateforme de gestion intégrée pour les équipes Mitech Tunisie.</p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;