// frontend/src/components/GlobalAdminDashboard.jsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Users, CheckCircle2, AlertCircle, Ban, FolderKanban,
  ShoppingCart, FileText, TrendingUp, Clock, Package,
  CreditCard, ChevronRight, CircleDot, XCircle,
} from 'lucide-react';

// ── Design Tokens (IDENTIQUE à l'admin) ──────────────────────────────────────────────
const C = {
  bg:          '#f6f8ff',
  surface:     '#ffffff',
  surfaceAlt:  '#f8faff',
  border:      '#e8ecf8',
  borderXs:    '#f0f3ff',
  txt:         '#0d1033',
  txtMid:      '#4b5280',
  txtMute:     '#9399b8',
  accent:      '#6366f1',
  accentLight: '#818cf8',
  accentGlow:  'rgba(99,102,241,0.15)',
  green:       '#10b981', greenBg: '#ecfdf5', greenBd: '#a7f3d0',
  amber:       '#f59e0b', amberBg: '#fffbeb', amberBd: '#fcd34d',
  red:         '#ef4444', redBg:   '#fef2f2', redBd:   '#fecaca',
  blue:        '#3b82f6', blueBg:  '#eff6ff', blueBd:  '#bfdbfe',
  purple:      '#8b5cf6', purpleBg:'#f5f3ff', purpleBd:'#ddd6fe',
  teal:        '#14b8a6', tealBg:  '#f0fdfa', tealBd:  '#99f6e4',
  shadow:      '0 1px 3px rgba(13,16,51,0.06), 0 1px 2px rgba(13,16,51,0.04)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
};

const CHART_COLORS = [C.accent, C.purple, C.blue, C.teal];
const AVATAR_COLORS = [C.accent, C.purple, C.blue, C.teal, C.green, C.amber];

// ── Helpers ───────────────────────────────────────────────────
const initiales = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();
const fmt = (n) => parseFloat(n || 0).toLocaleString('fr-TN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

// ── Pills ────────────────────────────────────────────────────
const StatutPill = ({ statut }) => {
  const map = {
    actif:   { bg: C.greenBg, color: C.green },
    inactif: { bg: C.amberBg, color: C.amber },
    bloque:  { bg: C.redBg,   color: C.red },
    bloqué:  { bg: C.redBg,   color: C.red },
  };
  const s = map[statut] || map.inactif;
  return (
    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>
      {statut}
    </span>
  );
};

const RolePill = ({ role }) => {
  const config = {
    admin:       { bg: C.blueBg,  color: C.blue,  label: 'Admin' },
    client:      { bg: C.purpleBg, color: C.purple, label: 'Client' },
    fournisseur: { bg: C.greenBg,  color: C.green,  label: 'Fournisseur' },
    partenaire:  { bg: C.amberBg,  color: C.amber,  label: 'Partenaire' },
  };
  const rc = config[role] || { bg: C.surfaceAlt, color: C.txtMid, label: role };
  return (
    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: rc.bg, color: rc.color }}>
      {rc.label}
    </span>
  );
};

const ProjectBadge = ({ status }) => {
  const config = {
    on_track:  { label: 'En cours',  color: C.teal,  bg: C.tealBg,  border: C.tealBd },
    at_risk:   { label: 'À risque',  color: C.amber, bg: C.amberBg, border: C.amberBd },
    off_track: { label: 'En retard', color: C.red,   bg: C.redBg,   border: C.redBd },
    done:      { label: 'Terminé',   color: C.green, bg: C.greenBg, border: C.greenBd },
  };
  const s = config[status] || config.on_track;
  return (
    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 600, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {s.label}
    </span>
  );
};

