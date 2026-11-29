import { useState, useEffect, Fragment } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import { MapPin, Layers, Info, Search, Shield, Activity, ArrowRight, Radio, Compass, Plus, Trash2, X } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api';

// Fix default marker icons for Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function getHealthColor(index) {
  if (index >= 85) return '#16a34a';
  if (index >= 70) return '#22c55e';
  if (index >= 50) return '#eab308';
  if (index >= 30) return '#f97316';
  return '#dc2626';
}

function getHealthStatus(index) {
  if (index >= 85) return 'Sangat Baik';
  if (index >= 70) return 'Baik';
  if (index >= 50) return 'Sedang';
  if (index >= 30) return 'Buruk';
  return 'Kritis';
}

// Controller component to handle map flyTo animations dynamically
function MapController({ activeSensor, selectedWilayah, sensors }) {
  const map = useMap();

  useEffect(() => {
    if (activeSensor && map) {
      map.flyTo([activeSensor.lat, activeSensor.lng], 14, {
        animate: true,
        duration: 1.2
      });
    }
  }, [activeSensor, map]);

  useEffect(() => {
    if (!map) return;

    if (!selectedWilayah || selectedWilayah === 'all') {
      map.flyTo([-2.5489, 118.0149], 5, { animate: true, duration: 1.5 });
      return;
    }

    const matched = (sensors || []).filter(
      s => (s.wilayah || '').toLowerCase() === selectedWilayah.toLowerCase() && s.lat && s.lng
    );

    if (matched.length === 1) {
      map.flyTo([matched[0].lat, matched[0].lng], 12, { animate: true, duration: 1.5 });
    } else if (matched.length > 1) {
      const bounds = matched.map(s => [s.lat, s.lng]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 13, animate: true, duration: 1.5 });
    }
  }, [selectedWilayah, sensors, map]);

  return null;
}

