// frontend/src/pages/PartenaireDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProfileSection from '../components/ProfileSection';
import NotificationBell from '../components/NotificationBell';
import {
  LayoutDashboard, FolderKanban, FileText,
  BarChart2, UserCircle, LogOut,
  Download, Building2, CheckCircle2,
  AlertTriangle, CircleDot, Ban, Eye, EyeOff,
} from 'lucide-react';

const API = 'http://localhost:5000';

// ── Design Tokens (IDENTIQUE à l'admin) ──────────────────────────────────────────────
const C = {
  // Sidebar
  sidebarBg:   '#ffffff',
  sidebarBd:   '#e8ecf8',
  navActive:   '#1a1f35',
  navHover:    '#f6f8ff',
  accent:      '#6366f1',
  accentLight: '#818cf8',
  accentGlow:  'rgba(99,102,241,0.15)',

  // Main content
  bg:          '#f6f8ff',
  surface:     '#ffffff',
  surfaceAlt:  '#f8faff',
  border:      '#e8ecf8',
  borderXs:    '#f0f3ff',

  // Text
  txt:         '#0d1033',
  txtMid:      '#4b5280',
  txtMute:     '#9399b8',
  txtLight:    '#c8cce8',

  // Status colors
  green:       '#10b981', greenBg: '#ecfdf5', greenBd: '#a7f3d0',
  amber:       '#f59e0b', amberBg: '#fffbeb', amberBd: '#fcd34d',
  red:         '#ef4444', redBg:   '#fef2f2', redBd:   '#fecaca',
  blue:        '#3b82f6', blueBg:  '#eff6ff', blueBd:  '#bfdbfe',
  purple:      '#8b5cf6', purpleBg:'#f5f3ff', purpleBd:'#ddd6fe',

  shadow:      '0 1px 3px rgba(13,16,51,0.06), 0 1px 2px rgba(13,16,51,0.04)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
  shadowLg:    '0 8px 32px rgba(13,16,51,0.12)',
};

// ── Configurations (adaptées pour partenaire) ───────────────────────────────────────
const STATUS_CFG = {
  on_track:  { label: 'En cours',  color: C.green,  bg: C.greenBg,  border: C.greenBd,  icon: <CircleDot size={11} color={C.green} /> },
  at_risk:   { label: 'À risque',  color: C.amber,  bg: C.amberBg,  border: C.amberBd,  icon: <AlertTriangle size={11} color={C.amber} /> },
  off_track: { label: 'En retard', color: C.red,    bg: C.redBg,    border: C.redBd,    icon: <Ban size={11} color={C.red} /> },
  done:      { label: 'Terminé',   color: C.purple, bg: C.purpleBg, border: C.purpleBd,  icon: <CheckCircle2 size={11} color={C.purple} /> },
};

const TYPE_CFG = {
  plan:      { label: 'Plan',      color: C.blue,   bg: C.blueBg,   border: C.blueBd   },
  rapport:   { label: 'Rapport',   color: C.green,  bg: C.greenBg,  border: C.greenBd  },
  technique: { label: 'Technique', color: C.purple, bg: C.purpleBg, border: C.purpleBd },
  autre:     { label: 'Autre',     color: C.amber,  bg: C.amberBg,  border: C.amberBd  },
};

const DEPT_COLORS = {
  Production: { color: C.green,  bg: C.greenBg  },
  Commercial: { color: C.blue,   bg: C.blueBg   },
  RH:         { color: C.purple, bg: C.purpleBg },
  Logistique: { color: C.amber,  bg: C.amberBg  },
};

const initiales = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

// ── Composants réutilisables (même style que l'admin) ────────────────────────────────
const Badge = ({ config }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 5,
    padding: '3px 10px', borderRadius: 20,
    fontSize: 10, fontWeight: 700,
    background: config.bg, color: config.color,
    border: `1px solid ${config.border}`,
  }}>{config.icon || config.label}</span>
);

const StatutPill = ({ status }) => {
  const s = STATUS_CFG[status] || STATUS_CFG.on_track;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {s.icon}
      {s.label}
    </span>
  );
};

