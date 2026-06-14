// frontend/src/pages/PartenaireDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProfileSection from '../components/ProfileSection';
import NotificationBell from '../components/NotificationBell';
import SuiviProjetsPartenaire from '../components/SuiviProjetsPartenaire';
import {
  LayoutDashboard, FolderKanban,
  BarChart2, UserCircle, LogOut,
  Building2, CheckCircle2,
  AlertTriangle, CircleDot, Ban,
  TrendingUp, Target, Activity,
  ArrowRight,
} from 'lucide-react';

const API = 'http://localhost:5000';

// ── Design Tokens ─────────────────────────────────────────────
const C = {
  sidebarBg:   '#ffffff',
  sidebarBd:   '#e8ecf8',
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
  teal:        '#14b8a6', tealBg:  '#f0fdfa', tealBd:  '#99f6e4',
  shadow:      '0 1px 3px rgba(13,16,51,0.06), 0 1px 2px rgba(13,16,51,0.04)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
  shadowLg:    '0 8px 32px rgba(13,16,51,0.12)',
};

const STATUS_CFG = {
  on_track:  { label: 'En cours',  color: C.teal,   bg: C.tealBg,   border: C.tealBd,   icon: <CircleDot size={11} color={C.teal} />      },
  at_risk:   { label: 'À risque',  color: C.amber,  bg: C.amberBg,  border: C.amberBd,  icon: <AlertTriangle size={11} color={C.amber} />  },
  off_track: { label: 'En retard', color: C.red,    bg: C.redBg,    border: C.redBd,    icon: <Ban size={11} color={C.red} />              },
  done:      { label: 'Terminé',   color: C.green,  bg: C.greenBg,  border: C.greenBd,  icon: <CheckCircle2 size={11} color={C.green} />   },
};

const DEPT_COLORS = {
  Production: { color: C.green,  bg: C.greenBg  },
  Commercial: { color: C.blue,   bg: C.blueBg   },
  RH:         { color: C.purple, bg: C.purpleBg },
  Logistique: { color: C.amber,  bg: C.amberBg  },
};

const initiales = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();
const fmtDate   = (d) => d ? new Date(d).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const StatutPill = ({ status }) => {
  const s = STATUS_CFG[status] || STATUS_CFG.on_track;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {s.icon}{s.label}
    </span>
  );
};

