import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Landing.css';

/* ════════════════════════════════
   TRANSLATIONS
════════════════════════════════ */
const TRANSLATIONS = {
  fr: {
    nav_home:'Accueil', nav_company:'Entreprise ▾', nav_about:'À propos',
    nav_history:'Histoire', nav_group:'Le Groupe', nav_products:'Produits',
    nav_process:'Processus', nav_certs:'Certifications', nav_customers:'Clients',
    nav_contact:'Contact', nav_signin:'Connexion',
    hero_eyebrow:'Mitech Tunisie — Fondée en 2003',
    hero_title:'Innovation &\nExcellence en Cuir',
    hero_sub:"Composants automobiles en cuir de précision, ancrés dans l'excellence italienne",
    hero_cta:'Découvrir notre histoire',
    stat1:"Années d'excellence", stat2:'Employés qualifiés', stat3:'Savoir-faire italien',
    about_banner:'À Propos', about_label:'Qui Sommes-Nous',
    about_title:'Un Héritage de Qualité en Tunisie',
    about_text:"Mitech Tunisie est un fabricant de premier plan de composants automobiles en cuir, alliant le savoir-faire italien à l'artisanat tunisien pour servir les constructeurs automobiles les plus exigeants au monde.",
    about_p1:"Fondée en 2003 à Sousse, Tunisie, Mitech Tunisie est devenue un acteur clé de l'industrie du cuir automobile. Notre usine couvre plus de 15 000 m² et fonctionne avec des machines de pointe importées d'Italie et d'Allemagne.",
    about_p2:"En tant que filiale du Gruppo Mastrotto, l'un des leaders mondiaux du cuir, nous bénéficions de décennies d'expertise italienne et d'un réseau mondial de fournisseurs et de clients.",
    about_p3:"Notre engagement envers la précision, la durabilité et l'innovation guide chaque projet — de la réception des peaux brutes à la livraison des housses de siège automobiles finies.",
    history_banner:'Histoire', history_label:'Notre Parcours', history_title:'Comment Nous Avons Grandi',
    timeline:[
      { year:'2003', title:'Fondation', text:'Mitech Tunisie est créée à Soliman en coentreprise avec le Gruppo Mastrotto. Les premières lignes de production de cuir automobile sont installées.' },
      { year:'2008', title:'Expansion à Sousse', text:"L'entreprise déménage dans un nouveau site de 15 000 m² dans la ZI Sidi Abdelhamid à Sousse, doublant ainsi sa capacité de production." },
      { year:'2012', title:'Certifications ISO', text:'Mitech Tunisie obtient les certifications ISO 9001 & 14001, consolidant sa réputation de fournisseur de classe mondiale.' },
      { year:'2018', title:'Nouveaux Clients', text:'Des partenariats avec Audi, Volkswagen et Toyota élargissent notre portefeuille clients.' },
      { year:'2024', title:'Feuille de Route Verte', text:"Lancement de l'Initiative Cuir Vert — engagement à réduire notre empreinte carbone de 40% d'ici 2030." },
    ],
    group_banner:'Le Groupe', group_label:'Notre Maison Mère', group_title:'Gruppo Mastrotto',
    group_text:"Mitech Tunisie est fière de faire partie du Gruppo Mastrotto, l'un des principaux fabricants mondiaux de cuir avec une histoire de plus de six décennies.",
    group_stats:[{ num:'1958', label:'Fondé' },{ num:'2 200+', label:'Employés dans le monde' },{ num:'400M€+', label:"Chiffre d'affaires annuel" }],
    group_desc:"Présent sur 4 continents, le Gruppo Mastrotto offre l'excellence en fabrication de cuir pour les industries automobile, ameublement et mode à travers le monde.",
    products_banner:'Produits', products_label:'Notre Travail', products_title:'Nos Produits',
    products_text:'Reconnus par les grandes marques automobiles premium pour la qualité de nos composants en cuir et la flexibilité de nos processus de fabrication.',
    process_banner:'Notre Processus', process_label:'Notre Méthode', process_title:"De la Peau à l'Intérieur",
    process_text:'De la matière première au composant automobile fini — chaque étape est contrôlée avec précision et soin.',
    process_steps:[
      { num:'01', name:'Réception', desc:"Peaux bovines brutes reçues et contrôlées à l'arrivée en provenance de fournisseurs certifiés." },
      { num:'02', name:'Découpe', desc:'Découpe de précision des pièces en cuir aux spécifications automobiles exactes grâce à des machines CNC.' },
      { num:'03', name:'Couture', desc:'Des artisans experts assemblent chaque composant avec des points de couture artisanaux et soignés.' },
      { num:'04', name:'Contrôle Qualité', desc:'Inspection rigoureuse en plusieurs étapes pour répondre aux normes ISO et OEM.' },
      { num:'05', name:'Emballage', desc:"Les composants finis sont soigneusement emballés et étiquetés selon les exigences de chaque client.", wide:true },
      { num:'06', name:'Livraison', desc:'Livraison en juste-à-temps aux chaînes de montage en Europe, garantissant zéro arrêt de production.', wide:true },
    ],
    certs_banner:'Certifications', certs_label:'Nos Standards', certs_title:'Une Qualité Reconnue',
    certs_text:"Notre engagement envers la qualité, l'environnement et la sécurité au travail est reconnu par les normes internationales les plus exigeantes.",
    certs:[{ code:'ISO 9001', desc:'Management de la Qualité' },{ code:'ISO 14001', desc:'Management Environnemental' },{ code:'ISO 45001', desc:'Santé & Sécurité au Travail' },{ code:'IATF 16949', desc:'Qualité Automobile' }],
    customers_banner:'Clients', customers_label:'Nos Partenaires', customers_title:'Des Clients de Renommée Mondiale',
    customers_text:'Les plus grands constructeurs automobiles mondiaux nous font confiance pour la précision et la qualité de nos composants intérieurs en cuir.',
    contact_label:'Nous Contacter', contact_title:'Contactez-Nous',
    contact_text:"Nous sommes disponibles pour toute demande d'information. Notre équipe vous répondra dans les 24 heures.",
    contact_address:'Adresse', contact_phone:'Téléphone', contact_fax:'Fax',
    form_name:'Votre Nom', form_email:'Votre Email', form_subject:'Sujet',
    form_message:'Votre Message', form_send:'Envoyer le Message', form_sent:'Message Envoyé ✓',
    footer_dev:'Développé par',
  },
  en: {
    nav_home:'Home', nav_company:'Company ▾', nav_about:'About Us',
    nav_history:'History', nav_group:'The Group', nav_products:'Products',
    nav_process:'Process', nav_certs:'Certifications', nav_customers:'Customers',
    nav_contact:'Contact', nav_signin:'Sign In',
    hero_eyebrow:'Mitech Tunisie — Est. 2003',
    hero_title:'Innovation &\nExcellence in Leather',
    hero_sub:'Precision-crafted automotive leather, rooted in Italian excellence',
    hero_cta:'Discover our story',
    stat1:'Years of Excellence', stat2:'Skilled Employees', stat3:'100% Italian DNA',
    about_banner:'About Us', about_label:'Who We Are',
    about_title:'A Legacy of Quality in Tunisia',
    about_text:"Mitech Tunisie is a premier manufacturer of leather automotive components, combining Italian mastery with Tunisian craftsmanship to serve the world's most demanding car manufacturers.",
    about_p1:'Founded in 2003 in Sousse, Tunisia, Mitech Tunisie has grown into a key player in the automotive leather industry. Our factory covers over 15,000 m² and operates with state-of-the-art machinery imported from Italy and Germany.',
    about_p2:"As a subsidiary of the Gruppo Mastrotto, one of the world's leading leather groups, we benefit from decades of Italian expertise and a global network of suppliers and customers.",
    about_p3:'Our commitment to precision, sustainability, and innovation drives every project — from the reception of raw hides to the delivery of finished automotive seat covers.',
    history_banner:'History', history_label:'Our Journey', history_title:'How We Grew',
    timeline:[
      { year:'2003', title:'Foundation', text:'Mitech Tunisie is established in Soliman as a joint venture with the Gruppo Mastrotto. The first production lines for automotive leather are installed.' },
      { year:'2008', title:'Expansion to Sousse', text:'The company relocates to a new 15,000 m² facility in the ZI Sidi Abdelhamid industrial zone in Sousse, doubling production capacity.' },
      { year:'2012', title:'ISO Certifications', text:'Mitech Tunisie achieves international quality and environmental certifications, cementing its reputation as a world-class supplier.' },
      { year:'2018', title:'New Clients & Markets', text:'Partnerships with Audi, Volkswagen, and Toyota expand our client portfolio.' },
      { year:'2024', title:'Sustainability Roadmap', text:'Launch of the Green Leather Initiative — a commitment to reduce carbon footprint by 40% by 2030.' },
    ],
    group_banner:'The Group', group_label:'Our Parent Company', group_title:'Gruppo Mastrotto',
    group_text:"Mitech Tunisie is a proud member of the Gruppo Mastrotto, one of the world's leading leather manufacturers with a history spanning over six decades.",
    group_stats:[{ num:'1958', label:'Founded' },{ num:'2,200+', label:'Employees Worldwide' },{ num:'€400M+', label:'Annual Revenue' }],
    group_desc:'Present on 4 continents, Gruppo Mastrotto delivers excellence in leather manufacturing for the automotive, furniture and fashion industries worldwide.',
    products_banner:'Products', products_label:'Our Work', products_title:'Our Products',
    products_text:"Recognized among the major premium automotive brands for the quality of our leather components and the flexibility of our manufacturing processes.",
    process_banner:'Our Process', process_label:'How We Work', process_title:'From Hide to Interior',
    process_text:'From raw material to finished automotive component — every step is controlled with precision and care to ensure the highest possible quality.',
    process_steps:[
      { num:'01', name:'Reception', desc:'Raw bovine hides received and quality-checked upon arrival from certified suppliers.' },
      { num:'02', name:'Cutting', desc:'Precision cutting of leather parts to exact automotive specifications using CNC machines.' },
      { num:'03', name:'Sewing', desc:'Expert craftspeople assemble each component with artisanal stitching and care.' },
      { num:'04', name:'Quality Control', desc:'Rigorous multi-stage inspection at every step to meet ISO and OEM standards.' },
      { num:'05', name:'Packaging', desc:"Finished components are carefully packaged and labeled according to each client's requirements.", wide:true },
      { num:'06', name:'Delivery', desc:'Just-in-time delivery to assembly lines across Europe, ensuring zero production downtime.', wide:true },
    ],
    certs_banner:'Certifications', certs_label:'Our Standards', certs_title:'Quality Recognized',
    certs_text:'Our commitment to quality, environment and workplace safety is recognized by the most demanding international standards.',
    certs:[{ code:'ISO 9001', desc:'Quality Management' },{ code:'ISO 14001', desc:'Environmental Management' },{ code:'ISO 45001', desc:'Health & Safety' },{ code:'IATF 16949', desc:'Automotive Quality' }],
    customers_banner:'Customers', customers_label:'Our Partners', customers_title:'World-Class Clients',
    customers_text:"World-renowned automotive manufacturers trust us for the precision and quality of our leather interior components.",
    contact_label:'Get In Touch', contact_title:'Contact Us',
    contact_text:'We are available for any information request. Our team will get back to you within 24 hours.',
    contact_address:'Address', contact_phone:'Phone', contact_fax:'Fax',
    form_name:'Your Name', form_email:'Your Email', form_subject:'Subject',
    form_message:'Your Message', form_send:'Send Message', form_sent:'Message Sent ✓',
    footer_dev:'Developed by',
  },
};