// ── KPIs Page ────────────────────────────────────────────────────────────────────────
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
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 7,
                padding: '5px 15px', borderRadius: 20,
                background: dc.bg, color: dc.color,
                fontSize: 12, fontWeight: 700, marginBottom: 12,
                border: `1px solid ${dc.color}30`,
              }}>
                <Building2 size={13} /> {dept}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                {items.map(kpi => (
                  <div key={kpi.id} style={{
                    background: C.surface, borderRadius: 16,
                    border: `1px solid ${C.border}`, padding: '18px 20px',
                    boxShadow: C.shadow,
                  }}>
                    <div style={{ fontSize: 11.5, color: C.txtMute, marginBottom: 8 }}>{kpi.indicateur}</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                      <span style={{ fontSize: 28, fontWeight: 700, color: dc.color }}>
                        {parseFloat(kpi.valeur).toLocaleString('fr-TN')}
                      </span>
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

// ── Documents Page ──────────────────────────────────────────────────────────────────
const DocumentsPage = ({ token }) => {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtre, setFiltre] = useState('tous');

  useEffect(() => {
    axios.get(`${API}/api/partenaire/documents`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => setDocs(r.data.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  const filtered = filtre === 'tous' ? docs : docs.filter(d => d.type_doc === filtre);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>;

  const filterOptions = [
    { key: 'tous', label: 'Tous' },
    { key: 'plan', label: 'Plans' },
    { key: 'rapport', label: 'Rapports' },
    { key: 'technique', label: 'Techniques' },
    { key: 'autre', label: 'Autres' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {filterOptions.map(f => (
          <button key={f.key} onClick={() => setFiltre(f.key)} style={{
            padding: '6px 16px', fontSize: 12,
            fontWeight: filtre === f.key ? 700 : 500,
            border: `1.5px solid ${filtre === f.key ? C.accent : C.border}`,
            borderRadius: 20, cursor: 'pointer',
            background: filtre === f.key ? C.accentGlow : C.surface,
            color: filtre === f.key ? C.accent : C.txtMid,
            transition: 'all 0.15s',
          }}>
            {f.label}
            <span style={{ opacity: 0.6, marginLeft: 4 }}>
              ({f.key === 'tous' ? docs.length : docs.filter(d => d.type_doc === f.key).length})
            </span>
          </button>
        ))}
      </div>

      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1fr 1fr 1fr', padding: '10px 22px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
          {['DOCUMENT', 'TYPE', 'PROJET', 'DATE', 'ACTION'].map(h => (
            <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>{h}</span>
          ))}
        </div>
        {filtered.length === 0
          ? <div style={{ padding: '48px', textAlign: 'center', color: C.txtMute, fontSize: 13 }}>Aucun document.</div>
          : filtered.map(doc => (
            <div key={doc.id} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1fr 1fr 1fr', padding: '14px 22px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>{doc.titre}</div>
                {doc.description && <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2 }}>{doc.description}</div>}
              </div>
              <Badge config={TYPE_CFG[doc.type_doc] || TYPE_CFG.autre} />
              <div style={{ fontSize: 11, color: C.txtMid }}>{doc.projet_name || '—'}</div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{fmtDate(doc.created_at)}</div>
              <a href={`${API}${doc.fichier_url}`} target="_blank" rel="noreferrer"
                style={{ padding: '5px 12px', borderRadius: 9, border: `1.5px solid ${C.border}`, background: C.surface, cursor: 'pointer', fontSize: 11, fontWeight: 600, color: C.accent, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, transition: 'all 0.15s', width: 'fit-content' }}
                onMouseEnter={e => { e.currentTarget.style.background = C.accentGlow; e.currentTarget.style.borderColor = C.accent; }}
                onMouseLeave={e => { e.currentTarget.style.background = C.surface; e.currentTarget.style.borderColor = C.border; }}>
                <Download size={12} /> Télécharger
              </a>
            </div>
          ))
        }
      </div>
    </div>
  );
};

// ── Projets Page ─────────────────────────────────────────────────────────────────────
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
    total: projets.length,
    enCours: projets.filter(p => p.last_update_status === 'on_track').length,
    aRisque: projets.filter(p => p.last_update_status === 'at_risk').length,
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
        {[
          { label: 'Total projets', value: stats.total, color: C.accent, bg: C.accentGlow, border: C.accentLight },
          { label: 'En cours', value: stats.enCours, color: C.green, bg: C.greenBg, border: C.greenBd },
          { label: 'À risque', value: stats.aRisque, color: C.amber, bg: C.amberBg, border: C.amberBd },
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

// ══════════════════════════════════════════════════════════════
// MAIN PartenaireDashboard (style identique à l'admin)
// ══════════════════════════════════════════════════════════════
const PartenaireDashboard = () => {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState('dashboard');
  const [hoveredNav, setHoveredNav] = useState(null);
  const [kpisSnap, setKpisSnap] = useState({});
  const [docsCount, setDocsCount] = useState(0);
  const [projCount, setProjCount] = useState(0);

  useEffect(() => {
    axios.get(`${API}/api/partenaire/kpis?periode=2026-04`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setKpisSnap(r.data.data || {})).catch(() => {});
    axios.get(`${API}/api/partenaire/documents`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setDocsCount((r.data.data || []).length)).catch(() => {});
    axios.get(`${API}/api/partenaire/mes-projets`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setProjCount((r.data.data || []).length)).catch(() => {});
  }, [token]);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
    { id: 'projets',   label: 'Mes Projets',     icon: <FolderKanban size={16} /> },
    { id: 'documents', label: 'Documents',       icon: <FileText size={16} /> },
    { id: 'kpis',      label: 'KPIs',            icon: <BarChart2 size={16} /> },
    { id: 'profil',    label: 'Mon Profil',      icon: <UserCircle size={16} /> },
  ];

  const pageTitle = {
    dashboard: 'Tableau de bord',
    projets:   'Mes Projets',
    documents: 'Documents Techniques',
    kpis:      'KPIs Départementaux',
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

        {/* ━━━━ Sidebar (IDENTIQUE à l'admin) ━━━━ */}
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
                  {item.label}
                </div>
              );
            })}
          </nav>

          <div style={{ padding: '14px 12px', borderTop: `1px solid ${C.sidebarBd}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, background: 'rgba(99,102,241,0.05)', marginBottom: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{initiales(user?.nom, user?.prenom)}</div>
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

          {/* Topbar (identique à l'admin) */}
          <div style={{ background: C.surface, padding: '14px 28px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 0 rgba(13,16,51,0.04)' }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>{pageTitle[activePage]}</div>
              <div style={{ fontSize: 11, color: C.txtMute, marginTop: 1 }}>{new Date().toLocaleDateString('fr-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
            </div>
            <NotificationBell />
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>

            {activePage === 'dashboard' && (
              <>
                {/* KPI Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
                  {[
                    { label: 'Projets associés', value: projCount, color: C.accent, bg: C.accentGlow, icon: <FolderKanban size={18} color={C.accent} /> },
                    { label: 'Documents', value: docsCount, color: C.green, bg: C.greenBg, icon: <FileText size={18} color={C.green} /> },
                    { label: 'Départements KPI', value: Object.keys(kpisSnap).length, color: C.purple, bg: C.purpleBg, icon: <BarChart2 size={18} color={C.purple} /> },
                  ].map((c, i) => (
                    <div key={i} style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 16, padding: '20px 22px', border: `1px solid ${c.color}30`, boxShadow: C.shadow, display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ width: 48, height: 48, borderRadius: 14, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: C.shadow }}>
                        {c.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: 34, fontWeight: 800, color: c.color }}>{c.value}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: c.color }}>{c.label}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* KPIs Snapshot */}
                {allKpis.length > 0 && (
                  <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
                    <div style={{ padding: '16px 24px', borderBottom: `1px solid ${C.borderXs}`, fontSize: 14, fontWeight: 700, color: C.txt }}>
                      KPIs — Avril 2026
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                      {allKpis.map((kpi, i) => {
                        const dc = DEPT_COLORS[kpi.departement] || { color: C.accent, bg: C.accentGlow };
                        return (
                          <div key={kpi.id} style={{
                            padding: '16px 22px',
                            borderRight: i % 3 !== 2 ? `1px solid ${C.borderXs}` : 'none',
                            borderBottom: i < 3 ? `1px solid ${C.borderXs}` : 'none',
                          }}>
                            <div style={{ fontSize: 10, fontWeight: 600, color: C.txtMute, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{kpi.departement}</div>
                            <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 4 }}>{kpi.indicateur}</div>
                            <div style={{ fontSize: 24, fontWeight: 700, color: dc.color }}>
                              {parseFloat(kpi.valeur).toLocaleString('fr-TN')}
                              <span style={{ fontSize: 11, fontWeight: 400, color: C.txtMute, marginLeft: 5 }}>{kpi.unite}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {activePage === 'projets' && <ProjetsPage token={token} />}
            {activePage === 'documents' && <DocumentsPage token={token} />}
            {activePage === 'kpis' && <KpisPage token={token} />}
            {activePage === 'profil' && <ProfileSection accentColor={C.accent} showPasswordTab={true} />}
          </div>
        </div>
      </div>
    </>
  );
};

export default PartenaireDashboard;