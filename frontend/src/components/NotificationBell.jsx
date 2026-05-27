// frontend/src/components/NotificationBell.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Bell, CheckCircle, AlertCircle, Lock, Eye, EyeOff,
         ShoppingCart, FileText, FolderOpen, CheckSquare, Clock, AlertTriangle, DollarSign, RefreshCw } from 'lucide-react';

const C = {
  surface: '#ffffff', surfaceAlt: '#f8faff', border: '#e8ecf8', borderXs: '#f0f3ff',
  txt: '#0d1033', txtMid: '#4b5280', txtMute: '#9399b8',
  accent: '#6366f1', accentGlow: 'rgba(99,102,241,0.15)',
  green: '#10b981', greenBg: '#ecfdf5',
  amber: '#f59e0b', amberBg: '#fffbeb',
  red: '#ef4444', redBg: '#fef2f2', redBd: '#fecaca',
  blue: '#3b82f6', blueBg: '#eff6ff',
  purple: '#8b5cf6', purpleBg: '#f5f3ff',
  shadowLg: '0 8px 32px rgba(13,16,51,0.12)',
};

const generatePassword = () => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!$%';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('') + '@1';
};

function getNotifStyle(type) {
  switch (type) {
    case 'reset_password_request': return { icon: <Lock size={15} />,          bg: C.blueBg,   color: C.blue,   label: 'Sécurité'  };
    case 'nouveau_projet':         return { icon: <FolderOpen size={15} />,    bg: C.purpleBg, color: C.purple, label: 'Projet'    };
    case 'nouvelle_tache':         return { icon: <CheckSquare size={15} />,   bg: C.greenBg,  color: C.green,  label: 'Tâche'     };
    case 'alerte_livraison':       return { icon: <AlertTriangle size={15} />, bg: C.amberBg,  color: C.amber,  label: 'Alerte'    };
    case 'alerte_deadline':        return { icon: <Clock size={15} />,         bg: C.amberBg,  color: C.amber,  label: 'Deadline'  };
    case 'nouvelle_commande':      return { icon: <ShoppingCart size={15} />,  bg: C.blueBg,   color: C.blue,   label: 'Commande'  };
    case 'nouvelle_facture':       return { icon: <FileText size={15} />,      bg: C.purpleBg, color: C.purple, label: 'Facture'   };
    case 'facture_en_retard':      return { icon: <AlertTriangle size={15} />, bg: C.redBg,    color: C.red,    label: 'Retard'    };
    case 'alerte_echeance':        return { icon: <Clock size={15} />,         bg: C.amberBg,  color: C.amber,  label: 'Échéance'  };
    case 'paiement_partiel':       return { icon: <DollarSign size={15} />,    bg: C.greenBg,  color: C.green,  label: 'Paiement'  };
    case 'facture_payee':          return { icon: <CheckCircle size={15} />,   bg: C.greenBg,  color: C.green,  label: 'Payée'     };
    default:                       return { icon: <Bell size={15} />,          bg: C.blueBg,   color: C.blue,   label: 'Info'      };
  }
}