const CommandeBadge = ({ state }) => {
  const config = {
    draft:    { label: 'Brouillon', color: C.txtMute, bg: C.surfaceAlt },
    sent:     { label: 'Envoyé',    color: C.blue,    bg: C.blueBg },
    purchase: { label: 'Confirmé',  color: C.teal,    bg: C.tealBg },
    done:     { label: 'Terminé',   color: C.green,   bg: C.greenBg },
    cancel:   { label: 'Annulé',    color: C.red,     bg: C.redBg },
  };
  const s = config[state] || config.draft;
  return (
    <span style={{ padding: '3px 9px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>
      {s.label}
    </span>
  );
};

const FactureBadge = ({ state }) => {
  const config = {
    not_paid:   { label: 'Non payé', color: C.red,    bg: C.redBg },
    in_payment: { label: 'En cours', color: C.amber,  bg: C.amberBg },
    paid:       { label: 'Payé',     color: C.green,  bg: C.greenBg },
    partial:    { label: 'Partiel',  color: C.amber,  bg: C.amberBg },
    reversed:   { label: 'Extourné', color: C.purple, bg: C.purpleBg },
  };
  const s = config[state] || config.not_paid;
  return (
    <span style={{ padding: '3px 9px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>
      {s.label}
    </span>
  );
};

// ── KPI Card ─────────────────────────────────────────────────
const KpiCard = ({ label, value, sub, color, bg, border, icon, onClick }) => (
  <div
    onClick={onClick}
    style={{ background: bg, borderRadius: 16, padding: '18px 20px', border: `1px solid ${border}`, boxShadow: C.shadow, cursor: onClick ? 'pointer' : 'default', transition: 'all 0.15s' }}
    onMouseEnter={e => onClick && (e.currentTarget.style.boxShadow = C.shadowMd)}
    onMouseLeave={e => onClick && (e.currentTarget.style.boxShadow = C.shadow)}
  >
    <div style={{ width: 40, height: 40, borderRadius: 12, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, boxShadow: C.shadow }}>
      {icon}
    </div>
    <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1, marginBottom: 4 }}>{value}</div>
    <div style={{ fontSize: 11, fontWeight: 600, color, marginBottom: 2 }}>{label}</div>
    {sub && <div style={{ fontSize: 10, color, opacity: 0.7 }}>{sub}</div>}
  </div>
);

// ── Mini progress bar ─────────────────────────────────────────
const MiniBar = ({ done, total }) => {
  const pct = total > 0 ? Math.round((parseInt(done) / parseInt(total)) * 100) : 0;
  const color = pct === 100 ? C.green : pct >= 60 ? C.teal : pct >= 30 ? C.amber : C.red;
  return (
    <div style={{ width: 100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: C.txtMute, marginBottom: 3 }}>
        <span>{done}/{total}</span>
        <span style={{ fontWeight: 600, color }}>{pct}%</span>
      </div>
      <div style={{ height: 4, borderRadius: 4, background: C.border, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4 }} />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// SECTION 1 — Stats Utilisateurs + Charts
// ═══════════════════════════════════════════════════════════════
const StatsUsersSection = ({ stats, users }) => {
  const donutRef = useRef(null);
  const barRef = useRef(null);
  const donutChart = useRef(null);
  const barChart = useRef(null);

  useEffect(() => {
    if (!stats) return;

    const buildCharts = () => {
      if (!window.Chart) return;
      window.Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";

      if (donutRef.current) {
        donutChart.current?.destroy();
        donutChart.current = new window.Chart(donutRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Clients', 'Fournisseurs', 'Partenaires', 'Admins'],
            datasets: [{
              data: [parseInt(stats.clients || 0), parseInt(stats.fournisseurs || 0), parseInt(stats.partenaires || 0), parseInt(stats.admins || 0)],
              backgroundColor: CHART_COLORS,
              borderWidth: 0,
              hoverOffset: 5,
            }],
          },
          options: { cutout: '72%', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
        });
      }

      if (barRef.current) {
        barChart.current?.destroy();
        barChart.current = new window.Chart(barRef.current, {
          type: 'bar',
          data: {
            labels: ['Actifs', 'Inactifs', 'Bloqués'],
            datasets: [{
              data: [parseInt(stats.actifs || 0), parseInt(stats.inactifs || 0), parseInt(stats.bloques || 0)],
              backgroundColor: [C.green, C.amber, C.red],
              borderRadius: 8,
              borderSkipped: false,
              maxBarThickness: 46,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 }, color: C.txtMute }, grid: { color: C.border } },
              x: { grid: { display: false }, ticks: { font: { size: 11 }, color: C.txtMid } },
            },
          },
        });
      }
    };

    if (!window.Chart) {
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
      sc.onload = buildCharts;
      document.head.appendChild(sc);
    } else {
      buildCharts();
    }

    return () => { donutChart.current?.destroy(); barChart.current?.destroy(); };
  }, [stats]);

  if (!stats) return null;

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 16, marginBottom: 20 }}>
        <KpiCard label="Total Utilisateurs" value={stats.total} color={C.accent} bg={C.accentGlow} border={C.accentLight} icon={<Users size={18} color={C.accent} />} />
        <KpiCard label="Comptes Actifs" value={stats.actifs} color={C.green} bg={C.greenBg} border={C.greenBd} icon={<CheckCircle2 size={18} color={C.green} />} />
        <KpiCard label="Comptes Inactifs" value={stats.inactifs} color={C.amber} bg={C.amberBg} border={C.amberBd} icon={<AlertCircle size={18} color={C.amber} />} />
        <KpiCard label="Comptes Bloqués" value={stats.bloques} color={C.red} bg={C.redBg} border={C.redBd} icon={<Ban size={18} color={C.red} />} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div style={{ background: C.surface, borderRadius: 20, padding: '20px 24px', boxShadow: C.shadow, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt, marginBottom: 4 }}>Répartition par rôle</div>
          <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 14 }}>Distribution des utilisateurs</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            {['Clients', 'Fournisseurs', 'Partenaires', 'Admins'].map((l, i) => (
              <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.txtMid, background: C.surfaceAlt, padding: '4px 10px', borderRadius: 20 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: CHART_COLORS[i], display: 'inline-block' }} />
                {l} <strong style={{ color: C.txt }}>{parseInt([stats.clients, stats.fournisseurs, stats.partenaires, stats.admins][i] || 0)}</strong>
              </span>
            ))}
          </div>
          <div style={{ position: 'relative', height: 180 }}><canvas ref={donutRef} /></div>
        </div>
        <div style={{ background: C.surface, borderRadius: 20, padding: '20px 24px', boxShadow: C.shadow, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt, marginBottom: 4 }}>Répartition par statut</div>
          <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 14 }}>Statut des comptes</div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            {[{ label: 'Actifs', color: C.green, val: stats.actifs }, { label: 'Inactifs', color: C.amber, val: stats.inactifs }, { label: 'Bloqués', color: C.red, val: stats.bloques }].map(({ label, color, val }) => (
              <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.txtMid, background: C.surfaceAlt, padding: '4px 10px', borderRadius: 20 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, display: 'inline-block' }} />
                {label} <strong style={{ color: C.txt }}>{parseInt(val || 0)}</strong>
              </span>
            ))}
          </div>
          <div style={{ position: 'relative', height: 180 }}><canvas ref={barRef} /></div>
        </div>
      </div>

      <div style={{ background: C.surface, borderRadius: 20, overflow: 'hidden', boxShadow: C.shadow, border: `1px solid ${C.border}`, marginBottom: 24 }}>
        <div style={{ padding: '16px 24px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={14} color={C.accent} />
            <span style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Utilisateurs récents</span>
          </div>
          <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: C.accentGlow, color: C.accent }}>{users.length} total</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>
          <span>UTILISATEUR</span><span>EMAIL</span><span>RÔLE</span><span>STATUT</span>
        </div>
        {users.slice(0, 5).map((u, i) => (
          <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr', padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: `linear-gradient(135deg, ${AVATAR_COLORS[i % AVATAR_COLORS.length]}, ${AVATAR_COLORS[(i+1) % AVATAR_COLORS.length]})`, color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{initiales(u.nom, u.prenom)}</div>
              <span style={{ fontWeight: 600, color: C.txt, fontSize: 13 }}>{u.prenom} {u.nom}</span>
            </div>
            <div style={{ color: C.txtMid, fontSize: 12 }}>{u.email}</div>
            <RolePill role={u.role} />
            <StatutPill statut={u.statut} />
          </div>
        ))}
      </div>
    </>
  );
};

