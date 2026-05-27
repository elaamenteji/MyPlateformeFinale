// frontend/src/pages/FournisseurDashboard.jsx
// ✅ Export PDF ajouté dans CommandesPage et FacturesPage
// Lib : jsPDF + jspdf-autotable  →  npm install jspdf jspdf-autotable

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard, ShoppingCart, FileText, History,
  UserCircle, LogOut, CheckCircle2, AlertTriangle,
  Clock, ArrowRight, TrendingUp, Package, CreditCard,
  ChevronDown, ChevronUp, Loader2, Ban, XCircle,
  CircleDot, ArrowUpRight, RotateCcw, Eye, Download,
} from 'lucide-react';
import ProfileSection from '../components/ProfileSection';
import NotificationBell from '../components/NotificationBell';

const API = 'http://localhost:5000';

// ── Design Tokens ──────────────────────────────────────────────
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
  green:       '#10b981', greenBg: '#ecfdf5', greenBd: '#a7f3d0',
  amber:       '#f59e0b', amberBg: '#fffbeb', amberBd: '#fcd34d',
  red:         '#ef4444', redBg:   '#fef2f2', redBd:   '#fecaca',
  blue:        '#3b82f6', blueBg:  '#eff6ff', blueBd:  '#bfdbfe',
  purple:      '#8b5cf6', purpleBg:'#f5f3ff', purpleBd:'#ddd6fe',
  shadow:      '0 1px 3px rgba(13,16,51,0.06), 0 1px 2px rgba(13,16,51,0.04)',
  shadowMd:    '0 4px 16px rgba(13,16,51,0.08)',
};

const CMD_STATE = {
  draft:    { label: 'Brouillon', color: C.txtMute, bg: C.surfaceAlt, border: C.border },
  sent:     { label: 'Envoyé',    color: C.blue,    bg: C.blueBg,     border: C.blueBd },
  purchase: { label: 'Confirmé',  color: C.accent,  bg: C.accentGlow, border: C.accentLight },
  done:     { label: 'Terminé',   color: C.green,   bg: C.greenBg,    border: C.greenBd },
  cancel:   { label: 'Annulé',    color: C.red,     bg: C.redBg,      border: C.redBd },
};

const PAY_STATE = {
  not_paid:   { label: 'Non payé',    color: C.red,    bg: C.redBg,    border: C.redBd },
  in_payment: { label: 'En cours',    color: C.amber,  bg: C.amberBg,  border: C.amberBd },
  paid:       { label: 'Payé',        color: C.green,  bg: C.greenBg,  border: C.greenBd },
  partial:    { label: 'Partiel',     color: C.amber,  bg: C.amberBg,  border: C.amberBd },
  reversed:   { label: 'Extourné',    color: C.purple, bg: C.purpleBg, border: C.purpleBd },
};

const initiales = (nom, prenom) => ((prenom?.[0] || '') + (nom?.[0] || '')).toUpperCase();
const fmt  = (n) => parseFloat(n || 0).toLocaleString('fr-TN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

// ── PDF HELPER ────────────────────────────────────────────────
// ── fmt spéciale PDF — sans espaces bizarres ──────────────────
const fmtPDF = (n) => {
  const num = parseFloat(n || 0).toFixed(2);
  // séparateur de milliers = espace fine, décimales = virgule
  const [int, dec] = num.split('.');
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + dec;
};

async function generatePDF({ title, subtitle, fournisseurName, columns, rows, totals, filename }) {
  // Import dynamique — jsPDF + autoTable doivent être installés
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const today  = new Date().toLocaleDateString('fr-TN', { day: '2-digit', month: 'long', year: 'numeric' });

  // ── En-tête ──────────────────────────────────────────────
  // Bande bleue en haut
  doc.setFillColor(99, 102, 241);          // #6366f1 accent
  doc.rect(0, 0, pageW, 28, 'F');

  // Titre principal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('Mitech Tunisie — Gruppo Mastrotto', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(title, 14, 19);

  // Date & fournisseur (droite)
  doc.setFontSize(9);
  doc.text(`Date : ${today}`, pageW - 14, 11, { align: 'right' });
  doc.text(`Fournisseur : ${fournisseurName}`, pageW - 14, 18, { align: 'right' });

  // Sous-titre gris
  doc.setFillColor(248, 250, 255);
  doc.rect(0, 28, pageW, 10, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(75, 82, 128);
  doc.text(subtitle, 14, 34);

  // ── Tableau ──────────────────────────────────────────────
  autoTable(doc, {
    startY: 42,
    head: [columns],
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: { top: 4, bottom: 4, left: 5, right: 5 },
      textColor: [13, 16, 51],
      lineColor: [232, 236, 248],
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: [99, 102, 241],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [246, 248, 255],
    },
    columnStyles: {
      // Dernière colonne = montant → alignée droite
      [columns.length - 1]: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // ── Totaux ───────────────────────────────────────────────
  if (totals && totals.length > 0) {
    const finalY = doc.lastAutoTable.finalY + 6;
    const boxW   = 110;
    const boxX   = pageW - 14 - boxW;

    doc.setFillColor(246, 248, 255);        // ← #f6f8ff — nafs C.bg
    doc.setDrawColor(99, 102, 241);         // ← border accent
    doc.setLineWidth(0.4);
    doc.roundedRect(boxX, finalY, boxW, totals.length * 8 + 8, 3, 3, 'FD');

    totals.forEach(({ label, value, highlight }, i) => {
      const y = finalY + 10 + i * 8;
      doc.setFont('helvetica', highlight ? 'bold' : 'normal');
      doc.setFontSize(highlight ? 10 : 9);
      doc.setTextColor(highlight ? 99 : 13, highlight ? 102 : 16, highlight ? 241 : 51);      doc.text(label, boxX + 6, y);
      doc.text(value, boxX + boxW - 6, y, { align: 'right' });
    });
  }

  // ── Pied de page ─────────────────────────────────────────
  const pages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFillColor(232, 236, 248);
    doc.rect(0, doc.internal.pageSize.getHeight() - 10, pageW, 10, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(147, 153, 184);
    doc.text('MyPlatforme — Mitech Tunisie © 2026', 14, doc.internal.pageSize.getHeight() - 3.5);
    doc.text(`Page ${i} / ${pages}`, pageW - 14, doc.internal.pageSize.getHeight() - 3.5, { align: 'right' });
  }

  // ── ✅ Preview dans le navigateur ────────────────────────
  const pdfBlob = doc.output('blob');
  const blobUrl = URL.createObjectURL(pdfBlob);
  const previewWindow = window.open(blobUrl, '_blank');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  // Fallback si popup bloqué
  if (!previewWindow) doc.save(filename);
}

// ── COMPOSANTS COMMUNS ─────────────────────────────────────────
function Badge({ config }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 600, background: config.bg, color: config.color, border: `1px solid ${config.border}`, flexShrink: 0 }}>
      {config.label}
    </span>
  );
}

function KpiCard({ label, value, sub, color, bg, border, icon, onClick }) {
  return (
    <div onClick={onClick}
      style={{ background: `linear-gradient(135deg, ${color}15, ${bg})`, borderRadius: 16, padding: '18px 20px', border: `1px solid ${border}`, boxShadow: C.shadow, cursor: onClick ? 'pointer' : 'default', transition: 'all 0.15s' }}
      onMouseEnter={e => onClick && (e.currentTarget.style.boxShadow = C.shadowMd)}
      onMouseLeave={e => onClick && (e.currentTarget.style.boxShadow = C.shadow)}
    >
      <div style={{ width: 40, height: 40, borderRadius: 12, background: C.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, boxShadow: C.shadow }}>{icon}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, fontWeight: 600, color, marginBottom: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 10, color, opacity: 0.7 }}>{sub}</div>}
    </div>
  );
}