export default function MapPage() {
  const [sensors, setSensors] = useState([]);
  const [zones, setZones] = useState([]);
  const [healthData, setHealthData] = useState([]);
  const [wilayahList, setWilayahList] = useState([]);
  const [showZones, setShowZones] = useState(true);
  const [showHealth, setShowHealth] = useState(true);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSensor, setActiveSensor] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('sensors');
  const [selectedWilayah, setSelectedWilayah] = useState('all');
  const navigate = useNavigate();

  const userRole = localStorage.getItem('ocean_role') || 'pengguna';
  const userProv = localStorage.getItem('ocean_provinsi') || '';
  const userWilayah = localStorage.getItem('ocean_wilayah') || '';

  const [customLegends, setCustomLegends] = useState(() => {
    try {
      const saved = localStorage.getItem('custom_gis_legends');
      return saved ? JSON.parse(saved) : [
        { id: '1', title: 'Pos Pengawasan Kelautan Utama', category: 'Pos Pantau', color: '#0284c7', description: 'Fasilitas pemantauan fisik & patroli keamanan kawasan.' },
        { id: '2', title: 'Area Restorasi Karang Buatan', category: 'Rehabilitasi', color: '#7c3aed', description: 'Zona penanaman kembali bibit karang (transplantasi).' }
      ];
    } catch { return []; }
  });

  const [showAddLegendModal, setShowAddLegendModal] = useState(false);
  const [newLegend, setNewLegend] = useState({ title: '', category: '', color: '#0284c7', description: '' });

  const handleAddLegend = (e) => {
    e.preventDefault();
    if (!newLegend.title.trim() || !newLegend.description.trim()) return;
    const item = {
      id: `legend_${Date.now()}`,
      title: newLegend.title,
      category: newLegend.category || 'Informasi SIG',
      color: newLegend.color || '#0284c7',
      description: newLegend.description
    };
    const updated = [item, ...customLegends];
    setCustomLegends(updated);
    localStorage.setItem('custom_gis_legends', JSON.stringify(updated));
    setNewLegend({ title: '', category: '', color: '#0284c7', description: '' });
    setShowAddLegendModal(false);
  };

  const handleDeleteLegend = (id) => {
    const updated = customLegends.filter(c => c.id !== id);
    setCustomLegends(updated);
    localStorage.setItem('custom_gis_legends', JSON.stringify(updated));
  };

  useEffect(() => {
    // Fetch wilayah list for dropdown
    api.get('/wilayah').then(res => setWilayahList(res.data)).catch(() => {});

    const fetchMapData = () => {
      Promise.all([
        api.get('/sensors'),
        api.get('/zones'),
        api.get('/health-index'),
      ])
        .then(([senRes, zoneRes, healthRes]) => {
          const fetchedSensors = senRes.data;
          setSensors(fetchedSensors);
          setZones(zoneRes.data);
          setHealthData(healthRes.data);

          // Auto focus map to operator's first sensor on load
          if (userRole === 'operator' && fetchedSensors.length > 0) {
            setActiveSensor(prev => prev || fetchedSensors[0]);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    };

    fetchMapData();
    window.addEventListener('ocean_sandbox_updated', fetchMapData);
    return () => window.removeEventListener('ocean_sandbox_updated', fetchMapData);
  }, []);

  if (loading) {
    return (
      <div className="loading-container" style={{ height: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  const center = [-7.7100, 108.6200]; // Centered at West Java coast (Pangandaran)

  // Filter sensors based on search query and wilayah
  const filteredSensors = sensors.filter(s => {
    const matchesSearch = s.sensor_id.toLowerCase().includes(searchQuery.toLowerCase()) || s.nama_lokasi.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (userRole === 'operator' && userWilayah) {
      if ((s.wilayah || '').toLowerCase() !== userWilayah.toLowerCase()) return false;
    } else if (selectedWilayah && selectedWilayah !== 'all') {
      if ((s.wilayah || '').toLowerCase() !== selectedWilayah.toLowerCase()) return false;
    }
    return true;
  });

  const regionLabel = userRole === 'operator' ? `${userWilayah}` : (selectedWilayah !== 'all' ? selectedWilayah : 'Semua Wilayah Indonesia');

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8fafc' }}>
      
      {/* Header Bar - Fixed Top */}
      <header className="page-header" style={{ padding: '0.85rem 1.5rem', borderBottom: '1px solid #e2e8f0', background: '#ffffff', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Peta Informasi Geografis (SIG)</h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0.15rem 0 0' }}>Pemantauan terpadu pesisir laut {regionLabel}</p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Dropdown Wilayah (hanya untuk Admin & Pengguna) / Badge untuk Operator */}
          {userRole === 'operator' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: '#e0f2fe', border: 'none', borderRadius: '0.45rem', padding: '0.35rem 0.75rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1' }}>Wilayah Kerja:</span>
              <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: '#0369a1' }}>{userWilayah}</span>
            </div>
          ) : (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#f8fafc',
              border: 'none',
              borderRadius: '0.5rem',
              padding: '0.4rem 0.85rem',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.05)',
              transition: 'all 0.2s ease'
            }}>
              <MapPin size={15} color="#0284c7" style={{ flexShrink: 0 }} />
              <select 
                value={selectedWilayah}
                onChange={e => setSelectedWilayah(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  color: '#0369a1',
                  cursor: 'pointer',
                  paddingRight: '0.25rem'
                }}
              >
                <option value="all" style={{ color: '#0f172a' }}>Semua Wilayah ({sensors.length})</option>
                {Object.entries(
                  wilayahList.reduce((acc, item) => {
                    const prov = item.provinsi || 'Lainnya';
                    if (!acc[prov]) acc[prov] = [];
                    acc[prov].push(item);
                    return acc;
                  }, {})
                ).map(([province, items]) => (
                  <optgroup key={province} label={province} style={{ color: '#475569', fontWeight: 700 }}>
                    {items.map(w => (
                      <option key={w.wilayah} value={w.wilayah} style={{ color: '#0f172a', fontWeight: 500 }}>{w.wilayah}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}

          {/* Layer Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', background: '#f1f5f9', padding: '0.25rem', borderRadius: '0.625rem', border: 'none' }}>
          <button
            onClick={() => setShowZones(!showZones)}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '0.5rem',
              fontWeight: 600,
              fontSize: '0.8125rem',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              border: 'none',
              cursor: 'pointer',
              background: showZones ? '#023e8a' : 'transparent',
              color: showZones ? '#ffffff' : '#475569',
              boxShadow: showZones ? '0 2px 8px rgba(2,62,138,0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <Layers size={14} /> Zona Konservasi
          </button>
          <button
            onClick={() => setShowHealth(!showHealth)}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '0.5rem',
              fontWeight: 600,
              fontSize: '0.8125rem',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              border: 'none',
              cursor: 'pointer',
              background: showHealth ? '#023e8a' : 'transparent',
              color: showHealth ? '#ffffff' : '#475569',
              boxShadow: showHealth ? '0 2px 8px rgba(2,62,138,0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <Info size={14} /> Indeks Kesehatan
          </button>
        </div>
        </div>
      </header>

      {/* Main Fullscreen GIS Layout - Strictly 0 Window Scrolling */}
      <div style={{ flex: 1, padding: '1rem', overflow: 'hidden', display: 'flex', gap: '1.25rem' }}>
        
        {/* 1. Left Map Canvas Card */}
        <div style={{ flex: 1, height: '100%', borderRadius: '1rem', overflow: 'hidden', border: 'none', background: '#ffffff', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.06)', position: 'relative' }}>
          <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />

            {/* Map dynamic controller for flyTo */}
            <MapController activeSensor={activeSensor} selectedWilayah={selectedWilayah} sensors={sensors} />

            {/* Conservation Zones Polygons */}
            {showZones && zones.map(zone => {
              if (!zone.geojson?.coordinates) return null;
              const positions = zone.geojson.coordinates[0].map(c => [c[1], c[0]]);
              return (
                <Polygon
                  key={zone.id}
                  positions={positions}
                  pathOptions={{
                    color: zone.color,
                    fillColor: zone.color,
                    fillOpacity: 0.14,
                    weight: 2,
                    dashArray: '4, 6'
                  }}
                >
                  <Popup>
                    <div style={{ minWidth: 220, fontFamily: 'inherit' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <Shield size={16} color={zone.color} />
                        <strong style={{ fontSize: 13, color: '#0f172a' }}>{zone.name}</strong>
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: zone.color, letterSpacing: 0.5, marginBottom: 6 }}>
                        Tipe: {zone.zone_type.replace(/_/g, ' ')}
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.5, borderTop: '1px solid #f1f5f9', paddingTop: 6 }}>
                        {zone.description}
                      </div>
                    </div>
                  </Popup>
                </Polygon>
              );
            })}

            {/* Pro Hybrid Marine IoT Beacon Markers (Circle for Normal/Sedang, Warning Triangle for Buruk/Kritis) */}
            {sensors.map(sensor => {
              const health = healthData.find(h => h.sensor_id === sensor.sensor_id);
              const idx = Math.round(sensor.latest_reading?.health_index ?? health?.health_index ?? 0);
              const color = getHealthColor(idx);
              const isAlertLevel = idx < 70;
              const isCriticalShape = idx < 50; // Buruk (30-49) & Kritis (<30) -> Segitiga Warning Merah
              const triangleColor = '#dc2626';
              const markerHtml = isCriticalShape
                ? `
                  <div style="position:relative;width:46px;height:46px;display:flex;align-items:center;justify-content:center;pointer-events:auto;">
                    <span class="map-radar-pulse" style="position:absolute;inset:0;border-color:${triangleColor};background:${triangleColor}33;"></span>
                    <svg viewBox="0 0 36 34" width="34" height="32" style="position:relative;z-index:2;filter:drop-shadow(0 4px 10px ${triangleColor}99) drop-shadow(0 2px 4px rgba(15,23,42,0.35));">
                      <path d="M18 2.5 L34 30.5 Q35 32.5 32.5 32.5 L3.5 32.5 Q1 32.5 2 30.5 Z" fill="${triangleColor}" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round" />
                      <text x="18" y="25.5" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="900" font-family="Inter,system-ui,sans-serif">!</text>
                    </svg>
                  </div>
                `
                : `
                  <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;pointer-events:auto;">
                    ${isAlertLevel ? `<span class="map-radar-pulse" style="position:absolute;inset:0;border-color:${color};background:${color}30;"></span>` : ''}
                    <div style="
                      position:relative;z-index:2;
                      width:30px;height:30px;border-radius:50%;
                      background:${color};
                      border:2.5px solid #ffffff;
                      box-shadow:0 4px 12px ${color}88, 0 2px 6px rgba(15,23,42,0.25);
                      display:flex;align-items:center;justify-content:center;
                      color:#ffffff;font-size:10px;font-weight:800;letter-spacing:-0.02em;
                      font-family:Inter,system-ui,sans-serif;
                    ">${idx}</div>
                  </div>
                `;
              const beaconIcon = L.divIcon({
                className: 'map-radar-icon',
                html: markerHtml,
                iconSize: isCriticalShape ? [46, 46] : [44, 44],
                iconAnchor: isCriticalShape ? [23, 25] : [22, 22],
              });

              return showHealth ? (
                <Marker
                  key={`${sensor.sensor_id}-${idx}-${color}`}
                  position={[sensor.lat, sensor.lng]}
                  icon={beaconIcon}
                >
                  <Popup>
                    <div style={{ minWidth: 230, fontFamily: 'inherit' }}>
                      <strong style={{ fontSize: 13, color: '#0f172a', display: 'block', marginBottom: 2 }}>{sensor.nama_lokasi}</strong>
                      <span style={{ fontSize: 10, background: '#f1f5f9', padding: '0.15rem 0.45rem', borderRadius: 4, color: '#64748b', fontWeight: 600 }}>{sensor.sensor_id}</span>
                      
                      {sensor.latest_reading && (
                        <div style={{ fontSize: 11, marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                          <div>pH: <strong style={{ color: '#0f172a' }}>{sensor.latest_reading.ph}</strong></div>
                          <div>Suhu: <strong style={{ color: '#0f172a' }}>{sensor.latest_reading.suhu_celsius}°C</strong></div>
                          <div>DO: <strong style={{ color: '#0f172a' }}>{sensor.latest_reading.do_mg_l} mg/L</strong></div>
                          <div>Keruh: <strong style={{ color: '#0f172a' }}>{sensor.latest_reading.kekeruhan_ntu} NTU</strong></div>
                        </div>
                      )}
                      
                      <div style={{ marginTop: 10, padding: '0.45rem', background: `${color}15`, borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color }}>Health Index:</span>
                        <strong style={{ fontSize: 12, fontWeight: 800, color }}>{idx}/100 ({getHealthStatus(idx)})</strong>
                      </div>

                      <button
                        onClick={() => navigate(`/monitoring/${sensor.sensor_id}`)}
                        style={{
                          marginTop: 10, width: '100%', padding: '0.55rem',
                          background: 'linear-gradient(135deg, #023e8a, #0077b6)', color: 'white', border: 'none',
                          borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 700,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                          boxShadow: '0 4px 10px rgba(2,62,138,0.2)'
                        }}
                      >
                        Buka Monitoring Detail <ArrowRight size={13} />
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ) : (
                <Marker key={sensor.sensor_id} position={[sensor.lat, sensor.lng]}>
                  <Popup>
                    <strong style={{ fontSize: 13 }}>{sensor.nama_lokasi}</strong>
                    <br /><span style={{ fontSize: 10, color: '#64748b' }}>{sensor.sensor_id}</span>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        {/* 2. Right Control Panel Sidebar (Spacious & Tabbed Layout) */}
        <div style={{ width: 380, height: '100%', display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: '1rem', border: 'none', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.06)', overflow: 'hidden' }}>
          
          {/* Tab Navigation Switcher Header */}
          <div style={{ display: 'flex', background: '#f8fafc', padding: '0.5rem 0.75rem', borderBottom: '1px solid #e2e8f0', gap: '0.5rem' }}>
            <button
              onClick={() => setSidebarTab('sensors')}
              style={{
                flex: 1,
                padding: '0.6rem 0.5rem',
                borderRadius: '0.5rem',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                background: sidebarTab === 'sensors' ? '#ffffff' : 'transparent',
                color: sidebarTab === 'sensors' ? '#023e8a' : '#64748b',
                boxShadow: sidebarTab === 'sensors' ? '0 2px 6px rgba(0,0,0,0.05)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              <Radio size={15} color={sidebarTab === 'sensors' ? '#023e8a' : '#64748b'} /> Stasiun ({sensors.length})
            </button>

            <button
              onClick={() => setSidebarTab('legend')}
              style={{
                flex: 1,
                padding: '0.6rem 0.5rem',
                borderRadius: '0.5rem',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                background: sidebarTab === 'legend' ? '#ffffff' : 'transparent',
                color: sidebarTab === 'legend' ? '#023e8a' : '#64748b',
                boxShadow: sidebarTab === 'legend' ? '0 2px 6px rgba(0,0,0,0.05)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              <Compass size={15} color={sidebarTab === 'legend' ? '#023e8a' : '#64748b'} /> Legenda & Info
            </button>
          </div>

          {/* TAB 1: SENSORS LIST */}
          {sidebarTab === 'sensors' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '1rem' }}>
              
              {/* Search Bar Input */}
              <div style={{ position: 'relative', width: '100%', marginBottom: '0.85rem' }}>
                <div style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}>
                  <Search size={16} />
                </div>
                <input
                  type="text"
                  placeholder="Cari stasiun sensor atau lokasi..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 1rem 0.6rem 2.35rem',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.625rem',
                    fontSize: '0.8125rem',
                    color: '#0f172a',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onFocus={e => e.target.style.borderColor = '#023e8a'}
                  onBlur={e => e.target.style.borderColor = '#cbd5e1'}
                />
              </div>

              {/* Scrollable list of sensors with generous card spacing */}
              <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.2rem' }}>
                {filteredSensors.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94a3b8', fontSize: '0.875rem' }}>
                    Stasiun tidak ditemukan.
                  </div>
                ) : (
                  filteredSensors.map(s => {
                    const health = healthData.find(h => h.sensor_id === s.sensor_id);
                    const idx = Math.round(s.latest_reading?.health_index ?? health?.health_index ?? 0);
                    const hColor = getHealthColor(idx);
                    const isActive = activeSensor?.sensor_id === s.sensor_id;

                    return (
                      <div
                        key={s.sensor_id}
                        onClick={() => setActiveSensor(s)}
                        style={{
                          padding: '0.85rem 1rem',
                          borderRadius: '0.75rem',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '0.65rem',
                          border: isActive ? '1px solid #023e8a' : '1px solid #e2e8f0',
                          background: isActive ? '#f0f9ff' : '#ffffff',
                          boxShadow: isActive ? '0 4px 12px rgba(2,62,138,0.08)' : 'none',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                          if (!isActive) {
                            e.currentTarget.style.background = '#f8fafc';
                            e.currentTarget.style.borderColor = '#cbd5e1';
                          }
                        }}
                        onMouseLeave={e => {
                          if (!isActive) {
                            e.currentTarget.style.background = '#ffffff';
                            e.currentTarget.style.borderColor = '#e2e8f0';
                          }
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          {/* Indicator dot */}
                          <div style={{ width: 10, height: 10, borderRadius: '50%', background: hColor, flexShrink: 0 }} />
                          <div>
                            <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>{s.nama_lokasi}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{s.sensor_id}</span>
                              <span>•</span>
                              <span>{s.zona.replace(/_/g, ' ')}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                          <span className={`badge badge-${s.status_koneksi}`} style={{ fontSize: '0.6875rem', padding: '0.15rem 0.5rem' }}>{s.status_koneksi}</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: hColor }}>HI: {idx}/100</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: LEGEND & INFO */}
          {sidebarTab === 'legend' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Zona Konservasi Section */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.85rem' }}>
                  <Shield size={18} color="#023e8a" />
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Zona Konservasi Laut</h3>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {zones.map(z => (
                    <div key={z.id} style={{ padding: '0.75rem', borderRadius: '0.625rem', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <div style={{ width: 14, height: 14, borderRadius: 4, background: z.color, opacity: 0.85, marginTop: 2, flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>{z.name}</div>
                        <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: z.color, textTransform: 'uppercase', letterSpacing: 0.5, margin: '2px 0 4px' }}>
                          Tipe: {z.zone_type.replace(/_/g, ' ')}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', lineHeight: 1.4 }}>
                          {z.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Indeks Kesehatan Section */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.85rem' }}>
                  <Activity size={18} color="#023e8a" />
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Klasifikasi Health Index</h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    { label: 'Sangat Baik (85 - 100)', color: '#16a34a', desc: 'Ekosistem sangat sehat & seimbang' },
                    { label: 'Baik (70 - 84)', color: '#22c55e', desc: 'Kondisi air stabil & mendukung biota' },
                    { label: 'Sedang (50 - 69)', color: '#eab308', desc: 'Memerlukan pemantauan rutin' },
                    { label: 'Buruk (30 - 49)', color: '#f97316', desc: 'Terjadi penurunan kualitas parameter' },
                    { label: 'Kritis (< 30)', color: '#dc2626', desc: 'Ancaman pencemaran / suhu ekstrem' },
                  ].map(item => (
                    <div key={item.label} style={{ padding: '0.65rem 0.85rem', borderRadius: '0.5rem', background: `${item.color}08`, border: `1px solid ${item.color}30`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: item.color }} />
                        <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>{item.label}</span>
                      </div>
                      <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legenda & Informasi Tambahan (Admin & Operator) */}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Compass size={18} color="#023e8a" />
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Legenda & Catatan SIG</h3>
                  </div>
                  {(userRole === 'admin' || userRole === 'operator') && (
                    <button
                      onClick={() => setShowAddLegendModal(true)}
                      style={{ padding: '0.35rem 0.75rem', background: 'linear-gradient(135deg, #023e8a, #0077b6)', color: '#fff', border: 'none', borderRadius: '0.5rem', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <Plus size={13} /> Tambah
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {customLegends.length === 0 ? (
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic', padding: '0.5rem 0' }}>Belum ada legenda tambahan.</div>
                  ) : (
                    customLegends.map(c => (
                      <div key={c.id} style={{ padding: '0.65rem 0.75rem', borderRadius: '0.5rem', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                          <div style={{ width: 12, height: 12, borderRadius: '50%', background: c.color, marginTop: 3, flexShrink: 0 }} />
                          <div>
                            <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>{c.title}</div>
                            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: c.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{c.category}</span>
                            <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '2px 0 0', lineHeight: 1.3 }}>{c.description}</p>
                          </div>
                        </div>
                        {(userRole === 'admin' || userRole === 'operator') && (
                          <button onClick={() => handleDeleteLegend(c.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* Modal Tambah Legenda / Informasi SIG */}
      {showAddLegendModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: '1rem', width: '100%', maxWidth: 440, padding: '1.75rem', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Compass size={20} color="#023e8a" />
                <h3 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800, color: '#0f172a' }}>Tambah Legenda & Info SIG</h3>
              </div>
              <button onClick={() => setShowAddLegendModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddLegend} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Judul Informasi / Legenda</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pos Pengawasan Karangsambung"
                  value={newLegend.title}
                  onChange={e => setNewLegend({ ...newLegend, title: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '0.5rem', fontSize: '0.875rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Kategori / Tipe</label>
                  <input
                    type="text"
                    placeholder="Contoh: Pos Pantau / Area Konservasi"
                    value={newLegend.category}
                    onChange={e => setNewLegend({ ...newLegend, category: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '0.5rem', fontSize: '0.875rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Warna Indikator</label>
                  <input
                    type="color"
                    value={newLegend.color}
                    onChange={e => setNewLegend({ ...newLegend, color: e.target.value })}
                    style={{ width: '100%', height: 38, border: '1.5px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer', padding: 2, background: '#f8fafc' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Deskripsi & Catatan</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Penjelasan ringkas lokasi / fasilitas / legenda peta..."
                  value={newLegend.description}
                  onChange={e => setNewLegend({ ...newLegend, description: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '0.5rem', fontSize: '0.875rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowAddLegendModal(false)} style={{ padding: '0.65rem 1.1rem', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '0.5rem', color: '#475569', fontWeight: 700, fontSize: '0.8125rem', cursor: 'pointer' }}>Batal</button>
                <button type="submit" style={{ padding: '0.65rem 1.25rem', background: 'linear-gradient(135deg, #023e8a, #0077b6)', color: '#fff', border: 'none', borderRadius: '0.5rem', fontWeight: 700, fontSize: '0.8125rem', cursor: 'pointer' }}>Simpan Legenda</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
