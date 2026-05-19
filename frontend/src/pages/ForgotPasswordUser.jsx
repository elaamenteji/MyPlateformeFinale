// frontend/src/pages/ForgotPasswordUser.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ForgotPasswordUser = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState('form');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStep('loading');
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/notifications/reset-request', {
        email: email.trim()
      });
      if (res.data.success) {
        setStep('success');
      } else {
        setError(res.data.message || 'Erreur.');
        setStep('error');
      }
    } catch (err) {
      setError('Impossible de contacter le serveur.');
      setStep('error');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100%', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>
      
      {/* ━━━━ PARTIE GAUCHE - FORMULAIRE (EXACTEMENT COMME LOGIN) ━━━━ */}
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
          
          {(step === 'form' || step === 'error') && (
            <>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.15em', marginBottom: 10 }}>
                MITECH TUNISIE
              </p>
              <h1 style={{ fontSize: 42, fontWeight: 300, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.1 }}>
                Bienvenue
              </h1>
              <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 40 }}>
                Réinitialisation de votre mot de passe
              </p>

              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: '#dc2626', marginBottom: 20 }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                <div>
                  <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>
                    Adresse e-mail
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #cbd5e1', paddingBottom: 8, gap: 10 }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-10 7L2 7" />
                    </svg>
                    <input 
                      type="email" 
                      placeholder="votre@mitech.tn" 
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      autoFocus
                      style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#0f172a', background: 'transparent' }} 
                    />
                  </div>
                  <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 8 }}>
                    Un email sera envoyé à l'administrateur
                  </p>
                </div>

                <button 
                  type="submit" 
                  disabled={step === 'loading'}
                  style={{ 
                    background: '#1a1f2c', 
                    color: 'white', 
                    border: 'none', 
                    padding: '14px 0', 
                    fontSize: 14, 
                    fontWeight: 600, 
                    letterSpacing: '0.05em',
                    cursor: step === 'loading' ? 'not-allowed' : 'pointer', 
                    opacity: step === 'loading' ? 0.7 : 1, 
                    marginTop: 8 
                  }}
                >
                  {step === 'loading' ? 'Envoi...' : 'Envoyer la demande'}
                </button>
              </form>
            </>
          )}

          {/* Chargement */}
          {step === 'loading' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                width: 40, 
                height: 40, 
                border: '3px solid #e2e8f0', 
                borderTopColor: '#1a1f2c', 
                borderRadius: '50%', 
                animation: 'spin 0.8s linear infinite', 
                margin: '0 auto 1rem' 
              }} />
              <p style={{ color: '#64748b', fontSize: 14 }}>Envoi en cours...</p>
              <button
                onClick={() => setStep('form')}
                style={{ 
                  marginTop: '1.5rem', 
                  padding: '8px 20px', 
                  background: 'transparent', 
                  color: '#64748b', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: 8, 
                  fontSize: 13, 
                  cursor: 'pointer' 
                }}
              >
                Annuler
              </button>
            </div>
          )}

          {/* Succès */}
          {step === 'success' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                width: 64, 
                height: 64, 
                background: '#ecfdf5', 
                borderRadius: '50%', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                margin: '0 auto 1rem' 
              }}>
                <span style={{ fontSize: 32 }}>✅</span>
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 500, color: '#0f172a', margin: '0 0 10px' }}>
                Demande envoyée !
              </h2>
              <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6, margin: '0 0 2rem' }}>
                Votre demande a été envoyée à l'administrateur.<br />
                <strong style={{ color: '#1a1f2c' }}>Veuillez le contacter pour récupérer votre mot de passe.</strong>
              </p>
              <button
                onClick={() => navigate('/login')}
                style={{ 
                  background: '#1a1f2c', 
                  color: 'white', 
                  border: 'none', 
                  padding: '12px 0', 
                  fontSize: 14, 
                  fontWeight: 600, 
                  cursor: 'pointer', 
                  width: '100%',
                  letterSpacing: '0.05em'
                }}
              >
                Retour à la connexion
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

      {/* ━━━━ PARTIE DROITE - PHOTO (EXACTEMENT COMME LOGIN) ━━━━ */}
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

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ForgotPasswordUser;