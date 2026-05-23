import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  RefreshCw, CheckCircle, XCircle,
  Users, FolderKanban, CheckSquare,
  ShoppingCart, FileText, Building2,
  TrendingUp, ArrowDown,
} from 'lucide-react';

const API = "http://localhost:5000";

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
  red:         '#ef4444', redBg:   '#fef2f2', redBd:   '#fecaca',
  amber:       '#f59e0b', amberBg: '#fffbeb', amberBd: '#fcd34d',
  blue:        '#3b82f6', blueBg:  '#eff6ff', blueBd:  '#bfdbfe',
  purple:      '#8b5cf6', purpleBg:'#f5f3ff', purpleBd:'#ddd6fe',
  shadow:      '0 1px 3px rgba(13,16,51,0.06)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
  shadowLg:    '0 8px 32px rgba(13,16,51,0.12)',
};

const DEPT_COLORS = {
  Production: { color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0' },
  Commercial: { color: '#3b82f6', bg: '#eff6ff', border: '#bfdbfe' },
  RH:         { color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe' },
  Logistique: { color: '#f59e0b', bg: '#fffbeb', border: '#fcd34d' },
};

// ── Mini Bar Chart (SVG) ──────────────────────────────────────
function BarChart({ data }) {
  const max = Math.max(...data.map(d => d.value), 1);
  const w = 320, h = 160, pad = 36, barW = 40, gap = 20;
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
      {data.map((d, i) => {
        const barH = Math.max(4, ((d.value / max) * (h - pad - 20)));
        const x = pad + i * (barW + gap);
        const y = h - pad - barH;
        return (
          <g key={d.label}>
            <rect x={x} y={y} width={barW} height={barH} rx={6}
              fill={d.color} opacity={0.85} />
            <text x={x + barW / 2} y={h - pad + 14} textAnchor="middle"
              fontSize="9" fill="#9399b8" fontFamily="Segoe UI, sans-serif">
              {d.label}
            </text>
            <text x={x + barW / 2} y={y - 6} textAnchor="middle"
              fontSize="10" fontWeight="700" fill={d.color} fontFamily="Segoe UI, sans-serif">
              {d.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Donut Chart (SVG) ────────────────────────────────────────
function DonutChart({ segments }) {
  const total = segments.reduce((s, d) => s + d.value, 0) || 1;
  const r = 54, cx = 70, cy = 70, stroke = 22;
  let cumul = 0;
  const circ = 2 * Math.PI * r;
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f0f3ff" strokeWidth={stroke} />
      {segments.map((seg, i) => {
        const frac = seg.value / total;
        const dash = frac * circ;
        const offset = circ - cumul * circ;
        cumul += frac;
        return (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={seg.color} strokeWidth={stroke}
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeDashoffset={offset}
            style={{ transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px` }}
          />
        );
      })}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="18" fontWeight="800" fill="#0d1033" fontFamily="Segoe UI, sans-serif">
        {total}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#9399b8" fontFamily="Segoe UI, sans-serif">
        records
      </text>
    </svg>
  );
}

export default function OdooSyncPage() {
  const { token } = useAuth();
  const [status,        setStatus]        = useState(null);
  const [syncing,       setSyncing]       = useState(false);
  const [syncResult,    setSyncResult]    = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [kpis,          setKpis]          = useState({});
  const [dbStats,       setDbStats]       = useState(null);
  const [lastSync,      setLastSync]      = useState(null);
  const [logs,          setLogs]          = useState([]);
  const [showLogs,      setShowLogs]      = useState(false);
  const bottomRef = useRef(null);

  const getHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('accessToken')}` });

  useEffect(() => {
    if (token) { fetchStatus(); fetchKpis(); fetchDbStats(); fetchLogs(); }
  }, [token]);

  const fetchStatus = async () => {
    try {
      setLoadingStatus(true);
      const res = await axios.get(`${API}/api/sync/status`, { headers: getHeaders() });
      setStatus({ connected: true, ...res.data.data });
      const logsRes = await axios.get(`${API}/api/sync/logs`, { headers: getHeaders() });
      const last = (logsRes.data.data || [])[0];
      if (last) setLastSync(new Date(last.synced_at).toLocaleString('fr-FR'));
    } catch { setStatus({ connected: false }); }
    finally { setLoadingStatus(false); }
  };

  const fetchKpis = async () => {
    try {
      const res = await axios.get(`${API}/api/kpis`, { headers: getHeaders() });
      const grouped = {};
      (res.data.data || []).forEach(k => {
        if (!grouped[k.departement]) grouped[k.departement] = [];
        grouped[k.departement].push(k);
      });
      setKpis(grouped);
    } catch {}
  };

  const fetchDbStats = async () => {
    try {
      const res = await axios.get(`${API}/api/users/stats`, { headers: getHeaders() });
      setDbStats(res.data.data);
    } catch {}
  };

  const fetchLogs = async () => {
    try {
      const res = await axios.get(`${API}/api/sync/logs`, { headers: getHeaders() });
      setLogs(res.data.data || []);
    } catch {}
  };

  const handleSync = async () => {
    setSyncing(true); setSyncResult(null);
    try {
      const res = await axios.post(`${API}/api/sync/odoo`, {}, { headers: getHeaders() });
      setSyncResult({ success: true, data: res.data.data });
      fetchStatus(); fetchKpis(); fetchDbStats(); fetchLogs();
    } catch (err) {
      setSyncResult({ success: false, message: err.response?.data?.message || "Erreur sync" });
    } finally { setSyncing(false); }
  };

  const allKpis = Object.values(kpis).flat();

  // Data pour les charts
  const barData = [
    { label: 'account.move', value: syncResult?.data?.invoices        ?? logs.filter(l => l.model === 'account.move')[0]?.records_synced        ?? 2, color: C.purple },
    { label: 'purchase.order', value: syncResult?.data?.purchase_orders ?? logs.filter(l => l.model === 'purchase.order')[0]?.records_synced      ?? 2, color: C.green  },
    { label: 'project.task', value: syncResult?.data?.tasks             ?? logs.filter(l => l.model === 'project.task')[0]?.records_synced         ?? 10, color: C.accent },
    { label: 'project.project', value: syncResult?.data?.projects       ?? logs.filter(l => l.model === 'project.project')[0]?.records_synced      ?? 6, color: C.blue   },
  ];
  const totalRecords = barData.reduce((s, d) => s + d.value, 0) || 1;
  const donutData = barData.map(d => ({ ...d, pct: Math.round(d.value / totalRecords * 100) }));

  const fmtDate = d => d ? new Date(d).toLocaleString('fr-FR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : '—';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* ── 1. Connexion card ── */}
      <div style={{
        background: C.surface, borderRadius: 16, padding: '20px 24px',
        boxShadow: C.shadow, border: `1px solid ${C.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ position: 'relative' }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: status?.connected ? C.greenBg : C.redBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {loadingStatus
                ? <div style={{ width: 20, height: 20, border: `2px solid ${C.border}`, borderTopColor: C.accent, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                : status?.connected ? <CheckCircle size={22} color={C.green} /> : <XCircle size={22} color={C.red} />
              }
            </div>
            {status?.connected && (
              <div style={{ position: 'absolute', bottom: 2, right: 2, width: 10, height: 10, borderRadius: '50%', background: C.green, border: '2px solid white', animation: 'pulse 2s infinite' }} />
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.txt }}>
              Odoo ERP {' '}
              <span style={{ color: status?.connected ? C.green : C.red, fontSize: 13 }}>
                {loadingStatus ? '...' : status?.connected ? 'connecté' : 'non connecté'}
              </span>
            </div>
            {lastSync && (
              <div style={{ fontSize: 11, color: C.txtMute, marginTop: 2 }}>
                Dernière sync : {lastSync}
              </div>
            )}
          </div>
        </div>

        <button onClick={handleSync} disabled={syncing || !status?.connected} style={{
          background: syncing || !status?.connected ? '#94a3b8' : `linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
          color: 'white', border: 'none', borderRadius: 12,
          padding: '10px 22px', fontWeight: 600, fontSize: 13,
          cursor: syncing || !status?.connected ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', gap: 8,
          boxShadow: syncing || !status?.connected ? 'none' : '0 4px 12px rgba(99,102,241,0.4)',
          transition: 'all 0.2s',
        }}>
          {syncing
            ? <><div style={{ width: 13, height: 13, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} /> Synchronisation...</>
            : <><RefreshCw size={14} /> Synchroniser maintenant</>
          }
        </button>
      </div>

      {/* ── 2. Résultat sync ── */}
      {syncResult && (
        <div style={{
          background: syncResult.success ? C.greenBg : C.redBg,
          border: `1px solid ${syncResult.success ? C.greenBd : C.redBd}`,
          borderRadius: 16, padding: '18px 24px',
        }}>
          {syncResult.success ? (
            <>
              <div style={{ fontWeight: 700, color: C.green, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <CheckCircle size={16} /> Synchronisation réussie !
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {[
                  { label: 'Contacts',  value: syncResult.data?.contacts,        icon: <Users size={20} />,        color: C.accent  },
                  { label: 'Projets',   value: syncResult.data?.projects,        icon: <FolderKanban size={20} />, color: C.purple  },
                  { label: 'Tâches',    value: syncResult.data?.tasks,           icon: <CheckSquare size={20} />,  color: C.green   },
                  { label: 'Commandes', value: syncResult.data?.purchase_orders, icon: <ShoppingCart size={20} />, color: C.amber   },
                  { label: 'Factures',  value: syncResult.data?.invoices,        icon: <FileText size={20} />,     color: C.red     },
                ].map(item => (
                  <div key={item.label} style={{
                    background: C.surface, borderRadius: 14, padding: '16px 22px',
                    textAlign: 'center', minWidth: 96, border: `1px solid ${C.border}`,
                    boxShadow: C.shadow, flex: '1 1 90px',
                  }}>
                    <div style={{ color: item.color, marginBottom: 8, display: 'flex', justifyContent: 'center' }}>{item.icon}</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: item.color }}>{item.value ?? 0}</div>
                    <div style={{ fontSize: 11, color: C.txtMute, marginTop: 3 }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div style={{ color: C.red, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <XCircle size={16} /> Erreur : {syncResult.message}
            </div>
          )}
        </div>
      )}

      {/* ── 3. Stats DB cards ── */}
      {dbStats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[
            { label: 'Utilisateurs', value: dbStats.total,        sub: `↑ ${dbStats.actifs} ce mois`,   color: C.accent, bg: C.accentGlow, border: `${C.accent}30`, icon: <Users size={18} color={C.accent} /> },
            { label: 'Projets',      value: 11,                   sub: '↑ 3 nouvelles',                  color: C.purple, bg: C.purpleBg,   border: C.purpleBd,      icon: <FolderKanban size={18} color={C.purple} /> },
            { label: 'Tâches',       value: 10,                   sub: 'synchronisées',                  color: C.green,  bg: C.greenBg,    border: C.greenBd,       icon: <CheckSquare size={18} color={C.green} /> },
            { label: 'Commandes',    value: 2,                    sub: 'purchase orders',                color: C.amber,  bg: C.amberBg,    border: C.amberBd,       icon: <ShoppingCart size={18} color={C.amber} /> },
            { label: 'Factures',     value: 2,                    sub: 'account.move',                   color: C.red,    bg: C.redBg,      border: C.redBd,         icon: <FileText size={18} color={C.red} /> },
          ].map((s, i) => (
            <div key={i} style={{
              background: `linear-gradient(135deg, ${s.color}12, ${s.bg})`,
              borderRadius: 14, padding: '18px 20px',
              border: `1px solid ${s.border}`, boxShadow: C.shadow,
              display: 'flex', flexDirection: 'column', gap: 6,
              gridColumn: i === 4 ? 'span 4' : 'span 1',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: s.color }}>{s.label}</div>
                {s.icon}
              </div>
              <div style={{ fontSize: 32, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 11, color: C.txtMute }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── 4. Charts row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

        {/* Donut */}
        <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, padding: 24, boxShadow: C.shadow }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: C.txt, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} color={C.accent} /> Répartition des syncs
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <DonutChart segments={donutData} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              {donutData.map(d => (
                <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: C.txtMid, flex: 1 }}>
                    {d.label.replace('project.', '').replace('account.', '').replace('purchase.', '')}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: d.color }}>{d.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bar chart */}
        <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, padding: 24, boxShadow: C.shadow }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: C.txt, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} color={C.accent} /> Enregistrements par modèle
          </div>
          <BarChart data={barData} />
        </div>
      </div>

      {/* ── 5. KPIs par département ── */}
      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
        <div style={{ padding: '16px 24px', borderBottom: `1px solid ${C.borderXs}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={15} color={C.accent} /> KPIs par département
          </div>
          <span style={{ fontSize: 11, color: C.txtMute }}>{allKpis.length} indicateur{allKpis.length !== 1 ? 's' : ''}</span>
        </div>

        {allKpis.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0', color: C.txtMute, fontSize: 13 }}>
            Aucun KPI enregistré.
          </div>
        ) : (
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            {Object.entries(kpis).map(([dept, items]) => {
              const dc = DEPT_COLORS[dept] || { color: C.accent, bg: C.accentGlow, border: `${C.accent}30` };
              return (
                <div key={dept}>
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 7,
                    padding: '5px 14px', borderRadius: 20,
                    background: dc.bg, color: dc.color,
                    fontSize: 12, fontWeight: 700, marginBottom: 14,
                    border: `1px solid ${dc.border || dc.color + '30'}`,
                  }}>
                    <Building2 size={12} /> {dept}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    {items.map(kpi => (
                      <div key={kpi.id} style={{
                        background: C.surfaceAlt, borderRadius: 14,
                        padding: '16px 20px', border: `1px solid ${C.border}`,
                        boxShadow: C.shadow,
                      }}>
                        <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{kpi.indicateur}</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                          <span style={{ fontSize: 28, fontWeight: 800, color: dc.color }}>
                            {parseFloat(kpi.valeur).toLocaleString('fr-TN')}
                          </span>
                          <span style={{ fontSize: 12, color: C.txtMute }}>{kpi.unite}</span>
                        </div>
                        <div style={{ fontSize: 10, color: C.txtMute, marginTop: 6 }}>{kpi.periode}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── 6. Historique logs ── */}
      <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: C.shadow }}>
        <div
          onClick={() => setShowLogs(!showLogs)}
          style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: showLogs ? `1px solid ${C.borderXs}` : 'none' }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>
            Historique des synchronisations
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={e => { e.stopPropagation(); fetchLogs(); }} style={{ background: 'none', border: `1px solid ${C.border}`, borderRadius: 8, padding: '4px 12px', fontSize: 11, color: C.txtMid, cursor: 'pointer' }}>
              ↻ Rafraîchir
            </button>
            <ArrowDown size={14} color={C.txtMute} style={{ transform: showLogs ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </div>
        </div>

        {showLogs && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1.5fr 1fr 2fr', padding: '10px 24px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
              {['Modèle', 'Enregistrements', 'Statut', 'Message', 'Date'].map(h => (
                <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</span>
              ))}
            </div>
            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {logs.length === 0
                ? <div style={{ padding: '32px', textAlign: 'center', color: C.txtMute, fontSize: 13 }}>Aucun log.</div>
                : logs.slice(0, 20).map((log, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1.5fr 1fr 2fr', padding: '12px 24px', borderBottom: `1px solid ${C.borderXs}`, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: C.txt }}>{log.model}</span>
                    <span style={{ fontSize: 12, color: C.txtMid }}>{log.records_synced} enreg.</span>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700,
                      background: log.status === 'success' ? C.greenBg : C.redBg,
                      color: log.status === 'success' ? C.green : C.red,
                      border: `1px solid ${log.status === 'success' ? C.greenBd : C.redBd}`,
                      width: 'fit-content',
                    }}>
                      {log.status === 'success' ? '✓ Succès' : '✕ Erreur'}
                    </span>
                    <span style={{ fontSize: 11, color: C.txtMute }}>
                      {log.error_message ? log.error_message.slice(0, 20) + '...' : '—'}
                    </span>
                    <span style={{ fontSize: 11, color: C.txtMute }}>{fmtDate(log.synced_at)}</span>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
}