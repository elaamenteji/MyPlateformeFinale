import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Lock, Eye, EyeOff, Check, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const ProfileSection = ({ accentColor = '#6366f1', showPasswordTab = false }) => {
  const { user, updateUser } = useAuth();

  const [profil,    setProfil]    = useState({ nom: '', prenom: '', telephone: '' });
  const [emailForm, setEmailForm] = useState({ email: '', mot_de_passe: '' });
  const [password,  setPassword]  = useState({ ancien: '', nouveau: '', confirm: '' });
  const [tab,       setTab]       = useState('profil');
  const [loading,   setLoading]   = useState(false);
  const [message,   setMessage]   = useState({ text: '', type: '' });
  const [showPw,    setShowPw]    = useState({ ancien: false, nouveau: false, confirm: false });

  useEffect(() => {
    const fetchProfil = async () => {
      try {
        const { data } = await axios.get('/api/users/me');
        setProfil({ nom: data.data.nom || '', prenom: data.data.prenom || '', telephone: data.data.telephone || '' });
        setEmailForm(prev => ({ ...prev, email: data.data.email || '' }));
      } catch (err) { console.error(err); }
    };
    fetchProfil();
  }, []);

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleUpdateProfil = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await axios.put('/api/users/profil', profil);
      updateUser({ nom: profil.nom, prenom: profil.prenom });
      showMessage('Profil mis à jour avec succès !', 'success');
    } catch (err) { showMessage(err.response?.data?.message || 'Erreur serveur.', 'error'); }
    finally { setLoading(false); }
  };

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    if (!emailForm.email || !emailForm.mot_de_passe) return showMessage('Email et mot de passe requis.', 'error');
    setLoading(true);
    try {
      await axios.put('/api/users/email', emailForm);
      updateUser({ email: emailForm.email });
      setEmailForm(prev => ({ ...prev, mot_de_passe: '' }));
      showMessage('Email mis à jour ! Reconnectez-vous avec votre nouvel email.', 'success');
    } catch (err) { showMessage(err.response?.data?.message || 'Erreur serveur.', 'error'); }
    finally { setLoading(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (password.nouveau !== password.confirm) return showMessage('Les mots de passe ne correspondent pas.', 'error');
    if (password.nouveau.length < 8) return showMessage('Minimum 8 caractères.', 'error');
    setLoading(true);
    try {
      await axios.put('/api/auth/password', { ancien: password.ancien, nouveau: password.nouveau });
      showMessage('Mot de passe modifié ! À la prochaine connexion, définissez un nouveau code de secours.', 'success');
      setPassword({ ancien: '', nouveau: '', confirm: '' });
    } catch (err) { showMessage(err.response?.data?.message || 'Erreur serveur.', 'error'); }
    finally { setLoading(false); }
  };

  const initiales = ((user?.prenom?.[0] || '') + (user?.nom?.[0] || '')).toUpperCase();

  const tabs = showPasswordTab
    ? [
        { id: 'profil',   label: 'Informations', icon: <User size={14} />  },
        { id: 'email',    label: 'Email',         icon: <Mail size={14} />  },
        { id: 'password', label: 'Mot de passe',  icon: <Lock size={14} />  },
      ]
    : [{ id: 'profil', label: 'Informations', icon: <User size={14} /> }];

  const inputStyle = {
    width: '100%', padding: '13px 16px',
    border: '1.5px solid #e8ecf8', borderRadius: 12,
    fontSize: 14, outline: 'none', color: '#0d1033',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    boxSizing: 'border-box', background: '#f8faff',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  };

  const eyeBtn = (key) => (
    <button type="button" onClick={() => setShowPw(p => ({ ...p, [key]: !p[key] }))}
      style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9399b8', display: 'flex', alignItems: 'center' }}>
      {showPw[key] ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  const btnStyle = (disabled) => ({
    padding: '14px', background: disabled ? '#c7d2fe' : `linear-gradient(135deg, ${accentColor}, #8b5cf6)`,
    color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    boxShadow: disabled ? 'none' : '0 4px 14px rgba(99,102,241,0.35)',
    transition: 'all 0.2s', width: '100%',
  });

  return (
    <div style={{ maxWidth: 640, fontFamily: "'Segoe UI', system-ui, sans-serif" }}>

      {/* ── Header Card ── */}
      <div style={{ background: `linear-gradient(135deg, ${accentColor} 0%, #8b5cf6 100%)`, borderRadius: 20, padding: '32px 32px', marginBottom: 24, position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(99,102,241,0.3)' }}>
        {/* Decoration circles */}
        <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, background: 'rgba(255,255,255,0.07)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: -60, right: 60, width: 200, height: 200, background: 'rgba(255,255,255,0.04)', borderRadius: '50%' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 20, position: 'relative' }}>
          {/* Avatar */}
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', border: '3px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
            {initiales}
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>{user?.prenom} {user?.nom}</div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>{user?.email}</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: 20 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80' }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: '#fff', textTransform: 'capitalize' }}>{user?.role || 'Administrateur'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '11px 20px', borderRadius: 12, border: `1.5px solid ${tab === t.id ? accentColor : '#e8ecf8'}`,
            cursor: 'pointer', fontSize: 13, fontWeight: tab === t.id ? 700 : 500,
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
          color:      message.type === 'success' ? '#059669' : '#dc2626',
          border:     `1.5px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
        }}>
          {message.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
          {message.text}
        </div>
      )}

      {/* ── Form Card ── */}
      <div style={{ background: '#fff', borderRadius: 20, padding: '28px 28px', border: '1px solid #e8ecf8', boxShadow: '0 2px 12px rgba(13,16,51,0.06)' }}>

        {/* ── Tab: Informations ── */}
        {tab === 'profil' && (
          <form onSubmit={handleUpdateProfil} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0d1033', marginBottom: 4 }}>Informations personnelles</div>
              <div style={{ fontSize: 12, color: '#9399b8' }}>Modifiez vos informations de profil</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {[{ label: 'Prénom', key: 'prenom', ph: 'Votre prénom' }, { label: 'Nom', key: 'nom', ph: 'Votre nom' }].map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>{f.label}</label>
                  <input value={profil[f.key]} onChange={e => setProfil({ ...profil, [f.key]: e.target.value })}
                    style={inputStyle} placeholder={f.ph} />
                </div>
              ))}
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>Téléphone</label>
              <input value={profil.telephone} onChange={e => setProfil({ ...profil, telephone: e.target.value })}
                style={inputStyle} placeholder="+216 XX XXX XXX" />
            </div>
            {!showPasswordTab && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8faff', border: '1.5px solid #e8ecf8', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#4b5280' }}>
                <Lock size={14} color="#9399b8" />
                Pour modifier votre mot de passe, veuillez contacter l'administrateur.
              </div>
            )}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </form>
        )}

        {/* ── Tab: Email ── */}
        {tab === 'email' && showPasswordTab && (
          <form onSubmit={handleUpdateEmail} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0d1033', marginBottom: 4 }}>Modifier l'adresse email</div>
              <div style={{ fontSize: 12, color: '#9399b8' }}>Email actuel : <strong style={{ color: '#0d1033' }}>{user?.email}</strong></div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>Nouvel email</label>
              <input type="email" value={emailForm.email} onChange={e => setEmailForm({ ...emailForm, email: e.target.value })}
                style={inputStyle} placeholder="nouveau@email.com" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>Confirmer avec votre mot de passe</label>
              <div style={{ position: 'relative' }}>
                <input type={showPw.ancien ? 'text' : 'password'} value={emailForm.mot_de_passe}
                  onChange={e => setEmailForm({ ...emailForm, mot_de_passe: e.target.value })}
                  style={{ ...inputStyle, paddingRight: 44 }} placeholder="••••••••" required />
                {eyeBtn('ancien')}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fffbeb', border: '1.5px solid #fcd34d', borderRadius: 12, padding: '12px 16px', fontSize: 12, color: '#92400e' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              Après ce changement, reconnectez-vous avec votre nouvel email — un nouveau code de secours vous sera demandé.
            </div>
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? 'Mise à jour...' : "Mettre à jour l'email"}
            </button>
          </form>
        )}

        {/* ── Tab: Mot de passe ── */}
        {tab === 'password' && showPasswordTab && (
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0d1033', marginBottom: 4 }}>Changer le mot de passe</div>
              <div style={{ fontSize: 12, color: '#9399b8' }}>Minimum 8 caractères, différent de l'ancien</div>
            </div>
            {[
              { label: 'Mot de passe actuel',    key: 'ancien',  ph: '••••••••' },
              { label: 'Nouveau mot de passe',   key: 'nouveau', ph: '••••••••' },
              { label: 'Confirmer mot de passe', key: 'confirm', ph: '••••••••' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#4b5280', display: 'block', marginBottom: 8 }}>{f.label}</label>
                <div style={{ position: 'relative' }}>
                  <input type={showPw[f.key] ? 'text' : 'password'} value={password[f.key]}
                    onChange={e => setPassword({ ...password, [f.key]: e.target.value })}
                    style={{ ...inputStyle, paddingRight: 44 }} placeholder={f.ph} required />
                  {eyeBtn(f.key)}
                </div>
              </div>
            ))}
            {/* Password match indicator */}
            {password.nouveau && password.confirm && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: password.nouveau === password.confirm ? '#059669' : '#dc2626' }}>
                {password.nouveau === password.confirm ? <Check size={13} /> : <AlertTriangle size={13} />}
                {password.nouveau === password.confirm ? 'Les mots de passe correspondent' : 'Les mots de passe ne correspondent pas'}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fffbeb', border: '1.5px solid #fcd34d', borderRadius: 12, padding: '12px 16px', fontSize: 12, color: '#92400e' }}>
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              Après ce changement, reconnectez-vous — un nouveau code de secours vous sera demandé.
            </div>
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