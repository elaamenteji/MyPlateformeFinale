// frontend/src/pages/PartenaireDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProfileSection from '../components/ProfileSection';
import NotificationBell from '../components/NotificationBell';
import {
  LayoutDashboard, FolderKanban,
  BarChart2, UserCircle, LogOut,
  Building2, CheckCircle2,
  AlertTriangle, CircleDot, Ban,
  Calendar, Clock,
} from 'lucide-react';

const API = 'http://localhost:5000';

// ── Design Tokens (IDENTIQUE à l'admin) ─────────────────────────────────────
const C = {
  sidebarBg:   '#ffffff',
  sidebarBd:   '#e8ecf8',
  navActive:   '#1a1f35',
  navHover:    '#f6f8ff',
  accent:      '#6366f1',
  accentLight: '#818cf8',
  accentGlow:  'rgba(99,102,241,0.15)',
  bg:          '#f6f8ff',
  surface:     '#ffffff',
  surfaceAlt:  '#f8faff',
  border:      '#e8ecf8',
  borderXs:    '#f0f3ff',
  txt:         '#0d1033',
  txtMid:      '#4b5280',
  txtMute:     '#9399b8',
  txtLight:    '#c8cce8',
  green:       '#10b981', greenBg: '#ecfdf5', greenBd: '#a7f3d0',
  amber:       '#f59e0b', amberBg: '#fffbeb', amberBd: '#fcd34d',
  red:         '#ef4444', redBg:   '#fef2f2', redBd:   '#fecaca',
  blue:        '#3b82f6', blueBg:  '#eff6ff', blueBd:  '#bfdbfe',
  purple:      '#8b5cf6', purpleBg:'#f5f3ff', purpleBd:'#ddd6fe',
  shadow:      '0 1px 3px rgba(13,16,51,0.06), 0 1px 2px rgba(13,16,51,0.04)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
  shadowLg:    '0 8px 32px rgba(13,16,51,0.12)',
};

// ── Configs ──────────────────────────────────────────────────────────────────
const STATUS_CFG = {
  on_track:  { label: 'En cours',  color: C.green,  bg: C.greenBg,  border: C.greenBd,  icon: <CircleDot size={11} color={C.green} /> },
  at_risk:   { label: 'À risque',  color: C.amber,  bg: C.amberBg,  border: C.amberBd,  icon: <AlertTriangle size={11} color={C.amber} /> },
  off_track: { label: 'En retard', color: C.red,    bg: C.redBg,    border: C.redBd,    icon: <Ban size={11} color={C.red} /> },
  done:      { label: 'Terminé',   color: C.purple, bg: C.purpleBg, border: C.purpleBd, icon: <CheckCircle2 size={11} color={C.purple} /> },
};

const DEPT_COLORS = {
  Production: { color: C.green,  bg: C.greenBg  },
  Commercial: { color: C.blue,   bg: C.blueBg   },
  RH:         { color: C.purple, bg: C.purpleBg },
  Logistique: { color: C.amber,  bg: C.amberBg  },
};

const initiales = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  return Math.ceil((new Date(dateStr) - Date.now()) / 86400000);
};

// ── Composants réutilisables ─────────────────────────────────────────────────
const StatutPill = ({ status }) => {
  const s = STATUS_CFG[status] || STATUS_CFG.on_track;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {s.icon}{s.label}
    </span>
  );
};

