import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const API = 'http://localhost:5000';

const ChangePassword = () => {
  const navigate = useNavigate();
  const [nouveau,   setNouveau]  = useState('');
  const [confirm,   setConfirm]  = useState('');
  const [showPass,  setShowPass] = useState(false);
  const [showPass2, setShowPass2]= useState(false);
  const [error,     setError]    = useState('');
  const [loading,   setLoading]  = useState(false);
  const [success,   setSuccess]  = useState(false);

  // ✅ FIX: Récupération s-hi7a mta3 el ism wel la9ab combined
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userPrenom = user.prenom || '';
  const userNom = user.nom || user.name || '';
  const userName  = `${userPrenom} ${userNom}`.trim();
  const userEmail = user.email || '';

  // ✅ FIX: Calcul des initiales safe 100%
  const initials = userPrenom && userNom
    ? (userPrenom[0] + userNom[0]).toUpperCase()
    : userName 
      ? userName.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2)
      : userEmail.slice(0, 2).toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (nouveau.length < 8) return setError('Minimum 8 caractères.');
    if (nouveau !== confirm) return setError('Les mots de passe ne correspondent pas.');

    setLoading(true);
    try {
      const token = localStorage.getItem('accessToken');
      await axios.put(`${API}/api/auth/password`, 
        { ancien: localStorage.getItem('tempPassword'), nouveau },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updatedUser = { ...user, must_change_password: false };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      localStorage.removeItem('tempPassword');

      setSuccess(true);
      setTimeout(() => {
        const role = updatedUser.role;
        if (role === 'admin')            navigate('/admin');
        else if (role === 'client')      navigate('/client');
        else if (role === 'fournisseur') navigate('/fournisseur');
        else                             navigate('/partenaire');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur serveur.');
    } finally {
      setLoading(false);
    }
  };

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
            <h2 style={{ fontSize: 24, fontWeight: 500, color: '#0f172a', marginBottom: 8 }}>Mot de passe modifié !</h2>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: '1.5rem' }}>Redirection en cours vers votre dashboard...</p>
            <div style={{ width: '100%', height: 4, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', background: '#16a34a', borderRadius: 4, animation: 'progress 2s linear forwards' }} />
            </div>
          </div>
          <div style={{ marginTop: 'auto' }}>
            <p style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
              © 2026 Mitech Tunisie
            </p>
          </div>
        </div>
        <div style={{ width: '62%', height: '100vh', position: 'relative', overflow: 'hidden' }}>
          <img src="/car_interior1.jpg" alt="Mitech" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
        </div>
        <style>{`@keyframes progress { from { width: 0% } to { width: 100% } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100%', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>
      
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
            Changement de mot de passe
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 20 }}>
            Pour votre sécurité, veuillez choisir un nouveau mot de passe.
          </p>

          {/* ✅ FIX: User info card combined show properly */}
          {(userName || userEmail) && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12,
              background: '#f8fafc', border: '1px solid #e2e8f0',
              borderRadius: 12, padding: '10px 14px', marginBottom: 20,
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: '50%',
                background: '#6366f1', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 600, flexShrink: 0,
              }}>
                {initials}
              </div>
              <div>
                {/* Fallback to Email if complete name is empty string */}
                <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: '#0f172a' }}>
                  {userName || "Utilisateur"}
                </p>
                {userEmail && <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{userEmail}</p>}
              </div>
            </div>
          )}

          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            marginBottom: 28, padding: '6px 14px',
            background: '#fffbeb', border: '1px solid #fcd34d',
            borderRadius: 30, fontSize: 11.5, fontWeight: 500,
            color: '#d97706', width: 'fit-content',
          }}>
            <AlertTriangle size={14} /> Première connexion — changement obligatoire
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: '#dc2626', marginBottom: 20 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div>
              <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>Nouveau mot de passe</label>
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
            </div>

            <div>
              <label style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>Confirmer le mot de passe</label>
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
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 6 }}>Les mots de passe ne correspondent pas.</p>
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
                marginTop: 8,
              }}
            >
              {loading ? 'Enregistrement...' : 'Enregistrer mon nouveau mot de passe'}
            </button>
          </form>
        </div>

        <div style={{ marginTop: 'auto' }}>
          <p style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
            © 2026 Mitech Tunisie
          </p>
        </div>
      </div>

      <div style={{ width: '62%', height: '100vh', position: 'relative', overflow: 'hidden' }}>
        <img src="/car_interior1.jpg" alt="Mitech" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
      </div>
    </div>
  );
};

export default ChangePassword;