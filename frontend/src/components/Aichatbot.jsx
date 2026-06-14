// frontend/src/components/AIChatbot.jsx
// ✅ Chatbot AI — Groq API (Gratuit) + FAQ Fallback

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { MessageCircle, X, Send, Bot, User, Trash2 } from 'lucide-react';

const API = 'http://localhost:5000';

const C = {
  accent:      '#6366f1',
  accentLight: '#818cf8',
  accentGlow:  'rgba(99,102,241,0.15)',
  bg:          '#f6f8ff',
  surface:     '#ffffff',
  border:      '#e8ecf8',
  txt:         '#0d1033',
  txtMid:      '#4b5280',
  txtMute:     '#9399b8',
  green:       '#10b981',
};

const SUGGESTIONS = {
  default: {
    titre: '💬 Questions fréquentes',
    questions: [
      "C'est quoi MyPlatforme ?",
      "C'est quoi Mitech Tunisie ?",
      "Comment se connecter ?",
      "Quels sont les rôles disponibles ?",
      "Comment créer un compte ?",
      "Qui peut accéder à la plateforme ?",
    ],
  },
  admin: {
    titre: '⚙️ Administration',
    questions: [
      "Comment créer un utilisateur ?",
      "Comment bloquer un compte ?",
      "Comment synchroniser Odoo ?",
      "C'est quoi le Recovery Key ?",
      "Comment réinitialiser un mot de passe ?",
      "Comment voir les logs de connexion ?",
    ],
  },
  client: {
    titre: '📁 Suivi de vos projets',
    questions: [
      "Comment voir mes projets ?",
      "Que veut dire 'at_risk' ?",
      "Que veut dire 'off_track' ?",
      "Comment voir mes tâches ?",
      "Comment consulter mon planning ?",
      "Que veut dire 'done' pour un projet ?",
    ],
  },
  fournisseur: {
    titre: '🛒 Commandes & Factures',
    questions: [
      "Comment voir mes commandes ?",
      "Comment voir mes factures ?",
      "Que veut dire 'not_paid' ?",
      "Que veut dire 'in_payment' ?",
      "Comment exporter en PDF ?",
      "Comment voir mon historique comptable ?",
    ],
  },
  partenaire: {
    titre: '📊 Projets & KPIs',
    questions: [
      "Comment voir tous les projets ?",
      "Comment consulter les KPIs ?",
      "Comment filtrer par période ?",
      "Que veut dire 'on_track' ?",
      "Comment voir les tâches d'un projet ?",
      "Comment voir les statistiques globales ?",
    ],
  },
};

const WELCOME = {
  default:     (p)    => `Bonjour${p ? ` **${p}**` : ''} ! 👋 Je suis l'assistant AI de **MyPlatforme** — Mitech Tunisie.\n\nJe peux vous aider à comprendre la plateforme et ses fonctionnalités.`,
  admin:       (p)    => `Bonjour **${p}** ! 👋\n\nJe suis votre assistant d'administration.\nJe peux vous aider avec la **gestion des utilisateurs**, la **synchronisation Odoo**, les **KPIs** et plus encore.`,
  client:      (p)    => `Bonjour **${p}** ! 👋\n\nJe suis votre assistant projet.\nJe peux vous aider à suivre vos **projets**, vos **tâches** et votre **planning**.`,
  fournisseur: (p)    => `Bonjour **${p}** ! 👋\n\nJe suis votre assistant commercial.\nJe peux vous aider avec vos **commandes**, vos **factures** et votre **historique comptable**.`,
  partenaire:  (p)    => `Bonjour **${p}** ! 👋\n\nJe suis votre assistant stratégique.\nJe peux vous aider à consulter les **projets**, les **KPIs** et les **performances** de Mitech Tunisie.`,
};

function formatMessage(text) {
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/^(\d+)\.\s(.+)$/gm,
    '<div style="margin:3px 0;padding-left:8px;border-left:2px solid #6366f1"><span style="color:#6366f1;font-weight:700">$1.</span> $2</div>');
  text = text.replace(/^[-•]\s(.+)$/gm, '<div style="margin:3px 0;padding-left:8px">• $1</div>');
  text = text.replace(/\n/g, '<br/>');
  return text;
}