/* ════════════════════════════════
   HOOK — Scroll Reveal
════════════════════════════════ */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
      { threshold: 0.12 }
    );
    els.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

function SectionBanner({ img, alt, title }) {
  return (
    <div className="section-banner">
      <img src={img} alt={alt} loading="lazy" />
      <div className="section-banner-overlay" />
      <div className="section-banner-title">{title}</div>
    </div>
  );
}

function SectionHeader({ label, title, text }) {
  return (
    <div className="reveal">
      <span className="section-label">{label}</span>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule" />
      {text && <p className="section-text">{text}</p>}
    </div>
  );
}

/* ── Navbar ── */
function Navbar({ activeSection, lang, setLang, t }) {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`nav${scrolled ? ' scrolled' : ''}`}>
      <div className="nav-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <img src="/logo_mitech.png" alt="Mitech Tunisie" className="nav-logo-img" onError={e => e.target.style.display='none'} />
      </div>
      <ul className="nav-links">
        <li><a href="#home" className={`nav-link${activeSection==='home'?' active':''}`}>{t.nav_home}</a></li>
        <li className="nav-divider" />
        <li className="nav-dropdown-wrap">
          <button className="nav-btn">{t.nav_company}</button>
          <div className="nav-dropdown">
            <a href="#about">{t.nav_about}</a>
            <a href="#history">{t.nav_history}</a>
            <a href="#group">{t.nav_group}</a>
          </div>
        </li>
        {[
          { id:'products',       key:'nav_products' },
          { id:'process',        key:'nav_process' },
          { id:'certifications', key:'nav_certs' },
          { id:'customers',      key:'nav_customers' },
          { id:'contact',        key:'nav_contact' },
        ].map(s => (
          <li key={s.id}>
            <a href={`#${s.id}`} className={`nav-link${activeSection===s.id?' active':''}`}>{t[s.key]}</a>
          </li>
        ))}
        <li className="nav-divider" />

        {/* 🌐 Bouton traduction */}
        <li>
          <button
            onClick={() => setLang(lang==='fr' ? 'en' : 'fr')}
            title={lang==='fr' ? 'Switch to English' : 'Passer en français'}
            style={{
              display:'flex', alignItems:'center', gap:5,
              padding:'5px 12px', borderRadius:20,
              border:`1.5px solid ${lang==='fr'?'#185FA5':'#16a34a'}`,
              background:'transparent',
              color: lang==='fr' ? '#185FA5' : '#16a34a',
              fontSize:12, fontWeight:700, cursor:'pointer',
              transition:'all 0.2s',
            }}
          >
            🌐 {lang==='fr' ? 'EN' : 'FR'}
          </button>
        </li>

        <li><button className="nav-signin" onClick={() => navigate('/login')}>{t.nav_signin}</button></li>
      </ul>
    </nav>
  );
}

