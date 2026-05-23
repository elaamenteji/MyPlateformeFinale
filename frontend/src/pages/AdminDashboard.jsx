import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProfileSection from '../components/ProfileSection';
import NotificationBell from '../components/NotificationBell';
import OdooSyncPage from './OdooSyncPage';
import {
  LayoutDashboard, Users, UserCircle,
  LogOut, Plus, FolderKanban,
  Mail, CheckCircle2, Eye, EyeOff, RefreshCw,
  TrendingUp, Shield, AlertCircle, BarChart2, Pencil, Trash2,
} from 'lucide-react';

const API = 'http://localhost:5000';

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

const CHART_COLORS  = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981'];
const AVATAR_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

const ROLE_CONFIG = {
  admin:       { bg: '#eff6ff', color: C.blue,   label: 'Admin'       },
  client:      { bg: '#f5f3ff', color: C.purple, label: 'Client'      },
  fournisseur: { bg: '#ecfdf5', color: C.green,  label: 'Fournisseur' },
  partenaire:  { bg: '#fffbeb', color: C.amber,  label: 'Partenaire'  },
};

const STATUS_CFG = {
  on_track:  { label: 'En cours',  color: C.green,  bg: C.greenBg,  border: C.greenBd  },
  at_risk:   { label: 'À risque',  color: C.amber,  bg: C.amberBg,  border: C.amberBd  },
  off_track: { label: 'En retard', color: C.red,    bg: C.redBg,    border: C.redBd    },
  done:      { label: 'Terminé',   color: C.purple, bg: C.purpleBg, border: C.purpleBd },
};

const ROLE_ID_MAP  = { client: 2, fournisseur: 3, partenaire: 4 };
const initiales    = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();
const fmtDate      = (d) => d ? new Date(d).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(v);
const genPassword  = () => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!$%';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

// ── Pills ──────────────────────────────────────────────────────
const StatutPill = ({ statut }) => {
  const map = {
    actif:   { bg: C.greenBg, color: C.green, dot: C.green },
    inactif: { bg: C.amberBg, color: C.amber, dot: C.amber },
    bloque:  { bg: C.redBg,   color: C.red,   dot: C.red   },
  };
  const s = map[statut] || map.inactif;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, display: 'inline-block' }} />
      {statut}
    </span>
  );
};

const RolePill = ({ role }) => {
  const rc = ROLE_CONFIG[role] || { bg: '#f1f5f9', color: C.txtMid, label: role };
  return <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: rc.bg, color: rc.color }}>{rc.label}</span>;
};

const BadgeAdmin = ({ config }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 600, background: config.bg, color: config.color, border: `1px solid ${config.border}` }}>
    {config.label}
  </span>
);

// ── KPIs Management ────────────────────────────────────────────
const DEPARTEMENTS = ['Production', 'Commercial', 'RH', 'Logistique'];
const DEPT_COLORS  = {
  Production: { color: '#10b981', bg: '#ecfdf5' },
  Commercial: { color: '#3b82f6', bg: '#eff6ff' },
  RH:         { color: '#8b5cf6', bg: '#f5f3ff' },
  Logistique: { color: '#f59e0b', bg: '#fffbeb' },
};
const emptyForm = { departement: 'Production', indicateur: '', valeur: '', unite: '', periode: '' };