function Message({ msg }) {
  const isBot = msg.role === 'assistant';
  return (
    <div style={{
      display:'flex', gap:8,
      flexDirection: isBot ? 'row' : 'row-reverse',
      alignItems:'flex-end', marginBottom:12,
      animation:'fadeUp 0.25s ease',
    }}>
      <div style={{
        width:28, height:28, borderRadius:'50%', flexShrink:0,
        background: isBot
          ? `linear-gradient(135deg, ${C.accent}, #8b5cf6)`
          : `linear-gradient(135deg, #06b6d4, #3b82f6)`,
        display:'flex', alignItems:'center', justifyContent:'center',
        boxShadow: isBot ? '0 2px 8px rgba(99,102,241,0.4)' : '0 2px 8px rgba(6,182,212,0.4)',
      }}>
        {isBot ? <Bot size={13} color="#fff"/> : <User size={13} color="#fff"/>}
      </div>
      <div style={{
        maxWidth:'78%', padding:'10px 14px',
        borderRadius: isBot ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
        background: isBot ? C.surface : `linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
        color: isBot ? C.txt : '#fff',
        fontSize:12.5, lineHeight:1.6,
        boxShadow: isBot ? '0 2px 8px rgba(13,16,51,0.08)' : '0 2px 8px rgba(99,102,241,0.35)',
        border: isBot ? `1px solid ${C.border}` : 'none',
      }}>
        {msg.loading
          ? <div style={{ display:'flex', gap:4, alignItems:'center', padding:'2px 0' }}>
              {[0,1,2].map(i => (
                <div key={i} style={{
                  width:6, height:6, borderRadius:'50%',
                  background: C.accentLight,
                  animation:`bounce 1.2s ease-in-out ${i*0.2}s infinite`,
                }}/>
              ))}
            </div>
          : <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }}/>
        }
        {!msg.loading && (
          <div style={{
            fontSize:9.5, marginTop:4, opacity:0.6,
            color: isBot ? C.txtMute : 'rgba(255,255,255,0.7)',
            textAlign: isBot ? 'left' : 'right',
          }}>
            {new Date(msg.time).toLocaleTimeString('fr-TN', { hour:'2-digit', minute:'2-digit' })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AIChatbot() {
  const { user }   = useAuth();
  const [open,     setOpen]     = useState(false);
  const [input,    setInput]    = useState('');
  const [messages, setMessages] = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [unread,   setUnread]   = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);

  const role     = user?.role || 'default';
  const roleData = SUGGESTIONS[role] || SUGGESTIONS.default;

  useEffect(() => {
    if (open && messages.length === 0) {
      const prenom  = user?.prenom || '';
      const welcome = (WELCOME[role] || WELCOME.default)(prenom);
      setMessages([{ role:'assistant', content:welcome, time:Date.now() }]);
    }
    if (open) {
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior:'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const content = (text || input).trim();
    if (!content || loading) return;
    setInput('');

    const userMsg    = { role:'user',      content, time:Date.now() };
    const loadingMsg = { role:'assistant', content:'', loading:true, time:Date.now() };
    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setLoading(true);

    try {
      const history = messages
        .filter(m => !m.loading)
        .map(m => ({ role:m.role, content:m.content }));

      const { data } = await axios.post(`${API}/api/chat`, {
        message: content,
        history,
        userRole: role,
        userName: user ? `${user.prenom} ${user.nom}` : null,
      });

      setMessages(prev => [
        ...prev.slice(0, -1),
        { role:'assistant', content: data.reply, time:Date.now() },
      ]);
    } catch (err) {
      console.error('❌ Chatbot error:', err);
      // Affiche le message réel du backend si disponible
      const errMsg = err.response?.data?.reply
        || (err.code === 'ERR_NETWORK' ? '🔌 Serveur backend non démarré. Lancez : cd backend && npm start' : null)
        || `❌ Erreur: ${err.message}`;
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role:'assistant', content: errMsg, time:Date.now() },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const clearChat = () => { setMessages([]); setTimeout(() => setOpen(true), 50); };

  return (
    <>
      <style>{`
        @keyframes fadeUp  { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes bounce  { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }
        @keyframes slideUp { from{opacity:0;transform:translateY(20px) scale(0.95)} to{opacity:1;transform:translateY(0) scale(1)} }
        @keyframes pulse   { 0%,100%{box-shadow:0 0 0 0 rgba(99,102,241,0.4)} 50%{box-shadow:0 0 0 8px rgba(99,102,241,0)} }
        .chat-input:focus { outline:none }
        .chat-input::placeholder { color:#9399b8 }
        .sug-btn:hover { background:rgba(99,102,241,0.1)!important; border-color:#6366f1!important; color:#6366f1!important }
        .send-btn:hover:not(:disabled) { background:#4f46e5!important; transform:scale(1.05) }
        .send-btn:disabled { opacity:0.5; cursor:not-allowed }
        ::-webkit-scrollbar { width:4px }
        ::-webkit-scrollbar-thumb { background:#c8cce8; border-radius:10px }
      `}</style>

      {/* Bubble flottante */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Fermer le chatbot' : 'Ouvrir le chatbot'}
        style={{
          position:'fixed', bottom:28, right:28, zIndex:9999,
          width:52, height:52, borderRadius:'50%',
          background:`linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
          display:'flex', alignItems:'center', justifyContent:'center',
          cursor:'pointer', boxShadow:'0 4px 20px rgba(99,102,241,0.5)',
          animation: open ? 'none' : 'pulse 2.5s ease infinite',
          transition:'transform 0.2s',
          border:'none', padding:0,
        }}
        onMouseEnter={e => e.currentTarget.style.transform='scale(1.08)'}
        onMouseLeave={e => e.currentTarget.style.transform='scale(1)'}
      >
        {open ? <X size={20} color="#fff"/> : <MessageCircle size={22} color="#fff"/>}
        {unread > 0 && !open && (
          <div style={{
            position:'absolute', top:-4, right:-4,
            width:18, height:18, borderRadius:'50%',
            background:'#ef4444', color:'#fff',
            fontSize:10, fontWeight:700,
            display:'flex', alignItems:'center', justifyContent:'center',
            border:'2px solid #fff',
          }}>{unread}</div>
        )}
      </button>

      {/* Fenêtre chat */}
      {open && (
        <div style={{
          position:'fixed', bottom:92, right:28, zIndex:9998,
          width:360, height:520, borderRadius:20,
          background:C.bg,
          boxShadow:'0 20px 60px rgba(13,16,51,0.18)',
          display:'flex', flexDirection:'column', overflow:'hidden',
          border:`1px solid ${C.border}`,
          animation:'slideUp 0.3s cubic-bezier(0.34,1.56,0.64,1)',
          fontFamily:"'Segoe UI', system-ui, sans-serif",
        }}>

          {/* Header */}
          <div style={{
            background:`linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
            padding:'14px 16px', display:'flex', alignItems:'center', gap:10,
          }}>
            <div style={{
              width:36, height:36, borderRadius:'50%',
              background:'rgba(255,255,255,0.2)',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}>
              <Bot size={18} color="#fff"/>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:700, color:'#fff' }}>Assistant MyPlatforme</div>
              <div style={{ fontSize:10, color:'rgba(255,255,255,0.7)', display:'flex', alignItems:'center', gap:4 }}>
                <div style={{ width:6, height:6, borderRadius:'50%', background:C.green }}/>
                Powered by Groq AI
              </div>
            </div>
            <button onClick={clearChat} style={{
              background:'rgba(255,255,255,0.15)', border:'none',
              borderRadius:8, padding:6, cursor:'pointer',
              display:'flex', alignItems:'center',
            }}
              onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.25)'}
              onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.15)'}
            >
              <Trash2 size={13} color="rgba(255,255,255,0.8)"/>
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:'16px 12px', display:'flex', flexDirection:'column' }}>
            {messages.map((msg) => <Message key={msg.time + msg.role} msg={msg}/>)}

            {messages.length === 1 && (
              <div style={{ marginTop:4, marginBottom:8, paddingLeft:36 }}>
                <div style={{
                  fontSize:10, color:C.txtMute, marginBottom:8,
                  fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px',
                }}>
                  {roleData.titre}
                </div>
                <div style={{
                  display:'grid', gridTemplateColumns:'1fr 1fr', gap:6,
                }}>
                  {roleData.questions.map((s) => (
                    <button key={s} className="sug-btn" onClick={() => sendMessage(s)} style={{
                      textAlign:'left', padding:'8px 10px', fontSize:11,
                      background:C.surface, border:`1px solid ${C.border}`,
                      borderRadius:10, cursor:'pointer', color:C.txtMid,
                      transition:'all 0.15s', fontFamily:'inherit',
                      lineHeight:1.4,
                    }}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef}/>
          </div>

          {/* Input */}
          <div style={{ padding:'12px', borderTop:`1px solid ${C.border}`, background:C.surface }}>
            <div style={{
              display:'flex', gap:8, alignItems:'flex-end',
              background:C.bg, borderRadius:14,
              border:`1.5px solid ${C.border}`,
              padding:'8px 8px 8px 14px',
            }}
              onFocusCapture={e => e.currentTarget.style.borderColor=C.accent}
              onBlurCapture={e => e.currentTarget.style.borderColor=C.border}
            >
              <textarea ref={inputRef} className="chat-input"
                value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Posez votre question…"
                rows={1} style={{
                  flex:1, border:'none', background:'transparent',
                  fontSize:12.5, color:C.txt, resize:'none',
                  fontFamily:'inherit', lineHeight:1.5, maxHeight:80, overflowY:'auto',
                }}
                onInput={e => {
                  e.target.style.height='auto';
                  e.target.style.height=Math.min(e.target.scrollHeight,80)+'px';
                }}
              />
              <button className="send-btn" onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                style={{
                  width:32, height:32, borderRadius:10, border:'none',
                  background:`linear-gradient(135deg, ${C.accent}, #8b5cf6)`,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  cursor:'pointer', flexShrink:0, transition:'all 0.15s',
                  boxShadow:'0 2px 8px rgba(99,102,241,0.4)',
                }}
              >
                <Send size={14} color="#fff"/>
              </button>
            </div>
            <div style={{ fontSize:9.5, color:C.txtMute, textAlign:'center', marginTop:6 }}>
              Entrée pour envoyer · Shift+Entrée pour nouvelle ligne
            </div>
          </div>
        </div>
      )}
    </>
  );
}