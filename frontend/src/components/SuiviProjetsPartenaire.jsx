// frontend/src/components/SuiviProjets.jsx
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  FolderKanban, AlertTriangle, CheckCircle2, Clock,
  ChevronDown, ChevronUp, Loader2, Star, Calendar,
  CircleDot, Ban, ClipboardList, Search, X,
  ArrowUpDown, ArrowUp, ArrowDown, Info,
  ChevronRight, Layers, Target, Zap,
} from "lucide-react";

const API = "http://localhost:5000";

// ── Design Tokens ─────────────────────────────────────────────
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
  shadowLg:    '0 8px 32px rgba(13,16,51,0.12)',
};

const STATUS_CONFIG = {
  on_track:  { label: "En cours",  color: C.teal,   bg: C.tealBg,   border: C.tealBd,   icon: <CircleDot size={12} color={C.teal} />      },
  at_risk:   { label: "À risque",  color: C.amber,  bg: C.amberBg,  border: C.amberBd,  icon: <AlertTriangle size={12} color={C.amber} />  },
  off_track: { label: "En retard", color: C.red,    bg: C.redBg,    border: C.redBd,    icon: <Ban size={12} color={C.red} />              },
  done:      { label: "Terminé",   color: C.green,  bg: C.greenBg,  border: C.greenBd,  icon: <CheckCircle2 size={12} color={C.green} />   },
};

const STAGE_CONFIG = {
  "In Progress": { label: "En cours",  color: C.teal,  bg: C.tealBg,  border: C.tealBd,  icon: <CircleDot size={11} color={C.teal} />     },
  "Done":        { label: "Terminé",   color: C.green, bg: C.greenBg, border: C.greenBd, icon: <CheckCircle2 size={11} color={C.green} />  },
  "Cancelled":   { label: "Annulé",    color: C.red,   bg: C.redBg,   border: C.redBd,   icon: <Ban size={11} color={C.red} />             },
};

const KANBAN_CONFIG = {
  normal:  { label: "Normal",  color: C.teal,  bg: C.tealBg  },
  done:    { label: "Prêt",    color: C.green, bg: C.greenBg },
  blocked: { label: "Bloqué",  color: C.red,   bg: C.redBg   },
};

// ── Helpers ───────────────────────────────────────────────────
function Badge({ config, small }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: small ? "2px 8px" : "3px 12px", borderRadius: 20, fontSize: 10, fontWeight: 600, background: config.bg, color: config.color, border: `1px solid ${config.border}`, flexShrink: 0 }}>
      {config.icon} {config.label}
    </span>
  );
}

function KpiCard({ label, value, color, bg, border, icon, sub }) {
  return (
    <div style={{ background: `linear-gradient(135deg, ${color}15, ${bg})`, borderRadius: 16, padding: "16px 18px", border: `1px solid ${border}`, boxShadow: C.shadow }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: C.surface, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12, boxShadow: C.shadow }}>
        {icon}
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, fontWeight: 600, color, marginBottom: sub ? 2 : 0 }}>{label}</div>
      {sub && <div style={{ fontSize: 10, color, opacity: 0.7 }}>{sub}</div>}
    </div>
  );
}

function ProgressRing({ pct, size = 48, stroke = 5 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct === 100 ? C.green : pct >= 60 ? C.teal : pct >= 30 ? C.amber : C.red;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={C.border} strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 11, fontWeight: 600, color }}>{pct}%</span>
      </div>
    </div>
  );
}

