// frontend/src/pages/ClientDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProfileSection from '../components/ProfileSection';
import NotificationBell from '../components/NotificationBell';
import SuiviProjets from '../components/SuiviProjets';
import PlanningDates from '../components/PlanningDates';
import {
  LayoutDashboard, FolderKanban, CalendarDays,
  UserCircle, LogOut, CheckCircle2, AlertTriangle,
  Clock, ArrowRight, ListChecks, CircleDot, Ban,
  Star, Activity, Target, Zap, TrendingUp, Plus,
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

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981'];

const STATUS_CONFIG = {
  on_track:  { label: 'En cours',  color: C.green,  bg: C.greenBg,  border: C.greenBd,  icon: <CircleDot size={11} color={C.green} /> },
  at_risk:   { label: 'À risque',  color: C.amber,  bg: C.amberBg,  border: C.amberBd,  icon: <AlertTriangle size={11} color={C.amber} /> },
  off_track: { label: 'En retard', color: C.red,    bg: C.redBg,    border: C.redBd,    icon: <Ban size={11} color={C.red} /> },
  done:      { label: 'Terminé',   color: C.purple, bg: C.purpleBg, border: C.purpleBd,  icon: <CheckCircle2 size={11} color={C.purple} /> },
};

const initiales = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();

// ── Composants réutilisables (même style que l'admin) ────────────────────────────────
const StatutPill = ({ status }) => {
  const s = STATUS_CONFIG[status] || STATUS_CONFIG.on_track;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {s.icon}
      {s.label}
    </span>
  );
};

const MiniProgress = ({ done, total }) => {
  const pct = total > 0 ? Math.round((parseInt(done) / parseInt(total)) * 100) : 0;
  const color = pct === 100 ? C.green : pct >= 60 ? C.accent : pct >= 30 ? C.amber : C.red;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.txtMute, marginBottom: 3 }}>
        <span>{done}/{total}</span>
        <span style={{ fontWeight: 500, color }}>{pct}%</span>
      </div>
      <div style={{ height: 4, borderRadius: 4, background: C.border, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
};

const DonutChart = ({ done, total }) => {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <div style={{ position: 'relative', width: 90, height: 90, flexShrink: 0 }}>
      <svg width="90" height="90" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="45" cy="45" r={r} fill="none" stroke={C.border} strokeWidth="8" />
        <circle cx="45" cy="45" r={r} fill="none" stroke={C.accent} strokeWidth="8"
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 18, fontWeight: 600, color: C.accent, lineHeight: 1 }}>{pct}%</span>
        <span style={{ fontSize: 9, color: C.txtMute, marginTop: 2 }}>terminé</span>
      </div>
    </div>
  );
};

