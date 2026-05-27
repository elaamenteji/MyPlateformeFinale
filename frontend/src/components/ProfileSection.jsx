import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Lock, Eye, EyeOff, Check, AlertTriangle, ShieldAlert } from 'lucide-react';
import axios from 'axios';

const ProfileSection = ({ accentColor = '#6366f1', showPasswordTab = false, adminOnly = false }) => {
  const { user, token, updateUser } = useAuth();

  const [profil, setProfil] = useState({ nom: '', prenom: '', telephone: '', email: '' });
  const [tab, setTab] = useState('profil');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [emailForm, setEmailForm] = useState({ email: '', mot_de_passe: '' });
  const [password, setPassword] = useState({ ancien: '', nouveau: '', confirm: '' });
  const [showPw, setShowPw] = useState({ ancien: false, nouveau: false, confirm: false });

  useEffect(() => {
    if (!token) return;
    axios.get('http://localhost:5000/api/users/me', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(({ data }) => {
      const userData = data.data || data;
      setProfil({
        nom:       userData.nom       || '',
        prenom:    userData.prenom    || '',
        telephone: userData.telephone || '',
        email:     userData.email     || '',
      });
      setEmailForm(prev => ({ ...prev, email: userData.email || '' }));
    }).catch(console.error);
  }, [token]);

  const showMsg = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleUpdateProfil = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.put('http://localhost:5000/api/users/profil', profil, {
        headers: { Authorization: `Bearer ${token}` }
      });
      updateUser?.({ ...user, nom: profil.nom, prenom: profil.prenom, telephone: profil.telephone });
      showMsg('Profil mis à jour avec succès !', 'success');
    } catch (err) {
      showMsg(err.response?.data?.message || 'Erreur serveur.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    if (!emailForm.email || !emailForm.mot_de_passe)
      return showMsg('Email et mot de passe requis.', 'error');
    setLoading(true);
    try {
      await axios.put('http://localhost:5000/api/users/email', emailForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      updateUser?.({ ...user, email: emailForm.email });
      setProfil(prev => ({ ...prev, email: emailForm.email }));
      setEmailForm(prev => ({ ...prev, mot_de_passe: '' }));
      showMsg('Email mis à jour ! Reconnectez-vous avec votre nouvel email.', 'success');
    } catch (err) {
      showMsg(err.response?.data?.message || 'Erreur serveur.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (password.nouveau !== password.confirm)
      return showMsg('Les mots de passe ne correspondent pas.', 'error');
    if (password.nouveau.length < 8)
      return showMsg('Minimum 8 caractères.', 'error');
    setLoading(true);
    try {
      await axios.put('http://localhost:5000/api/auth/password',
        { ancien: password.ancien, nouveau: password.nouveau },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMsg('Mot de passe modifié avec succès !', 'success');
      setPassword({ ancien: '', nouveau: '', confirm: '' });
    } catch (err) {
      showMsg(err.response?.data?.message || 'Erreur serveur.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const initiales = ((profil.prenom?.[0] || user?.prenom?.[0] || '') + (profil.nom?.[0] || user?.nom?.[0] || '')).toUpperCase();

  const tabs = adminOnly
    ? [{ id: 'profil', label: 'Informations', icon: <User size={14} /> }]
    : [
        { id: 'profil',   label: 'Informations',    icon: <User size={14} /> },
        { id: 'email',    label: 'Email',            icon: <Mail size={14} /> },
        { id: 'password', label: 'Mot de passe',     icon: <Lock size={14} /> },
      ];

  const inputStyle = {
    width: '100%', padding: '13px 16px',
    border: '1.5px solid #e8ecf8', borderRadius: 12,
    fontSize: 14, outline: 'none', color: '#0d1033',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    boxSizing: 'border-box', background: '#f8faff',
    transition: 'border-color 0.2s',
  };

  const btnStyle = (disabled) => ({
    padding: '14px', width: '100%',
    background: disabled ? '#c7d2fe' : `linear-gradient(135deg, ${accentColor}, #8b5cf6)`,
    color: '#fff', border: 'none', borderRadius: 12,
    fontSize: 14, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    transition: 'all 0.2s',
  });

  const eyeBtn = (key) => (
    <button type="button"
      onClick={() => setShowPw(p => ({ ...p, [key]: !p[key] }))}
      style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9399b8', display: 'flex', alignItems: 'center' }}>
      {showPw[key] ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    // ✅ FIX: margin auto + width 100% besh yban fil wasaṭ
    <div style={{
      maxWidth: 640,
      width: '100%',
      margin: '0 auto',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>

      {/* ── Header Card ── */}
      <div style={{
        background: `linear-gradient(135deg, ${accentColor} 0%, #8b5cf6 100%)`,
        borderRadius: 20, padding: '32px', marginBottom: 24,
        position: 'relative', overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(99,102,241,0.3)',
      }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, background: 'rgba(255,255,255,0.07)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: -60, right: 60, width: 200, height: 200, background: 'rgba(255,255,255,0.04)', borderRadius: '50%' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, position: 'relative' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', border: '3px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
            {initiales}
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>
              {profil.prenom || user?.prenom} {profil.nom || user?.nom}
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>
              {profil.email || user?.email}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: 20 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80' }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: '#fff', textTransform: 'capitalize' }}>
                {user?.role_label || user?.role || 'Utilisateur'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '11px 20px', borderRadius: 12,
            border: `1.5px solid ${tab === t.id ? accentColor : '#e8ecf8'}`,
            cursor: 'pointer', fontSize: 13,
            fontWeight: tab === t.id ? 700 : 500,
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            background: tab === t.id ? `rgba(99,102,241,0.08)` : '#fff',
            color: tab === t.id ? accentColor : '#9399b8',
            transition: 'all 0.15s',
            boxShadow: tab === t.id ? `0 0 0 3px rgba(99,102,241,0.12)` : 'none',
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── Message ── */}
      {message.text && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '14px 18px', borderRadius: 12, fontSize: 13, fontWeight: 500, marginBottom: 20,
          background: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
          color: message.type === 'success' ? '#059669' : '#dc2626',
          border: `1.5px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
        }}>
          {message.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
          {message.text}
        </div>
      )}

      {/* ── Form Card ── */}
      <div style={{ background: '#fff', borderRadius: 20, padding: '28px', border: '1px solid #e8ecf8', boxShadow: '0 2px 12px rgba(13,16,51,0.06)' }}>

        {/* ── Tab: Informations ── */}
        {tab === 'profil' && (
          <form onSubmit={handleUpdateProfil} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0d1033', marginBottom: 4 }}>Informations personnelles</div>
              <div style={{ fontSize: 12, color: '#9399b8' }}>Modifiez vos informations de profil</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {[
                { label: 'Prénom', key: 'prenom', ph: 'Votre prénom' },
                { label: 'Nom',    key: 'nom',    ph: 'Votre nom'    },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>{f.label}</label>
                  <input
                    value={profil[f.key]}
                    onChange={e => setProfil({ ...profil, [f.key]: e.target.value })}
                    style={inputStyle} placeholder={f.ph}
                  />
                </div>
              ))}
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>Téléphone</label>
              <input
                value={profil.telephone}
                onChange={e => setProfil({ ...profil, telephone: e.target.value })}
                style={inputStyle} placeholder="+216 XX XXX XXX"
              />
            </div>
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </form>
        )}

        {/* ── Tab: Email ── */}
        {tab === 'email' && (
          <form onSubmit={handleUpdateEmail} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0d1033', marginBottom: 4 }}>Modifier l'adresse email</div>
              <div style={{ fontSize: 12, color: '#9399b8' }}>Saisissez votre nouveau email et confirmez avec votre mot de passe</div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>Nouvel email</label>
              <input
                type="email"
                value={emailForm.email}
                onChange={e => setEmailForm({ ...emailForm, email: e.target.value })}
                style={inputStyle}
                placeholder="nouveau@email.com"
                required
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>Mot de passe actuel</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw.ancien ? 'text' : 'password'}
                  value={emailForm.mot_de_passe}
                  onChange={e => setEmailForm({ ...emailForm, mot_de_passe: e.target.value })}
                  style={{ ...inputStyle, paddingRight: 44 }}
                  placeholder="Confirmez votre mot de passe"
                  required
                />
                {eyeBtn('ancien')}
              </div>
            </div>
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? 'Mise à jour...' : "Mettre à jour l'email"}
            </button>
          </form>
        )}

        {/* ── Tab: Mot de passe ── */}
        {tab === 'password' && (
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0d1033', marginBottom: 4 }}>Modifier le mot de passe</div>
              <div style={{ fontSize: 12, color: '#9399b8' }}>Choisissez un mot de passe sécurisé (minimum 8 caractères)</div>
            </div>
            {[
              { label: 'Mot de passe actuel',      key: 'ancien',  ph: '••••••••' },
              { label: 'Nouveau mot de passe',      key: 'nouveau', ph: '••••••••' },
              { label: 'Confirmer le mot de passe', key: 'confirm', ph: '••••••••' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>{f.label}</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw[f.key] ? 'text' : 'password'}
                    value={password[f.key]}
                    onChange={e => setPassword({ ...password, [f.key]: e.target.value })}
                    style={{ ...inputStyle, paddingRight: 44 }}
                    placeholder={f.ph}
                    required
                  />
                  {eyeBtn(f.key)}
                </div>
              </div>
            ))}
            {password.nouveau.length > 0 && (
              <div style={{ display: 'flex', gap: 5 }}>
                {[1,2,3,4].map(i => (
                  <div key={i} style={{
                    flex: 1, height: 3, borderRadius: 3,
                    background: password.nouveau.length >= i * 2
                      ? i <= 1 ? '#ef4444' : i <= 2 ? '#f97316' : i <= 3 ? '#eab308' : '#10b981'
                      : '#e8ecf8',
                  }} />
                ))}
              </div>
            )}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? 'Modification...' : 'Modifier le mot de passe'}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};

export default ProfileSection;