// ═══════════════════════════════════════════════════════════════
// SECTION 2 — Supervision Projets
// ═══════════════════════════════════════════════════════════════
const ProjetsSection = () => {
  const [projets, setProjets] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;
    axios.get('http://localhost:5000/api/projets', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(({ data }) => setProjets(Array.isArray(data.data) ? data.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const total = projets.length;
  const enCours = projets.filter(p => p.last_update_status === 'on_track').length;
  const aRisque = projets.filter(p => p.last_update_status === 'at_risk').length;
  const enRetard = projets.filter(p => p.last_update_status === 'off_track').length;
  const totalTaches = projets.reduce((s, p) => s + parseInt(p.total_tasks || 0), 0);
  const tachesDone = projets.reduce((s, p) => s + parseInt(p.done_tasks || 0), 0);
  const pctGlobal = totalTaches > 0 ? Math.round((tachesDone / totalTaches) * 100) : 0;

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: C.txtMute }}>Chargement des projets...</div>;

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <div style={{ width: 4, height: 20, borderRadius: 2, background: C.teal }} />
        <span style={{ fontSize: 15, fontWeight: 700, color: C.txt }}>Supervision — Projets</span>
        <span style={{ fontSize: 11, color: C.txtMute }}>(tous les clients)</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 16, marginBottom: 16 }}>
        <KpiCard label="Total projets" value={total} color={C.teal} bg={C.tealBg} border={C.tealBd} icon={<FolderKanban size={18} color={C.teal} />} sub="Tous clients" />
        <KpiCard label="En cours" value={enCours} color={C.green} bg={C.greenBg} border={C.greenBd} icon={<CircleDot size={18} color={C.green} />} sub="On track" />
        <KpiCard label="À risque" value={aRisque} color={C.amber} bg={C.amberBg} border={C.amberBd} icon={<AlertCircle size={18} color={C.amber} />} sub="Attention requise" />
        <KpiCard label="En retard" value={enRetard} color={C.red} bg={C.redBg} border={C.redBd} icon={<Ban size={18} color={C.red} />} sub="Off track" />
      </div>

      <div style={{ background: C.surface, borderRadius: 20, padding: '16px 24px', boxShadow: C.shadow, border: `1px solid ${C.border}`, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={14} color={C.teal} />
            <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Avancement global des tâches</span>
          </div>
          <span style={{ fontSize: 11, color: C.txtMute }}>{tachesDone}/{totalTaches} terminées</span>
        </div>
        <div style={{ height: 8, borderRadius: 8, background: C.bg, overflow: 'hidden', border: `1px solid ${C.border}` }}>
          <div style={{ width: `${pctGlobal}%`, height: '100%', background: `linear-gradient(90deg, ${C.teal}, ${C.green})`, borderRadius: 8, transition: 'width 0.8s ease' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.txtMute, marginTop: 8 }}>
          <span>0%</span>
          <span style={{ color: C.teal, fontWeight: 600 }}>{pctGlobal}% complété</span>
          <span>100%</span>
        </div>
      </div>

      <div style={{ background: C.surface, borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
        <div style={{ padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderKanban size={14} color={C.teal} />
            <span style={{ fontSize: 13, fontWeight: 700, color: C.txt }}>Liste des projets</span>
          </div>
          <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: C.tealBg, color: C.teal }}>{total} projets</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1.2fr 1fr 1fr 1.2fr 100px', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>
          <span>PROJET</span><span>CLIENT</span><span>DÉBUT</span><span>FIN</span><span>AVANCEMENT</span><span>STATUT</span>
        </div>
        {projets.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: C.txtMute }}>Aucun projet.</div>
        ) : projets.map(p => (
          <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1.2fr 1fr 1fr 1.2fr 100px', padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, color: C.txt, fontSize: 13 }}>{p.name}</div>
              <div style={{ fontSize: 10, color: C.txtMute }}>{parseInt(p.done_tasks || 0)}/{parseInt(p.total_tasks || 0)} tâches</div>
            </div>
            <div style={{ color: C.txtMid, fontSize: 11 }}>{p.partner_name || '—'}</div>
            <div style={{ color: C.txtMute, fontSize: 11 }}>{fmtDate(p.date_start)}</div>
            <div style={{ color: C.txtMute, fontSize: 11 }}>{fmtDate(p.date)}</div>
            <MiniBar done={p.done_tasks || 0} total={p.total_tasks || 0} />
            <ProjectBadge status={p.last_update_status} />
          </div>
        ))}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// SECTION 3 — Supervision Commandes
// ═══════════════════════════════════════════════════════════════
const CommandesSection = () => {
  const [commandes, setCommandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;
    axios.get('http://localhost:5000/api/admin/commandes', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(({ data }) => setCommandes(Array.isArray(data.data) ? data.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const montantTotal = commandes.filter(c => ['purchase', 'done'].includes(c.state)).reduce((s, c) => s + parseFloat(c.amount_total || 0), 0);
  const nbConfirmees = commandes.filter(c => ['purchase', 'done'].includes(c.state)).length;
  const nbEnAttente = commandes.filter(c => c.state === 'sent').length;

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: C.txtMute }}>Chargement des commandes...</div>;

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <div style={{ width: 4, height: 20, borderRadius: 2, background: C.blue }} />
        <span style={{ fontSize: 15, fontWeight: 700, color: C.txt }}>Supervision — Commandes Fournisseurs</span>
        <span style={{ fontSize: 11, color: C.txtMute }}>(tous les fournisseurs)</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 16, marginBottom: 16 }}>
        <KpiCard label="Total commandes" value={commandes.length} color={C.blue} bg={C.blueBg} border={C.blueBd} icon={<ShoppingCart size={18} color={C.blue} />} sub="Tous fournisseurs" />
        <KpiCard label="Confirmées" value={nbConfirmees} color={C.green} bg={C.greenBg} border={C.greenBd} icon={<CheckCircle2 size={18} color={C.green} />} sub="Purchase + Done" />
        <KpiCard label="En attente" value={nbEnAttente} color={C.amber} bg={C.amberBg} border={C.amberBd} icon={<Clock size={18} color={C.amber} />} sub="Envoyées" />
        <KpiCard label="Montant confirmé" value={`${fmt(montantTotal)} TND`} color={C.purple} bg={C.purpleBg} border={C.purpleBd} icon={<Package size={18} color={C.purple} />} sub="Commandes validées" />
      </div>

      <div style={{ background: C.surface, borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
        <div style={{ padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingCart size={14} color={C.blue} />
            <span style={{ fontSize: 13, fontWeight: 700, color: C.txt }}>Toutes les commandes</span>
          </div>
          <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: C.blueBg, color: C.blue }}>{commandes.length} commandes</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 100px', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>
          <span>RÉFÉRENCE</span><span>FOURNISSEUR</span><span>DATE</span><span>MONTANT</span><span>STATUT</span>
        </div>
        {commandes.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: C.txtMute }}>Aucune commande.</div>
        ) : commandes.map(c => (
          <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 100px', padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
            <div style={{ fontWeight: 600, color: C.txt, fontSize: 13 }}>{c.name}</div>
            <div style={{ color: C.txtMid, fontSize: 12 }}>{c.partner_name || '—'}</div>
            <div style={{ color: C.txtMute, fontSize: 11 }}>{fmtDate(c.date_order)}</div>
            <div style={{ fontWeight: 600, color: C.txt }}>{fmt(c.amount_total)} TND</div>
            <CommandeBadge state={c.state} />
          </div>
        ))}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// SECTION 4 — Supervision Factures
// ═══════════════════════════════════════════════════════════════
const FacturesSection = () => {
  const [factures, setFactures] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;
    axios.get('http://localhost:5000/api/admin/factures', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(({ data }) => setFactures(Array.isArray(data.data) ? data.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const totalFacture = factures.reduce((s, f) => s + parseFloat(f.amount_total || 0), 0);
  const totalRestant = factures.reduce((s, f) => s + parseFloat(f.amount_residual || 0), 0);
  const nbPaid = factures.filter(f => f.payment_state === 'paid').length;
  const nbEnRetard = factures.filter(f => f.invoice_date_due && new Date(f.invoice_date_due) < new Date() && f.payment_state === 'not_paid').length;

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: C.txtMute }}>Chargement des factures...</div>;

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <div style={{ width: 4, height: 20, borderRadius: 2, background: C.green }} />
        <span style={{ fontSize: 15, fontWeight: 700, color: C.txt }}>Supervision — Factures Fournisseurs</span>
        <span style={{ fontSize: 11, color: C.txtMute }}>(tous les fournisseurs)</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 16, marginBottom: 16 }}>
        <KpiCard label="Total facturé" value={`${fmt(totalFacture)} TND`} color={C.green} bg={C.greenBg} border={C.greenBd} icon={<FileText size={18} color={C.green} />} sub={`${factures.length} factures`} />
        <KpiCard label="Restant dû" value={`${fmt(totalRestant)} TND`} color={totalRestant > 0 ? C.red : C.green} bg={totalRestant > 0 ? C.redBg : C.greenBg} border={totalRestant > 0 ? C.redBd : C.greenBd} icon={<CreditCard size={18} color={totalRestant > 0 ? C.red : C.green} />} sub="À régler" />
        <KpiCard label="Payées" value={nbPaid} color={C.teal} bg={C.tealBg} border={C.tealBd} icon={<CheckCircle2 size={18} color={C.teal} />} sub="Factures soldées" />
        <KpiCard label="En retard" value={nbEnRetard} color={C.red} bg={C.redBg} border={C.redBd} icon={<AlertCircle size={18} color={C.red} />} sub="Échéance dépassée" />
      </div>

      <div style={{ background: C.surface, borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
        <div style={{ padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={14} color={C.green} />
            <span style={{ fontSize: 13, fontWeight: 700, color: C.txt }}>Toutes les factures</span>
          </div>
          <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: C.greenBg, color: C.green }}>{factures.length} factures</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr 100px', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>
          <span>FACTURE</span><span>FOURNISSEUR</span><span>DATE</span><span>ÉCHÉANCE</span><span>MONTANT</span><span>PAIEMENT</span>
        </div>
        {factures.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: C.txtMute }}>Aucune facture.</div>
        ) : factures.map(f => {
          const isOverdue = f.invoice_date_due && new Date(f.invoice_date_due) < new Date() && f.payment_state === 'not_paid';
          return (
            <div key={f.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr 100px', padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center', background: isOverdue ? C.redBg : C.surface }}>
              <div>
                <div style={{ fontWeight: 600, color: C.txt, fontSize: 13 }}>{f.name}</div>
                {isOverdue && <div style={{ fontSize: 10, color: C.red, marginTop: 2 }}>⚠ En retard</div>}
              </div>
              <div style={{ color: C.txtMid, fontSize: 12 }}>{f.partner_name || '—'}</div>
              <div style={{ color: C.txtMute, fontSize: 11 }}>{fmtDate(f.invoice_date)}</div>
              <div style={{ color: isOverdue ? C.red : C.txtMute, fontSize: 11, fontWeight: isOverdue ? 600 : 400 }}>{fmtDate(f.invoice_date_due)}</div>
              <div style={{ fontWeight: 600, color: C.txt }}>{fmt(f.amount_total)} TND</div>
              <FactureBadge state={f.payment_state} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// EXPORT PRINCIPAL
// ═══════════════════════════════════════════════════════════════
export default function GlobalAdminDashboard({ stats, users = [] }) {
  return (
    <div>
      <StatsUsersSection stats={stats} users={users} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <div style={{ flex: 1, height: 1, background: C.border }} />
        <span style={{ fontSize: 11, color: C.txtMute, fontWeight: 600, letterSpacing: '0.8px' }}>SUPERVISION GLOBALE</span>
        <div style={{ flex: 1, height: 1, background: C.border }} />
      </div>

      <ProjetsSection />
      <CommandesSection />
      <FacturesSection />
    </div>
  );
}