// ── Dashboard Home (style admin) ─────────────────────────────────────────────────────
const DashboardHome = ({ user, token, onNavigate }) => {
  const [projets, setProjets] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API}/api/projets/mes-projets`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const projetsData = Array.isArray(res.data?.data) ? res.data.data : [];
        setProjets(projetsData);

        const allTasks = [];
        await Promise.all(projetsData.map(async (p) => {
          try {
            const rt = await axios.get(`${API}/api/projets/${p.id}/tasks`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const td = Array.isArray(rt.data?.data) ? rt.data.data : [];
            td.forEach(t => allTasks.push({ ...t, projetName: p.name }));
          } catch {}
        }));
        setTasks(allTasks);
      } catch (err) {
        console.error('Dashboard error:', err.message);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchData();
    else setLoading(false);
  }, [token]);

  const today = new Date();
  const stats = {
    total: projets.length,
    enCours: projets.filter(p => p.last_update_status === 'on_track').length,
    aRisque: projets.filter(p => p.last_update_status === 'at_risk').length,
    termines: projets.filter(p => p.last_update_status === 'done').length,
    totalTaches: tasks.length,
    tachesDone: tasks.filter(t => t.stage_id === 'Done').length,
    tachesEnCours: tasks.filter(t => t.stage_id === 'In Progress').length,
    tachesRetard: tasks.filter(t => t.date_deadline && new Date(t.date_deadline) < today && t.stage_id !== 'Done').length,
    tachesBlocked: tasks.filter(t => t.kanban_state === 'blocked').length,
  };

  const prochaines = tasks
    .filter(t => t.date_deadline && new Date(t.date_deadline) >= today && t.stage_id !== 'Done')
    .sort((a, b) => new Date(a.date_deadline) - new Date(b.date_deadline))
    .slice(0, 5);

  const pctGlobal = stats.totalTaches > 0 ? Math.round((stats.tachesDone / stats.totalTaches) * 100) : 0;

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: 12, color: C.txtMute }}>
      <div style={{ width: 20, height: 20, border: `2px solid ${C.accent}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <span style={{ fontSize: 13 }}>Chargement…</span>
    </div>
  );

  const kpiCards = [
    { label: 'Total projets', value: stats.total, color: C.accent, bg: C.accentGlow, icon: <FolderKanban size={16} color={C.accent} />, sub: `${stats.enCours} actifs`, page: 'projets' },
    { label: 'En cours', value: stats.enCours, color: C.green, bg: C.greenBg, icon: <CircleDot size={16} color={C.green} />, sub: 'Projets actifs', page: 'projets' },
    { label: 'À risque', value: stats.aRisque, color: C.amber, bg: C.amberBg, icon: <AlertTriangle size={16} color={C.amber} />, sub: 'Nécessite attention', page: 'projets' },
    { label: 'Tâches en retard', value: stats.tachesRetard, color: C.red, bg: C.redBg, icon: <Clock size={16} color={C.red} />, sub: `Sur ${stats.totalTaches} tâches`, page: 'planning' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Bienvenue */}
      <div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: C.txt, margin: '0 0 4px' }}>
          Bonjour, {user?.prenom} {user?.nom} 👋
        </h2>
        <p style={{ fontSize: 12, color: C.txtMute, margin: 0 }}>
          {new Date().toLocaleDateString('fr-TN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* KPI Cards - Style identique à l'admin */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {kpiCards.map((c, i) => (
          <div key={i} onClick={() => onNavigate(c.page)}
            style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 16, padding: '18px 20px', cursor: 'pointer', transition: 'all 0.15s', boxShadow: C.shadow, border: `1px solid ${c.color}30` }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = C.shadowMd; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = C.shadow; e.currentTarget.style.transform = 'translateY(0)'; }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, boxShadow: C.shadow }}>
              {c.icon}
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, color: c.color, lineHeight: 1, marginBottom: 4 }}>{c.value}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: c.color, marginBottom: 2 }}>{c.label}</div>
            <div style={{ fontSize: 10, color: c.color, opacity: 0.7 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Row 2 - Avancement */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 20 }}>
        {/* Donut */}
        <div style={{ background: C.surface, borderRadius: 16, padding: '20px', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Target size={14} color={C.accent} />
            <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Avancement global</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <DonutChart done={stats.tachesDone} total={stats.totalTaches} />
            <div style={{ flex: 1 }}>
              {[
                { label: 'Terminées', value: stats.tachesDone, color: C.green, bg: C.greenBg },
                { label: 'En cours', value: stats.tachesEnCours, color: C.accent, bg: C.accentGlow },
                { label: 'Bloquées', value: stats.tachesBlocked, color: C.red, bg: C.redBg },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.txtMid }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color }} />
                    {s.label}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: s.color, background: s.bg, padding: '2px 10px', borderRadius: 10 }}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ background: C.surface, borderRadius: 16, padding: '20px', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ListChecks size={14} color={C.accent} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Avancement des tâches</span>
            </div>
            <span style={{ fontSize: 11, color: C.txtMute }}>{stats.tachesDone}/{stats.totalTaches}</span>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ height: 8, borderRadius: 8, background: C.bg, overflow: 'hidden', border: `1px solid ${C.border}` }}>
              <div style={{ width: `${pctGlobal}%`, height: '100%', background: `linear-gradient(90deg, ${C.accent}, ${C.purple})`, borderRadius: 8, transition: 'width 0.8s ease' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.txtMute, marginTop: 6 }}>
              <span>0%</span>
              <span style={{ color: C.accent, fontWeight: 600 }}>{pctGlobal}% complété</span>
              <span>100%</span>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[
              { label: 'En cours', value: stats.tachesEnCours, color: C.accent, bg: C.accentGlow, icon: <CircleDot size={14} /> },
              { label: 'Terminées', value: stats.tachesDone, color: C.green, bg: C.greenBg, icon: <CheckCircle2 size={14} /> },
              { label: 'En retard', value: stats.tachesRetard, color: C.red, bg: C.redBg, icon: <AlertTriangle size={14} /> },
            ].map(s => (
              <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${s.color}30` }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>
                  {s.icon}
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: s.color, opacity: 0.8 }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3 - Projets + Échéances */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 20 }}>
        {/* Projets */}
        <div style={{ background: C.surface, borderRadius: 16, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderKanban size={14} color={C.accent} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Mes projets</span>
            </div>
            <button onClick={() => onNavigate('projets')} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              Voir tout <ArrowRight size={12} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px', padding: '8px 20px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute }}>
            {['PROJET', 'TÂCHES', 'STATUT'].map(h => <span key={h}>{h}</span>)}
          </div>
          {projets.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: C.txtMute, fontSize: 13 }}>Aucun projet.</div>
          ) : projets.slice(0, 5).map(p => (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px', padding: '12px 20px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 500, color: C.txt, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {p.priority === '1' && <Star size={10} fill={C.amber} color={C.amber} />}
                  {p.name}
                </div>
                <MiniProgress done={p.done_tasks || 0} total={p.total_tasks || 0} />
              </div>
              <div style={{ fontSize: 11, color: C.txtMid, textAlign: 'center' }}>{p.done_tasks||0}/{p.total_tasks||0}</div>
              <StatutPill status={p.last_update_status} />
            </div>
          ))}
        </div>

        {/* Échéances */}
        <div style={{ background: C.surface, borderRadius: 16, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarDays size={14} color={C.accent} />
              <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Prochaines échéances</span>
            </div>
            <button onClick={() => onNavigate('planning')} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              Planning <ArrowRight size={12} />
            </button>
          </div>
          {prochaines.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <CheckCircle2 size={32} color={C.green} style={{ marginBottom: 10 }} />
              <div style={{ fontSize: 12, color: C.txtMute }}>Aucune échéance à venir.</div>
            </div>
          ) : prochaines.map((t, i) => {
            const deadline = new Date(t.date_deadline);
            const diff = Math.ceil((deadline - today) / 86400000);
            const urgent = diff <= 7;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderBottom: `1px solid ${C.borderXs}` }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: urgent ? C.redBg : C.amberBg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: `1px solid ${urgent ? C.redBd : C.amberBd}` }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: urgent ? C.red : C.amber, lineHeight: 1 }}>{deadline.getDate()}</span>
                  <span style={{ fontSize: 9, color: urgent ? C.red : C.amber, fontWeight: 600 }}>{deadline.toLocaleDateString('fr-FR', { month: 'short' }).toUpperCase()}</span>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: C.txt }}>{t.name}</div>
                  <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2 }}>{t.projetName}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: urgent ? C.red : C.amber, background: urgent ? C.redBg : C.amberBg, padding: '3px 10px', borderRadius: 12 }}>
                  J-{diff}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 4 - Activity Feed */}
      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}` }}>
          <TrendingUp size={14} color={C.accent} />
          <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Activité récente</span>
        </div>
        <div style={{ padding: '10px 20px' }}>
          {(() => {
            const activityItems = [
              ...tasks.filter(t => t.stage_id === 'Done').slice(0, 3).map(t => ({ label: t.name, projet: t.projetName, color: C.green, bg: C.greenBg, icon: <CheckCircle2 size={12} />, tag: 'Terminé' })),
              ...tasks.filter(t => t.date_deadline && new Date(t.date_deadline) < today && t.stage_id !== 'Done').slice(0, 2).map(t => ({ label: t.name, projet: t.projetName, color: C.red, bg: C.redBg, icon: <AlertTriangle size={12} />, tag: 'En retard' })),
            ].slice(0, 5);
            if (activityItems.length === 0) return (
              <div style={{ padding: '20px', textAlign: 'center', color: C.txtMute, fontSize: 12 }}>Aucune activité récente.</div>
            );
            return activityItems.map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < activityItems.length - 1 ? `0.5px solid ${C.border}` : 'none' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: item.bg, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {item.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: C.txt }}>{item.label}</div>
                  <div style={{ fontSize: 10, color: C.txtMute }}>{item.projet}</div>
                </div>
                <span style={{ fontSize: 10, fontWeight: 600, color: item.color, background: item.bg, padding: '2px 8px', borderRadius: 10 }}>{item.tag}</span>
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
};

// ── Main ClientDashboard ─────────────────────────────────────────────────────────────
const ClientDashboard = () => {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState('dashboard');
  const [hoveredNav, setHoveredNav] = useState(null);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
    { id: 'projets',   label: 'Mes Projets',     icon: <FolderKanban size={16} /> },
    { id: 'planning',  label: 'Planning',        icon: <CalendarDays size={16} /> },
    { id: 'profil',    label: 'Mon Profil',      icon: <UserCircle size={16} /> },
  ];

  const pageTitle = {
    dashboard: 'Tableau de bord',
    projets:   'Suivi des projets & chantiers',
    planning:  'Planning & dates clés',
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
                <div style={{ fontSize: 10, color: C.txtMute }}>Client</div>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <NotificationBell userRole="client" />
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>
            {activePage === 'dashboard' && <DashboardHome user={user} token={token} onNavigate={setActivePage} />}
            {activePage === 'projets' && <SuiviProjets />}
            {activePage === 'planning' && <PlanningDates />}
            {activePage === 'profil' && <ProfileSection accentColor={C.accent} showPasswordTab={true} />}
          </div>
        </div>
      </div>
    </>
  );
};

export default ClientDashboard;