function TaskKanban({ tasks }) {
  const cols = [
    { key: "In Progress", ...STAGE_CONFIG["In Progress"] },
    { key: "Done",        ...STAGE_CONFIG["Done"]        },
    { key: "Cancelled",   ...STAGE_CONFIG["Cancelled"]   },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
      {cols.map(col => {
        const colTasks = tasks.filter(t => t.stage_id === col.key);
        return (
          <div key={col.key} style={{ background: col.bg, borderRadius: 12, padding: "10px 12px", border: `1px solid ${col.border}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: col.color }}>{col.label}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: col.color, background: C.surface, width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${col.border}` }}>
                {colTasks.length}
              </span>
            </div>
            {colTasks.map((t, i) => {
              const isOverdue = t.date_deadline && new Date(t.date_deadline) < new Date() && t.stage_id !== "Done";
              const kanban = KANBAN_CONFIG[t.kanban_state] || KANBAN_CONFIG.normal;
              return (
                <div key={i} style={{ background: C.surface, borderRadius: 10, padding: "8px 10px", marginBottom: 8, border: `1px solid ${col.border}`, boxShadow: C.shadow }}>
                  <div style={{ fontSize: 11, fontWeight: 500, color: C.txt, marginBottom: 4, lineHeight: 1.4 }}>
                    {t.priority === "1" && <span style={{ color: C.amber, marginRight: 3 }}>★</span>}
                    {t.name}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                    {t.date_deadline ? (
                      <span style={{ fontSize: 9, color: isOverdue ? C.red : C.txtMute, display: "flex", alignItems: "center", gap: 2 }}>
                        <Clock size={9} />
                        {new Date(t.date_deadline).toLocaleDateString("fr-TN", { day: "2-digit", month: "short" })}
                      </span>
                    ) : <span />}
                    <span style={{ fontSize: 9, fontWeight: 600, color: kanban.color, background: kanban.bg, padding: "2px 6px", borderRadius: 8 }}>
                      {kanban.label}
                    </span>
                  </div>
                </div>
              );
            })}
            {colTasks.length === 0 && (
              <div style={{ fontSize: 10, color: col.color, opacity: 0.4, textAlign: "center", padding: "8px 0" }}>—</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Modal Détail Projet ───────────────────────────────────────
function ModalDetailProjet({ projet, tasks, loadingTasks, onClose }) {
  const statusCfg = STATUS_CONFIG[projet.last_update_status] || STATUS_CONFIG.on_track;
  const [vue, setVue] = useState("kanban");
  const today = new Date();

  const doneTasks     = tasks.filter(t => t.stage_id === "Done").length;
  const inProgTasks   = tasks.filter(t => t.stage_id === "In Progress").length;
  const blockedTasks  = tasks.filter(t => t.kanban_state === "blocked").length;
  const overdueTasks  = tasks.filter(t => t.date_deadline && new Date(t.date_deadline) < today && t.stage_id !== "Done").length;
  const totalTasks    = tasks.length;
  const pct           = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const dateStart = projet.date_start ? new Date(projet.date_start) : null;
  const dateFin   = projet.date_fin ? new Date(projet.date_fin) : null;
  const isLate    = dateFin && dateFin < today && projet.last_update_status !== "done";
  const daysLeft  = dateFin ? Math.ceil((dateFin - today) / 86400000) : null;
  const timelinePct = () => {
    if (!dateStart || !dateFin) return 0;
    return Math.min(100, Math.max(0, Math.round(((today - dateStart) / (dateFin - dateStart)) * 100)));
  };

  // fermer avec Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {/* Overlay */}
      <div style={{ position: "absolute", inset: 0, background: "rgba(13,16,51,0.45)", backdropFilter: "blur(4px)" }} onClick={onClose} />

      {/* Modal */}
      <div style={{ position: "relative", background: C.surface, borderRadius: 20, width: "100%", maxWidth: 780, maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: C.shadowLg, border: `1px solid ${C.border}` }}>

        {/* Header modal */}
        <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, background: `linear-gradient(135deg, ${statusCfg.color}08, ${C.surface})` }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: statusCfg.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <FolderKanban size={16} color={statusCfg.color} />
                </div>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 700, color: C.txt, margin: 0, lineHeight: 1.3 }}>{projet.name}</h2>
                  {projet.priority === "1" && (
                    <span style={{ fontSize: 10, color: C.amber, background: C.amberBg, padding: "1px 8px", borderRadius: 8, fontWeight: 600, border: `1px solid ${C.amberBd}`, display: "inline-flex", alignItems: "center", gap: 3, marginTop: 3 }}>
                      <Star size={9} /> Priorité haute
                    </span>
                  )}
                </div>
              </div>
              {projet.description && (
                <p style={{ fontSize: 12, color: C.txtMid, margin: "0 0 0 46px", lineHeight: 1.6 }}>{projet.description}</p>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
              <Badge config={statusCfg} />
              <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.txtMute }}
                onMouseEnter={e => { e.currentTarget.style.background = C.redBg; e.currentTarget.style.color = C.red; }}
                onMouseLeave={e => { e.currentTarget.style.background = C.surface; e.currentTarget.style.color = C.txtMute; }}>
                <X size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Body modal — scrollable */}
        <div style={{ flex: 1, overflow: "auto", padding: "20px 24px" }}>

          {/* KPIs tâches */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 20 }}>
            {[
              { label: "Total tâches",  value: totalTasks,   color: C.accent, bg: C.accentGlow },
              { label: "Terminées",     value: doneTasks,    color: C.green,  bg: C.greenBg    },
              { label: "En cours",      value: inProgTasks,  color: C.teal,   bg: C.tealBg     },
              { label: "En retard",     value: overdueTasks, color: C.red,    bg: C.redBg      },
            ].map(k => (
              <div key={k.label} style={{ background: k.bg, borderRadius: 12, padding: "12px 14px", border: `1px solid ${k.color}20` }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: k.color, lineHeight: 1 }}>{k.value}</div>
                <div style={{ fontSize: 10, color: k.color, opacity: 0.8, marginTop: 4 }}>{k.label}</div>
              </div>
            ))}
          </div>

          {/* Progression globale */}
          <div style={{ background: C.surfaceAlt, borderRadius: 14, padding: "14px 16px", marginBottom: 20, border: `1px solid ${C.border}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Target size={13} color={C.accent} />
                <span style={{ fontSize: 12, fontWeight: 600, color: C.txt }}>Progression globale</span>
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: pct === 100 ? C.green : C.accent }}>{pct}%</span>
            </div>
            <div style={{ height: 8, borderRadius: 8, background: C.border, overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? C.green : `linear-gradient(90deg, ${C.accent}, ${C.teal})`, borderRadius: 8, transition: "width 0.8s ease" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.txtMute, marginTop: 6 }}>
              <span>{doneTasks} terminées</span>
              <span>{totalTasks - doneTasks} restantes</span>
            </div>
          </div>

          {/* Dates + Timeline */}
          {(dateStart || dateFin) && (
            <div style={{ background: C.surfaceAlt, borderRadius: 14, padding: "14px 16px", marginBottom: 20, border: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Calendar size={13} color={C.accent} />
                <span style={{ fontSize: 12, fontWeight: 600, color: C.txt }}>Calendrier du projet</span>
              </div>
              <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
                {dateStart && (
                  <div style={{ flex: 1, background: C.surface, borderRadius: 10, padding: "10px 14px", border: `1px solid ${C.border}` }}>
                    <div style={{ fontSize: 9, color: C.txtMute, fontWeight: 600, marginBottom: 3 }}>DÉBUT</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>
                      {dateStart.toLocaleDateString("fr-TN", { day: "2-digit", month: "long", year: "numeric" })}
                    </div>
                  </div>
                )}
                {dateFin && (
                  <div style={{ flex: 1, background: isLate ? C.redBg : C.surface, borderRadius: 10, padding: "10px 14px", border: `1px solid ${isLate ? C.redBd : C.border}` }}>
                    <div style={{ fontSize: 9, color: isLate ? C.red : C.txtMute, fontWeight: 600, marginBottom: 3 }}>FIN PRÉVUE</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: isLate ? C.red : C.txt }}>
                      {dateFin.toLocaleDateString("fr-TN", { day: "2-digit", month: "long", year: "numeric" })}
                    </div>
                    {daysLeft !== null && (
                      <div style={{ fontSize: 10, marginTop: 3, fontWeight: 600, color: isLate ? C.red : daysLeft <= 30 ? C.amber : C.green }}>
                        {isLate ? `⚠ ${Math.abs(daysLeft)} jours de retard` : daysLeft === 0 ? "⚡ Échéance aujourd'hui" : `✓ J-${daysLeft}`}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {dateStart && dateFin && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: C.txtMute, marginBottom: 4 }}>
                    <span>{dateStart.toLocaleDateString("fr-TN", { month: "short", year: "2-digit" })}</span>
                    <span style={{ color: isLate ? C.red : C.teal, fontWeight: 600 }}>{timelinePct()}% de la durée écoulée</span>
                    <span>{dateFin.toLocaleDateString("fr-TN", { month: "short", year: "2-digit" })}</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 4, background: C.border, overflow: "hidden" }}>
                    <div style={{ width: `${timelinePct()}%`, height: "100%", background: isLate ? C.red : C.teal, borderRadius: 4, transition: "width 0.6s ease" }} />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tâches */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ClipboardList size={13} color={C.accent} />
                <span style={{ fontSize: 12, fontWeight: 600, color: C.txt }}>Tâches du projet</span>
                {blockedTasks > 0 && (
                  <span style={{ fontSize: 10, color: C.red, background: C.redBg, padding: "2px 8px", borderRadius: 8, fontWeight: 600, border: `1px solid ${C.redBd}` }}>
                    {blockedTasks} bloquée{blockedTasks > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {[{ key: "kanban", label: "Kanban" }, { key: "liste", label: "Liste" }].map(v => (
                  <button key={v.key} onClick={() => setVue(v.key)} style={{ padding: "4px 12px", fontSize: 11, borderRadius: 8, border: `1.5px solid ${vue === v.key ? C.accent : C.border}`, background: vue === v.key ? C.accentGlow : C.surface, color: vue === v.key ? C.accent : C.txtMid, cursor: "pointer", fontWeight: vue === v.key ? 600 : 500 }}>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingTasks ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "30px 0", gap: 8, color: C.txtMute }}>
                <Loader2 size={16} color={C.accent} style={{ animation: "spin 1s linear infinite" }} />
                <span style={{ fontSize: 12 }}>Chargement des tâches…</span>
              </div>
            ) : tasks.length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px 0", color: C.txtMute, fontSize: 12 }}>Aucune tâche.</div>
            ) : vue === "kanban" ? <TaskKanban tasks={tasks} /> : (
              tasks.map((t, i) => {
                const stage = STAGE_CONFIG[t.stage_id] || STAGE_CONFIG["In Progress"];
                const isOverdue = t.date_deadline && new Date(t.date_deadline) < today && t.stage_id !== "Done";
                const kanban = KANBAN_CONFIG[t.kanban_state] || KANBAN_CONFIG.normal;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: `1px solid ${C.borderXs}` }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: stage.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: stage.color }}>{stage.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {t.priority === "1" && <span style={{ color: C.amber, marginRight: 3 }}>★</span>}
                        {t.name}
                      </div>
                      {t.date_deadline && (
                        <div style={{ fontSize: 10, color: isOverdue ? C.red : C.txtMute, display: "flex", alignItems: "center", gap: 3, marginTop: 2 }}>
                          <Clock size={9} /> {isOverdue ? "En retard · " : ""}
                          {new Date(t.date_deadline).toLocaleDateString("fr-TN", { day: "2-digit", month: "short", year: "numeric" })}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <span style={{ fontSize: 10, fontWeight: 600, color: kanban.color, background: kanban.bg, padding: "2px 8px", borderRadius: 8 }}>{kanban.label}</span>
                      <Badge config={stage} small />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── ProjetCard ────────────────────────────────────────────────
function ProjetCard({ projet, onOpenModal }) {
  const [expanded, setExpanded]       = useState(false);
  const [tasks, setTasks]             = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [vue, setVue]                 = useState("kanban");
  const { token } = useAuth();

  const statusCfg = STATUS_CONFIG[projet.last_update_status] || STATUS_CONFIG.on_track;
  const today     = new Date();
  const dateStart = projet.date_start ? new Date(projet.date_start) : null;
  const dateFin   = projet.date_fin   ? new Date(projet.date_fin)   : null;
  const isLate    = dateFin && dateFin < today && projet.last_update_status !== "done";
  const daysLeft  = dateFin ? Math.ceil((dateFin - today) / 86400000) : null;

  const timelinePct = () => {
    if (!dateStart || !dateFin) return 0;
    return Math.min(100, Math.max(0, Math.round(((today - dateStart) / (dateFin - dateStart)) * 100)));
  };

  const fetchTasks = async () => {
    if (expanded) { setExpanded(false); return; }
    setExpanded(true);
    if (tasks.length > 0) return;
    setLoadingTasks(true);
    try {
      const res = await axios.get(`${API}/api/partenaire/${projet.id}/tasks`, { headers: { Authorization: `Bearer ${token}` } });
      setTasks(res.data.data || res.data);
    } catch {}
    finally { setLoadingTasks(false); }
  };

  const handleOpenModal = async () => {
    let t = tasks;
    if (t.length === 0) {
      setLoadingTasks(true);
      try {
        const res = await axios.get(`${API}/api/partenaire/${projet.id}/tasks`, { headers: { Authorization: `Bearer ${token}` } });
        t = res.data.data || res.data;
        setTasks(t);
      } catch (err) {
        console.error('Erreur chargement tâches:', err);
      } finally { setLoadingTasks(false); }
    }
    onOpenModal(projet, t, false);
  };

  const doneTasks  = parseInt(projet.done_tasks  || 0);
  const totalTasks = parseInt(projet.total_tasks || 0);
  const pct        = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div style={{ background: C.surface, borderRadius: 16, border: `1px solid ${C.border}`, borderLeft: `4px solid ${statusCfg.color}`, marginBottom: 12, overflow: "hidden", boxShadow: C.shadow, transition: "all 0.15s" }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = C.shadowMd}
      onMouseLeave={e => e.currentTarget.style.boxShadow = C.shadow}>

      {/* Header */}
      <div style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: statusCfg.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <FolderKanban size={14} color={statusCfg.color} />
              </div>
              <h3 style={{ fontSize: 13, fontWeight: 600, margin: 0, color: C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {projet.name}
              </h3>
              {projet.priority === "1" && (
                <span style={{ fontSize: 10, color: C.amber, background: C.amberBg, padding: "2px 8px", borderRadius: 10, fontWeight: 600, flexShrink: 0, border: `1px solid ${C.amberBd}`, display: "inline-flex", alignItems: "center", gap: 3 }}>
                  <Star size={9} /> Urgent
                </span>
              )}
            </div>

            {projet.description && (
              <p style={{ fontSize: 11.5, color: C.txtMid, margin: "0 0 10px 40px", lineHeight: 1.5 }}>{projet.description}</p>
            )}

            {/* Dates */}
            <div style={{ marginLeft: 40 }}>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 8 }}>
                {dateStart && (
                  <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.txtMid }}>
                    <Calendar size={10} color={C.teal} />
                    Début : {dateStart.toLocaleDateString("fr-TN", { day: "2-digit", month: "short", year: "numeric" })}
                  </span>
                )}
                {dateFin && (
                  <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: isLate ? C.red : C.txtMid }}>
                    <Calendar size={10} color={isLate ? C.red : C.teal} />
                    Fin : {dateFin.toLocaleDateString("fr-TN", { day: "2-digit", month: "short", year: "numeric" })}
                    {daysLeft !== null && !isLate && daysLeft > 0 && (
                      <span style={{ color: daysLeft <= 30 ? C.amber : C.txtMute, fontSize: 10, marginLeft: 3, fontWeight: 600 }}>J-{daysLeft}</span>
                    )}
                    {isLate && <span style={{ color: C.red, fontSize: 10, fontWeight: 600, marginLeft: 3 }}>⚠ En retard!</span>}
                    {daysLeft === 0 && <span style={{ color: C.red, fontSize: 10, fontWeight: 600, marginLeft: 3 }}>⚡ Aujourd'hui!</span>}
                  </span>
                )}
                {!dateStart && !dateFin && (
                  <span style={{ fontSize: 11, color: C.txtMute, fontStyle: "italic" }}>Dates non définies</span>
                )}
              </div>

              {/* Timeline bar */}
              {dateStart && dateFin && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: C.txtMute, marginBottom: 3 }}>
                    <span>{dateStart.toLocaleDateString("fr-TN", { month: "short", year: "2-digit" })}</span>
                    <span style={{ color: isLate ? C.red : C.teal, fontWeight: 600 }}>{timelinePct()}% écoulé</span>
                    <span>{dateFin.toLocaleDateString("fr-TN", { month: "short", year: "2-digit" })}</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 4, background: C.border, overflow: "hidden" }}>
                    <div style={{ width: `${timelinePct()}%`, height: "100%", background: isLate ? C.red : C.teal, borderRadius: 4, transition: "width 0.6s ease" }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right side */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10, flexShrink: 0 }}>
            <Badge config={statusCfg} />
            {totalTasks > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ProgressRing pct={pct} />
                <div style={{ fontSize: 10, color: C.txtMid, textAlign: "right" }}>
                  <div style={{ fontWeight: 600, color: C.txt }}>{doneTasks}/{totalTasks}</div>
                  <div>tâches</div>
                </div>
              </div>
            )}
            {/* Bouton détail */}
            <button onClick={handleOpenModal}
              style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.accent, background: C.accentGlow, border: `1px solid ${C.accentLight}`, borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontWeight: 600 }}
              onMouseEnter={e => e.currentTarget.style.background = `${C.accent}25`}
              onMouseLeave={e => e.currentTarget.style.background = C.accentGlow}>
              <Info size={11} /> Détails
            </button>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      {totalTasks > 0 && (
        <div style={{ display: "flex", borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
          {[
            { label: "Restantes",   value: totalTasks - doneTasks, color: C.teal,   bg: C.tealBg   },
            { label: "Terminées",   value: doneTasks,              color: C.green,  bg: C.greenBg  },
            { label: "Progression", value: `${pct}%`,              color: C.accent, bg: C.accentGlow },
          ].map((s, i) => (
            <div key={i} style={{ flex: 1, padding: "8px 12px", textAlign: "center", background: s.bg, borderRight: i < 2 ? `1px solid ${C.surface}` : "none" }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 9, color: s.color, opacity: 0.8, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", background: C.surfaceAlt }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ClipboardList size={12} color={C.txtMute} />
          <span style={{ fontSize: 11, color: C.txtMid }}>
            {expanded && tasks.length > 0 ? `${tasks.filter(t => t.stage_id === "Done").length}/${tasks.length} terminées` : "Tâches du projet"}
          </span>
          {expanded && tasks.filter(t => t.kanban_state === "blocked").length > 0 && (
            <span style={{ fontSize: 10, color: C.red, background: C.redBg, padding: "2px 8px", borderRadius: 8, fontWeight: 600, border: `1px solid ${C.redBd}` }}>
              {tasks.filter(t => t.kanban_state === "blocked").length} bloquée{tasks.filter(t => t.kanban_state === "blocked").length > 1 ? "s" : ""}
            </span>
          )}
        </div>
        <button onClick={fetchTasks}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 14px", fontSize: 11, fontWeight: 500, border: `1.5px solid ${C.border}`, borderRadius: 10, background: C.surface, color: C.txtMid, cursor: "pointer", transition: "all 0.15s" }}
          onMouseEnter={e => { e.currentTarget.style.background = C.accentGlow; e.currentTarget.style.borderColor = C.accentLight; e.currentTarget.style.color = C.accent; }}
          onMouseLeave={e => { e.currentTarget.style.background = C.surface; e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.txtMid; }}>
          {loadingTasks ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {expanded ? "Masquer" : "Voir tâches"}
        </button>
      </div>

      {/* Tâches inline */}
      {expanded && !loadingTasks && (
        <div style={{ padding: "14px 18px", borderTop: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {[{ key: "kanban", label: "Kanban" }, { key: "liste", label: "Liste" }].map(v => (
              <button key={v.key} onClick={() => setVue(v.key)}
                style={{ padding: "4px 12px", fontSize: 11, borderRadius: 8, border: `1.5px solid ${vue === v.key ? C.accent : C.border}`, background: vue === v.key ? C.accentGlow : C.surface, color: vue === v.key ? C.accent : C.txtMid, cursor: "pointer", fontWeight: vue === v.key ? 600 : 500 }}>
                {v.label}
              </button>
            ))}
          </div>
          {tasks.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px 0", color: C.txtMute, fontSize: 12 }}>Aucune tâche.</div>
          ) : vue === "kanban" ? <TaskKanban tasks={tasks} /> : (
            tasks.map((t, i) => {
              const stage = STAGE_CONFIG[t.stage_id] || STAGE_CONFIG["In Progress"];
              const isOverdue = t.date_deadline && new Date(t.date_deadline) < today && t.stage_id !== "Done";
              const kanban = KANBAN_CONFIG[t.kanban_state] || KANBAN_CONFIG.normal;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: `1px solid ${C.borderXs}` }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: stage.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: stage.color }}>{stage.icon}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: C.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {t.priority === "1" && <span style={{ color: C.amber, marginRight: 3 }}>★</span>}
                      {t.name}
                    </div>
                    {t.date_deadline && (
                      <div style={{ fontSize: 10, color: isOverdue ? C.red : C.txtMute, display: "flex", alignItems: "center", gap: 3, marginTop: 2 }}>
                        <Clock size={9} /> {isOverdue ? "En retard · " : ""}
                        {new Date(t.date_deadline).toLocaleDateString("fr-TN", { day: "2-digit", month: "short", year: "numeric" })}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: kanban.color, background: kanban.bg, padding: "2px 8px", borderRadius: 8 }}>{kanban.label}</span>
                    <Badge config={stage} small />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// ── Main SuiviProjets ─────────────────────────────────────────
export default function SuiviProjetsPartenaire() {
  const { token } = useAuth();
  const [projets, setProjets]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [filtre, setFiltre]         = useState("tous");
  const [search, setSearch]         = useState("");
  const [tri, setTri]               = useState({ key: "date_start", dir: "desc" });
  const [modal, setModal]           = useState(null); // { projet, tasks, loading }

  useEffect(() => {
    const fetchProjets = async () => {
      try {
        const res = await axios.get(`${API}/api/partenaire/mes-projets`, { headers: { Authorization: `Bearer ${token}` } });
        setProjets(res.data.data || res.data);
      } catch { setError("Impossible de charger vos projets."); }
      finally { setLoading(false); }
    };
    fetchProjets();
  }, [token]);

  const stats = {
    total:    projets.length,
    enCours:  projets.filter(p => p.last_update_status === "on_track").length,
    aRisque:  projets.filter(p => p.last_update_status === "at_risk").length,
    retard:   projets.filter(p => p.last_update_status === "off_track").length,
    termines: projets.filter(p => p.last_update_status === "done").length,
  };

  // ── Filtres + Recherche + Tri ─────────────────────────────
  const projetsFiltres = projets
    .filter(p => filtre === "tous" || p.last_update_status === filtre)
    .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || "").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      let va, vb;
      if (tri.key === "date_start") {
        va = a.date_start ? new Date(a.date_start) : new Date(0);
        vb = b.date_start ? new Date(b.date_start) : new Date(0);
      } else if (tri.key === "date_fin") {
        va = a.date_fin ? new Date(a.date_fin) : new Date(0);
        vb = b.date_fin ? new Date(b.date_fin) : new Date(0);
      } else if (tri.key === "progression") {
        va = parseInt(a.total_tasks) > 0 ? (parseInt(a.done_tasks) / parseInt(a.total_tasks)) : 0;
        vb = parseInt(b.total_tasks) > 0 ? (parseInt(b.done_tasks) / parseInt(b.total_tasks)) : 0;
      } else if (tri.key === "nom") {
        va = a.name.toLowerCase();
        vb = b.name.toLowerCase();
        return tri.dir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return tri.dir === "asc" ? va - vb : vb - va;
    });

  const toggleTri = (key) => {
    setTri(prev => prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" });
  };

  const SortBtn = ({ k, label }) => {
    const active = tri.key === k;
    return (
      <button onClick={() => toggleTri(k)}
        style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 12px", fontSize: 11, borderRadius: 8, border: `1.5px solid ${active ? C.accent : C.border}`, background: active ? C.accentGlow : C.surface, color: active ? C.accent : C.txtMid, cursor: "pointer", fontWeight: active ? 600 : 500 }}>
        {label}
        {active ? (tri.dir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />) : <ArrowUpDown size={10} />}
      </button>
    );
  };

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "60px 0", gap: 12, color: C.txtMute }}>
      <Loader2 size={20} color={C.accent} style={{ animation: "spin 1s linear infinite" }} />
      <span style={{ fontSize: 13 }}>Chargement…</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error) return (
    <div style={{ padding: "14px 18px", background: C.redBg, borderRadius: 12, color: C.red, fontSize: 13, border: `1px solid ${C.redBd}` }}>{error}</div>
  );

  return (
    <div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 20 }}>
        <KpiCard label="Total"      value={stats.total}    color={C.accent} bg={C.accentGlow} border={C.accentLight} icon={<FolderKanban size={16} color={C.accent} />} sub={`${stats.enCours} actifs`} />
        <KpiCard label="En cours"   value={stats.enCours}  color={C.teal}   bg={C.tealBg}    border={C.tealBd}      icon={<CircleDot size={16} color={C.teal} />}       sub="Projets actifs"    />
        <KpiCard label="À risque"   value={stats.aRisque}  color={C.amber}  bg={C.amberBg}   border={C.amberBd}     icon={<AlertTriangle size={16} color={C.amber} />}  sub="Attention requise" />
        <KpiCard label="En retard"  value={stats.retard}   color={C.red}    bg={C.redBg}     border={C.redBd}       icon={<Ban size={16} color={C.red} />}              sub="Délai dépassé"     />
        <KpiCard label="Terminés"   value={stats.termines} color={C.green}  bg={C.greenBg}   border={C.greenBd}     icon={<CheckCircle2 size={16} color={C.green} />}   sub="Clôturés"          />
      </div>

      {/* Barre recherche + filtres + tri */}
      <div style={{ background: C.surface, borderRadius: 14, padding: "14px 16px", marginBottom: 16, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>

        {/* Recherche */}
        <div style={{ position: "relative", marginBottom: 12 }}>
          <Search size={14} color={C.txtMute} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un projet…"
            style={{ width: "100%", padding: "9px 36px", fontSize: 12, border: `1.5px solid ${search ? C.accent : C.border}`, borderRadius: 10, background: C.bg, color: C.txt, outline: "none", boxSizing: "border-box", transition: "border-color 0.15s" }}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: C.txtMute, display: "flex" }}>
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filtres statut */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { key: "tous",      label: "Tous",       count: stats.total    },
              { key: "on_track",  label: "En cours",   count: stats.enCours  },
              { key: "at_risk",   label: "À risque",   count: stats.aRisque  },
              { key: "off_track", label: "En retard",  count: stats.retard   },
              { key: "done",      label: "Terminés",   count: stats.termines },
            ].map(f => (
              <button key={f.key} onClick={() => setFiltre(f.key)}
                style={{ padding: "5px 14px", fontSize: 11, fontWeight: filtre === f.key ? 700 : 500, border: `1.5px solid ${filtre === f.key ? C.accent : C.border}`, borderRadius: 20, cursor: "pointer", background: filtre === f.key ? C.accentGlow : C.surface, color: filtre === f.key ? C.accent : C.txtMid, transition: "all 0.15s" }}>
                {f.label} <span style={{ opacity: 0.6 }}>({f.count})</span>
              </button>
            ))}
          </div>

          {/* Tri */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: C.txtMute, marginRight: 2 }}>Trier :</span>
            <SortBtn k="date_start"  label="Début"       />
            <SortBtn k="date_fin"    label="Fin"         />
            <SortBtn k="progression" label="Progression" />
            <SortBtn k="nom"         label="Nom"         />
          </div>
        </div>
      </div>

      {/* Résultats */}
      {search && (
        <div style={{ fontSize: 11, color: C.txtMute, marginBottom: 10 }}>
          {projetsFiltres.length} résultat{projetsFiltres.length !== 1 ? "s" : ""} pour "{search}"
        </div>
      )}

      {projetsFiltres.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: C.txtMute, fontSize: 13 }}>
          {search ? `Aucun projet trouvé pour "${search}".` : "Aucun projet dans cette catégorie."}
        </div>
      ) : projetsFiltres.map(p => (
        <ProjetCard key={p.id} projet={p} onOpenModal={(proj, tasks, loading) => setModal({ projet: proj, tasks, loading })} />
      ))}

      {/* Modal */}
      {modal && (
        <ModalDetailProjet
          projet={modal.projet}
          tasks={modal.tasks}
          loadingTasks={modal.loading}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}