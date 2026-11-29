import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Map, Activity, Fish,
  AlertTriangle, Globe, Settings, LogOut, Volume2, VolumeX, FileWarning
} from 'lucide-react';
import logoOceanSmart from '../assets/logo-oceansmart.png';
import { useState } from 'react';
import { useAlert } from './AlertNotifier';

const navItemsAll = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/map', label: 'Peta SIG', icon: Map },
  { path: '/digital-twin', label: 'Digital Twin', icon: Globe },
  { path: '/monitoring', label: 'Monitoring', icon: Activity },
  { path: '/biota', label: 'Biota Laut', icon: Fish },
  { path: '/alerts', label: 'Peringatan', icon: AlertTriangle, hasBadge: true },
  { path: '/reports', label: 'Laporan Warga', icon: FileWarning },
];

const operatorItems = [
  { path: '/operator', label: 'Panel Manajemen', icon: Settings },
];

export default function Sidebar() {
  const location = useLocation();
  const { alerts, isMuted, toggleMute } = useAlert();

  const savedUser = JSON.parse(localStorage.getItem('ocean_user') || '{}');
  const userRole = localStorage.getItem('ocean_role') || 'pengguna';
  const userName = savedUser?.name || savedUser?.given_name || 'Pengguna';
  const userPhoto = savedUser?.picture || null;
  const [imgError, setImgError] = useState(false);

  // Badge: only bahaya/waspada, not normal — backend already filters by wilayah for operator
  const alertCount = (alerts || []).filter(a => !a.is_resolved && a.level !== 'normal').length;

  const handleLogout = () => {
    localStorage.removeItem('ocean_user');
    localStorage.removeItem('ocean_role');
    localStorage.removeItem('ocean_wilayah');
    localStorage.removeItem('ocean_provinsi');
    window.location.href = '/';
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon" style={{ background: 'transparent', padding: 0, width: 44, height: 44, flexShrink: 0 }}>
          <img src={logoOceanSmart} alt="OceanSmart Logo" style={{ width: 44, height: 44, objectFit: 'contain' }} />
        </div>
        <div className="sidebar-text-group">
          <h1>OceanSmart</h1>
          <span>Marine Intelligence</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Menu Utama</div>
        {navItemsAll
          .filter(item => !item.penggunaOnly || userRole === 'pengguna')
          .map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-link ${isActive || location.pathname.startsWith(item.path) ? 'active' : ''}`
              }
            >
              <item.icon size={20} />
              <span className="sidebar-text">{item.label}</span>
              {item.hasBadge && alertCount > 0 && (
                <span className="sidebar-badge">{alertCount}</span>
              )}
            </NavLink>
          ))}

        {(userRole === 'operator' || userRole === 'admin') && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: '1rem' }}>Manajemen</div>
            {operatorItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive || location.pathname.startsWith(item.path + '/') ? 'active' : ''}`
                }
              >
                <item.icon size={20} />
                <span className="sidebar-text">{item.label}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User info + Logout */}
      <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 'auto', overflow: 'hidden' }}>
        {userRole === 'admin' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', padding: '0.5rem', borderRadius: '0.5rem' }}>
            {userPhoto && !imgError
              ? <img src={userPhoto} alt="avatar" onError={() => setImgError(true)} style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.2)', flexShrink: 0, objectFit: 'cover' }} />
              : <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 800 }}>{userName.charAt(0).toUpperCase()}</span>
                </div>}
            <div className="sidebar-text" style={{ flex: 1 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{userName}</div>
              <div style={{ fontSize: '0.6875rem', color: '#48cae4', textTransform: 'capitalize', fontWeight: 600 }}>Role: {userRole}</div>
            </div>
          </div>
        ) : (
          <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', textDecoration: 'none', cursor: 'pointer', padding: '0.5rem', borderRadius: '0.5rem', transition: 'background 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            {userPhoto && !imgError
              ? <img src={userPhoto} alt="avatar" onError={() => setImgError(true)} style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.2)', flexShrink: 0, objectFit: 'cover' }} />
              : <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 800 }}>{userName.charAt(0).toUpperCase()}</span>
                </div>}
            <div className="sidebar-text" style={{ flex: 1 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{userName}</div>
              <div style={{ fontSize: '0.6875rem', color: userRole === 'operator' ? '#48cae4' : 'rgba(255,255,255,0.5)', textTransform: 'capitalize', fontWeight: 600 }}>Role: {userRole}</div>
            </div>
          </Link>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button onClick={handleLogout}
            className="sidebar-logout-btn"
            style={{ flex: '1 1 110px', height: 38, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 12, padding: '0 0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.5rem', color: 'rgba(255,255,255,0.7)', fontSize: '0.8125rem', cursor: 'pointer', transition: 'all 0.25s' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(220,38,38,0.2)'; e.currentTarget.style.color = '#fca5a5'; e.currentTarget.style.borderColor = 'rgba(220,38,38,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            <span className="sidebar-text">Keluar</span>
          </button>
          <button
            onClick={toggleMute}
            className="sidebar-mute-btn"
            title={isMuted ? 'Alarm Dibisukan — Klik untuk nyalakan' : 'Suara Alarm Aktif — Klik untuk bisukan'}
            style={{
              width: 38, height: 38, flex: '0 0 38px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: isMuted ? 'rgba(255,255,255,0.04)' : 'rgba(14, 165, 233, 0.18)',
              border: isMuted ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '0.5rem',
              color: isMuted ? 'rgba(255,255,255,0.55)' : '#7dd3fc',
              cursor: 'pointer', transition: 'all 0.2s'
            }}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </div>
    </aside>
  );
}
