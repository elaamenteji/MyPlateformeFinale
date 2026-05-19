// frontend/src/components/NotificationBell.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Bell, User, CheckCircle, AlertCircle, X, Lock, Eye, EyeOff } from 'lucide-react';

// ── Design Tokens (IDENTIQUE à l'admin) ──────────────────────────────────────────────
const C = {
  surface:     '#ffffff',
  surfaceAlt:  '#f8faff',
  border:      '#e8ecf8',
  borderXs:    '#f0f3ff',
  txt:         '#0d1033',
  txtMid:      '#4b5280',
  txtMute:     '#9399b8',
  accent:      '#6366f1',
  accentGlow:  'rgba(99,102,241,0.15)',
  green:       '#10b981', greenBg: '#ecfdf5',
  amber:       '#f59e0b', amberBg: '#fffbeb',
  red:         '#ef4444', redBg:   '#fef2f2', redBd: '#fecaca',
  blue:        '#3b82f6', blueBg:  '#eff6ff',
  shadowLg:    '0 8px 32px rgba(13,16,51,0.12)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  // Modal traitement
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [modalStep, setModalStep] = useState('form'); // 'form' | 'loading' | 'success' | 'error'
  const [modalError, setModalError] = useState('');

  const dropdownRef = useRef(null);

  // ── Fetch notifications ───────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const res = await axios.get('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount);
      }
    } catch (err) {
      console.error('fetchNotifications:', err.message);
    }
  }, []);

  // Poll toutes les 30 secondes
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Fermer dropdown en cliquant dehors
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Toggle dropdown + reset badge ────────────────────────
  const handleToggle = () => {
    const newOpen = !open;
    setOpen(newOpen);
    if (newOpen && unreadCount > 0) {
      setUnreadCount(0);
    }
  };

  // ── Ouvrir modal traitement ───────────────────────────────
  const handleTraiter = (notif) => {
    setSelectedNotif(notif);
    setNewPassword('');
    setShowPassword(false);
    setModalStep('form');
    setModalError('');
    setModalOpen(true);
    setOpen(false);
  };

  // ── Confirmer reset password ──────────────────────────────
  const handleConfirmer = async () => {
    if (!newPassword || newPassword.length < 6) {
      setModalError('Minimum 6 caractères.');
      return;
    }
    setModalStep('loading');
    try {
      const token = localStorage.getItem('accessToken');
      const res = await axios.post(
        `http://localhost:5000/api/notifications/${selectedNotif.id}/traiter`,
        { newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setModalStep('success');
        fetchNotifications();
      } else {
        setModalError(res.data.message || 'Erreur.');
        setModalStep('error');
      }
    } catch (err) {
      setModalError(err.response?.data?.message || 'Erreur serveur.');
      setModalStep('error');
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedNotif(null);
    setNewPassword('');
    setShowPassword(false);
    setModalStep('form');
    setModalError('');
  };

  // ── Format date ───────────────────────────────────────────
  const formatDate = (dateStr) => {
    const diff = Math.floor((new Date() - new Date(dateStr)) / 60000);
    if (diff < 1)    return "À l'instant";
    if (diff < 60)   return `Il y a ${diff} min`;
    if (diff < 1440) return `Il y a ${Math.floor(diff / 60)}h`;
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  };

  const pendingNotifs = notifications.filter(n => n.statut !== 'traitee');

  return (
    <>
      {/* ── Cloche ─────────────────────────────────────────── */}
      <div style={{ position: 'relative' }} ref={dropdownRef}>
        <button
          onClick={handleToggle}
          style={{
            position: 'relative',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = C.surfaceAlt}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <Bell size={20} color={C.txtMid} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '2px',
              right: '2px',
              background: C.red,
              color: '#fff',
              fontSize: '9px',
              fontWeight: '700',
              borderRadius: '10px',
              minWidth: '16px',
              height: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px',
              lineHeight: 1,
            }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* ── Dropdown ───────────────────────────────────────── */}
        {open && (
          <div style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            background: C.surface,
            borderRadius: 16,
            boxShadow: C.shadowLg,
            width: '340px',
            zIndex: 1000,
            border: `1px solid ${C.border}`,
            overflow: 'hidden',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 18px',
              borderBottom: `1px solid ${C.borderXs}`,
              background: C.surfaceAlt,
            }}>
              <span style={{ fontWeight: 700, fontSize: 13, color: C.txt }}>Notifications</span>
              {pendingNotifs.length > 0 && (
                <span style={{
                  background: C.redBg,
                  color: C.red,
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 10px',
                  borderRadius: 20,
                  border: `1px solid ${C.redBd}`,
                }}>
                  {pendingNotifs.length} en attente
                </span>
              )}
            </div>

            {/* Liste */}
            <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
              {pendingNotifs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 20px', color: C.txtMute }}>
                  <div style={{ fontSize: 32, marginBottom: 10 }}>🔔</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>Aucune notification</div>
                  <div style={{ fontSize: 11, marginTop: 4 }}>Toutes vos notifications sont traitées</div>
                </div>
              ) : (
                pendingNotifs.map(notif => (
                  <div key={notif.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 18px',
                    borderBottom: `1px solid ${C.borderXs}`,
                    background: notif.statut === 'non_lue' ? C.accentGlow : C.surface,
                    transition: 'background 0.15s',
                  }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: C.blueBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <User size={16} color={C.blue} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: C.txt,
                        margin: '0 0 4px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {notif.titre}
                      </p>
                      <p style={{ fontSize: 10.5, color: C.txtMute, margin: 0 }}>
                        {formatDate(notif.created_at)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleTraiter(notif)}
                      style={{
                        background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
                        color: '#fff',
                        border: 'none',
                        borderRadius: 8,
                        padding: '6px 14px',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        flexShrink: 0,
                        transition: 'all 0.15s',
                        boxShadow: '0 2px 6px rgba(99,102,241,0.3)',
                      }}
                      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      Traiter
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════
          MODAL — Traitement reset password
      ══════════════════════════════════════════ */}
      {modalOpen && selectedNotif && (
        <div
          onClick={(e) => e.target === e.currentTarget && closeModal()}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(13,16,51,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '16px',
          }}
        >
          <div style={{
            background: C.surface,
            borderRadius: 24,
            width: '100%',
            maxWidth: '440px',
            padding: '28px 32px',
            boxShadow: C.shadowLg,
            border: `1px solid ${C.border}`,
          }}>

            {/* ── form ── */}
            {(modalStep === 'form' || modalStep === 'error') && (
              <>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    background: C.accentGlow,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto',
                  }}>
                    <Lock size={24} color={C.accent} />
                  </div>
                </div>
                <h3 style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: C.txt,
                  textAlign: 'center',
                  margin: '0 0 6px',
                }}>
                  Réinitialiser le mot de passe
                </h3>

                {/* Infos user */}
                <div style={{
                  background: C.surfaceAlt,
                  border: `1px solid ${C.border}`,
                  borderRadius: 14,
                  padding: '14px 16px',
                  margin: '20px 0',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 42,
                      height: 42,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13,
                      fontWeight: 700,
                      flexShrink: 0,
                      textTransform: 'uppercase',
                    }}>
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

                {modalStep === 'error' && (
                  <div style={{
                    background: C.redBg,
                    border: `1px solid ${C.redBd}`,
                    borderRadius: 10,
                    padding: '10px 14px',
                    color: C.red,
                    fontSize: 12,
                    marginBottom: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}>
                    <AlertCircle size={14} /> {modalError}
                  </div>
                )}

                <label style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: C.txtMid,
                  display: 'block',
                  marginBottom: 8,
                }}>
                  Nouveau mot de passe
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 6 caractères"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    autoFocus
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      paddingRight: '40px',
                      border: `1.5px solid ${C.border}`,
                      borderRadius: 12,
                      fontSize: 14,
                      fontFamily: 'monospace',
                      letterSpacing: '1px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      background: C.surfaceAlt,
                      color: C.txt,
                    }}
                    onFocus={e => e.target.style.borderColor = C.accent}
                    onBlur={e => e.target.style.borderColor = C.border}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: C.txtMute,
                      display: 'flex',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p style={{
                  fontSize: 11,
                  color: C.txtMute,
                  margin: '8px 0 20px',
                  lineHeight: 1.5,
                }}>
                  💡 Le client devra utiliser ce mot de passe pour se connecter.
                </p>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    onClick={closeModal}
                    style={{
                      flex: 1,
                      padding: '11px',
                      background: 'transparent',
                      border: `1.5px solid ${C.border}`,
                      borderRadius: 12,
                      fontSize: 13,
                      fontWeight: 600,
                      color: C.txtMid,
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = C.surfaceAlt; e.currentTarget.style.borderColor = C.accentLight; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = C.border; }}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleConfirmer}
                    disabled={newPassword.length < 6}
                    style={{
                      flex: 1,
                      padding: '11px',
                      background: newPassword.length >= 6 ? `linear-gradient(135deg, ${C.accent}, #8b5cf6)` : '#c7d2fe',
                      border: 'none',
                      borderRadius: 12,
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#fff',
                      cursor: newPassword.length >= 6 ? 'pointer' : 'not-allowed',
                      transition: 'all 0.15s',
                      boxShadow: newPassword.length >= 6 ? '0 4px 12px rgba(99,102,241,0.4)' : 'none',
                    }}
                  >
                    Confirmer
                  </button>
                </div>
              </>
            )}

            {/* ── loading ── */}
            {modalStep === 'loading' && (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{
                  width: 48,
                  height: 48,
                  border: `3px solid ${C.border}`,
                  borderTopColor: C.accent,
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                  margin: '0 auto 16px',
                }} />
                <p style={{ color: C.txtMid, fontSize: 13 }}>Mise à jour en cours...</p>
              </div>
            )}

            {/* ── success ── */}
            {modalStep === 'success' && (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: C.greenBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                }}>
                  <CheckCircle size={32} color={C.green} />
                </div>
                <h3 style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: C.txt,
                  margin: '0 0 8px',
                }}>
                  Mot de passe réinitialisé !
                </h3>
                <p style={{
                  fontSize: 12,
                  color: C.txtMid,
                  lineHeight: 1.6,
                  margin: '0 0 24px',
                }}>
                  Le mot de passe de <strong>{selectedNotif.demandeur_prenom} {selectedNotif.demandeur_nom}</strong> a été mis à jour.<br />
                  Le client peut maintenant se connecter avec le nouveau code.
                </p>
                <button
                  onClick={closeModal}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(99,102,241,0.4)',
                  }}
                >
                  Fermer
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}