const KpisManagement = ({ token }) => {
  const [kpis,         setKpis]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filtreDept,   setFiltreDept]   = useState('tous');
  const [filtrePeriode,setFiltrePeriode]= useState('tous');
  const [periodes,     setPeriodes]     = useState([]);
  const [modal,        setModal]        = useState(null);
  const [selected,     setSelected]     = useState(null);
  const [form,         setForm]         = useState(emptyForm);
  const [saving,       setSaving]       = useState(false);
  const [msg,          setMsg]          = useState({ text: '', type: '' });

  const showMsg = (text, type) => { setMsg({ text, type }); setTimeout(() => setMsg({ text: '', type: '' }), 3500); };

  const fetchKpis = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/api/kpis`, { headers: { Authorization: `Bearer ${token}` } });
      setKpis(data.data || []);
    } catch {} finally { setLoading(false); }
  };

  const fetchPeriodes = async () => {
    try {
      const { data } = await axios.get(`${API}/api/kpis/periodes`, { headers: { Authorization: `Bearer ${token}` } });
      setPeriodes(data.data || []);
    } catch {}
  };

  useEffect(() => { fetchKpis(); fetchPeriodes(); }, []);

  const openAdd    = () => { setForm(emptyForm); setModal('add'); };
  const openEdit   = (k) => { setSelected(k); setForm({ departement: k.departement, indicateur: k.indicateur, valeur: k.valeur, unite: k.unite || '', periode: k.periode }); setModal('edit'); };
  const openDelete = (k) => { setSelected(k); setModal('delete'); };
  const closeModal = () => { setModal(null); setSelected(null); setForm(emptyForm); };

  const handleSave = async () => {
    if (!form.indicateur || form.valeur === '' || !form.periode) { showMsg('Remplissez tous les champs requis.', 'error'); return; }
    setSaving(true);
    try {
      if (modal === 'add') {
        await axios.post(`${API}/api/kpis`, form, { headers: { Authorization: `Bearer ${token}` } });
        showMsg('✅ KPI ajouté avec succès.', 'success');
      } else {
        await axios.put(`${API}/api/kpis/${selected.id}`, form, { headers: { Authorization: `Bearer ${token}` } });
        showMsg('✅ KPI modifié avec succès.', 'success');
      }
      closeModal(); fetchKpis(); fetchPeriodes();
    } catch (err) { showMsg(err.response?.data?.message || 'Erreur serveur.', 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await axios.delete(`${API}/api/kpis/${selected.id}`, { headers: { Authorization: `Bearer ${token}` } });
      showMsg('✅ KPI supprimé.', 'success');
      closeModal(); fetchKpis(); fetchPeriodes();
    } catch { showMsg('Erreur suppression.', 'error'); }
    finally { setSaving(false); }
  };

  const filtered = kpis
    .filter(k => filtreDept    === 'tous' || k.departement === filtreDept)
    .filter(k => filtrePeriode === 'tous' || k.periode     === filtrePeriode);

  const inputStyle = { padding: '11px 14px', borderRadius: 12, border: `1.5px solid ${C.border}`, outline: 'none', fontSize: 13, width: '100%', color: C.txt, boxSizing: 'border-box', background: C.surfaceAlt, fontFamily: "'Segoe UI', system-ui, sans-serif" };

  return (
    <div>
      {msg.text && (
        <div style={{ marginBottom: 16, padding: '12px 18px', borderRadius: 12, fontSize: 13, fontWeight: 500, background: msg.type === 'success' ? C.greenBg : C.redBg, color: msg.type === 'success' ? C.green : C.red, border: `1px solid ${msg.type === 'success' ? C.greenBd : C.redBd}` }}>
          {msg.text}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {['tous', ...DEPARTEMENTS].map(d => (
              <button key={d} onClick={() => setFiltreDept(d)} style={{ padding: '6px 14px', fontSize: 12, borderRadius: 20, cursor: 'pointer', fontWeight: filtreDept === d ? 700 : 500, border: `1.5px solid ${filtreDept === d ? C.accent : C.border}`, background: filtreDept === d ? C.accentGlow : C.surface, color: filtreDept === d ? C.accent : C.txtMid, transition: 'all 0.15s' }}>
                {d === 'tous' ? 'Tous' : d}
              </button>
            ))}
          </div>
          {periodes.length > 0 && (
            <select value={filtrePeriode} onChange={e => setFiltrePeriode(e.target.value)} style={{ padding: '6px 12px', borderRadius: 10, border: `1.5px solid ${C.border}`, fontSize: 12, color: C.txtMid, background: C.surface, cursor: 'pointer' }}>
              <option value="tous">Toutes les périodes</option>
              {periodes.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          )}
        </div>
        <button onClick={openAdd} style={{ background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', border: 'none', borderRadius: 12, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 4px 12px rgba(99,102,241,0.4)' }}>
          <Plus size={15} /> Ajouter KPI
        </button>
      </div>

      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr 1fr 1fr 1fr 1fr', padding: '10px 22px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
          {['DÉPARTEMENT', 'INDICATEUR', 'VALEUR', 'UNITÉ', 'PÉRIODE', 'ACTIONS'].map(h => (
            <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>{h}</span>
          ))}
        </div>
        {loading
          ? <div style={{ textAlign: 'center', padding: '48px', color: C.txtMute, fontSize: 13 }}>Chargement…</div>
          : filtered.length === 0
          ? <div style={{ textAlign: 'center', padding: '48px', color: C.txtMute, fontSize: 13 }}>Aucun KPI trouvé.</div>
          : filtered.map(kpi => {
            const dc = DEPT_COLORS[kpi.departement] || { color: C.accent, bg: C.accentGlow };
            return (
              <div key={kpi.id} style={{ display: 'grid', gridTemplateColumns: '1.5fr 2fr 1fr 1fr 1fr 1fr', padding: '13px 22px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: dc.bg, color: dc.color, width: 'fit-content' }}>{kpi.departement}</span>
                <span style={{ fontSize: 13, fontWeight: 500, color: C.txt }}>{kpi.indicateur}</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: dc.color }}>{parseFloat(kpi.valeur).toLocaleString('fr-TN')}</span>
                <span style={{ fontSize: 12, color: C.txtMid }}>{kpi.unite || '—'}</span>
                <span style={{ fontSize: 12, color: C.txtMid, background: C.surfaceAlt, padding: '3px 10px', borderRadius: 20, width: 'fit-content' }}>{kpi.periode}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => openEdit(kpi)} style={{ padding: '6px 12px', borderRadius: 10, border: 'none', background: C.accentGlow, color: C.accent, cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Pencil size={12} /> Modifier
                  </button>
                  <button onClick={() => openDelete(kpi)} style={{ padding: '6px 12px', borderRadius: 10, border: 'none', background: C.redBg, color: C.red, cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Trash2 size={12} /> Supprimer
                  </button>
                </div>
              </div>
            );
          })
        }
      </div>

      {(modal === 'add' || modal === 'edit') && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,16,51,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)' }}>
          <div style={{ background: C.surface, borderRadius: 24, padding: '30px 32px', width: 460, boxShadow: '0 24px 64px rgba(13,16,51,0.2)', border: `1px solid ${C.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.txt }}>{modal === 'add' ? '➕ Ajouter un KPI' : '✏️ Modifier le KPI'}</h3>
              <button onClick={closeModal} style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, width: 32, height: 32, borderRadius: 10, fontSize: 16, cursor: 'pointer', color: C.txtMid, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, display: 'block', marginBottom: 6 }}>Département *</label>
                <select value={form.departement} onChange={e => setForm({ ...form, departement: e.target.value })} style={inputStyle}>
                  {DEPARTEMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, display: 'block', marginBottom: 6 }}>Indicateur *</label>
                <input value={form.indicateur} onChange={e => setForm({ ...form, indicateur: e.target.value })} style={inputStyle} placeholder="Ex: Taux de production" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, display: 'block', marginBottom: 6 }}>Valeur *</label>
                  <input type="number" value={form.valeur} onChange={e => setForm({ ...form, valeur: e.target.value })} style={inputStyle} placeholder="Ex: 87.5" />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, display: 'block', marginBottom: 6 }}>Unité</label>
                  <input value={form.unite} onChange={e => setForm({ ...form, unite: e.target.value })} style={inputStyle} placeholder="Ex: %, unités, TND" />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, display: 'block', marginBottom: 6 }}>Période * <span style={{ color: C.txtMute, fontWeight: 400 }}>(format: YYYY-MM)</span></label>
                <input value={form.periode} onChange={e => setForm({ ...form, periode: e.target.value })} style={inputStyle} placeholder="Ex: 2026-05" />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button onClick={closeModal} style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${C.border}`, background: C.surfaceAlt, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: C.txtMid }}>Annuler</button>
                <button onClick={handleSave} disabled={saving} style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: saving ? '#c7d2fe' : `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13, boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}>
                  {saving ? 'Enregistrement...' : modal === 'add' ? '✅ Ajouter' : '✅ Enregistrer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modal === 'delete' && selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,16,51,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)' }}>
          <div style={{ background: C.surface, borderRadius: 24, padding: '30px 32px', width: 420, boxShadow: '0 24px 64px rgba(13,16,51,0.2)', border: `1px solid ${C.border}` }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🗑️</div>
              <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700, color: C.txt }}>Supprimer ce KPI ?</h3>
              <p style={{ fontSize: 13, color: C.txtMute, margin: 0, lineHeight: 1.6 }}>
                <strong style={{ color: C.txt }}>{selected.indicateur}</strong><br />{selected.departement} — {selected.periode}
              </p>
            </div>
            <div style={{ background: C.redBg, border: `1px solid ${C.redBd}`, borderRadius: 10, padding: '10px 14px', fontSize: 12, color: C.red, marginBottom: 20 }}>⚠️ Cette action est irréversible.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={closeModal} style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${C.border}`, background: C.surfaceAlt, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: C.txtMid }}>Annuler</button>
              <button onClick={handleDelete} disabled={saving} style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: saving ? '#fca5a5' : `linear-gradient(135deg, ${C.red}, #db2777)`, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13 }}>
                {saving ? 'Suppression...' : '🗑️ Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Admin Projets ──────────────────────────────────────────────
const AdminProjetsPage = () => {
  const [projets, setProjets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtre,  setFiltre]  = useState('tous');
  useEffect(() => { axios.get(`${API}/api/projets`).then(r => setProjets(r.data.data || [])).catch(console.error).finally(() => setLoading(false)); }, []);
  const filtres  = [{ key: 'tous', label: 'Tous' }, { key: 'on_track', label: 'En cours' }, { key: 'at_risk', label: 'À risque' }, { key: 'off_track', label: 'En retard' }, { key: 'done', label: 'Terminés' }];
  const filtered = filtre === 'tous' ? projets : projets.filter(p => p.last_update_status === filtre);
  const s = { total: projets.length, enCours: projets.filter(p => p.last_update_status === 'on_track').length, aRisque: projets.filter(p => p.last_update_status === 'at_risk').length, termines: projets.filter(p => p.last_update_status === 'done').length };
  if (loading) return <div style={{ textAlign: 'center', padding: '60px 0', color: C.txtMute, fontSize: 13 }}>Chargement…</div>;
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { label: 'Total projets', value: s.total,    color: C.accent, bg: C.accentGlow, border: `${C.accent}30` },
          { label: 'En cours',      value: s.enCours,  color: C.green,  bg: C.greenBg,    border: C.greenBd       },
          { label: 'À risque',      value: s.aRisque,  color: C.amber,  bg: C.amberBg,    border: C.amberBd       },
          { label: 'Terminés',      value: s.termines, color: C.purple, bg: C.purpleBg,   border: C.purpleBd      },
        ].map((c, i) => (
          <div key={i} style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 16, padding: '20px 22px', border: `1px solid ${c.border}`, boxShadow: C.shadow }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: c.color, marginBottom: 4 }}>{c.value}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: c.color }}>{c.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {filtres.map(f => (
          <button key={f.key} onClick={() => setFiltre(f.key)} style={{ padding: '6px 16px', fontSize: 12, fontWeight: filtre === f.key ? 700 : 500, border: `1.5px solid ${filtre === f.key ? C.accent : C.border}`, borderRadius: 20, cursor: 'pointer', background: filtre === f.key ? C.accentGlow : C.surface, color: filtre === f.key ? C.accent : C.txtMid, transition: 'all 0.15s' }}>
            {f.label} <span style={{ opacity: 0.5, marginLeft: 3 }}>({projets.filter(p => f.key === 'tous' || p.last_update_status === f.key).length})</span>
          </button>
        ))}
      </div>
      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr', padding: '10px 22px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
          {['PROJET', 'CLIENT', 'DÉBUT', 'FIN', 'STATUT'].map(h => <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>{h}</span>)}
        </div>
        {filtered.length === 0
          ? <div style={{ padding: '40px', textAlign: 'center', color: C.txtMute, fontSize: 13 }}>Aucun projet.</div>
          : filtered.map(p => (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1fr', padding: '14px 22px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
              <div><div style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>{p.name}</div>{p.description && <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 280 }}>{p.description}</div>}</div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{p.client_email || '—'}</div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{fmtDate(p.date_start)}</div>
              <div style={{ fontSize: 11, color: C.txtMid }}>{fmtDate(p.date)}</div>
              <BadgeAdmin config={STATUS_CFG[p.last_update_status] || STATUS_CFG.on_track} />
            </div>
          ))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// MAIN AdminDashboard
