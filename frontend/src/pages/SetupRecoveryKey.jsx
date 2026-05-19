// frontend/src/pages/SetupRecoveryKey.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';

export default function SetupRecoveryKey() {
  const navigate = useNavigate();
  const [step, setStep] = useState('intro');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (recoveryCode.length !== 6) {
      setError('Le code doit contenir exactement 6 chiffres.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('accessToken');
      const res = await axios.post(
        'http://localhost:5000/api/auth/generate-recovery-key',
        { recoveryCode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setStep('show');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur serveur.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    navigate('/admin');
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
            Configuration
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 32 }}>
            Configurez votre code de secours avant d'accéder au dashboard.
          </p>

          {/* Step: intro */}
          {step === 'intro' && (
            <>
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                borderRadius: 10,
                padding: '12px 14px',
                display: 'flex',
                gap: 10,
                marginBottom: 24,
              }}>
                <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 1 }} />
                <p style={{ fontSize: 12, color: '#92400e', margin: 0, lineHeight: 1.5 }}>
                  Choisissez un code à <strong>6 chiffres</strong>.
                  Il sera utilisé pour réinitialiser votre mot de passe en cas d'oubli.
                </p>
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>
                  Votre code de récupération (6 chiffres)
                </label>
                <input
                  type="text"
                  placeholder="• • • • • •"
                  value={recoveryCode}
                  onChange={e => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  style={{
                    width: '100%',
                    padding: '14px 14px',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: 12,
                    fontSize: '28px',
                    fontWeight: 700,
                    letterSpacing: '0.3em',
                    textAlign: 'center',
                    outline: 'none',
                    boxSizing: 'border-box',
                    color: '#0f172a',
                    background: '#f8fafc',
                    fontFamily: 'monospace',
                  }}
                  autoFocus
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
                  marginBottom: 20,
                  textAlign: 'center',
                }}>
                  {error}
                </div>
              )}

              <button
                onClick={handleSave}
                disabled={loading || recoveryCode.length !== 6}
                style={{
                  width: '100%',
                  padding: '14px 0',
                  background: loading || recoveryCode.length !== 6 ? '#94a3b8' : '#1a1f2c',
                  color: 'white',
                  border: 'none',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  cursor: loading || recoveryCode.length !== 6 ? 'not-allowed' : 'pointer',
                  opacity: loading || recoveryCode.length !== 6 ? 0.7 : 1,
                  marginTop: 8,
                }}
              >
                {loading ? 'Enregistrement...' : 'Enregistrer mon code →'}
              </button>
            </>
          )}

          {/* Step: show - confirmation */}
          {step === 'show' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: '#f0fdf4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
              }}>
                <CheckCircle size={32} color="#16a34a" />
              </div>
              <p style={{ fontSize: 18, fontWeight: 600, color: '#16a34a', margin: '0 0 8px' }}>
                Code enregistré avec succès !
              </p>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 16px' }}>
                Votre code :
              </p>
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 10,
                marginBottom: 24,
              }}>
                {recoveryCode.split('').map((digit, i) => (
                  <span key={i} style={{
                    width: 50,
                    height: 60,
                    background: '#f1f5f9',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    fontWeight: 700,
                    color: '#0f172a',
                  }}>
                    {digit}
                  </span>
                ))}
              </div>

              <button
                onClick={handleConfirm}
                style={{
                  width: '100%',
                  padding: '14px 0',
                  background: '#1a1f2c',
                  color: 'white',
                  border: 'none',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                }}
              >
                Accéder au Dashboard
              </button>
            </div>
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
}