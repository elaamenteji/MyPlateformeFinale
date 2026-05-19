import { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { RefreshCw, CheckCircle, XCircle, AlertCircle, Database, Users, FolderKanban, CheckSquare, ShoppingCart, FileText, Clock, RotateCcw } from 'lucide-react';

const API = "http://localhost:5000";

// ── Design Tokens (identique aux dashboards) ──────────────────────────────────────────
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
  shadow:      '0 1px 3px rgba(13,16,51,0.06), 0 1px 2px rgba(13,16,51,0.04)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
};

export default function OdooSyncPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState(null);
  const [logs, setLogs] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const getHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('accessToken')}` });

  useEffect(() => {
    if (token) {
      fetchStatus();
      fetchLogs();
    }
  }, [token]);

  const fetchStatus = async () => {
    try {
      setLoadingStatus(true);
      const res = await axios.get(`${API}/api/sync/status`, { headers: getHeaders() });
      setStatus({ connected: true, ...res.data.data });
    } catch {
      setStatus({ connected: false });
    } finally {
      setLoadingStatus(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await axios.get(`${API}/api/sync/logs`, { headers: getHeaders() });
      setLogs(res.data.data || []);
    } catch {
      setLogs([]);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await axios.post(`${API}/api/sync/odoo`, {}, { headers: getHeaders() });
      setSyncResult({ success: true, data: res.data.data });
      fetchLogs();
      fetchStatus();
    } catch (err) {
      setSyncResult({ success: false, message: err.response?.data?.message || "Erreur sync" });
    } finally {
      setSyncing(false);
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleString("fr-FR") : "—";

  const statusColor = (s) => {
    if (s === "success") return C.green;
    if (s === "error") return C.red;
    return C.amber;
  };

  return (
    <div style={{ background: C.bg, minHeight: "100vh", padding: "24px 28px" }}>
      
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700, color: C.txt, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <RotateCcw size={20} color={C.accent} />
          Synchronisation Odoo ERP
        </h1>
        <p style={{ color: C.txtMute, marginTop: 4, fontSize: 13 }}>
          Synchronisation des données entre Odoo et MyPlatforme
        </p>
      </div>

      {/* Status Card */}
      <div style={{
        background: C.surface, borderRadius: 16, padding: 24,
        boxShadow: C.shadow, border: `1px solid ${C.border}`, marginBottom: 24,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 16
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: status?.connected ? C.greenBg : C.redBg,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {loadingStatus ? (
              <div style={{ width: 20, height: 20, border: `2px solid ${C.border}`, borderTopColor: C.accent, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            ) : status?.connected ? (
              <CheckCircle size={24} color={C.green} />
            ) : (
              <XCircle size={24} color={C.red} />
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: C.txt }}>
              Statut Connexion Odoo
            </div>
            <div style={{ color: C.txtMid, fontSize: 12 }}>
              {loadingStatus ? "Vérification..." :
                status?.connected
                  ? `Connecté — DB: ${status.db} (UID: ${status.uid})`
                  : "Non connecté — Vérifiez Odoo"}
            </div>
          </div>
        </div>

        <button
          onClick={handleSync}
          disabled={syncing || !status?.connected}
          style={{
            background: syncing || !status?.connected ? '#94a3b8' : `linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
            color: "white", border: "none", borderRadius: 12,
            padding: "10px 24px", fontWeight: 600, fontSize: 13,
            cursor: syncing || !status?.connected ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 8,
            transition: "all 0.15s",
            boxShadow: syncing || !status?.connected ? 'none' : '0 4px 12px rgba(99,102,241,0.4)',
          }}
          onMouseEnter={e => {
            if (!syncing && status?.connected) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(99,102,241,0.5)';
            }
          }}
          onMouseLeave={e => {
            if (!syncing && status?.connected) {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(99,102,241,0.4)';
            }
          }}
        >
          {syncing ? (
            <>
              <div style={{ width: 14, height: 14, border: `2px solid white`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
              Synchronisation...
            </>
          ) : (
            <>
              <RefreshCw size={14} />
              Synchroniser maintenant
            </>
          )}
        </button>
      </div>

      {/* Sync Result */}
      {syncResult && (
        <div style={{
          background: syncResult.success ? C.greenBg : C.redBg,
          border: `1px solid ${syncResult.success ? C.greenBd : C.redBd}`,
          borderRadius: 16, padding: 20, marginBottom: 24
        }}>
          {syncResult.success ? (
            <div>
              <div style={{ fontWeight: 700, color: C.green, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={18} /> Synchronisation réussie !
              </div>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                {[
                  { label: "Contacts",  value: syncResult.data.contacts,        icon: <Users size={20} />, color: C.blue },
                  { label: "Projets",   value: syncResult.data.projects,        icon: <FolderKanban size={20} />, color: C.purple },
                  { label: "Tâches",    value: syncResult.data.tasks,           icon: <CheckSquare size={20} />, color: C.green },
                  { label: "Commandes", value: syncResult.data.purchase_orders, icon: <ShoppingCart size={20} />, color: C.amber },
                  { label: "Factures",  value: syncResult.data.invoices,        icon: <FileText size={20} />, color: C.red },
                ].map(item => (
                  <div key={item.label} style={{
                    background: C.surface, borderRadius: 12, padding: "12px 20px",
                    textAlign: "center", minWidth: 100,
                    border: `1px solid ${C.border}`,
                    boxShadow: C.shadow
                  }}>
                    <div style={{ color: item.color, marginBottom: 6 }}>{item.icon}</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: item.color }}>{item.value}</div>
                    <div style={{ fontSize: 11, color: C.txtMute }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ color: C.red, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <XCircle size={18} /> Erreur: {syncResult.message}
            </div>
          )}
        </div>
      )}

      {/* Logs Table */}
      <div style={{
        background: C.surface, borderRadius: 16, padding: 0,
        boxShadow: C.shadow, border: `1px solid ${C.border}`, overflow: 'hidden'
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 24px", borderBottom: `1px solid ${C.borderXs}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} color={C.accent} />
            <h2 style={{ fontSize: 14, fontWeight: 700, color: C.txt, margin: 0 }}>
              Historique des synchronisations
            </h2>
          </div>
          <button onClick={fetchLogs} style={{
            background: C.surfaceAlt, border: `1px solid ${C.border}`, borderRadius: 10,
            padding: "6px 14px", cursor: "pointer", color: C.txtMid, fontWeight: 600, fontSize: 12,
            display: 'flex', alignItems: 'center', gap: 6,
            transition: 'all 0.15s'
          }}
          onMouseEnter={e => { e.currentTarget.style.background = C.accentGlow; e.currentTarget.style.color = C.accent; }}
          onMouseLeave={e => { e.currentTarget.style.background = C.surfaceAlt; e.currentTarget.style.color = C.txtMid; }}>
            <RefreshCw size={12} /> Rafraîchir
          </button>
        </div>

        {logs.length === 0 ? (
          <div style={{ textAlign: "center", color: C.txtMute, padding: 48, fontSize: 13 }}>
            Aucune synchronisation effectuée
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: C.surfaceAlt }}>
                  {["Modèle", "Enregistrements", "Statut", "Message", "Date"].map(h => (
                    <th key={h} style={{
                      padding: "12px 20px", textAlign: "left",
                      fontSize: 10, fontWeight: 700, color: C.txtMute,
                      borderBottom: `1px solid ${C.borderXs}`,
                      letterSpacing: '0.6px'
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => (
                  <tr key={log.id} style={{ borderBottom: `1px solid ${C.borderXs}` }}>
                    <td style={{ padding: "14px 20px", fontWeight: 600, fontSize: 12, color: C.txt }}>
                      {log.model}
                    </td>
                    <td style={{ padding: "14px 20px", fontSize: 12, color: C.txtMid }}>
                      {log.records_synced}
                    </td>
                    <td style={{ padding: "14px 20px" }}>
                      <span style={{
                        background: statusColor(log.status) + "20",
                        color: statusColor(log.status),
                        padding: "4px 10px", borderRadius: 20,
                        fontSize: 11, fontWeight: 600,
                        display: 'inline-flex', alignItems: 'center', gap: 5
                      }}>
                        {log.status === "success" ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                        {log.status === "success" ? "Succès" : "Erreur"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 20px", color: C.txtMute, fontSize: 12 }}>
                      {log.error_message || "—"}
                    </td>
                    <td style={{ padding: "14px 20px", color: C.txtMid, fontSize: 12 }}>
                      {formatDate(log.synced_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}