/* ── Hero ── */
function Hero({ t }) {
  const bgRef = useRef(null);
  useEffect(() => {
    const timer = setTimeout(() => bgRef.current?.classList.add('loaded'), 100);
    return () => clearTimeout(timer);
  }, []);
  return (
    <section className="hero" id="home">
      <div className="hero-bg" ref={bgRef} style={{ backgroundImage:"url('/hero_bg.jpg')" }} />
      <div className="hero-overlay" />
      <div className="hero-content">
        <img src="/logo_mitech.png" alt="Mitech Tunisie" className="hero-logo" onError={e=>e.target.style.display='none'} />
        <div className="hero-eyebrow">{t.hero_eyebrow}</div>
        <h1 className="hero-title" dangerouslySetInnerHTML={{ __html: t.hero_title.replace('\n','<br/>') }} />
        <div className="hero-line" />
        <p className="hero-sub">{t.hero_sub}</p>
        <a href="#about" className="hero-cta">{t.hero_cta}</a>
      </div>
    </section>
  );
}

function StatsBar({ t }) {
  return (
    <div className="stats-bar">
      {[{ num:'20+', label:t.stat1 },{ num:'500+', label:t.stat2 },{ num:'100%', label:t.stat3 }].map((s,i) => (
        <div className="stat-item reveal" key={i} style={{ transitionDelay:`${i*0.15}s` }}>
          <span className="stat-num">{s.num}</span>
          <span className="stat-label">{s.label}</span>
        </div>
      ))}
    </div>
  );
}