// ══════════════════════════════════════════════════════════════
const AdminDashboard = () => {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();

  const [users,          setUsers]          = useState([]);
  const [stats,          setStats]          = useState(null);
  const [activePage,     setActivePage]     = useState('dashboard');
  const [showModal,      setShowModal]      = useState(false);
  const [loading,        setLoading]        = useState(false);
  const [message,        setMessage]        = useState({ text: '', type: '' });
  const [hoveredNav,     setHoveredNav]     = useState(null);
  const [modalMode,      setModalMode]      = useState('manual');
  const [pwMode,         setPwMode]         = useState('auto');
  const [manualPw,       setManualPw]       = useState('');
  const [showManualPw,   setShowManualPw]   = useState(false);
  const [generatedPw,    setGeneratedPw]    = useState(() => genPassword());
  const [emailError,     setEmailError]     = useState('');
  const [form,           setForm]           = useState({ nom: '', prenom: '', email: '', role_id: 2 });
  const [odooContacts,   setOdooContacts]   = useState([]);
  const [odooLoading,    setOdooLoading]    = useState(false);
  const [selectedContact,setSelectedContact]= useState(null);
  const [odooRoleId,     setOdooRoleId]     = useState(2);
  const [editEmailModal, setEditEmailModal] = useState(false);
  const [editEmailUser,  setEditEmailUser]  = useState(null);
  const [newEmail,       setNewEmail]       = useState('');
  const [editEmailError, setEditEmailError] = useState('');
  const [generatedEditPw,setGeneratedEditPw]= useState('');

  const donutRef   = useRef(null);
  const barRef     = useRef(null);
  const donutChart = useRef(null);
  const barChart   = useRef(null);

  const fetchStats = async () => { try { const { data } = await axios.get(`${API}/api/users/stats`); setStats(data.data); } catch {} };
  const fetchUsers = async () => { try { const { data } = await axios.get(`${API}/api/users`);       setUsers(data.data); } catch {} };
  const fetchOdooContacts = async () => {
    setOdooLoading(true);
    try { const { data } = await axios.get(`${API}/api/sync/odoo-contacts`, { headers: { Authorization: `Bearer ${token}` } }); setOdooContacts(data.data || []); }
    catch { setOdooContacts([]); } finally { setOdooLoading(false); }
  };

  useEffect(() => { fetchStats(); fetchUsers(); }, []);

  useEffect(() => {
    if (activePage !== 'dashboard' || !stats) return;
    const build = () => {
      if (!window.Chart) return;
      window.Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
      if (donutRef.current) {
        donutChart.current?.destroy();
        donutChart.current = new window.Chart(donutRef.current, {
          type: 'doughnut',
          data: { labels: ['Clients', 'Fournisseurs', 'Partenaires', 'Admins'], datasets: [{ data: [parseInt(stats.clients||0), parseInt(stats.fournisseurs||0), parseInt(stats.partenaires||0), parseInt(stats.admins||0)], backgroundColor: CHART_COLORS, borderWidth: 0, hoverOffset: 6 }] },
          options: { cutout: '75%', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
        });
      }
      if (barRef.current) {
        barChart.current?.destroy();
        barChart.current = new window.Chart(barRef.current, {
          type: 'bar',
          data: { labels: ['Actifs', 'Inactifs', 'Bloqués'], datasets: [{ data: [parseInt(stats.actifs||0), parseInt(stats.inactifs||0), parseInt(stats.bloques||0)], backgroundColor: ['#10b981', '#f59e0b', '#ef4444'], borderRadius: 10, borderSkipped: false, maxBarThickness: 50 }] },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 }, color: C.txtMute }, grid: { color: '#f0f3ff' } }, x: { grid: { display: false }, ticks: { font: { size: 11 }, color: C.txtMid } } } },
        });
      }
    };
    if (!window.Chart) {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
      s.onload = build; document.head.appendChild(s);
    } else { build(); }
    return () => { donutChart.current?.destroy(); barChart.current?.destroy(); };
  }, [activePage, stats]);

  const handleLogout    = async () => { await logout(); navigate('/login'); };
  const showMsg         = (text, type) => { setMessage({ text, type }); setTimeout(() => setMessage({ text: '', type: '' }), 4000); };
  const handleEmailChange = (v) => { setForm(p => ({ ...p, email: v })); setEmailError(!v ? '' : !isValidEmail(v) ? 'Email invalide' : ''); };

  const resetModal = () => {
    setShowModal(false); setModalMode('manual');
    setForm({ nom: '', prenom: '', email: '', role_id: 2 });
    setPwMode('auto'); setManualPw(''); setShowManualPw(false);
    setGeneratedPw(genPassword()); setEmailError('');
    setSelectedContact(null); setOdooContacts([]); setOdooRoleId(2);
  };

  const openModal    = () => { setShowModal(true); setModalMode('manual'); };
  const switchToOdoo = () => { setModalMode('odoo'); fetchOdooContacts(); };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!isValidEmail(form.email)) { setEmailError('Email invalide'); return; }
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/auth/create-user-mail`, { ...form, mot_de_passe: pwMode === 'manual' ? manualPw : generatedPw });
      if (res.data.success) { showMsg(`✅ Compte créé ! Email envoyé à ${form.email}`, 'success'); resetModal(); fetchUsers(); fetchStats(); }
    } catch (err) { showMsg(err.response?.data?.message?.includes('déjà') ? '⚠️ Email déjà utilisé.' : err.response?.data?.message || 'Erreur serveur.', 'error'); }
    finally { setLoading(false); }
  };

  const handleCreateFromOdoo = async () => {
    if (!selectedContact) return; setLoading(true);
    try {
      const res = await axios.post(`${API}/api/sync/create-from-odoo`, { odoo_id: selectedContact.odoo_id, nom: selectedContact.nom, prenom: selectedContact.prenom, email: selectedContact.email, telephone: selectedContact.telephone, role_id: odooRoleId }, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data.success) { showMsg(`✅ Compte créé pour ${selectedContact.prenom} ${selectedContact.nom}`, 'success'); resetModal(); fetchUsers(); fetchStats(); }
    } catch (err) { showMsg(err.response?.data?.message || 'Erreur serveur.', 'error'); }
    finally { setLoading(false); }
  };

  const handleStatut = async (id, statut) => {
    try { await axios.patch(`${API}/api/users/${id}/statut`, { statut }, { headers: { Authorization: `Bearer ${token}` } }); showMsg(`Statut mis à jour : ${statut}`, 'success'); fetchUsers(); fetchStats(); }
    catch { showMsg('Erreur.', 'error'); }
  };

  const handleEditEmail = async () => {
    if (!isValidEmail(newEmail)) return setEditEmailError('Email invalide.');
    if (newEmail.toLowerCase() === editEmailUser.email.toLowerCase()) return setEditEmailError("Doit être différent de l'ancien.");
    setLoading(true);
    try {
      await axios.patch(`${API}/api/users/${editEmailUser.id}/email`, { email: newEmail, newPassword: generatedEditPw }, { headers: { Authorization: `Bearer ${token}` } });
      showMsg(`✅ Email mis à jour pour ${editEmailUser.prenom} ${editEmailUser.nom}`, 'success');
      setEditEmailModal(false); fetchUsers();
    } catch (err) { setEditEmailError(err.response?.data?.message || 'Erreur serveur.'); }
    finally { setLoading(false); }
  };

  const getPwStrength = (v) => { let sc = 0; if (v.length>=6)sc++; if (v.length>=8)sc++; if (/[A-Z]/.test(v)&&/[0-9]/.test(v))sc++; if (/[@#!$%]/.test(v))sc++; return sc; };

  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={16} /> },
    { id: 'users',     label: 'Utilisateurs',    icon: <Users size={16} />            },
    { id: 'projets',   label: 'Projets',         icon: <FolderKanban size={16} />     },
    { id: 'kpis',      label: 'KPIs',            icon: <BarChart2 size={16} />        },
    { id: 'odooSync',  label: 'Sync Odoo',       icon: <RefreshCw size={16} />        },
    { id: 'profil',    label: 'Mon Profil',      icon: <UserCircle size={16} />       },
  ];

  const pageTitle = {
    dashboard: 'Tableau de bord',
    users:     'Gestion Utilisateurs',
    projets:   'Projets',
    kpis:      'Gestion KPIs',
    odooSync:  'Synchronisation Odoo',
    profil:    'Mon Profil',
  };

  // ✅ Stat cards — smooth pastel identique screenshot
  const statCards = stats ? [
    { label: 'Total Utilisateurs', value: stats.total,    color: C.accent, bg: '#f0f0ff', border: '#c7d2fe', icon: <Users size={18} color={C.accent} />,       sub: 'utilisateurs enregistrés' },
    { label: 'Comptes Actifs',     value: stats.actifs,   color: C.green,  bg: C.greenBg, border: C.greenBd, icon: <TrendingUp size={18} color={C.green} />,   sub: 'comptes actifs'           },
    { label: 'Comptes Inactifs',   value: stats.inactifs, color: C.amber,  bg: C.amberBg, border: C.amberBd, icon: <AlertCircle size={18} color={C.amber} />,  sub: 'en attente'               },
    { label: 'Comptes Bloqués',    value: stats.bloques,  color: C.red,    bg: C.redBg,   border: C.redBd,   icon: <Shield size={18} color={C.red} />,         sub: 'accès bloqué'             },
  ] : [];

  const inputStyle = { padding: '11px 14px', borderRadius: 12, border: `1.5px solid ${C.border}`, outline: 'none', fontSize: 13, width: '100%', fontFamily: "'Segoe UI', system-ui, sans-serif", color: C.txt, boxSizing: 'border-box', background: C.surfaceAlt, transition: 'border-color 0.2s' };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: "'Segoe UI', system-ui, sans-serif", background: C.bg }}>

      {/* ━━ Sidebar ━━ */}
      <div style={{ width: 240, background: C.sidebarBg, display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'relative' }}>
        <div style={{ position: 'absolute', top: -40, left: '50%', transform: 'translateX(-50%)', width: 200, height: 200, background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${C.sidebarBd}` }}>
          <img src="/logo_mitech.png" style={{ height: 52, width: 'auto', objectFit: 'contain' }} onError={e => e.target.style.display='none'} alt="Mitech" />
        </div>
        <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#c8cce8', letterSpacing: '1.2px', padding: '0 8px', marginBottom: 10 }}>NAVIGATION</div>
          {navItems.map(item => {
            const isActive = activePage === item.id;
            return (
              <div key={item.id} onClick={() => setActivePage(item.id)} onMouseEnter={() => setHoveredNav(item.id)} onMouseLeave={() => setHoveredNav(null)}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', marginBottom: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{initiales(user?.nom, user?.prenom)}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: C.txt, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.prenom} {user?.nom}</div>
              <div style={{ fontSize: 10, color: C.txtMute }}>Administrateur</div>
            </div>
          </div>
          <button onClick={handleLogout} style={{ width: '100%', padding: '9px', background: '#fef2f2', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: 'all 0.15s' }}>
            <LogOut size={13} /> Déconnexion
          </button>
        </div>
      </div>

      {/* ━━ Main ━━ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Topbar */}
        <div style={{ background: C.surface, padding: '14px 28px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 0 rgba(13,16,51,0.04)' }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>{pageTitle[activePage]}</div>
            <div style={{ fontSize: 11, color: C.txtMute, marginTop: 1 }}>{new Date().toLocaleDateString('fr-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NotificationBell userRole="admin" />
            {activePage === 'users' && (
              <button onClick={openModal} style={{ background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', border: 'none', borderRadius: 12, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 4px 12px rgba(99,102,241,0.4)' }}>
                <Plus size={15} /> Créer utilisateur
              </button>
            )}
          </div>
        </div>

        {/* Message */}
        {message.text && (
          <div style={{ margin: '14px 28px 0', padding: '12px 18px', borderRadius: 12, fontSize: 13, fontWeight: 500, background: message.type === 'success' ? C.greenBg : C.redBg, color: message.type === 'success' ? C.green : C.red, border: `1px solid ${message.type === 'success' ? C.greenBd : C.redBd}`, display: 'flex', alignItems: 'center', gap: 8 }}>
            {message.text}
          </div>
        )}

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '24px 28px' }}>

          {/* ━━ Dashboard ━━ */}
          {activePage === 'dashboard' && (
            <>
              {/* ✅ Stat cards smooth pastel */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 16, marginBottom: 20 }}>
                {statCards.map((c, i) => (
                  <div key={i} style={{ background: `linear-gradient(135deg, ${c.color}15, ${c.bg})`, borderRadius: 20, padding: '22px 22px 18px', border: `1px solid ${c.border}`, boxShadow: C.shadow, display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: C.shadowMd, flexShrink: 0 }}>
                      {c.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: 34, fontWeight: 800, color: c.color, lineHeight: 1 }}>{c.value}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: c.color, marginTop: 4 }}>{c.label}</div>
                      <div style={{ fontSize: 10, color: C.txtMute, marginTop: 2 }}>{c.sub}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                <div style={{ background: C.surface, borderRadius: 20, padding: '20px 24px', boxShadow: C.shadow, border: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.txt, marginBottom: 4 }}>Répartition par rôle</div>
                  <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 14 }}>Distribution des utilisateurs</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    {['Clients', 'Fournisseurs', 'Partenaires', 'Admins'].map((l, i) => (
                      <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.txtMid, background: C.surfaceAlt, padding: '4px 10px', borderRadius: 20 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: CHART_COLORS[i], display: 'inline-block' }} />
                        {l} <strong style={{ color: C.txt }}>{stats ? parseInt([stats.clients, stats.fournisseurs, stats.partenaires, stats.admins][i] || 0) : 0}</strong>
                      </span>
                    ))}
                  </div>
                  <div style={{ position: 'relative', height: 180 }}><canvas ref={donutRef} /></div>
                </div>
                <div style={{ background: C.surface, borderRadius: 20, padding: '20px 24px', boxShadow: C.shadow, border: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.txt, marginBottom: 4 }}>Répartition par statut</div>
                  <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 14 }}>Statut des comptes</div>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                    {[{ label: 'Actifs', color: C.green, val: stats?.actifs }, { label: 'Inactifs', color: C.amber, val: stats?.inactifs }, { label: 'Bloqués', color: C.red, val: stats?.bloques }].map(({ label, color, val }) => (
                      <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.txtMid, background: C.surfaceAlt, padding: '4px 10px', borderRadius: 20 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, display: 'inline-block' }} />
                        {label} <strong style={{ color: C.txt }}>{parseInt(val || 0)}</strong>
                      </span>
                    ))}
                  </div>
                  <div style={{ position: 'relative', height: 180 }}><canvas ref={barRef} /></div>
                </div>
              </div>

              {/* Recent Users */}
              <div style={{ background: C.surface, borderRadius: 20, overflow: 'hidden', boxShadow: C.shadow, border: `1px solid ${C.border}` }}>
                <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Utilisateurs récents</div>
                    <div style={{ fontSize: 11, color: C.txtMute, marginTop: 2 }}>Les 5 derniers comptes créés</div>
                  </div>
                  <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: C.accentGlow, color: C.accent }}>{users.length} total</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>
                  {['UTILISATEUR', 'EMAIL', 'RÔLE', 'STATUT'].map(h => <span key={h}>{h}</span>)}
                </div>
                {users.slice(0, 5).map((u, i) => (
                  <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr', padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: `linear-gradient(135deg, ${AVATAR_COLORS[i % AVATAR_COLORS.length]}, ${AVATAR_COLORS[(i+1) % AVATAR_COLORS.length]})`, color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{initiales(u.nom, u.prenom)}</div>
                      <span style={{ fontWeight: 600, color: C.txt, fontSize: 13 }}>{u.prenom} {u.nom}</span>
                    </div>
                    <div style={{ color: C.txtMid, fontSize: 12 }}>{u.email}</div>
                    <RolePill role={u.role} />
                    <StatutPill statut={u.statut} />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ━━ Users ━━ */}
          {activePage === 'users' && (
            <div style={{ background: C.surface, borderRadius: 20, overflow: 'hidden', boxShadow: C.shadow, border: `1px solid ${C.border}` }}>
              <div style={{ padding: '18px 24px', borderBottom: `1px solid ${C.borderXs}` }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Tous les utilisateurs</div>
                <div style={{ fontSize: 11, color: C.txtMute, marginTop: 2 }}>{users.length} utilisateur(s) enregistré(s)</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1.8fr', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}`, fontSize: 10, fontWeight: 700, color: C.txtMute, letterSpacing: '0.6px' }}>
                {['UTILISATEUR', 'EMAIL', 'RÔLE', 'STATUT', 'ACTIONS'].map(h => <span key={h}>{h}</span>)}
              </div>
              {users.length === 0
                ? <div style={{ padding: 48, textAlign: 'center', color: C.txtMute, fontSize: 13 }}>Aucun utilisateur.</div>
                : users.map((u, i) => (
                  <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1.8fr', padding: '14px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: `linear-gradient(135deg, ${AVATAR_COLORS[i % AVATAR_COLORS.length]}, ${AVATAR_COLORS[(i+1) % AVATAR_COLORS.length]})`, color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{initiales(u.nom, u.prenom)}</div>
                      <span style={{ fontWeight: 600, color: C.txt, fontSize: 13 }}>{u.prenom} {u.nom}</span>
                    </div>
                    <div style={{ color: C.txtMid, fontSize: 12 }}>{u.email}</div>
                    <RolePill role={u.role} />
                    <StatutPill statut={u.statut} />
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button onClick={() => handleStatut(u.id, u.statut === 'actif' ? 'bloque' : 'actif')}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 12, border: 'none', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#fff', boxShadow: '0 4px 12px rgba(99,102,241,0.4)' }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                        {u.statut === 'actif' ? 'Bloquer' : 'Activer'}
                      </button>
                      <button onClick={() => { setEditEmailUser(u); setNewEmail(u.email); setEditEmailError(''); setGeneratedEditPw(genPassword()); setEditEmailModal(true); }}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 12, border: 'none', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#fff', boxShadow: '0 4px 12px rgba(99,102,241,0.4)' }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 7L2 7" /></svg>
                        Email
                      </button>
                    </div>
                  </div>
                ))
              }
            </div>
          )}

          {activePage === 'projets'  && <AdminProjetsPage />}
          {activePage === 'kpis'     && <KpisManagement token={token} />}
          {activePage === 'odooSync' && <OdooSyncPage />}
          {activePage === 'profil'   && <ProfileSection accentColor={C.accent} showPasswordTab={true} />}
        </div>
      </div>

      {/* ━━ Modal Créer Utilisateur ━━ */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,16,51,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)' }}>
          <div style={{ background: C.surface, borderRadius: 24, padding: '30px 32px', width: modalMode === 'odoo' ? 560 : 460, maxHeight: '88vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(13,16,51,0.2)', border: `1px solid ${C.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
              <div>
                <h3 style={{ margin: 0, color: C.txt, fontSize: 17, fontWeight: 700 }}>Nouvel utilisateur</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: C.txtMute }}>{modalMode === 'odoo' ? 'Depuis Odoo ERP' : 'Un email de bienvenue sera envoyé'}</p>
              </div>
              <button onClick={resetModal} style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, width: 32, height: 32, borderRadius: 10, fontSize: 16, cursor: 'pointer', color: C.txtMid, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>
            <div style={{ display: 'flex', border: `1.5px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 22 }}>
              {[{ key: 'manual', label: '✏️ Saisie manuelle' }, { key: 'odoo', label: '🔄 Depuis Odoo' }].map(opt => (
                <button key={opt.key} type="button" onClick={() => opt.key === 'odoo' ? switchToOdoo() : setModalMode('manual')}
                  style={{ flex: 1, padding: '11px', border: 'none', fontSize: 13, fontWeight: modalMode === opt.key ? 700 : 500, cursor: 'pointer', background: modalMode === opt.key ? C.accentGlow : C.surface, color: modalMode === opt.key ? C.accent : C.txtMid, borderRight: opt.key === 'manual' ? `1.5px solid ${C.border}` : 'none', transition: 'all 0.15s' }}>
                  {opt.label}
                </button>
              ))}
            </div>
            {modalMode === 'manual' && (
              <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {[{ ph: 'Prénom', key: 'prenom' }, { ph: 'Nom', key: 'nom' }].map(({ ph, key }) => (
                    <input key={key} style={inputStyle} placeholder={ph} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} required />
                  ))}
                </div>
                <div>
                  <input style={{ ...inputStyle, borderColor: !form.email ? C.border : emailError ? C.red : C.green }} type="email" placeholder="Email" value={form.email} onChange={e => handleEmailChange(e.target.value)} required />
                  {emailError && <div style={{ fontSize: 11, color: C.red, marginTop: 5 }}>✕ {emailError}</div>}
                  {form.email && !emailError && <div style={{ fontSize: 11, color: C.green, marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle2 size={11} /> Format valide</div>}
                </div>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, margin: '0 0 8px' }}>Mot de passe</p>
                  <div style={{ display: 'flex', border: `1.5px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 12 }}>
                    {[{ key: 'auto', label: '✦ Auto' }, { key: 'manual', label: '✎ Manuel' }].map(opt => (
                      <button key={opt.key} type="button" onClick={() => setPwMode(opt.key)}
                        style={{ flex: 1, padding: '10px', border: 'none', fontSize: 12, fontWeight: pwMode === opt.key ? 700 : 500, cursor: 'pointer', background: pwMode === opt.key ? C.accentGlow : C.surface, color: pwMode === opt.key ? C.accent : C.txtMid, borderRight: opt.key === 'auto' ? `1.5px solid ${C.border}` : 'none', transition: 'all 0.15s' }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {pwMode === 'auto' && (
                    <div style={{ background: C.surfaceAlt, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: C.txt, letterSpacing: 1 }}>{generatedPw}</span>
                      <button type="button" onClick={() => setGeneratedPw(genPassword())} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.txtMute, display: 'flex' }}><RefreshCw size={14} /></button>
                    </div>
                  )}
                  {pwMode === 'manual' && (
                    <div>
                      <div style={{ position: 'relative' }}>
                        <input style={{ ...inputStyle, paddingRight: 40 }} type={showManualPw ? 'text' : 'password'} placeholder="Min. 8 caractères" value={manualPw} onChange={e => setManualPw(e.target.value)} required />
                        <button type="button" onClick={() => setShowManualPw(!showManualPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.txtMute }}>
                          {showManualPw ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      {manualPw.length > 0 && (() => {
                        const sc = getPwStrength(manualPw);
                        const colors = [C.red, '#f97316', C.amber, C.green];
                        const labels = ['Très faible', 'Faible', 'Moyen', 'Fort ✓'];
                        return <div style={{ marginTop: 8 }}><div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>{[0,1,2,3].map(i => <div key={i} style={{ flex: 1, height: 3, borderRadius: 3, background: i < sc ? colors[sc-1] : C.border, transition: 'background 0.2s' }} />)}</div><span style={{ fontSize: 11, color: colors[Math.max(0,sc-1)] }}>{labels[Math.max(0,sc-1)]}</span></div>;
                      })()}
                    </div>
                  )}
                </div>
                <select style={inputStyle} value={form.role_id} onChange={e => setForm({ ...form, role_id: parseInt(e.target.value) })}>
                  <option value="2">Client</option>
                  <option value="3">Fournisseur</option>
                  <option value="4">Partenaire</option>
                </select>
                <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                  <button type="button" onClick={resetModal} style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${C.border}`, background: C.surfaceAlt, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: C.txtMid }}>Annuler</button>
                  <button type="submit" disabled={loading || (pwMode === 'manual' && manualPw.length < 8) || !!emailError || !form.email}
                    style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: (loading||(pwMode==='manual'&&manualPw.length<8)||!!emailError||!form.email) ? '#c7d2fe' : `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}>
                    {loading ? 'Création...' : <><Mail size={13} /> Créer &amp; Envoyer</>}
                  </button>
                </div>
              </form>
            )}
            {modalMode === 'odoo' && (
              <div>
                {odooLoading ? <div style={{ textAlign: 'center', padding: '40px 0', color: C.txtMute, fontSize: 13 }}>⏳ Chargement Odoo...</div>
                  : odooContacts.length === 0 ? <div style={{ textAlign: 'center', padding: '40px 0', color: C.txtMute, fontSize: 13 }}>📭 Aucun contact disponible</div>
                  : <>
                    <div style={{ maxHeight: 280, overflowY: 'auto', border: `1.5px solid ${C.border}`, borderRadius: 12, marginBottom: 16 }}>
                      {odooContacts.map((c, i) => (
                        <div key={c.odoo_id} onClick={() => { setSelectedContact(c); setOdooRoleId(ROLE_ID_MAP[c.role_suggere] || 2); }}
                          style={{ padding: '12px 16px', borderBottom: i < odooContacts.length-1 ? `1px solid ${C.borderXs}` : 'none', cursor: 'pointer', background: selectedContact?.odoo_id === c.odoo_id ? C.accentGlow : C.surface, display: 'flex', alignItems: 'center', gap: 12, transition: 'background 0.15s' }}>
                          <div style={{ width: 36, height: 36, borderRadius: '50%', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{(c.prenom?.[0]||'')+(c.nom?.[0]||'')}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, color: C.txt }}>{c.prenom} {c.nom}</div>
                            <div style={{ fontSize: 11, color: C.txtMute }}>{c.email}</div>
                          </div>
                          {selectedContact?.odoo_id === c.odoo_id && <CheckCircle2 size={16} color={C.accent} />}
                        </div>
                      ))}
                    </div>
                    {selectedContact && (
                      <div style={{ background: C.accentGlow, border: `1.5px solid ${C.accent}44`, borderRadius: 12, padding: 16, marginBottom: 16 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: C.accent, marginBottom: 10 }}>✅ {selectedContact.prenom} {selectedContact.nom}</div>
                        <select value={odooRoleId} onChange={e => setOdooRoleId(parseInt(e.target.value))} style={inputStyle}>
                          <option value="2">Client</option><option value="3">Fournisseur</option><option value="4">Partenaire</option>
                        </select>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button onClick={resetModal} style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${C.border}`, background: C.surfaceAlt, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: C.txtMid }}>Annuler</button>
                      <button onClick={handleCreateFromOdoo} disabled={!selectedContact || loading}
                        style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: !selectedContact||loading ? '#c7d2fe' : `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                        {loading ? 'Création...' : <><Mail size={13} /> Créer &amp; Envoyer</>}
                      </button>
                    </div>
                  </>
                }
              </div>
            )}
          </div>
        </div>
      )}

      {/* ━━ Modal Modifier Email ━━ */}
      {editEmailModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(13,16,51,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)' }}>
          <div style={{ background: C.surface, borderRadius: 24, padding: '30px 32px', width: 440, boxShadow: '0 24px 64px rgba(13,16,51,0.2)', border: `1px solid ${C.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
              <div>
                <h3 style={{ margin: 0, color: C.txt, fontSize: 17, fontWeight: 700 }}>Modifier l'email</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: C.txtMute }}>{editEmailUser?.prenom} {editEmailUser?.nom}</p>
              </div>
              <button onClick={() => setEditEmailModal(false)} style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, width: 32, height: 32, borderRadius: 10, fontSize: 16, cursor: 'pointer', color: C.txtMid, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>
            <div style={{ background: C.blueBg, border: `1.5px solid ${C.blueBd}`, borderRadius: 12, padding: '12px 16px', fontSize: 12, color: C.blue, marginBottom: 18 }}>
              ℹ️ Email actuel : <strong>{editEmailUser?.email}</strong>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: C.txtMid, display: 'block', marginBottom: 7 }}>Nouvel email</label>
              <input type="email" value={newEmail} onChange={e => { setNewEmail(e.target.value); setEditEmailError(''); }} style={inputStyle} placeholder="nouveau@email.com" />
              {editEmailError && <div style={{ fontSize: 11, color: C.red, marginTop: 6 }}>❌ {editEmailError}</div>}
            </div>
            <div style={{ background: C.surfaceAlt, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: '12px 16px', marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: C.txtMid, marginBottom: 7 }}>🔑 Nouveau mot de passe généré</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: C.txt, letterSpacing: 1 }}>{generatedEditPw}</span>
                <button type="button" onClick={() => setGeneratedEditPw(genPassword())} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.txtMute, display: 'flex' }}><RefreshCw size={14} /></button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setEditEmailModal(false)} style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${C.border}`, background: C.surfaceAlt, cursor: 'pointer', fontWeight: 600, fontSize: 13, color: C.txtMid }}>Annuler</button>
              <button onClick={handleEditEmail} disabled={loading} style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: `linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color: '#fff', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13, opacity: loading ? 0.7 : 1, boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}>
                {loading ? 'Mise à jour...' : '✉️ Mettre à jour'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;