// ── KPIs Page ─────────────────────────────────────────────────
const KpisPage = ({ token }) => {
  const [kpis, setKpis]       = useState({});
  const [periodes, setPeriodes] = useState([]);
  const [periode, setPeriode]  = useState('');
  const [loading, setLoading]  = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/partenaire/kpis/periodes`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => {
        const p = r.data.data || [];
        setPeriodes(p);
        if (p.length > 0) setPeriode(p[p.length - 1]);
      }).catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!periode) return;
    setLoading(true);
    axios.get(`${API}/api/partenaire/kpis?periode=${periode}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setKpis(r.data.data || {}))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [periode, token]);

  const allKpisFlat = Object.values(kpis).flat();
  const totalKpis   = allKpisFlat.length;
  const depts       = Object.keys(kpis);

  return (
    <div>
      {/* Header avec stats rapides */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { label: 'Départements',    value: depts.length,  color: C.accent, bg: C.accentGlow, icon: <Building2 size={16} color={C.accent} />   },
          { label: 'Indicateurs',     value: totalKpis,     color: C.blue,   bg: C.blueBg,     icon: <BarChart2 size={16} color={C.blue} />      },
          { label: 'Période active',  value: periode || '—', color: C.teal, bg: C.tealBg,      icon: <Activity size={16} color={C.teal} />       },
        ].map((c, i) => (
          <div key={i} style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 14, padding: '14px 18px', border: `1px solid ${c.color}30`, boxShadow: C.shadow, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: C.shadow, flexShrink: 0 }}>
              {c.icon}
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: c.color, lineHeight: 1 }}>{c.value}</div>
              <div style={{ fontSize: 11, fontWeight: 600, color: c.color, marginTop: 3, opacity: 0.8 }}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Sélecteur de période */}
      <div style={{ background: C.surface, borderRadius: 14, padding: '12px 16px', marginBottom: 20, border: `1px solid ${C.border}`, boxShadow: C.shadow, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, whiteSpace: 'nowrap' }}>Période :</span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {periodes.map(p => (
            <button key={p} onClick={() => setPeriode(p)} style={{
              padding: '5px 14px', fontSize: 12, fontWeight: periode === p ? 700 : 400,
              border: `1.5px solid ${periode === p ? C.accent : C.border}`,
              borderRadius: 20, cursor: 'pointer',
              background: periode === p ? C.accentGlow : C.surface,
              color: periode === p ? C.accent : C.txtMid,
              transition: 'all 0.15s',
            }}>{p}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>
      ) : Object.keys(kpis).length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Aucun KPI pour cette période.</div>
      ) : Object.entries(kpis).map(([dept, items]) => {
        const dc = DEPT_COLORS[dept] || { color: C.accent, bg: C.accentGlow };
        const maxVal = Math.max(...items.map(k => parseFloat(k.valeur) || 0));
        return (
          <div key={dept} style={{ marginBottom: 24 }}>
            {/* Header département */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 15px', borderRadius: 20, background: dc.bg, color: dc.color, fontSize: 12, fontWeight: 700, border: `1px solid ${dc.color}30` }}>
                <Building2 size={13} /> {dept}
              </div>
              <div style={{ flex: 1, height: 1, background: C.border }} />
              <span style={{ fontSize: 11, color: C.txtMute }}>{items.length} indicateur{items.length > 1 ? 's' : ''}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              {items.map(kpi => {
                const val = parseFloat(kpi.valeur) || 0;
                const pct = maxVal > 0 ? Math.round((val / maxVal) * 100) : 0;
                return (
                  <div key={kpi.id} style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, padding: '18px 20px', boxShadow: C.shadow, position: 'relative', overflow: 'hidden' }}>
                    {/* Barre décorative en fond */}
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: C.border }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: dc.color, transition: 'width 0.8s ease' }} />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div style={{ fontSize: 11.5, color: C.txtMid, fontWeight: 500, lineHeight: 1.4, flex: 1, paddingRight: 8 }}>{kpi.indicateur}</div>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: dc.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <TrendingUp size={14} color={dc.color} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                      <span style={{ fontSize: 30, fontWeight: 800, color: dc.color, lineHeight: 1 }}>
                        {val.toLocaleString('fr-TN')}
                      </span>
                      <span style={{ fontSize: 12, color: C.txtMute, fontWeight: 500 }}>{kpi.unite}</span>
                    </div>

                    {kpi.objectif && (
                      <div style={{ marginTop: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.txtMute, marginBottom: 4 }}>
                          <span>Objectif : {parseFloat(kpi.objectif).toLocaleString('fr-TN')} {kpi.unite}</span>
                          <span style={{ fontWeight: 600, color: val >= parseFloat(kpi.objectif) ? C.green : C.amber }}>
                            {Math.round((val / parseFloat(kpi.objectif)) * 100)}%
                          </span>
                        </div>
                        <div style={{ height: 4, borderRadius: 4, background: C.border, overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, Math.round((val / parseFloat(kpi.objectif)) * 100))}%`, height: '100%', background: val >= parseFloat(kpi.objectif) ? C.green : dc.color, borderRadius: 4 }} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── Dashboard Home ────────────────────────────────────────────
const DashboardHome = ({ token, onNavigate }) => {
  const [projets, setProjets]   = useState([]);
  const [kpisSnap, setKpisSnap] = useState({});
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/api/partenaire/mes-projets`,      { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API}/api/partenaire/kpis/periodes`,    { headers: { Authorization: `Bearer ${token}` } })
        .then(r => {
          const periodes = r.data.data || [];
          if (periodes.length === 0) return { data: { data: {} } };
          const last = periodes[periodes.length - 1];
          return axios.get(`${API}/api/partenaire/kpis?periode=${last}`, { headers: { Authorization: `Bearer ${token}` } });
        }),
    ]).then(([rp, rk]) => {
      setProjets(rp.data.data || []);
      setKpisSnap(rk.data.data || {});
    }).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '40vh', gap: 12, color: C.txtMute }}>
      <div style={{ width: 20, height: 20, border: `2px solid ${C.accent}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <span style={{ fontSize: 13 }}>Chargement…</span>
    </div>
  );

  const stats = {
    total:     projets.length,
    enCours:   projets.filter(p => p.last_update_status === 'on_track').length,
    aRisque:   projets.filter(p => p.last_update_status === 'at_risk').length,
    retard:    projets.filter(p => p.last_update_status === 'off_track').length,
    termines:  projets.filter(p => p.last_update_status === 'done').length,
    avecDates: projets.filter(p => p.date_start && p.date).length,
  };

  const today       = new Date();
  const urgent      = projets.filter(p => {
    const d = p.date ? Math.ceil((new Date(p.date) - today) / 86400000) : null;
    return d !== null && d >= 0 && d <= 30;
  });
  const allKpis     = Object.values(kpisSnap).flat().slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {[
          { label: 'Total projets',  value: stats.total,   color: C.accent, bg: C.accentGlow, icon: <FolderKanban size={16} color={C.accent} />,   sub: `${stats.enCours} actifs`,   page: 'projets' },
          { label: 'En cours',       value: stats.enCours, color: C.teal,   bg: C.tealBg,     icon: <CircleDot size={16} color={C.teal} />,         sub: 'Projets actifs',            page: 'projets' },
          { label: 'À risque',       value: stats.aRisque, color: C.amber,  bg: C.amberBg,    icon: <AlertTriangle size={16} color={C.amber} />,    sub: 'Attention requise',         page: 'projets' },
          { label: 'Terminés',       value: stats.termines,color: C.green,  bg: C.greenBg,    icon: <CheckCircle2 size={16} color={C.green} />,     sub: 'Projets clôturés',          page: 'projets' },
        ].map((c, i) => (
          <div key={i} onClick={() => onNavigate(c.page)}
            style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 16, padding: '18px 20px', cursor: 'pointer', transition: 'all 0.15s', boxShadow: C.shadow, border: `1px solid ${c.color}30` }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = C.shadowMd; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = C.shadow;   e.currentTarget.style.transform = 'translateY(0)'; }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, boxShadow: C.shadow }}>
              {c.icon}
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, color: c.color, lineHeight: 1, marginBottom: 4 }}>{c.value}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: c.color, marginBottom: 2 }}>{c.label}</div>
            <div style={{ fontSize: 10, color: c.color, opacity: 0.7 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Row 2 — KPIs aperçu + Projets récents */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 20 }}>

        {/* KPIs aperçu */}
        <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
          <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart2 size={14} color={C.accent} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Aperçu KPIs</span>
            </div>
            <button onClick={() => onNavigate('kpis')} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              Voir tous <ArrowRight size={12} />
            </button>
          </div>
          <div style={{ padding: '12px 20px' }}>
            {allKpis.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 0', color: C.txtMute, fontSize: 12 }}>Aucun KPI disponible.</div>
            ) : allKpis.map((kpi, i) => {
              const dc = DEPT_COLORS[kpi.departement] || { color: C.accent, bg: C.accentGlow };
              return (
                <div key={kpi.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < allKpis.length - 1 ? `1px solid ${C.borderXs}` : 'none' }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: C.txt }}>{kpi.indicateur}</div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 3, fontSize: 10, fontWeight: 600, color: dc.color, background: dc.bg, padding: '2px 8px', borderRadius: 8 }}>
                      <Building2 size={9} /> {kpi.departement}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 20, fontWeight: 700, color: dc.color }}>{parseFloat(kpi.valeur).toLocaleString('fr-TN')}</span>
                    <span style={{ fontSize: 10, color: C.txtMute, marginLeft: 3 }}>{kpi.unite}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Projets récents */}
        <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
          <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderKanban size={14} color={C.accent} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Projets Mitech récents</span>
            </div>
            <button onClick={() => onNavigate('projets')} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              Voir tout <ArrowRight size={12} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px', padding: '8px 20px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute }}>
            {['PROJET', 'FIN', 'STATUT'].map(h => <span key={h}>{h}</span>)}
          </div>
          {projets.slice(0, 6).map(p => {
            const dateFin  = p.date ? new Date(p.date) : null;
            const daysLeft = dateFin ? Math.ceil((dateFin - today) / 86400000) : null;
            const isLate   = daysLeft !== null && daysLeft < 0;
            return (
              <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px', padding: '11px 20px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: C.txt, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8 }}>{p.name}</div>
                <div>
                  {dateFin ? (
                    <span style={{ fontSize: 11, fontWeight: 600, color: isLate ? C.red : daysLeft <= 30 ? C.amber : C.txtMid }}>
                      {isLate ? `⚠ J+${Math.abs(daysLeft)}` : `J-${daysLeft}`}
                    </span>
                  ) : (
                    <span style={{ fontSize: 10, color: C.txtMute }}>—</span>
                  )}
                </div>
                <StatutPill status={p.last_update_status} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 3 — Projets urgents (échéance < 30j) */}
      {urgent.length > 0 && (
        <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.amberBd}`, overflow: 'hidden', boxShadow: C.shadow }}>
          <div style={{ padding: '12px 20px', borderBottom: `1px solid ${C.amberBd}`, background: C.amberBg, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={14} color={C.amber} />
            <span style={{ fontSize: 13, fontWeight: 600, color: C.amber }}>Échéances proches — 30 jours</span>
            <span style={{ fontSize: 11, color: C.amber, background: C.surface, padding: '2px 8px', borderRadius: 10, fontWeight: 700, border: `1px solid ${C.amberBd}` }}>{urgent.length}</span>
          </div>
          <div style={{ padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {urgent.slice(0, 4).map(p => {
              const daysLeft = Math.ceil((new Date(p.date) - today) / 86400000);
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 12, background: daysLeft <= 7 ? C.redBg : C.amberBg, border: `1px solid ${daysLeft <= 7 ? C.redBd : C.amberBd}` }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.txt }}>{p.name}</div>
                    <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2 }}>
                      Fin : {fmtDate(p.date)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <StatutPill status={p.last_update_status} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: daysLeft <= 7 ? C.red : C.amber, background: C.surface, padding: '4px 12px', borderRadius: 20, border: `1px solid ${daysLeft <= 7 ? C.redBd : C.amberBd}` }}>
                      J-{daysLeft}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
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

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
    { id: 'projets',   label: 'Projets Mitech',  icon: <FolderKanban size={16} />    },
    { id: 'kpis',      label: 'KPIs',            icon: <BarChart2 size={16} />        },
    { id: 'profil',    label: 'Mon Profil',       icon: <UserCircle size={16} />      },
  ];

  const pageTitle = {
    dashboard: 'Tableau de bord',
    projets:   'Projets Mitech Tunisie',
    kpis:      'KPIs Départementaux',
    profil:    'Mon Profil',
  };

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
                  {item.label}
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
            <button onClick={handleLogout} style={{ width: '100%', padding: '9px', background: '#fef2f2', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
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
              <div style={{ fontSize: 11, color: C.txtMute, marginTop: 1 }}>
                {new Date().toLocaleDateString('fr-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>
            <NotificationBell userRole="partenaire" />
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>
            {activePage === 'dashboard' && <DashboardHome token={token} onNavigate={setActivePage} />}
            {activePage === 'projets' && <SuiviProjetsPartenaire  />}
            {activePage === 'kpis'      && <KpisPage token={token} />}
            {activePage === 'profil'    && <ProfileSection accentColor={C.accent} adminOnly={true} />}
          </div>
        </div>
      </div>
    </>
  );
};

export default PartenaireDashboard;