function About({ t }) {
  return (
    <>
      <SectionBanner img="/about.jpg" alt="leather" title={t.about_banner} />
      <section className="section" id="about">
        <SectionHeader label={t.about_label} title={t.about_title} text={t.about_text} />
        <div className="about-grid">
          <div className="about-text reveal-left">
            <p>{t.about_p1}</p><p>{t.about_p2}</p><p>{t.about_p3}</p>
          </div>
          <div className="about-img-wrap reveal-right">
            <img src="https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&q=80" alt="craft" />
          </div>
        </div>
      </section>
    </>
  );
}

function History({ t }) {
  return (
    <>
      <SectionBanner img="https://images.unsplash.com/photo-1530099486328-e021101a494a?w=1400&q=80" alt="history" title={t.history_banner} />
      <section className="section bg-light" id="history">
        <SectionHeader label={t.history_label} title={t.history_title} />
        <div className="timeline">
          {t.timeline.map((item,i) => (
            <div className="timeline-item reveal" key={item.year} style={{ transitionDelay:`${i*0.1}s` }}>
              <div className="timeline-year">{item.year}</div>
              <div className="timeline-title">{item.title}</div>
              <div className="timeline-text">{item.text}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Group({ t }) {
  return (
    <>
      <SectionBanner img="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1400&q=80" alt="group" title={t.group_banner} />
      <section className="section" id="group">
        <SectionHeader label={t.group_label} title={t.group_title} text={t.group_text} />
        <div className="group-grid reveal">
          {t.group_stats.map(s => (
            <div className="group-stat" key={s.label}>
              <div className="group-stat-num">{s.num}</div>
              <div className="group-stat-label">{s.label}</div>
            </div>
          ))}
          <div className="group-desc">{t.group_desc}</div>
        </div>
      </section>
    </>
  );
}

const PRODUCTS_TOP = ['/product1.png','/product2.png','/product3.png','/product4.png','/product5.png'];
const PRODUCTS_BOT = ['/product2.png','/product4.png','/product1.png'];

function Products({ t }) {
  return (
    <>
      <SectionBanner img="https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1400&q=80" alt="car leather" title={t.products_banner} />
      <section className="section bg-light" id="products" style={{ paddingTop:60, paddingBottom:0, paddingLeft:0, paddingRight:0 }}>
        <div style={{ padding:'0 60px 40px' }}>
          <SectionHeader label={t.products_label} title={t.products_title} text={t.products_text} />
        </div>
        <div className="products-container reveal">
          <div className="products-row">
            {PRODUCTS_TOP.map((src,i) => <div className="product-img-wrap" key={i}><img src={src} alt={`product ${i+1}`} loading="lazy"/></div>)}
          </div>
          <div className="products-row bottom">
            {PRODUCTS_BOT.map((src,i) => <div className="product-img-wrap" key={i}><img src={src} alt={`product ${i+6}`} loading="lazy"/></div>)}
          </div>
        </div>
        <div style={{ height:60 }} />
      </section>
    </>
  );
}

function Process({ t }) {
  return (
    <>
      <SectionBanner img="https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=1400&q=80" alt="factory" title={t.process_banner} />
      <section className="section" id="process">
        <SectionHeader label={t.process_label} title={t.process_title} text={t.process_text} />
        <div className="process-grid reveal">
          {t.process_steps.map(step => (
            <div className={`process-step${step.wide?' wide':''}`} key={step.num}>
              <div className="process-num">{step.num}</div>
              <div className="process-name">{step.name}</div>
              <div className="process-desc">{step.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Certifications({ t }) {
  return (
    <>
      <SectionBanner img="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=80" alt="quality" title={t.certs_banner} />
      <section className="section bg-light" id="certifications">
        <SectionHeader label={t.certs_label} title={t.certs_title} text={t.certs_text} />
        <div className="certifs-row reveal">
          {t.certs.map(c => (
            <div className="certif-item" key={c.code}>
              <div className="certif-code">{c.code}</div>
              <div className="certif-desc">{c.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

const CLIENTS_SVG = [
  { name:'Audi',       svg:<svg className="client-logo-svg" viewBox="0 0 80 36">{[10,28,46,64].map(cx=><circle key={cx} cx={cx} cy="18" r="9" fill="none" stroke="#444" strokeWidth="2.5"/>)}</svg> },
  { name:'Volkswagen', svg:<svg className="client-logo-svg" viewBox="0 0 60 36"><circle cx="30" cy="18" r="15" fill="none" stroke="#444" strokeWidth="2"/><circle cx="30" cy="18" r="8" fill="none" stroke="#444" strokeWidth="1.5"/><line x1="30" y1="3" x2="30" y2="33" stroke="#444" strokeWidth="1.5"/><line x1="15" y1="18" x2="45" y2="18" stroke="#444" strokeWidth="1.5"/></svg> },
  { name:'Peugeot',    svg:<svg className="client-logo-svg" viewBox="0 0 60 36"><rect x="8" y="8" width="44" height="20" rx="10" fill="none" stroke="#444" strokeWidth="2"/><text x="30" y="22" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#444" fontFamily="Montserrat,sans-serif">PSA</text></svg> },
  { name:'Toyota',     svg:<svg className="client-logo-svg" viewBox="0 0 60 36"><ellipse cx="30" cy="18" rx="16" ry="9" fill="none" stroke="#444" strokeWidth="2"/><ellipse cx="30" cy="18" rx="9" ry="15" fill="none" stroke="#444" strokeWidth="2"/></svg> },
  { name:'Škoda',      svg:<svg className="client-logo-svg" viewBox="0 0 60 36"><polygon points="30,3 54,16 54,20 30,33 6,20 6,16" fill="none" stroke="#444" strokeWidth="2"/><text x="30" y="22" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#444" fontFamily="Montserrat,sans-serif">ŠKODA</text></svg> },
];

function Customers({ t }) {
  return (
    <>
      <SectionBanner img="https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1400&q=80" alt="cars" title={t.customers_banner} />
      <section className="section" id="customers">
        <SectionHeader label={t.customers_label} title={t.customers_title} text={t.customers_text} />
        <div className="clients-row reveal">
          {CLIENTS_SVG.map(c => (
            <div className="client-logo-box" key={c.name}>{c.svg}<div className="client-name">{c.name}</div></div>
          ))}
        </div>
      </section>
    </>
  );
}

function Contact({ t }) {
  const [form, setForm] = useState({ name:'', email:'', subject:'', message:'' });
  const [sent, setSent] = useState(false);
  const handleChange = e => setForm({...form, [e.target.name]:e.target.value});
  const handleSubmit = e => {
    e.preventDefault(); setSent(true);
    setTimeout(() => { setSent(false); setForm({ name:'', email:'', subject:'', message:'' }); }, 3000);
  };
  return (
    <div className="contact-dark" id="contact">
      <SectionHeader label={t.contact_label} title={t.contact_title} text={t.contact_text} />
      <div className="contact-grid reveal">
        {[{ label:t.contact_address, value:'ZI Sidi Abdelhamid\n4000 Sousse, Tunisia' },{ label:t.contact_phone, value:'+216 73 320 399' },{ label:t.contact_fax, value:'+216 73 320 373' }].map(item => (
          <div className="contact-item" key={item.label}>
            <strong>{item.label}</strong><span style={{ whiteSpace:'pre-line' }}>{item.value}</span>
          </div>
        ))}
      </div>
      <form className="contact-form reveal" onSubmit={handleSubmit}>
        <input name="name" placeholder={t.form_name} value={form.name} onChange={handleChange} required />
        <input name="email" type="email" placeholder={t.form_email} value={form.email} onChange={handleChange} required />
        <input name="subject" placeholder={t.form_subject} value={form.subject} onChange={handleChange} />
        <textarea name="message" placeholder={t.form_message} value={form.message} onChange={handleChange} required />
        <button type="submit" className={`contact-submit${sent?' sent':''}`}>{sent ? t.form_sent : t.form_send}</button>
      </form>
    </div>
  );
}

function Footer({ t }) {
  return (
    <footer className="footer">
      © 2026 <span>Mitech Tunisie</span> — Gruppo Mastrotto &nbsp;·&nbsp;
      ZI Sidi Abdelhamid, 4000 Sousse &nbsp;·&nbsp;
      {t.footer_dev} <a href="#">Elaa &amp; Nour</a>
    </footer>
  );
}

/* ════════════════════════════════
   MAIN
════════════════════════════════ */
export default function Landing() {
  const [activeSection, setActiveSection] = useState('home');
  const [lang, setLang] = useState('fr'); // défaut = français
  const t = TRANSLATIONS[lang];
  useReveal();

  useEffect(() => {
    const SECTIONS = ['home','about','history','group','products','process','certifications','customers','contact'];
    const onScroll = () => {
      let current = 'home';
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - 120) current = id;
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="landing-scope">
      <Navbar activeSection={activeSection} lang={lang} setLang={setLang} t={t} />
      <Hero t={t} />
      <StatsBar t={t} />
      <About t={t} />
      <History t={t} />
      <Group t={t} />
      <Products t={t} />
      <Process t={t} />
      <Certifications t={t} />
      <Customers t={t} />
      <Contact t={t} />
      <Footer t={t} />
    </div>
  );
}