export default function NotificationBell({ userRole = 'admin' }) {
  const [open, setOpen]             = useState(false);
  const [notifications, setNotifs]  = useState([]);
  const [unreadCount, setUnread]    = useState(0);
  const [modalOpen, setModalOpen]   = useState(false);
  const [selectedNotif, setSelected]= useState(null);
  const [modalStep, setModalStep]   = useState('form');
  const [modalError, setModalError] = useState('');
  const [generatedPwd, setGeneratedPwd] = useState('');

  // ── Password mode state ──────────────────────────────────
  const [pwMode, setPwMode]         = useState('auto');
  const [manualPwd, setManualPwd]   = useState('');
  const [showManual, setShowManual] = useState(false);

  const dropdownRef = useRef(null);

  const fetchNotifs = useCallback(async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const endpoint = userRole === 'admin' ? '/api/notifications' : '/api/notifications/mine';
      const res = await axios.get(`http://localhost:5000${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setNotifs(res.data.data || []);
        setUnread((res.data.data || []).filter(n => n.statut !== 'lue').length);
      }
    } catch (err) {
      console.error('fetchNotifs:', err.message);
    }
  }, [userRole]);

  useEffect(() => {
    fetchNotifs();
    const iv = setInterval(fetchNotifs, 30000);
    return () => clearInterval(iv);
  }, [fetchNotifs]);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && unreadCount > 0) setUnread(0);
  };

  const markAsRead = async (notifId) => {
    try {
      const token = localStorage.getItem('accessToken');
      await axios.patch(`http://localhost:5000/api/notifications/${notifId}/lire`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifs(prev => prev.map(n => n.id === notifId ? { ...n, statut: 'lue' } : n));
    } catch (e) {
      console.error('markAsRead:', e.message);
    }
  };

  const handleTraiter = (notif) => {
    console.log('🔍 notif object:', notif);
    const pwd = generatePassword();
    setSelected({
      ...notif,
      demandeur_prenom: notif.demandeur_prenom || notif.metadata?.user_prenom || '',
      demandeur_nom:    notif.demandeur_nom    || notif.metadata?.user_nom    || '',
      demandeur_email:  notif.demandeur_email  || notif.metadata?.user_email  || '',
      demandeur_id:     notif.demandeur_id     || notif.metadata?.user_id     || '',
    });
    setPwMode('auto');
    setGeneratedPwd(pwd);
    setManualPwd('');
    setShowManual(false);
    setModalStep('form');
    setModalError('');
    setModalOpen(true);
    setOpen(false);
  };

  const handleConfirmer = async () => {
    const finalPassword = pwMode === 'auto' ? generatedPwd : manualPwd;
    if (pwMode === 'manual' && manualPwd.length < 6) {
      setModalError('Minimum 6 caractères.');
      return;
    }
    setModalStep('loading');
    try {
      const token = localStorage.getItem('accessToken');
      const res = await axios.post(
        `http://localhost:5000/api/notifications/${selectedNotif.id}/traiter`,
        { newPassword: finalPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) { setModalStep('success'); fetchNotifs(); }
      else { setModalError(res.data.message || 'Erreur.'); setModalStep('error'); }
    } catch (err) {
      setModalError(err.response?.data?.message || 'Erreur serveur.');
      setModalStep('error');
    }
  };

  const closeModal = () => {
    setModalOpen(false); setSelected(null);
    setPwMode('auto'); setManualPwd(''); setShowManual(false);
    setModalStep('form'); setModalError(''); setGeneratedPwd('');
  };

  const formatDate = (dateStr) => {
    const diff = Math.floor((new Date() - new Date(dateStr)) / 60000);
    if (diff < 1)    return "À l'instant";
    if (diff < 60)   return `Il y a ${diff} min`;
    if (diff < 1440) return `Il y a ${Math.floor(diff / 60)}h`;
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  };

  const pendingNotifs = notifications.filter(n => n.statut !== 'traitee');
  const isAdmin = userRole === 'admin';

  const inputStyle = {
    width: '100%', padding: '11px 14px', border: `1.5px solid ${C.border}`,
    borderRadius: 12, fontSize: 13, outline: 'none', boxSizing: 'border-box',
    background: C.surfaceAlt, color: C.txt, fontFamily: "'Segoe UI', system-ui, sans-serif",
    transition: 'border-color 0.15s',
  };

  const canConfirm = pwMode === 'auto' || manualPwd.length >= 6;

  return (
    <>
      {/* ── Cloche ─────────────────────────────────────── */}
      <div style={{ position: 'relative' }} ref={dropdownRef}>
        <button
          onClick={handleToggle}
          style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', padding: '8px', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background = C.surfaceAlt}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <Bell size={20} color={C.txtMid} />
          {unreadCount > 0 && (
            <span style={{ position: 'absolute', top: '2px', right: '2px', background: C.red, color: '#fff', fontSize: '9px', fontWeight: '700', borderRadius: '10px', minWidth: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px', lineHeight: 1 }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* ── Dropdown ────────────────────────────────── */}
        {open && (
          <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, background: C.surface, borderRadius: 16, boxShadow: C.shadowLg, width: '360px', zIndex: 1000, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: `1px solid ${C.borderXs}`, background: C.surfaceAlt }}>
              <span style={{ fontWeight: 700, fontSize: 13, color: C.txt }}>Notifications</span>
              {pendingNotifs.length > 0 && (
                <span style={{ background: C.redBg, color: C.red, fontSize: 10, fontWeight: 600, padding: '2px 10px', borderRadius: 20, border: `1px solid ${C.redBd}` }}>
                  {pendingNotifs.length} non lue{pendingNotifs.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
              {pendingNotifs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 20px', color: C.txtMute }}>
                  <div style={{ fontSize: 32, marginBottom: 10 }}>🔔</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>Aucune notification</div>
                  <div style={{ fontSize: 11, marginTop: 4 }}>Toutes vos notifications sont traitées</div>
                </div>
              ) : (
                pendingNotifs.map(notif => {
                  const style = getNotifStyle(notif.type);
                  const isReset = notif.type === 'reset_password_request';
                  return (
                    <div key={notif.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 18px', borderBottom: `1px solid ${C.borderXs}`, background: notif.statut === 'non_lue' ? C.accentGlow : C.surface, transition: 'background 0.15s' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: style.bg, color: style.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {style.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', color: style.color, background: style.bg, padding: '1px 7px', borderRadius: 10, display: 'inline-block', marginBottom: 4 }}>
                          {style.label}
                        </span>
                        <p style={{ fontSize: 12.5, fontWeight: 600, color: C.txt, margin: '0 0 3px', lineHeight: 1.4 }}>{notif.titre}</p>
                        <p style={{ fontSize: 11, color: C.txtMute, margin: '0 0 4px', lineHeight: 1.4 }}>
                          {notif.message?.length > 80 ? notif.message.slice(0, 80) + '…' : notif.message}
                        </p>
                        <p style={{ fontSize: 10, color: C.txtMute, margin: 0 }}>{formatDate(notif.created_at)}</p>
                      </div>
                      {isAdmin && isReset ? (
                        <button onClick={() => handleTraiter(notif)} style={{ background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }}>
                          Traiter
                        </button>
                      ) : (
                        notif.statut === 'non_lue' && (
                          <button onClick={() => markAsRead(notif.id)} style={{ background: 'none', border: `1px solid ${C.border}`, borderRadius: 6, padding: '4px 8px', fontSize: 10, color: C.txtMute, cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }}>
                            ✓ Lu
                          </button>
                        )
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ══ MODAL reset password ════════════════════════════ */}
      {modalOpen && selectedNotif && isAdmin && (
        <div
          onClick={(e) => e.target === e.currentTarget && closeModal()}
          style={{ position: 'fixed', inset: 0, background: 'rgba(13,16,51,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '16px' }}
        >
          <div style={{ background: C.surface, borderRadius: 24, width: '100%', maxWidth: '440px', padding: '28px 32px', boxShadow: C.shadowLg, border: `1px solid ${C.border}` }}>

            {/* ── form / error ── */}
            {(modalStep === 'form' || modalStep === 'error') && (
              <>
                {/* Icon */}
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: C.accentGlow, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
                    <Lock size={24} color={C.accent} />
                  </div>
                </div>

                <h3 style={{ fontSize: 18, fontWeight: 700, color: C.txt, textAlign: 'center', margin: '0 0 20px' }}>
                  Réinitialiser le mot de passe
                </h3>

                {/* User card */}
                <div style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, borderRadius: 14, padding: '14px 16px', marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0, textTransform: 'uppercase' }}>
                      {selectedNotif.demandeur_prenom?.[0]}{selectedNotif.demandeur_nom?.[0]}
                    </div>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 600, color: C.txt, margin: '0 0 2px' }}>
                        {selectedNotif.demandeur_prenom} {selectedNotif.demandeur_nom}
                      </p>
                      <p style={{ fontSize: 11, color: C.txtMute, margin: 0 }}>
                        {selectedNotif.demandeur_email}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ── Toggle Auto / Manuel ── */}
                <p style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, margin: '0 0 8px' }}>Mot de passe</p>
                <div style={{ display: 'flex', border: `1.5px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 14 }}>
                  {[{ key: 'auto', label: '✦ Auto' }, { key: 'manual', label: '✎ Manuel' }].map(opt => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setPwMode(opt.key)}
                      style={{
                        flex: 1, padding: '10px', border: 'none', fontSize: 13,
                        fontWeight: pwMode === opt.key ? 700 : 500, cursor: 'pointer',
                        background: pwMode === opt.key ? C.accentGlow : C.surface,
                        color: pwMode === opt.key ? C.accent : C.txtMid,
                        borderRight: opt.key === 'auto' ? `1.5px solid ${C.border}` : 'none',
                        transition: 'all 0.15s',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* ── Auto: generated password ── */}
                {pwMode === 'auto' && (
                  <div style={{ background: C.surfaceAlt, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: C.txt, letterSpacing: 1 }}>
                      {generatedPwd}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGeneratedPwd(generatePassword())}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.txtMute, display: 'flex', padding: 4 }}
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                )}

                {/* ── Manuel: input ── */}
                {pwMode === 'manual' && (
                  <div style={{ position: 'relative', marginBottom: 8 }}>
                    <input
                      type={showManual ? 'text' : 'password'}
                      placeholder="Min. 6 caractères"
                      value={manualPwd}
                      onChange={e => setManualPwd(e.target.value)}
                      autoFocus
                      style={{ ...inputStyle, paddingRight: 42, fontFamily: 'monospace', letterSpacing: '1px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowManual(!showManual)}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.txtMute }}
                    >
                      {showManual ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                )}

                <p style={{ fontSize: 11, color: C.txtMute, margin: '4px 0 16px', lineHeight: 1.5 }}>
                  💡 Un mail sera envoyé automatiquement avec le nouveau mot de passe.
                </p>

                {modalStep === 'error' && (
                  <div style={{ background: C.redBg, border: `1px solid ${C.redBd}`, borderRadius: 10, padding: '10px 14px', color: C.red, fontSize: 12, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertCircle size={14} /> {modalError}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12 }}>
                  <button onClick={closeModal} style={{ flex: 1, padding: '11px', background: 'transparent', border: `1.5px solid ${C.border}`, borderRadius: 12, fontSize: 13, fontWeight: 600, color: C.txtMid, cursor: 'pointer' }}>
                    Annuler
                  </button>
                  <button
                    onClick={handleConfirmer}
                    disabled={!canConfirm}
                    style={{ flex: 1, padding: '11px', border: 'none', borderRadius: 12, fontSize: 13, fontWeight: 600, color: '#fff', cursor: canConfirm ? 'pointer' : 'not-allowed', background: canConfirm ? `linear-gradient(135deg, ${C.accent}, #8b5cf6)` : '#c7d2fe' }}
                  >
                    Confirmer
                  </button>
                </div>
              </>
            )}

            {/* ── loading ── */}
            {modalStep === 'loading' && (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{ width: 48, height: 48, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
                <p style={{ color: C.txtMid, fontSize: 13 }}>Mise à jour en cours...</p>
              </div>
            )}

            {/* ── success ── */}
            {modalStep === 'success' && (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: C.greenBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <CheckCircle size={32} color={C.green} />
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: C.txt, margin: '0 0 8px' }}>
                  Mot de passe réinitialisé !
                </h3>
                <p style={{ fontSize: 12, color: C.txtMid, lineHeight: 1.6, margin: '0 0 8px' }}>
                  Le mot de passe de <strong>{selectedNotif.demandeur_prenom}</strong> a été mis à jour.
                </p>
                <p style={{ fontSize: 11, color: C.txtMute, margin: '0 0 24px' }}>
                  📧 Mail envoyé à {selectedNotif.demandeur_email}
                </p>
                <button onClick={closeModal} style={{ width: '100%', padding: '12px', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                  Fermer
                </button>
              </div>
            )}

          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}