// ── KPIs Page ────────────────────────────────────────────────────────────────
const KpisPage = ({ token }) => {
  const [kpis, setKpis] = useState({});
  const [periodes, setPeriodes] = useState([]);
  const [periode, setPeriode] = useState('2026-04');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/partenaire/kpis/periodes`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => setPeriodes(r.data.data || [])).catch(() => {});
  }, [token]);

  useEffect(() => {
    setLoading(true);
    axios.get(`${API}/api/partenaire/kpis?periode=${periode}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => setKpis(r.data.data || {})).catch(() => {}).finally(() => setLoading(false));
  }, [periode, token]);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: C.txtMid }}>Période :</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {periodes.map(p => (
            <button key={p} onClick={() => setPeriode(p)} style={{
              padding: '5px 14px', fontSize: 12, fontWeight: periode === p ? 600 : 400,
              border: `1.5px solid ${periode === p ? C.accent : C.border}`,
              borderRadius: 20, cursor: 'pointer',
              background: periode === p ? C.accentGlow : C.surface,
              color: periode === p ? C.accent : C.txtMid,
              transition: 'all 0.15s',
            }}>{p}</button>
          ))}
        </div>
      </div>

      {Object.keys(kpis).length === 0
        ? <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Aucun KPI pour cette période.</div>
        : Object.entries(kpis).map(([dept, items]) => {
          const dc = DEPT_COLORS[dept] || { color: C.accent, bg: C.accentGlow };
          return (
            <div key={dept} style={{ marginBottom: 20 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 15px', borderRadius: 20, background: dc.bg, color: dc.color, fontSize: 12, fontWeight: 700, marginBottom: 12, border: `1px solid ${dc.color}30` }}>
                <Building2 size={13} /> {dept}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                {items.map(kpi => (
                  <div key={kpi.id} style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, padding: '18px 20px', boxShadow: C.shadow }}>
                    <div style={{ fontSize: 11.5, color: C.txtMute, marginBottom: 8 }}>{kpi.indicateur}</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                      <span style={{ fontSize: 28, fontWeight: 700, color: dc.color }}>{parseFloat(kpi.valeur).toLocaleString('fr-TN')}</span>
                      <span style={{ fontSize: 12, color: C.txtMute }}>{kpi.unite}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      }
    </div>
  );
};

// ── Projets Page ─────────────────────────────────────────────────────────────
const ProjetsPage = ({ token }) => {
  const [projets, setProjets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/partenaire/mes-projets`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => setProjets(r.data.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>;

  const stats = {
    total:   projets.length,
    enCours: projets.filter(p => p.last_update_status === 'on_track').length,
    aRisque: projets.filter(p => p.last_update_status === 'at_risk').length,
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
        {[
          { label: 'Total projets', value: stats.total,   color: C.accent, bg: C.accentGlow, border: C.accentLight },
          { label: 'En cours',      value: stats.enCours, color: C.green,  bg: C.greenBg,    border: C.greenBd },
          { label: 'À risque',      value: stats.aRisque, color: C.amber,  bg: C.amberBg,    border: C.amberBd },
        ].map((c, i) => (
          <div key={i} style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 16, padding: '20px 22px', border: `1px solid ${c.border}`, boxShadow: C.shadow }}>
            <div style={{ fontSize: 34, fontWeight: 800, color: c.color, marginBottom: 4 }}>{c.value}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: c.color }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '10px 22px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
          {['PROJET', 'RÔLE', 'DÉBUT', 'FIN', 'STATUT'].map(h => (
            <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>{h}</span>
          ))}
        </div>
        {projets.length === 0
          ? <div style={{ padding: '48px', textAlign: 'center', color: C.txtMute, fontSize: 13 }}>Aucun projet associé.</div>
          : projets.map(p => (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '14px 22px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>{p.name}</div>
                {p.description && <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 280 }}>{p.description}</div>}
              </div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{p.role_projet || '—'}</div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{fmtDate(p.date_start)}</div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{fmtDate(p.date_fin)}</div>
              <StatutPill status={p.last_update_status} />
            </div>
          ))
        }
      </div>
    </div>
  );
};

// ── Planning Page ─────────────────────────────────────────────────────────────
const PlanningPage = ({ token }) => {
  const [projets, setProjets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/partenaire/mes-projets`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => setProjets(r.data.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>;

  const sorted = [...projets].sort((a, b) => new Date(a.date_fin) - new Date(b.date_fin));
  const enRetard = sorted.filter(p => daysUntil(p.date_fin) < 0);
  const urgent   = sorted.filter(p => daysUntil(p.date_fin) >= 0 && daysUntil(p.date_fin) <= 7);
  const normal   = sorted.filter(p => daysUntil(p.date_fin) > 7);

  const Section = ({ title, items, colorKey }) => items.length === 0 ? null : (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: C[colorKey], letterSpacing: '0.7px', marginBottom: 10, textTransform: 'uppercase' }}>{title}</div>
      {items.map(p => {
        const d = daysUntil(p.date_fin);
        const cfg = d < 0
          ? { bg: C.redBg,   border: C.redBd,   tag: 'En retard',   tagColor: C.red   }
          : d <= 7
          ? { bg: C.amberBg, border: C.amberBd, tag: `J-${d}`,      tagColor: C.amber }
          : { bg: C.blueBg,  border: C.blueBd,  tag: `J-${d}`,      tagColor: C.blue  };
        return (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px', borderRadius: 12, background: cfg.bg, border: `1px solid ${cfg.border}`, marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Clock size={15} color={cfg.tagColor} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>{p.name}</div>
                <div style={{ fontSize: 11, color: C.txtMute, marginTop: 2 }}>
                  Début : {fmtDate(p.date_start)} · Fin : {fmtDate(p.date_fin)}
                  {p.role_projet && <span style={{ marginLeft: 8, fontWeight: 600, color: C.txtMid }}>· {p.role_projet}</span>}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <StatutPill status={p.last_update_status} />
              <span style={{ fontSize: 12, fontWeight: 700, color: cfg.tagColor, background: C.surface, padding: '4px 12px', borderRadius: 20, border: `1px solid ${cfg.border}` }}>{cfg.tag}</span>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div>
      {enRetard.length === 0 && urgent.length === 0 && normal.length === 0
        ? <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Aucun projet planifié.</div>
        : <>
          <Section title="⚠ En retard" items={enRetard} colorKey="red" />
          <Section title="🔔 Échéance proche — 7 jours" items={urgent} colorKey="amber" />
          <Section title="📅 Planifiés" items={normal} colorKey="txtMid" />
        </>
      }
    </div>
  );
};

// ── Notifications Page ────────────────────────────────────────────────────────
const NotificationsPage = ({ token }) => {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/notifications`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => setNotifs(r.data.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  const markRead = async (id) => {
    await axios.patch(`${API}/api/notifications/${id}/read`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAll = async () => {
    await axios.patch(`${API}/api/notifications/read-all`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>;

  const unread = notifs.filter(n => !n.is_read).length;

  const typeCfg = (type) => ({
    urgent:  { bg: C.redBg,    border: C.redBd,    color: C.red,    dot: C.red    },
    warning: { bg: C.amberBg,  border: C.amberBd,  color: C.amber,  dot: C.amber  },
    info:    { bg: C.blueBg,   border: C.blueBd,   color: C.blue,   dot: C.blue   },
    success: { bg: C.greenBg,  border: C.greenBd,  color: C.green,  dot: C.green  },
  }[type] || { bg: C.surfaceAlt, border: C.border, color: C.txtMid, dot: C.txtMute });

  return (
    <div>
      {unread > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <span style={{ fontSize: 12, color: C.txtMute }}>{unread} non lue{unread > 1 ? 's' : ''}</span>
          <button onClick={markAll} style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, background: C.accentGlow, color: C.accent, border: `1.5px solid ${C.accent}`, borderRadius: 10, cursor: 'pointer' }}>
            Tout marquer comme lu
          </button>
        </div>
      )}

      {notifs.length === 0
        ? <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Aucune notification.</div>
        : notifs.map(n => {
          const cfg = typeCfg(n.type);
          return (
            <div key={n.id} onClick={() => !n.is_read && markRead(n.id)} style={{
              display: 'flex', alignItems: 'flex-start', gap: 14,
              padding: '14px 18px', borderRadius: 12, marginBottom: 8,
              background: n.is_read ? C.surface : cfg.bg,
              border: `1px solid ${n.is_read ? C.border : cfg.border}`,
              cursor: n.is_read ? 'default' : 'pointer',
              opacity: n.is_read ? 0.7 : 1,
              transition: 'all 0.15s',
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: n.is_read ? C.txtLight : cfg.dot, flexShrink: 0, marginTop: 5 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: n.is_read ? 500 : 700, color: C.txt }}>{n.message || n.titre}</div>
                {n.description && <div style={{ fontSize: 11, color: C.txtMute, marginTop: 3 }}>{n.description}</div>}
                <div style={{ fontSize: 10, color: C.txtMute, marginTop: 5 }}>{fmtDate(n.created_at)}</div>
              </div>
              {!n.is_read && (
                <span style={{ fontSize: 10, fontWeight: 700, color: cfg.color, background: C.surface, padding: '3px 8px', borderRadius: 20, border: `1px solid ${cfg.border}`, flexShrink: 0 }}>Nouveau</span>
              )}
            </div>
          );
        })
      }
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// MAIN PartenaireDashboard
// ══════════════════════════════════════════════════════════════
const PartenaireDashboard = () => {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState('dashboard');
  const [hoveredNav, setHoveredNav] = useState(null);
  const [kpisSnap, setKpisSnap] = useState({});
  const [projCount, setProjCount] = useState(0);
  const [projetsRecents, setProjetsRecents] = useState([]);

  useEffect(() => {
    axios.get(`${API}/api/partenaire/kpis?periode=2026-04`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setKpisSnap(r.data.data || {})).catch(() => {});
    axios.get(`${API}/api/partenaire/mes-projets`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => {
        const data = r.data.data || [];
        setProjCount(data.length);
        setProjetsRecents(data.slice(0, 5));
      }).catch(() => {});
  }, [token]);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const navItems = [
    { id: 'dashboard',      label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
    { id: 'projets',        label: 'Mes Projets',     icon: <FolderKanban size={16} /> },
    { id: 'kpis',           label: 'KPIs',            icon: <BarChart2 size={16} /> },
    { id: 'planning',  label: 'Planning',    icon: <Calendar size={16} /> },
    { id: 'profil',    label: 'Mon Profil',  icon: <UserCircle size={16} /> },
  ];

  const pageTitle = {
    dashboard:     'Tableau de bord',
    projets:       'Mes Projets',
    kpis:          'KPIs Départementaux',
    planning:  'Planning & Délais',
    profil:    'Mon Profil',
  };

  const allKpis = Object.values(kpisSnap).flat().slice(0, 6);

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #c8cce8; border-radius: 10px; }
      `}</style>

      <div style={{ display: 'flex', height: '100vh', fontFamily: "'Segoe UI', system-ui, sans-serif", background: C.bg }}>

        {/* ━━━━ Sidebar ━━━━ */}
        <div style={{ width: 240, background: C.sidebarBg, display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'relative' }}>
          <div style={{ position: 'absolute', top: -40, left: '50%', transform: 'translateX(-50%)', width: 200, height: 200, background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />

          <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${C.sidebarBd}` }}>
            <img src="/logo_mitech.png" style={{ height: 52, width: 'auto', objectFit: 'contain' }} onError={e => e.target.style.display = 'none'} alt="Mitech" />
          </div>

          <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#c8cce8', letterSpacing: '1.2px', padding: '0 8px', marginBottom: 10 }}>NAVIGATION</div>
            {navItems.map(item => {
              const isActive = activePage === item.id;
              return (
                <div key={item.id}
                  onClick={() => setActivePage(item.id)}
                  onMouseEnter={() => setHoveredNav(item.id)}
                  onMouseLeave={() => setHoveredNav(null)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, cursor: 'pointer', marginBottom: 4, fontSize: 13, fontWeight: isActive ? 600 : 400, transition: 'all 0.15s',
                    color: isActive ? '#fff' : '#9399b8',
                    background: isActive ? `linear-gradient(135deg, ${C.accent}, #8b5cf6)` : hoveredNav === item.id ? '#f6f8ff' : 'transparent',
                    boxShadow: isActive ? '0 4px 12px rgba(99,102,241,0.4)' : 'none',
                  }}>
                  <span style={{ opacity: isActive ? 1 : 0.6 }}>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.badge > 0 && (
                    <span style={{ background: C.red, color: '#fff', fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 20, minWidth: 18, textAlign: 'center' }}>
                      {item.badge}
                    </span>
                  )}
                </div>
              );
            })}
          </nav>

          <div style={{ padding: '14px 12px', borderTop: `1px solid ${C.sidebarBd}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, background: 'rgba(99,102,241,0.05)', marginBottom: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {initiales(user?.nom, user?.prenom)}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: C.txt, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.prenom} {user?.nom}</div>
                <div style={{ fontSize: 10, color: C.txtMute }}>Partenaire</div>
              </div>
            </div>
            <button onClick={handleLogout} style={{ width: '100%', padding: '9px', background: '#fef2f2', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: 'all 0.15s' }}>
              <LogOut size={13} /> Déconnexion
            </button>
          </div>
        </div>

        {/* ━━━━ Main Content ━━━━ */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

          {/* Topbar */}
          <div style={{ background: C.surface, padding: '14px 28px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 0 rgba(13,16,51,0.04)' }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>{pageTitle[activePage]}</div>
              <div style={{ fontSize: 11, color: C.txtMute, marginTop: 1 }}>{new Date().toLocaleDateString('fr-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
            </div>
            <NotificationBell userRole="partenaire" />
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>

            {activePage === 'dashboard' && (
              <>
                {/* ── KPI Cards row ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                  {[
                    { label: 'Projets actifs',    value: projetsRecents.filter(p => p.last_update_status === 'on_track').length, color: C.green,  bg: C.greenBg,  icon: <CircleDot size={18} color={C.green} /> },
                    { label: 'À risque',           value: projetsRecents.filter(p => p.last_update_status === 'at_risk').length,  color: C.amber,  bg: C.amberBg,  icon: <AlertTriangle size={18} color={C.amber} /> },
                    { label: 'Tâches complétées',  value: projetsRecents.reduce((s, p) => s + (p.taches_done || 0), 0),           color: C.purple, bg: C.purpleBg, icon: <CheckCircle2 size={18} color={C.purple} /> },
                    { label: 'Tâches en retard',   value: projetsRecents.filter(p => p.last_update_status === 'off_track').length, color: C.red,    bg: C.redBg,    icon: <Ban size={18} color={C.red} /> },
                  ].map((c, i) => (
                    <div key={i} style={{ background: `linear-gradient(135deg, ${c.color}18, ${c.bg})`, borderRadius: 16, padding: '20px 22px', border: `1px solid ${c.color}30`, boxShadow: C.shadow, display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: C.shadow, flexShrink: 0 }}>
                        {c.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: 30, fontWeight: 800, color: c.color, lineHeight: 1 }}>{c.value}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: c.color, marginTop: 4 }}>{c.label}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Bottom row: KPIs + Projets récents ── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

                  {/* Aperçu KPIs */}
                  <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
                    <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Aperçu KPIs</span>
                      <span onClick={() => setActivePage('kpis')} style={{ fontSize: 12, color: C.accent, cursor: 'pointer', fontWeight: 600 }}>Voir tous →</span>
                    </div>
                    <div style={{ padding: '16px 20px' }}>
                      {allKpis.length === 0
                        ? <div style={{ textAlign: 'center', padding: '40px 0', color: C.txtMute, fontSize: 13 }}>Aucun KPI disponible.</div>
                        : allKpis.slice(0, 4).map((kpi, i) => {
                          const dc = DEPT_COLORS[kpi.departement] || { color: C.accent, bg: C.accentGlow };
                          return (
                            <div key={kpi.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < 3 ? `1px solid ${C.borderXs}` : 'none' }}>
                              <div>
                                <div style={{ fontSize: 12, fontWeight: 600, color: C.txt }}>{kpi.indicateur}</div>
                                <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2 }}>{kpi.departement}</div>
                              </div>
                              <div style={{ fontSize: 20, fontWeight: 700, color: dc.color }}>
                                {parseFloat(kpi.valeur).toLocaleString('fr-TN')}
                                <span style={{ fontSize: 10, color: C.txtMute, marginLeft: 3 }}>{kpi.unite}</span>
                              </div>
                            </div>
                          );
                        })
                      }
                    </div>
                  </div>

                  {/* Projets récents */}
                  <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
                    <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Projets récents</span>
                      <span onClick={() => setActivePage('projets')} style={{ fontSize: 12, color: C.accent, cursor: 'pointer', fontWeight: 600 }}>Voir tous →</span>
                    </div>
                    <div style={{ padding: '8px 0' }}>
                      {projetsRecents.length === 0
                        ? <div style={{ textAlign: 'center', padding: '40px 0', color: C.txtMute, fontSize: 13 }}>Aucun projet.</div>
                        : projetsRecents.map(p => (
                          <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                              <div style={{ width: 34, height: 34, borderRadius: 10, background: C.accentGlow, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <FolderKanban size={15} color={C.accent} />
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13, fontWeight: 600, color: C.txt, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{p.name}</div>
                                <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2 }}>
                                  Fin : {fmtDate(p.date_fin)}
                                  {p.taches_done !== undefined && ` · ${p.taches_done}/${p.taches_total || '?'} tâches`}
                                </div>
                              </div>
                            </div>
                            <StatutPill status={p.last_update_status} />
                          </div>
                        ))
                      }
                    </div>
                  </div>

                </div>
              </>
            )}

            {activePage === 'projets'       && <ProjetsPage       token={token} />}
            {activePage === 'kpis'          && <KpisPage          token={token} />}
            {activePage === 'planning' && <PlanningPage token={token} />}
            {activePage === 'profil' && <ProfileSection accentColor={C.accent} showPasswordTab={false} adminOnly={true} />}           </div>
        </div>
      </div>
    </>
  );
};

export default PartenaireDashboard;