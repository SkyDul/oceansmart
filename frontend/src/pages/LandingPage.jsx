import { Link } from 'react-router-dom';
import '@google/model-viewer';
import botModel from '../assets/models/bot fish.glb';
import { ArrowRight, Shield, ShieldAlert, Activity, Globe, Camera, Cpu, Fish, Bot, Users, Home } from 'lucide-react';
import logoOceanSmart from '../assets/logo-oceansmart.png';
import { useEffect, useState } from 'react';
import api from '../api';

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [workflowHovered, setWorkflowHovered] = useState(false);
  const [stats, setStats] = useState({
    totalZones: 4,
    totalReadings: 87360,
    totalBiota: 12,
    uptime: 99.9
  });

  useEffect(() => {
    if (!workflowHovered) return;
    const stepTimer = setInterval(() => {
      setActiveStep(prev => (prev + 1) % 3);
    }, 2800);
    return () => clearInterval(stepTimer);
  }, [workflowHovered]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get('/dashboard/summary');
        const data = response.data;

        const sensorUptime = data.total_sensors > 0
          ? ((data.online_sensors / data.total_sensors) * 100).toFixed(1)
          : '99.9';

        setStats({
          totalZones: data.total_zones || 4,
          totalReadings: data.total_readings || 87360,
          totalBiota: data.total_biota || 12,
          uptime: parseFloat(sensorUptime)
        });
      } catch (error) {
        console.error('Gagal memuat statistik landing page:', error);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num, isPercentage = false) => {
    if (isPercentage) {
      return `${num}%`;
    }
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M+`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K+`;
    }
    return `${num}+`;
  };

  return (
    <div style={{ minHeight: '100vh', color: '#1d1d1f', overflowX: 'hidden', backgroundColor: '#fcfcfd', position: 'relative', fontFamily: '"Plus Jakarta Sans", "Poppins", -apple-system, sans-serif' }}>

      {/* 1. Navigation */}
      <nav style={{
        position: 'fixed',
        top: 0, left: 0, right: 0,
        zIndex: 50,
        background: scrolled ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: 'none',
        boxShadow: scrolled ? '0 4px 20px rgba(0,0,0,0.04)' : 'none',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <div className="nav-container" style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: scrolled ? '0.75rem 2rem' : '1.25rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <div style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: scrolled ? '#0f172a' : '#ffffff',
            transition: 'color 0.3s'
          }}>
            <img src={logoOceanSmart} alt="OceanSmart" style={{ width: 40, height: 40, objectFit: 'contain' }} />
            <span>OceanSmart</span>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <Link
              to="/login"
              style={{
                background: scrolled ? '#023e8a' : '#ffffff',
                color: scrolled ? '#ffffff' : '#023e8a',
                border: 'none',
                padding: '0.5rem 1.25rem',
                borderRadius: '7px',
                fontSize: '0.875rem',
                fontWeight: 600,
                textDecoration: 'none',
                transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: scrolled ? 'none' : '0 4px 12px rgba(0,0,0,0.1)'
              }}
              onMouseEnter={e => {
                if (scrolled) {
                  e.target.style.background = '#0077b6';
                } else {
                  e.target.style.background = '#f5f5f7';
                  e.target.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={e => {
                if (scrolled) {
                  e.target.style.background = '#023e8a';
                } else {
                  e.target.style.background = '#ffffff';
                  e.target.style.transform = 'translateY(0)';
                }
              }}
            >
              Masuk
            </Link>

          </div>
        </div>
      </nav>

      {/* 2. Immersive Hero Banner (Apple TV+ Inspired) */}
      <section style={{
        position: 'relative',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        background: '#090a0f'
      }}>
        {/* Background Looping Video */}
        <video
          autoPlay
          loop
          muted
          playsInline
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: '100%', height: '100%',
            objectFit: 'cover',
            zIndex: 0,
            opacity: 0.8
          }}
        >
          <source src="/bg-ocean.mp4" type="video/mp4" />
        </video>

        {/* Ambient Dark Overlay */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(180deg, rgba(15,23,42,0.4) 0%, rgba(15,23,42,0.7) 100%)',
          zIndex: 1
        }} />

        {/* Hero Content Block */}
        <div style={{
          position: 'relative',
          zIndex: 2,
          textAlign: 'center',
          maxWidth: '800px',
          padding: '0 1.5rem',
          color: '#ffffff',
          animation: 'fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          <h1 className="hero-title" style={{
            fontSize: '4.5rem',
            fontWeight: 800,
            lineHeight: 1.1,
            marginBottom: '1.25rem',
            letterSpacing: '-0.04em',
            color: '#ffffff',
            fontFamily: '"Plus Jakarta Sans", "Poppins", sans-serif',
            textShadow: '0 2px 10px rgba(0,0,0,0.15)'
          }}>
            Intelligent Ocean <br />
            Monitoring Platform.
          </h1>
          <p className="hero-subtitle" style={{
            fontSize: '1.25rem',
            color: 'rgba(255, 255, 255, 0.88)',
            marginBottom: '2.5rem',
            lineHeight: 1.6,
            fontWeight: 400,
            maxWidth: '640px',
            margin: '0 auto 2.5rem',
            textShadow: '0 1px 4px rgba(0,0,0,0.2)'
          }}>
            Memadukan kekuatan <b>Digital Twin 3D</b>, <b>WebGIS</b>, dan <b>AI OceanBot</b> untuk pemantauan kawasan konservasi laut secara real-time.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
            <a
              href="#showcase"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('showcase')?.scrollIntoView({ behavior: 'smooth' });
              }}
              style={{
                background: '#ffffff',
                color: '#023e8a',
                border: 'none',
                padding: '0.85rem 2.25rem',
                borderRadius: '8px',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.9375rem',
                transition: 'all 0.2s',
                boxShadow: '0 8px 24px rgba(2, 6, 23, 0.22)'
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.background = '#f8fafc'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.background = '#ffffff'; }}
            >
              Jelajahi Fitur
            </a>
          </div>

        </div>
      </section>

      {/* 3. Product Showcase - OceanBot (Apple Style) */}
      <section id="showcase" style={{
        padding: '6rem 2rem',
        background: '#fbfbfd',
        backgroundImage: 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)',
        backgroundSize: '28px 28px',
        borderBottom: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <div style={{ maxWidth: '1200px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem', maxWidth: '600px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, display: 'block', marginBottom: '0.5rem' }}>
              INTERACTIVE MASCOT
            </span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: '#1d1d1f', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
              Kenalkan CeanBot.
            </h2>
            <p style={{ color: '#515154', fontSize: '1rem', lineHeight: 1.6, margin: 0 }}>
              Asisten robotik virtual 3D Anda. Membantu memvisualisasikan kualitas perairan langsung dari platform web.
            </p>
          </div>

          {/* 3D Mascot Floating */}
          <div style={{
            width: '100%',
            maxWidth: '540px',
            height: 380,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
          }}>
            <model-viewer
              src={botModel}
              autoplay
              animation-name="CharacterArmature|Wave"
              camera-controls
              touch-action="pan-y"
              interaction-prompt="none"
              ar={false}
              shadow-intensity="1.5"
              shadow-softness="0.8"
              exposure="1.2"
              style={{ width: '100%', height: '100%', background: 'transparent', '--progress-bar-height': '0px' }}
            />
          </div>
        </div>
      </section>

      {/* 4. Statistic Section */}
      <section style={{
        padding: '5rem 2rem',
        position: 'relative',
        overflow: 'hidden',
        background: '#090a0f',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}>
        {/* Background Looping Video */}
        <video
          autoPlay
          loop
          muted
          playsInline
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: '100%', height: '100%',
            objectFit: 'cover',
            zIndex: 0,
            opacity: 0.75
          }}
        >
          <source src="/bg-ocean.mp4" type="video/mp4" />
        </video>

        {/* Dark overlay for contrast */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(180deg, rgba(9,10,15,0.3) 0%, rgba(9,10,15,0.5) 100%)',
          zIndex: 1
        }} />

        <div className="stats-grid-container" style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          textAlign: 'center',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          {[
            { value: formatNumber(stats.totalZones), label: "Wilayah Konservasi" },
            { value: formatNumber(stats.totalReadings), label: "Data Sensor Terkumpul" },
            { value: formatNumber(stats.totalBiota), label: "Spesies Dilindungi" },
            { value: formatNumber(stats.uptime, true), label: "Uptime Sistem" }
          ].map((stat, idx) => (
            <div key={idx} className="stats-item" style={{
              padding: '1rem',
              borderLeft: idx > 0 ? '1px solid rgba(255, 255, 255, 0.15)' : 'none'
            }}>
              <div style={{
                fontSize: '2.5rem',
                fontWeight: 800,
                color: '#ffffff',
                letterSpacing: '-0.02em',
                marginBottom: '0.25rem',
                fontFamily: '"Plus Jakarta Sans", "Poppins", sans-serif',
                textShadow: '0 2px 8px rgba(0,0,0,0.3)'
              }}>{stat.value}</div>
              <div style={{
                fontSize: '0.75rem',
                color: 'rgba(255, 255, 255, 0.7)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 1,
                fontFamily: '"Poppins", sans-serif'
              }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Features Section */}
      <section style={{ padding: '6rem 2rem', background: '#ffffff', position: 'relative' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem', maxWidth: 640, margin: '0 auto 4rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#023e8a', textTransform: 'uppercase', letterSpacing: 1.5, display: 'block', marginBottom: '0.5rem' }}>
              KAPABILITAS SISTEM
            </span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: '#1d1d1f', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
              Teknologi Pemantauan Terpadu
            </h2>
            <p style={{ color: '#515154', fontSize: '1rem', lineHeight: 1.6 }}>
              Inovasi terpadu untuk memantau kondisi perairan, mendeteksi anomali ekosistem, dan menjaga kesehatan terumbu karang secara interaktif.
            </p>
          </div>

          <div className="features-grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.75rem', width: '100%', boxSizing: 'border-box' }}>
            {[
              { icon: <Globe size={28} color="#023e8a" strokeWidth={1.75} />, title: "Digital Twin 3D", desc: "Representasi virtual laut secara real-time. Memvisualisasikan kondisi ekosistem dari permukaan hingga dasar laut secara interaktif." },
              { icon: <Activity size={28} color="#023e8a" strokeWidth={1.75} />, title: "IoT Sensor Network", desc: "Ribuan titik sensor mendeteksi parameter krusial seperti suhu, pH, salinitas, dan oksigen terlarut secara nonstop." },
              { icon: <Cpu size={28} color="#023e8a" strokeWidth={1.75} />, title: "AI Chatbot Gemini", desc: "Asisten cerdas yang menganalisis pola data lingkungan dan menjawab pertanyaan terkait mitigasi dengan cepat." },
              { icon: <Shield size={28} color="#023e8a" strokeWidth={1.75} />, title: "Peringatan Dini", desc: "Sistem cerdas mendeteksi dini risiko coral bleaching dan anomali, lalu mengirimkan notifikasi instan ke petugas." },
              { icon: <Camera size={28} color="#023e8a" strokeWidth={1.75} />, title: "Katalog Biota Laut", desc: "Ensiklopedia digital interaktif tentang biota dan spesies yang dilindungi dalam area konservasi laut." },
              { icon: <Users size={28} color="#023e8a" strokeWidth={1.75} />, title: "Pelaporan Publik", desc: "Masyarakat dapat berpartisipasi melaporkan temuan ikan mati, pencemaran, atau biota terdampar secara langsung." }
            ].map((feature, i) => (
              <div key={i} style={{
                background: '#ffffff',
                border: 'none',
                borderRadius: '1.25rem',
                padding: '2.25rem 2rem',
                transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                cursor: 'pointer',
                boxShadow: '0 10px 30px -10px rgba(2, 62, 138, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.9rem'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 22px 44px -12px rgba(2, 62, 138, 0.16), 0 6px 16px -4px rgba(15, 23, 42, 0.06)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 10px 30px -10px rgba(2, 62, 138, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)';
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    {feature.icon}
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#cbd5e1', letterSpacing: '0.06em' }}>
                    0{i + 1}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a', margin: 0, letterSpacing: '-0.01em' }}>{feature.title}</h3>
                <p style={{ color: '#475569', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Workflow Section */}
      <section style={{ padding: '6rem 2rem', background: '#ffffff', backgroundImage: 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)', backgroundSize: '28px 28px', position: 'relative' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#023e8a', textTransform: 'uppercase', letterSpacing: 1.5, display: 'block', marginBottom: '0.5rem' }}>
              ALUR KERJA SISTEM
            </span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: '#1d1d1f', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
              Bagaimana OceanSmart Bekerja?
            </h2>
            <p style={{ color: '#515154', fontSize: '1rem', maxWidth: 540, margin: '0 auto' }}>
              Alur terintegrasi secara seamless dari pendeteksian sensor di dasar laut hingga layar dashboard Anda.
            </p>
          </div>

          <style>{`
            @keyframes workflowGlow {
              0%, 100% { box-shadow: 0 8px 22px rgba(2, 62, 138, 0.28), 0 0 0 0 rgba(0, 119, 182, 0.35); }
              50% { box-shadow: 0 10px 26px rgba(2, 62, 138, 0.35), 0 0 0 10px rgba(0, 119, 182, 0); }
            }
            @keyframes fishSwimBob {
              0%, 100% { transform: translate(-50%, -50%) translateY(0px) rotate(-2deg); }
              50% { transform: translate(-50%, -50%) translateY(-5px) rotate(3deg); }
            }
            @keyframes tailWag {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(14deg); }
            }
            @keyframes cuteBubble {
              0% { transform: translate(0, 0) scale(0.7); opacity: 0.9; }
              100% { transform: translate(-14px, -14px) scale(1.2); opacity: 0; }
            }
          `}</style>
          <div
            className="workflow-container"
            onMouseEnter={() => setWorkflowHovered(true)}
            onMouseLeave={() => setWorkflowHovered(false)}
            style={{ maxWidth: 960, margin: '0 auto', display: 'flex', gap: '1.5rem', position: 'relative', width: '100%', boxSizing: 'border-box', paddingTop: '0.5rem' }}
          >
            {/* Animated Ocean Current Track + Cute Swimming Fish */}
            <div className="workflow-line" style={{ position: 'absolute', top: 34, left: '16.6%', right: '16.6%', height: 4, background: '#e2e8f0', borderRadius: 4, zIndex: 0 }}>
              <div style={{
                height: '100%',
                width: activeStep === 0 ? '0%' : activeStep === 1 ? '50%' : '100%',
                background: 'linear-gradient(90deg, #023e8a, #00b4d8)',
                borderRadius: 4,
                transition: 'width 0.75s cubic-bezier(0.16, 1, 0.3, 1)',
              }} />
              {/* Cute SVG Fish with wagging tail & bubbles (active on hover) */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: activeStep === 0 ? '0%' : activeStep === 1 ? '50%' : '100%',
                transition: 'left 0.75s cubic-bezier(0.16, 1, 0.3, 1)',
                animation: workflowHovered ? 'fishSwimBob 1.3s ease-in-out infinite' : 'none',
                transform: workflowHovered ? undefined : 'translate(-50%, -50%)',
                zIndex: 2,
                pointerEvents: 'none',
                filter: 'drop-shadow(0 4px 10px rgba(2, 132, 199, 0.35))',
              }}>
                {/* Tiny trailing bubbles */}
                {workflowHovered && (
                  <>
                    <span style={{ position: 'absolute', left: -8, top: 8, width: 6, height: 6, borderRadius: '50%', background: '#7dd3fc', animation: 'cuteBubble 1.1s ease-out infinite' }} />
                    <span style={{ position: 'absolute', left: -4, top: 15, width: 4, height: 4, borderRadius: '50%', background: '#bae6fd', animation: 'cuteBubble 1.1s ease-out 0.45s infinite' }} />
                  </>
                )}
                <svg width="46" height="32" viewBox="0 0 46 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Wagging Tail */}
                  <g style={{ transformOrigin: '14px 16px', animation: workflowHovered ? 'tailWag 0.55s ease-in-out infinite' : 'none' }}>
                    <path d="M14 16L3 7C2 12 2 20 3 25L14 16Z" fill="#00b4d8" />
                  </g>
                  {/* Top Fin */}
                  <path d="M21 6C24 2 29 3 30 7" fill="#0077b6" />
                  {/* Chubby Fish Body */}
                  <ellipse cx="27" cy="16" rx="14" ry="10.5" fill="url(#cuteFishGrad)" />
                  {/* Cheek Blush */}
                  <ellipse cx="32.5" cy="18.5" rx="2.4" ry="1.4" fill="#fda4af" opacity="0.75" />
                  {/* Big Cute Eye */}
                  <circle cx="34.5" cy="13.5" r="3" fill="#ffffff" />
                  <circle cx="35.2" cy="13.5" r="1.7" fill="#0f172a" />
                  <circle cx="35.8" cy="12.7" r="0.6" fill="#ffffff" />
                  {/* Little Smile */}
                  <path d="M37 18.2C38.2 18.8 39.2 18.3 39.8 17.5" stroke="#023e8a" strokeWidth="1.3" strokeLinecap="round" />
                  {/* Side Fin */}
                  <path d="M24 17.5C21 18.5 20.5 21 23 22C25 22.5 26 20 24 17.5Z" fill="#7dd3fc" opacity="0.85" />
                  <defs>
                    <linearGradient id="cuteFishGrad" x1="13" y1="6" x2="41" y2="26" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#0284c7" />
                      <stop offset="1" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
            {[
              { step: "01", icon: <Fish size={22} strokeWidth={2} />, title: "Koleksi Data Telemetri", desc: "Node sensor memantau suhu, pH, salinitas, DO, dan kekeruhan habitat ikan secara berkelanjutan." },
              { step: "02", icon: <Bot size={22} strokeWidth={2} />, title: "Analisis AI & Digital Twin", desc: "Data diolah menjadi visualisasi Digital Twin 3D biota laut, Health Index, dan analisis OceanBot." },
              { step: "03", icon: <ShieldAlert size={22} strokeWidth={2} />, title: "Peringatan Dini & Mitigasi", desc: "Sistem mengirim notifikasi anomali secara instan dan mendukung tindak lanjut laporan warga." }
            ].map((item, idx) => {
              const isActive = activeStep === idx;
              const isPassed = idx < activeStep;
              return (
                <div
                  key={idx}
                  onMouseEnter={() => setActiveStep(idx)}
                  onClick={() => setActiveStep(idx)}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    position: 'relative',
                    zIndex: 1,
                    cursor: 'pointer',
                    transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
                    transform: isActive ? 'translateY(-6px)' : 'translateY(0)',
                  }}
                >
                  <div style={{
                    width: 56,
                    height: 56,
                    background: isActive || isPassed ? 'linear-gradient(135deg, #023e8a, #0077b6)' : '#ffffff',
                    border: 'none',
                    borderRadius: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isActive || isPassed ? '#ffffff' : '#023e8a',
                    margin: '0 auto 1.25rem',
                    boxShadow: isActive ? '0 8px 22px rgba(2, 62, 138, 0.28)' : '0 4px 14px rgba(15, 23, 42, 0.08)',
                    transform: isActive ? 'scale(1.08)' : 'scale(1)',
                    transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                    animation: isActive ? 'workflowGlow 2s ease-in-out infinite' : 'none',
                  }}>
                    {item.icon}
                  </div>
                  <div style={{
                    background: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.78)',
                    borderRadius: '1rem',
                    padding: '1.35rem 1.25rem',
                    boxShadow: isActive
                      ? '0 14px 30px -8px rgba(2, 62, 138, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.04)'
                      : '0 4px 14px rgba(15, 23, 42, 0.04)',
                    transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}>
                    <div style={{ fontSize: '0.6875rem', fontWeight: 800, color: '#0077b6', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                      Tahap {item.step}
                    </div>
                    <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: isActive ? '#023e8a' : '#1d1d1f', margin: '0 0 0.5rem', transition: 'color 0.3s' }}>{item.title}</h3>
                    <p style={{ color: '#64748b', fontSize: '0.85rem', lineHeight: 1.55, margin: 0 }}>{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Footer */}
      <footer style={{ background: '#161617', color: '#86868b', padding: '5rem 2rem 3rem', fontSize: '0.75rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
          <div className="footer-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '3rem', marginBottom: '4rem', width: '100%', boxSizing: 'border-box' }}>
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 8, color: '#f5f5f7', marginBottom: '1.25rem' }}>
                <img src={logoOceanSmart} alt="OceanSmart" style={{ width: 36, height: 36, objectFit: 'contain' }} />
                <span>OceanSmart</span>
              </div>
              <p style={{ lineHeight: 1.6, margin: 0, maxWidth: 260 }}>
                Sistem Informasi Data Konservasi Laut Pintar. Menjaga kelestarian perairan nusantara dengan teknologi termutakhir.
              </p>
            </div>
            <div>
              <h4 style={{ color: '#f5f5f7', fontWeight: 600, marginBottom: '1rem', fontSize: '0.8125rem' }}>Layanan Utama</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Digital Twin</Link></li>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Pemantauan Sensor</Link></li>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Peringatan Dini</Link></li>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Laporan Publik</Link></li>
              </ul>
            </div>
            <div>
              <h4 style={{ color: '#f5f5f7', fontWeight: 600, marginBottom: '1rem', fontSize: '0.8125rem' }}>Informasi</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Tentang Kami</Link></li>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Berita KKP</Link></li>
                <li><Link to="#" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Kebijakan Privasi</Link></li>
                <li><Link to="/terms" style={{ color: '#86868b', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#f5f5f7'} onMouseLeave={e => e.target.style.color = '#86868b'}>Syarat & Ketentuan</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom" style={{ borderTop: '1px solid #334155', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', color: '#515154' }}>
            <span>Copyright © 2026 OceanSmart Inc. All rights reserved.</span>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <Link to="#" style={{ color: '#515154', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#86868b'} onMouseLeave={e => e.target.style.color = '#515154'}>Privacy Policy</Link>
              <span>|</span>
              <Link to="/terms" style={{ color: '#515154', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#86868b'} onMouseLeave={e => e.target.style.color = '#515154'}>Terms of Use</Link>
            </div>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 768px) {
          .nav-container {
            padding: 0.75rem 1.25rem !important;
          }
          .hero-title {
            font-size: 2.75rem !important;
          }
          .hero-subtitle {
            font-size: 1rem !important;
            margin-bottom: 2rem !important;
          }
          .stats-grid-container {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 1.5rem !important;
          }
          .stats-item {
            border-left: none !important;
            border-bottom: 1px solid #e2e8f0;
            padding: 1rem 0 !important;
          }
          .stats-item:nth-last-child(-n+2) {
            border-bottom: none !important;
          }
          .features-grid-container {
            grid-template-columns: 1fr !important;
            gap: 1.25rem !important;
          }
          .workflow-container {
            flex-direction: column !important;
            gap: 2.5rem !important;
          }
          .workflow-line {
            display: none !important;
          }
          .footer-grid {
            grid-template-columns: 1fr !important;
            gap: 2.25rem !important;
          }
          .footer-bottom {
            flex-direction: column !important;
            align-items: center !important;
            gap: 1rem !important;
            text-align: center !important;
          }
        }
      `}</style>
    </div>
  );
}