function ExportBtn({ onClick, loading }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      style={{
        display: 'flex', alignItems: 'center', gap: 7,
        padding: '8px 18px', fontSize: 12, fontWeight: 600,
        background: loading ? C.surfaceAlt : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        color: loading ? C.txtMute : '#fff',
        border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer',
        boxShadow: loading ? 'none' : '0 4px 12px rgba(99,102,241,0.35)',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => !loading && (e.currentTarget.style.boxShadow = '0 6px 18px rgba(99,102,241,0.5)')}
      onMouseLeave={e => !loading && (e.currentTarget.style.boxShadow = '0 4px 12px rgba(99,102,241,0.35)')}
    >
      {loading
        ? <><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Génération…</>
        : <><Download size={13} /> Exporter PDF</>
      }
    </button>
  );
}

// ── Dashboard Home ─────────────────────────────────────────────
function DashboardHome({ user, token, onNavigate }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/fournisseur/dashboard`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', gap: 12, color: C.txtMute }}><div style={{ width: 20, height: 20, border: `2px solid ${C.accent}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /><span style={{ fontSize: 13 }}>Chargement…</span></div>;

  const c = data?.commandes || {};
  const f = data?.factures  || {};
  const totalPaye    = parseFloat(f.total_facture || 0) - parseFloat(f.restant || 0);
  const pctPaiement  = parseFloat(f.total_facture) > 0 ? Math.round((totalPaye / parseFloat(f.total_facture)) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: C.txt, margin: '0 0 4px' }}>Bonjour, {user?.prenom} {user?.nom} 👋</h2>
        <p style={{ fontSize: 12, color: C.txtMute, margin: 0 }}>{new Date().toLocaleDateString('fr-TN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <KpiCard label="Commandes"       value={c.total_commandes || 0}        color={C.accent} bg={C.accentGlow} border={C.accentLight} icon={<ShoppingCart size={18} color={C.accent}/>} sub={`${c.commandes_confirmees||0} confirmées`} onClick={() => onNavigate('commandes')}/>
        <KpiCard label="Montant confirmé" value={`${fmt(c.montant_commandes)} TND`} color={C.blue}   bg={C.blueBg}   border={C.blueBd}   icon={<Package     size={18} color={C.blue}/>}   sub="Commandes confirmées"/>
        <KpiCard label="Total facturé"    value={`${fmt(f.total_facture)} TND`} color={C.green}  bg={C.greenBg}  border={C.greenBd}  icon={<FileText    size={18} color={C.green}/>}  sub={`${f.nb_factures||0} factures`} onClick={() => onNavigate('factures')}/>
        <KpiCard label="Restant dû"       value={`${fmt(f.restant)} TND`}      color={parseFloat(f.restant)>0?C.red:C.green} bg={parseFloat(f.restant)>0?C.redBg:C.greenBg} border={parseFloat(f.restant)>0?C.redBd:C.greenBd} icon={<CreditCard size={18} color={parseFloat(f.restant)>0?C.red:C.green}/>} sub={`${f.en_retard||0} en retard`} onClick={() => onNavigate('factures')}/>
      </div>
      <div style={{ background: C.surface, borderRadius: 16, padding: '18px 22px', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><TrendingUp size={14} color={C.accent}/><span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Avancement des paiements</span></div>
          <span style={{ fontSize: 11, color: C.txtMute }}>{fmt(totalPaye)} / {fmt(f.total_facture)} TND</span>
        </div>
        <div style={{ height: 8, borderRadius: 8, background: C.bg, overflow: 'hidden', border: `1px solid ${C.border}` }}>
          <div style={{ width: `${pctPaiement}%`, height: '100%', background: `linear-gradient(90deg, ${C.accent}, ${C.purple})`, borderRadius: 8, transition: 'width 0.8s ease' }}/>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.txtMute, marginTop: 8 }}>
          <span>0%</span><span style={{ color: C.accent, fontWeight: 600 }}>{pctPaiement}% réglé</span><span>100%</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Commandes récentes */}
        <div style={{ background: C.surface, borderRadius: 16, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ShoppingCart size={14} color={C.accent}/><span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Dernières commandes</span></div>
            <button onClick={() => onNavigate('commandes')} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Voir tout <ArrowRight size={12}/></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px', padding: '8px 20px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
            {['RÉFÉRENCE','DATE','STATUT'].map(h => <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute }}>{h}</span>)}
          </div>
          {(data?.recent_commandes||[]).length===0 ? <div style={{ padding:'32px', textAlign:'center', color:C.txtMute, fontSize:13 }}>Aucune commande.</div>
            : (data?.recent_commandes||[]).map((cmd,i) => (
              <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 90px 90px', padding:'12px 20px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center' }}>
                <div><div style={{ fontSize:12, fontWeight:600, color:C.txt }}>{cmd.name}</div><div style={{ fontSize:10, color:C.txtMute, marginTop:2 }}>{fmt(cmd.amount_total)} TND</div></div>
                <div style={{ fontSize:11, color:C.txtMid }}>{fmtDate(cmd.date_order)}</div>
                <Badge config={CMD_STATE[cmd.state]||CMD_STATE.draft}/>
              </div>
            ))}
        </div>
        {/* Factures récentes */}
        <div style={{ background: C.surface, borderRadius: 16, overflow: 'hidden', border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: `1px solid ${C.borderXs}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><FileText size={14} color={C.green}/><span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>Dernières factures</span></div>
            <button onClick={() => onNavigate('factures')} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Voir tout <ArrowRight size={12}/></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px', padding: '8px 20px', background: C.surfaceAlt, borderBottom: `1px solid ${C.borderXs}` }}>
            {['RÉFÉRENCE','MONTANT','PAIEMENT'].map(h => <span key={h} style={{ fontSize: 10, fontWeight: 700, color: C.txtMute }}>{h}</span>)}
          </div>
          {(data?.recent_factures||[]).length===0 ? <div style={{ padding:'32px', textAlign:'center', color:C.txtMute, fontSize:13 }}>Aucune facture.</div>
            : (data?.recent_factures||[]).map((fac,i) => (
              <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 90px 90px', padding:'12px 20px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center' }}>
                <div><div style={{ fontSize:12, fontWeight:600, color:C.txt }}>{fac.name}</div><div style={{ fontSize:10, color:C.txtMute, marginTop:2 }}>{fmtDate(fac.invoice_date)}</div></div>
                <div style={{ fontSize:12, fontWeight:600, color:C.txt }}>{fmt(fac.amount_total)}</div>
                <Badge config={PAY_STATE[fac.payment_state]||PAY_STATE.not_paid}/>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

// ── Commandes Page ─────────────────────────────────────────────
function CommandesPage({ token, user }) {
  const [commandes, setCommandes] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [filtre,    setFiltre]    = useState('tous');
  const [expanded,  setExpanded]  = useState(null);
  const [detail,    setDetail]    = useState({});
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    axios.get(`${API}/api/fournisseur/commandes`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setCommandes(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const toggleDetail = async (id) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (detail[id]) return;
    try {
      const res = await axios.get(`${API}/api/fournisseur/commandes/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setDetail(d => ({ ...d, [id]: res.data.data }));
    } catch {}
  };

  // ── Export PDF Commandes ────────────────────────────────
  const handleExportPDF = async () => {
    setPdfLoading(true);
    try {
      const filtered = filtre === 'tous' ? commandes : commandes.filter(c => c.state === filtre);
      const montantTotal = filtered.reduce((s, c) => s + parseFloat(c.amount_total || 0), 0);
      const montantConfirme = filtered.filter(c => ['purchase','done'].includes(c.state)).reduce((s,c) => s + parseFloat(c.amount_total||0), 0);

      const columns = ['Référence', 'Date commande', 'Livraison prévue', 'Statut', 'Montant (TND)'];
      const rows = filtered.map(cmd => [
        cmd.name,
        fmtDate(cmd.date_order),
        fmtDate(cmd.date_planned),
        CMD_STATE[cmd.state]?.label || cmd.state,
        `${fmtPDF(cmd.amount_total)} TND`,
      ]);

      const totals = [
        { label: `Nombre de commandes`,    value: `${filtered.length}` },
        { label: `Montant total`,           value: `${fmtPDF(montantTotal)} TND` },
        { label: `Montant confirmé (TTC)`,  value: `${fmtPDF(montantConfirme)} TND`, highlight: true },
      ];

      await generatePDF({
        title:           'Rapport des Commandes',
        subtitle:        `Filtre : ${filtre === 'tous' ? 'Toutes les commandes' : CMD_STATE[filtre]?.label} — ${filtered.length} commande(s)`,
        fournisseurName: `${user?.prenom || ''} ${user?.nom || ''}`.trim(),
        columns,
        rows,
        totals,
        filename: `commandes_mitech_${new Date().toISOString().slice(0,10)}.pdf`,
      });
    } catch (err) {
      console.error('PDF error:', err);
      alert('Erreur lors de la génération du PDF. Vérifiez que jspdf et jspdf-autotable sont installés.');
    } finally {
      setPdfLoading(false);
    }
  };

  const filtres = [
    { key: 'tous', label: 'Toutes' },
    { key: 'draft', label: 'Brouillon' },
    { key: 'sent', label: 'Envoyé' },
    { key: 'purchase', label: 'Confirmé' },
    { key: 'done', label: 'Terminé' },
    { key: 'cancel', label: 'Annulé' },
  ];

  const filtered = filtre === 'tous' ? commandes : commandes.filter(c => c.state === filtre);
  const stats = {
    total:    commandes.length,
    confirme: commandes.filter(c => ['purchase','done'].includes(c.state)).length,
    montant:  commandes.filter(c => ['purchase','done'].includes(c.state)).reduce((s,c)=>s+parseFloat(c.amount_total||0),0),
    enCours:  commandes.filter(c => c.state === 'sent').length,
  };

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'60px 0', gap:10, color:C.txtMute }}><Loader2 size={18} color={C.accent} style={{ animation:'spin 1s linear infinite' }}/><span style={{ fontSize:13 }}>Chargement…</span></div>;

  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:20 }}>
        <KpiCard label="Total commandes"  value={stats.total}                   color={C.accent} bg={C.accentGlow} border={C.accentLight} icon={<ShoppingCart size={18} color={C.accent}/>} sub="Toutes périodes"/>
        <KpiCard label="Confirmées"        value={stats.confirme}                color={C.green}  bg={C.greenBg}  border={C.greenBd}  icon={<CheckCircle2 size={18} color={C.green}/>}  sub="Purchase + Done"/>
        <KpiCard label="En attente"        value={stats.enCours}                 color={C.amber}  bg={C.amberBg}  border={C.amberBd}  icon={<Clock size={18} color={C.amber}/>}         sub="Envoyées"/>
        <KpiCard label="Montant confirmé"  value={`${fmt(stats.montant)} TND`}   color={C.blue}   bg={C.blueBg}   border={C.blueBd}   icon={<Package size={18} color={C.blue}/>}        sub="Commandes validées"/>
      </div>

      {/* Filtres + bouton PDF */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          {filtres.map(f => (
            <button key={f.key} onClick={() => setFiltre(f.key)} style={{ padding:'6px 16px', fontSize:12, fontWeight:filtre===f.key?700:500, border:`1.5px solid ${filtre===f.key?C.accent:C.border}`, borderRadius:20, cursor:'pointer', background:filtre===f.key?C.accentGlow:C.surface, color:filtre===f.key?C.accent:C.txtMid }}>
              {f.label}
            </button>
          ))}
        </div>
        {/* ✅ BOUTON EXPORT PDF */}
        <ExportBtn onClick={handleExportPDF} loading={pdfLoading}/>
      </div>

      <div style={{ background:C.surface, borderRadius:16, border:`1px solid ${C.border}`, overflow:'hidden', boxShadow:C.shadow }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 100px 110px 110px 90px 80px', padding:'10px 20px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
          {['RÉFÉRENCE','DATE','LIVRAISON','MONTANT','STATUT',''].map(h => <span key={h} style={{ fontSize:10, fontWeight:700, color:C.txtMute }}>{h}</span>)}
        </div>
        {filtered.length === 0
          ? <div style={{ padding:'48px', textAlign:'center', color:C.txtMute, fontSize:13 }}>Aucune commande.</div>
          : filtered.map(cmd => (
            <div key={cmd.id}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 100px 110px 110px 90px 80px', padding:'14px 20px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center' }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:C.txt }}>{cmd.name}</div>
                  {cmd.notes && <div style={{ fontSize:10, color:C.txtMute, marginTop:2 }}>{cmd.notes}</div>}
                </div>
                <div style={{ fontSize:11, color:C.txtMid }}>{fmtDate(cmd.date_order)}</div>
                <div style={{ fontSize:11, color:cmd.date_planned&&new Date(cmd.date_planned)<new Date()&&cmd.state!=='done'?C.red:C.txtMid }}>{fmtDate(cmd.date_planned)}</div>
                <div style={{ fontSize:13, fontWeight:600, color:C.txt }}>{fmt(cmd.amount_total)} TND</div>
                <Badge config={CMD_STATE[cmd.state]||CMD_STATE.draft}/>
                <button onClick={() => toggleDetail(cmd.id)} style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 12px', fontSize:11, border:`1.5px solid ${C.border}`, borderRadius:8, background:C.surface, color:C.txtMid, cursor:'pointer', fontWeight:500 }}>
                  {expanded===cmd.id ? <ChevronUp size={12}/> : <ChevronDown size={12}/>} Détail
                </button>
              </div>
              {expanded===cmd.id && detail[cmd.id] && (
                <div style={{ padding:'14px 20px 18px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.txtMid, marginBottom:10 }}>Lignes de commande</div>
                  <div style={{ background:C.surface, borderRadius:12, overflow:'hidden', border:`1px solid ${C.border}` }}>
                    <div style={{ display:'grid', gridTemplateColumns:'2fr 80px 80px 80px 100px', padding:'8px 14px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
                      {['PRODUIT','QTÉ','UNITÉ','P.U.','TOTAL HT'].map(h => <span key={h} style={{ fontSize:10, fontWeight:700, color:C.txtMute }}>{h}</span>)}
                    </div>
                    {(detail[cmd.id].lines||[]).map((line,i) => (
                      <div key={i} style={{ display:'grid', gridTemplateColumns:'2fr 80px 80px 80px 100px', padding:'10px 14px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center', fontSize:12 }}>
                        <span style={{ color:C.txt, fontWeight:500 }}>{line.name}</span>
                        <span style={{ color:C.txtMid }}>{parseFloat(line.product_qty).toFixed(0)}</span>
                        <span style={{ color:C.txtMute }}>{line.product_uom}</span>
                        <span style={{ color:C.txtMid }}>{fmt(line.price_unit)}</span>
                        <span style={{ color:C.txt, fontWeight:600 }}>{fmt(line.price_subtotal)} TND</span>
                      </div>
                    ))}
                    <div style={{ display:'flex', justifyContent:'flex-end', gap:24, padding:'10px 14px', background:C.accentGlow, borderTop:`1px solid ${C.accentLight}` }}>
                      <span style={{ fontSize:11, color:C.txtMid }}>HT: <strong>{fmt(cmd.amount_untaxed)} TND</strong></span>
                      <span style={{ fontSize:11, color:C.txtMid }}>TVA: <strong>{fmt(cmd.amount_tax)} TND</strong></span>
                      <span style={{ fontSize:13, color:C.accent, fontWeight:700 }}>TTC: {fmt(cmd.amount_total)} TND</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

// ── Factures Page ──────────────────────────────────────────────
function FacturesPage({ token, user }) {
  const [factures,   setFactures]   = useState([]);
  const [stats,      setStats]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [filtre,     setFiltre]     = useState('tous');
  const [expanded,   setExpanded]   = useState(null);
  const [detail,     setDetail]     = useState({});
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/api/fournisseur/factures`,       { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API}/api/fournisseur/factures/stats`, { headers: { Authorization: `Bearer ${token}` } }),
    ]).then(([fRes, sRes]) => {
      setFactures(fRes.data.data || []);
      setStats(sRes.data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [token]);

  const toggleDetail = async (id) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (detail[id]) return;
    try {
      const res = await axios.get(`${API}/api/fournisseur/factures/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      setDetail(d => ({ ...d, [id]: res.data.data }));
    } catch {}
  };

  // ── Export PDF Factures ────────────────────────────────
  const handleExportPDF = async () => {
    setPdfLoading(true);
    try {
      const filtered = filtre === 'tous' ? factures : factures.filter(f => f.payment_state === filtre);
      const totalMontant  = filtered.reduce((s,f)=>s+parseFloat(f.amount_total||0),0);
      const totalPayé     = filtered.reduce((s,f)=>s+(parseFloat(f.amount_total||0)-parseFloat(f.amount_residual||0)),0);
      const totalRestant  = filtered.reduce((s,f)=>s+parseFloat(f.amount_residual||0),0);

      const columns = ['Facture', 'Date', 'Échéance', 'Montant TTC', 'Restant dû', 'Statut paiement'];
      const rows = filtered.map(fac => [
        fac.name,
        fmtDate(fac.invoice_date),
        fmtDate(fac.invoice_date_due),
        `${fmtPDF(fac.amount_total)} TND`,
        `${fmtPDF(fac.amount_residual)} TND`,
        PAY_STATE[fac.payment_state]?.label || fac.payment_state,
      ]);

      const totals = [
        { label: 'Nombre de factures',   value: `${filtered.length}` },
        { label: 'Total facturé (TTC)',   value: `${fmtPDF(totalMontant)} TND` },
        { label: 'Total payé',            value: `${fmtPDF(totalPayé)} TND` },
        { label: 'Restant dû',            value: `${fmtPDF(totalRestant)} TND`, highlight: true },
      ];

      await generatePDF({
        title:           'Relevé des Factures & Paiements',
        subtitle:        `Filtre : ${filtre === 'tous' ? 'Toutes les factures' : PAY_STATE[filtre]?.label} — ${filtered.length} facture(s)`,
        fournisseurName: `${user?.prenom || ''} ${user?.nom || ''}`.trim(),
        columns,
        rows,
        totals,
        filename: `factures_mitech_${new Date().toISOString().slice(0,10)}.pdf`,
      });
    } catch (err) {
      console.error('PDF error:', err);
      alert('Erreur lors de la génération du PDF. Vérifiez que jspdf et jspdf-autotable sont installés.');
    } finally {
      setPdfLoading(false);
    }
  };

  const filtres = [
    { key: 'tous',       label: 'Toutes' },
    { key: 'not_paid',   label: 'Non payé' },
    { key: 'partial',    label: 'Partiel' },
    { key: 'paid',       label: 'Payé' },
    { key: 'in_payment', label: 'En cours' },
  ];

  const filtered = filtre === 'tous' ? factures : factures.filter(f => f.payment_state === filtre);

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'60px 0', gap:10, color:C.txtMute }}><Loader2 size={18} color={C.accent} style={{ animation:'spin 1s linear infinite' }}/><span style={{ fontSize:13 }}>Chargement…</span></div>;

  return (
    <div>
      {stats && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:20 }}>
          <KpiCard label="Total facturé"  value={`${fmt(stats.total_facture)} TND`}   color={C.accent} bg={C.accentGlow} border={C.accentLight} icon={<FileText size={18} color={C.accent}/>}   sub={`${stats.nb_factures} factures`}/>
          <KpiCard label="Montant payé"   value={`${fmt(stats.total_paye)} TND`}      color={C.green}  bg={C.greenBg}  border={C.greenBd}  icon={<CheckCircle2 size={18} color={C.green}/>}  sub="Réglé"/>
          <KpiCard label="Restant dû"     value={`${fmt(stats.total_restant)} TND`}   color={parseFloat(stats.total_restant)>0?C.red:C.green} bg={parseFloat(stats.total_restant)>0?C.redBg:C.greenBg} border={parseFloat(stats.total_restant)>0?C.redBd:C.greenBd} icon={<CreditCard size={18} color={parseFloat(stats.total_restant)>0?C.red:C.green}/>} sub="À régler"/>
          <KpiCard label="Avoirs"         value={stats.nb_avoirs||0}                  color={C.purple} bg={C.purpleBg} border={C.purpleBd} icon={<ArrowUpRight size={18} color={C.purple}/>} sub="Notes de crédit"/>
        </div>
      )}

      {/* Filtres + bouton PDF */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          {filtres.map(f => (
            <button key={f.key} onClick={() => setFiltre(f.key)} style={{ padding:'6px 16px', fontSize:12, fontWeight:filtre===f.key?700:500, border:`1.5px solid ${filtre===f.key?C.accent:C.border}`, borderRadius:20, cursor:'pointer', background:filtre===f.key?C.accentGlow:C.surface, color:filtre===f.key?C.accent:C.txtMid }}>
              {f.label} <span style={{ opacity:0.6, marginLeft:4 }}>({factures.filter(x => f.key==='tous' ? true : x.payment_state===f.key).length})</span>
            </button>
          ))}
        </div>
        {/* ✅ BOUTON EXPORT PDF */}
        <ExportBtn onClick={handleExportPDF} loading={pdfLoading}/>
      </div>

      <div style={{ background:C.surface, borderRadius:16, border:`1px solid ${C.border}`, overflow:'hidden', boxShadow:C.shadow }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 100px 100px 110px 100px 80px', padding:'10px 20px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
          {['FACTURE','DATE','ÉCHÉANCE','MONTANT','PAIEMENT',''].map(h => <span key={h} style={{ fontSize:10, fontWeight:700, color:C.txtMute }}>{h}</span>)}
        </div>
        {filtered.length === 0
          ? <div style={{ padding:'48px', textAlign:'center', color:C.txtMute, fontSize:13 }}>Aucune facture.</div>
          : filtered.map(fac => {
            const isOverdue = fac.invoice_date_due && new Date(fac.invoice_date_due)<new Date() && fac.payment_state==='not_paid';
            const isAvoir   = fac.move_type === 'in_refund';
            return (
              <div key={fac.id}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 100px 100px 110px 100px 80px', padding:'14px 20px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center', background:isOverdue?C.redBg:C.surface }}>
                  <div>
                    <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                      <span style={{ fontSize:13, fontWeight:600, color:C.txt }}>{fac.name}</span>
                      {isAvoir   && <Badge config={{ label:'Avoir',       color:C.purple, bg:C.purpleBg, border:C.purpleBd }}/>}
                      {isOverdue && <Badge config={{ label:'⚠ En retard', color:C.red,    bg:C.redBg,    border:C.redBd }}/>}
                    </div>
                    {fac.po_name && <div style={{ fontSize:10, color:C.txtMute, marginTop:2 }}>Réf: {fac.po_name}</div>}
                  </div>
                  <div style={{ fontSize:11, color:C.txtMid }}>{fmtDate(fac.invoice_date)}</div>
                  <div style={{ fontSize:11, color:isOverdue?C.red:C.txtMid, fontWeight:isOverdue?600:400 }}>{fmtDate(fac.invoice_date_due)}</div>
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:C.txt }}>{fmt(fac.amount_total)} TND</div>
                    {parseFloat(fac.amount_residual)>0 && <div style={{ fontSize:10, color:C.red }}>Restant: {fmt(fac.amount_residual)} TND</div>}
                  </div>
                  <Badge config={PAY_STATE[fac.payment_state]||PAY_STATE.not_paid}/>
                  <button onClick={() => toggleDetail(fac.id)} style={{ display:'flex', alignItems:'center', gap:5, padding:'5px 12px', fontSize:11, border:`1.5px solid ${C.border}`, borderRadius:8, background:C.surface, color:C.txtMid, cursor:'pointer', fontWeight:500 }}>
                    {expanded===fac.id ? <ChevronUp size={12}/> : <ChevronDown size={12}/>} Détail
                  </button>
                </div>
                {expanded===fac.id && detail[fac.id] && (
                  <div style={{ padding:'14px 20px 18px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
                    <div style={{ background:C.surface, borderRadius:12, overflow:'hidden', border:`1px solid ${C.border}` }}>
                      <div style={{ display:'grid', gridTemplateColumns:'2fr 80px 80px 100px', padding:'8px 14px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
                        {['DÉSIGNATION','QTÉ','P.U.','TOTAL'].map(h => <span key={h} style={{ fontSize:10, fontWeight:700, color:C.txtMute }}>{h}</span>)}
                      </div>
                      {(detail[fac.id].lines||[]).map((line,i) => (
                        <div key={i} style={{ display:'grid', gridTemplateColumns:'2fr 80px 80px 100px', padding:'10px 14px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center', fontSize:12 }}>
                          <span style={{ color:C.txt, fontWeight:500 }}>{line.name}</span>
                          <span style={{ color:C.txtMid }}>{parseFloat(line.quantity).toFixed(0)}</span>
                          <span style={{ color:C.txtMid }}>{fmt(line.price_unit)}</span>
                          <span style={{ color:C.txt, fontWeight:600 }}>{fmt(line.price_total)} TND</span>
                        </div>
                      ))}
                      <div style={{ display:'flex', justifyContent:'flex-end', gap:20, padding:'10px 14px', background:C.greenBg, borderTop:`1px solid ${C.greenBd}` }}>
                        <span style={{ fontSize:11, color:C.txtMid }}>HT: <strong>{fmt(fac.amount_untaxed)} TND</strong></span>
                        <span style={{ fontSize:11, color:C.txtMid }}>TVA: <strong>{fmt(fac.amount_tax)} TND</strong></span>
                        <span style={{ fontSize:13, color:C.green, fontWeight:700 }}>TTC: {fmt(fac.amount_total)} TND</span>
                      </div>
                    </div>
                    {fac.narration && <div style={{ marginTop:12, padding:'10px 14px', background:C.surface, borderRadius:10, border:`1px solid ${C.border}`, fontSize:11, color:C.txtMid }}>📝 {fac.narration}</div>}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

// ── Historique Page ────────────────────────────────────────────
function HistoriquePage({ token }) {
  const [historique, setHistorique] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filtre,     setFiltre]     = useState('tous');

  useEffect(() => {
    axios.get(`${API}/api/fournisseur/historique`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setHistorique(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const filtered = filtre === 'tous' ? historique
    : filtre === 'facture' ? historique.filter(h => h.move_type === 'in_invoice')
    : historique.filter(h => h.move_type === 'in_refund');

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'60px 0', gap:10, color:C.txtMute }}><Loader2 size={18} color={C.accent} style={{ animation:'spin 1s linear infinite' }}/><span style={{ fontSize:13 }}>Chargement…</span></div>;

  return (
    <div>
      <div style={{ display:'flex', gap:8, marginBottom:16 }}>
        {[{key:'tous',label:'Tout'},{key:'facture',label:'Factures'},{key:'avoir',label:'Avoirs'}].map(f => (
          <button key={f.key} onClick={() => setFiltre(f.key)} style={{ padding:'6px 16px', fontSize:12, fontWeight:filtre===f.key?700:500, border:`1.5px solid ${filtre===f.key?C.accent:C.border}`, borderRadius:20, cursor:'pointer', background:filtre===f.key?C.accentGlow:C.surface, color:filtre===f.key?C.accent:C.txtMid }}>
            {f.label}
          </button>
        ))}
      </div>
      <div style={{ background:C.surface, borderRadius:16, border:`1px solid ${C.border}`, overflow:'hidden', boxShadow:C.shadow }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 100px 120px 120px 100px 110px', padding:'10px 20px', background:C.surfaceAlt, borderBottom:`1px solid ${C.borderXs}` }}>
          {['RÉFÉRENCE','DATE','MONTANT','PAYÉ','RESTANT','SOLDE CUMULÉ'].map(h => <span key={h} style={{ fontSize:10, fontWeight:700, color:C.txtMute }}>{h}</span>)}
        </div>
        {filtered.length === 0
          ? <div style={{ padding:'48px', textAlign:'center', color:C.txtMute, fontSize:13 }}>Aucune écriture.</div>
          : filtered.map((h,i) => {
            const isAvoir   = h.move_type === 'in_refund';
            const totalPaye = parseFloat(h.amount_total) - parseFloat(h.amount_residual);
            return (
              <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 100px 120px 120px 100px 110px', padding:'14px 20px', borderBottom:`1px solid ${C.borderXs}`, alignItems:'center' }}>
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    <span style={{ fontSize:13, fontWeight:600, color:C.txt }}>{h.name}</span>
                    {isAvoir && <Badge config={{ label:'Avoir', color:C.purple, bg:C.purpleBg, border:C.purpleBd }}/>}
                  </div>
                  {h.po_name && <div style={{ fontSize:10, color:C.txtMute, marginTop:2 }}>Réf: {h.po_name}</div>}
                </div>
                <div style={{ fontSize:11, color:C.txtMid }}>{fmtDate(h.invoice_date)}</div>
                <div style={{ fontSize:13, fontWeight:600, color:isAvoir?C.purple:C.txt }}>{isAvoir?'−':'+'}{fmt(h.amount_total)} TND</div>
                <div style={{ fontSize:13, color:C.green, fontWeight:600 }}>{fmt(totalPaye)} TND</div>
                <div style={{ fontSize:13, color:parseFloat(h.amount_residual)>0?C.red:C.green, fontWeight:600 }}>{fmt(h.amount_residual)} TND</div>
                <div style={{ fontSize:13, fontWeight:700, color:parseFloat(h.solde_cumul)>0?C.accent:C.green }}>{fmt(h.solde_cumul)} TND</div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

// ── Main FournisseurDashboard ──────────────────────────────────
const FournisseurDashboard = () => {
  const { user, logout, token } = useAuth();
  const navigate   = useNavigate();
  const [activePage,  setActivePage]  = useState('dashboard');
  const [hoveredNav,  setHoveredNav]  = useState(null);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const navItems = [
    { id: 'dashboard',  label: 'Tableau de bord', icon: <LayoutDashboard size={16}/> },
    { id: 'commandes',  label: 'Commandes',        icon: <ShoppingCart    size={16}/> },
    { id: 'factures',   label: 'Factures',         icon: <FileText        size={16}/> },
    { id: 'historique', label: 'Historique',       icon: <History         size={16}/> },
    { id: 'profil',     label: 'Mon Profil',       icon: <UserCircle      size={16}/> },
  ];

  const pageTitle = {
    dashboard:  'Tableau de bord',
    commandes:  'Mes commandes',
    factures:   'Factures & paiements',
    historique: 'Historique comptable',
    profil:     'Mon Profil',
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

      <div style={{ display:'flex', height:'100vh', fontFamily:"'Segoe UI', system-ui, sans-serif", background:C.bg }}>

        {/* Sidebar */}
        <div style={{ width:240, background:C.sidebarBg, display:'flex', flexDirection:'column', flexShrink:0, position:'relative' }}>
          <div style={{ position:'absolute', top:-40, left:'50%', transform:'translateX(-50%)', width:200, height:200, background:'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', pointerEvents:'none' }}/>
          <div style={{ padding:'20px 20px 16px', borderBottom:`1px solid ${C.sidebarBd}` }}>
            <img src="/logo_mitech.png" style={{ height:52, width:'auto', objectFit:'contain' }} onError={e => e.target.style.display='none'} alt="Mitech"/>
          </div>
          <nav style={{ flex:1, padding:'16px 12px', overflowY:'auto' }}>
            <div style={{ fontSize:9, fontWeight:700, color:'#c8cce8', letterSpacing:'1.2px', padding:'0 8px', marginBottom:10 }}>NAVIGATION</div>
            {navItems.map(item => {
              const isActive = activePage === item.id;
              return (
                <div key={item.id}
                  onClick={() => setActivePage(item.id)}
                  onMouseEnter={() => setHoveredNav(item.id)}
                  onMouseLeave={() => setHoveredNav(null)}
                  style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:12, cursor:'pointer', marginBottom:4, fontSize:13, fontWeight:isActive?600:400, transition:'all 0.15s',
                    color:isActive?'#fff':'#9399b8',
                    background:isActive?`linear-gradient(135deg, ${C.accent}, #8b5cf6)`:hoveredNav===item.id?'#f6f8ff':'transparent',
                    boxShadow:isActive?'0 4px 12px rgba(99,102,241,0.4)':'none',
                  }}>
                  <span style={{ opacity:isActive?1:0.6 }}>{item.icon}</span>
                  {item.label}
                </div>
              );
            })}
          </nav>
          <div style={{ padding:'14px 12px', borderTop:`1px solid ${C.sidebarBd}` }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:12, background:'rgba(99,102,241,0.05)', marginBottom:10 }}>
              <div style={{ width:36, height:36, borderRadius:'50%', background:`linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color:'#fff', fontSize:12, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{initiales(user?.nom, user?.prenom)}</div>
              <div style={{ minWidth:0 }}>
                <div style={{ fontSize:12.5, fontWeight:600, color:C.txt, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.prenom} {user?.nom}</div>
                <div style={{ fontSize:10, color:C.txtMute }}>Fournisseur</div>
              </div>
            </div>
            <button onClick={handleLogout} style={{ width:'100%', padding:'9px', background:'#fef2f2', color:'#f87171', border:'1px solid rgba(239,68,68,0.2)', borderRadius:10, fontSize:12, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
              <LogOut size={13}/> Déconnexion
            </button>
          </div>
        </div>

        {/* Main */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
          <div style={{ background:C.surface, padding:'14px 28px', borderBottom:`1px solid ${C.border}`, display:'flex', justifyContent:'space-between', alignItems:'center', boxShadow:'0 1px 0 rgba(13,16,51,0.04)' }}>
            <div>
              <div style={{ fontSize:18, fontWeight:700, color:C.txt }}>{pageTitle[activePage]}</div>
              <div style={{ fontSize:11, color:C.txtMute, marginTop:1 }}>{new Date().toLocaleDateString('fr-TN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</div>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:12 }}>
              <NotificationBell userRole="fournisseur"/>
              <div style={{ width:34, height:34, borderRadius:'50%', background:`linear-gradient(135deg, ${C.accent}, #8b5cf6)`, color:'#fff', fontSize:12, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>{initiales(user?.nom, user?.prenom)}</div>
            </div>
          </div>

          <div style={{ flex:1, overflow:'auto', padding:'24px 28px' }}>
            {activePage === 'dashboard'  && <DashboardHome user={user} token={token} onNavigate={setActivePage}/>}
            {activePage === 'commandes'  && <CommandesPage  token={token} user={user}/>}
            {activePage === 'factures'   && <FacturesPage   token={token} user={user}/>}
            {activePage === 'historique' && <HistoriquePage token={token}/>}
            {activePage === 'profil'     && <ProfileSection accentColor={C.accent} adminOnly={true} />}
          </div>
        </div>
      </div>
    </>
  );
};

export default FournisseurDashboard;