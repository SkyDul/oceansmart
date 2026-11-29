import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings, Cpu, Fish, Plus, Trash2, Edit3, Wifi, WifiOff,
  RefreshCw, Users, Shield, MapPin, Anchor, HelpCircle, Bell,
  AlertTriangle, CheckCircle2, AlertCircle
} from 'lucide-react';
import api from '../api';

function ConfirmModal({ isOpen, title, message, onConfirm, onClose }) {
  if (!isOpen) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(4px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: '#fff', borderRadius: '1rem', width: '100%', maxWidth: 400, padding: '1.75rem', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff1f2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', flexShrink: 0 }}>
            <AlertTriangle size={20} />
          </div>
          <h3 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800, color: '#0f172a' }}>{title || 'Konfirmasi Hapus'}</h3>
        </div>
        <p style={{ color: '#64748b', fontSize: '0.875rem', margin: '0 0 1.5rem', lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '0.6rem 1.1rem', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '0.5rem', color: '#475569', fontWeight: 700, fontSize: '0.8125rem', cursor: 'pointer' }}>Batal</button>
          <button onClick={() => { onConfirm(); onClose(); }} style={{ padding: '0.6rem 1.25rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '0.5rem', fontWeight: 700, fontSize: '0.8125rem', cursor: 'pointer', boxShadow: '0 4px 12px rgba(220,38,38,0.25)' }}>Hapus</button>
        </div>
      </div>
    </div>
  );
}

export default function OperatorPage() {
  const navigate = useNavigate();
  const userRole = localStorage.getItem('ocean_role') || 'pengguna';
  const userWilayah = localStorage.getItem('ocean_wilayah') || '';
  const [activeTab, setActiveTab] = useState(userRole === 'admin' ? 'operator' : 'sensor');
  const [sensors, setSensors] = useState([]);
  const [species, setSpecies] = useState([]);
  const [loadingSensors, setLoadingSensors] = useState(true);
  const [loadingSpecies, setLoadingSpecies] = useState(true);

  // States for Operator Management (Admin only)
  const [operators, setOperators] = useState([]);
  const [loadingOperators, setLoadingOperators] = useState(true);
  const [deleteModal, setDeleteModal] = useState(null);
  const [toast, setToast] = useState(null);

  // Filter states for Sensor tab
  const [filterProvinsi, setFilterProvinsi] = useState('all');
  const [filterWilayah, setFilterWilayah] = useState('all');

  const uniqueProvinces = [...new Set(sensors.map(s => s.provinsi).filter(Boolean))].sort();
  const uniqueWilayahs = [...new Set(
    sensors
      .filter(s => filterProvinsi === 'all' || s.provinsi === filterProvinsi)
      .map(s => s.wilayah)
      .filter(Boolean)
  )].sort();

  const filteredSensors = sensors.filter(s => {
    const matchProv = filterProvinsi === 'all' || s.provinsi === filterProvinsi;
    const matchWil = filterWilayah === 'all' || s.wilayah === filterWilayah;
    return matchProv && matchWil;
  });

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchSensors = async () => {
    try {
      setLoadingSensors(true);
      const res = await api.get('/sensors');
      let data = res.data;
      if (userRole === 'operator' && userWilayah) {
        data = data.filter(s => s.wilayah === userWilayah);
      }
      setSensors(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSensors(false);
    }
  };

  const fetchSpecies = async () => {
    try {
      setLoadingSpecies(true);
      const res = await api.get('/biota');
      setSpecies(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSpecies(false);
    }
  };

  const fetchOperators = async () => {
    if (userRole !== 'admin') return;
    try {
      setLoadingOperators(true);
      const res = await api.get('/operators');
      setOperators(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOperators(false);
    }
  };

  useEffect(() => {
    fetchSensors();
    fetchSpecies();
    fetchOperators();
  }, []);

  // ── SENSOR HANDLERS ──
  const handleDeleteSensor = (s) => {
    setDeleteModal({
      title: 'Hapus Stasiun Sensor',
      message: `Apakah Anda yakin ingin menghapus sensor "${s.nama_lokasi}" (${s.sensor_id})? Seluruh data telemetri akan ikut terhapus.`,
      onConfirm: async () => {
        try {
          await api.delete(`/sensors/${s.sensor_id}/delete`);
          showToast('success', `Sensor "${s.nama_lokasi}" berhasil dihapus.`);
          fetchSensors();
        } catch (e) {
          showToast('error', 'Gagal menghapus sensor: ' + (e.response?.data?.detail || e.message));
        }
      }
    });
  };

  // ── BIOTA HANDLERS ──
  const handleDeleteSpecies = (s) => {
    setDeleteModal({
      title: 'Hapus Spesies Biota',
      message: `Apakah Anda yakin ingin menghapus spesies "${s.nama_umum}"?`,
      onConfirm: async () => {
        try {
          await api.delete(`/biota/${s.biota_id}/delete`);
          showToast('success', `Biota "${s.nama_umum}" berhasil dihapus.`);
          fetchSpecies();
        } catch (e) {
          showToast('error', 'Gagal menghapus biota: ' + (e.response?.data?.detail || e.message));
        }
      }
    });
  };

  // ── OPERATOR HANDLERS (Admin Only) ──
  const handleDeleteOp = (op) => {
    setDeleteModal({
      title: 'Hapus Akun Operator',
      message: `Apakah Anda yakin ingin menghapus operator "${op.nama}" (${op.email})?`,
      onConfirm: async () => {
        try {
          await api.delete(`/operators/${op.id}`);
          showToast('success', `Operator "${op.nama}" berhasil dihapus.`);
          fetchOperators();
        } catch (e) {
          showToast('error', 'Gagal menghapus operator: ' + (e.response?.data?.detail || e.message));
        }
      }
    });
  };

  return (
    <div style={{ padding: '2.5rem', minHeight: '100vh', background: '#f8fafc' }}>
      <ConfirmModal 
        isOpen={!!deleteModal} 
        onClose={() => setDeleteModal(null)} 
        {...deleteModal} 
      />
      {/* Header Panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20, marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ 
            width: 48, height: 48, 
            background: 'linear-gradient(135deg, #0f172a, #1e293b)', 
            borderRadius: 14, 
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 16px -4px rgba(15,23,42,0.15)'
          }}>
            <Settings size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>Panel Manajemen</h1>
            <p style={{ color: '#64748b', margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>
              {userRole === 'admin' ? 'Kelola stasiun sensor, katalog biota laut, dan akun operator wilayah nasional.' : `Kelola stasiun sensor wilayah ${userWilayah} & katalog biota.`}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Container */}
      <div style={{ 
        display: 'flex', 
        gap: '0.375rem', 
        marginBottom: '2rem', 
        background: '#e2e8f0', 
        padding: '0.375rem', 
        borderRadius: '0.75rem', 
        width: 'fit-content',
        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
      }}>
        {[
          ...(userRole === 'admin' ? [{ id: 'operator', label: 'Operator Wilayah', icon: Users, accentColor: '#023e8a' }] : []),
          { id: 'sensor', label: 'Stasiun Sensor IoT', icon: Cpu, accentColor: '#023e8a' },
          { id: 'biota', label: 'Katalog Biota', icon: Fish, accentColor: '#023e8a' }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button 
              key={tab.id} 
              onClick={() => setActiveTab(tab.id)} 
              style={{ 
                padding: '0.625rem 1.5rem', 
                borderRadius: '0.5rem', 
                border: 'none', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                gap: 8, 
                fontWeight: 700, 
                fontSize: '0.875rem', 
                background: isActive ? '#fff' : 'transparent', 
                color: isActive ? tab.accentColor : '#475569', 
                boxShadow: isActive ? '0 4px 12px rgba(0,0,0,0.05)' : 'none', 
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' 
              }}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* === SENSOR TAB === */}
      {activeTab === 'sensor' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Daftar Stasiun Sensor <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 500 }}>(Total: {sensors.length})</span>
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                onClick={fetchSensors} 
                style={{ padding: '0.625rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }} 
                title="Refresh"
              >
                <RefreshCw size={16} color="#023e8a" />
              </button>
              
              <button
                id="btn-tambah-sensor"
                onClick={() => navigate('/operator/sensors/add')}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  padding: '0.625rem 1.25rem', 
                  background: 'linear-gradient(135deg, #0ea5e9, #023e8a)', 
                  color: '#fff', 
                  border: 'none', 
                  borderRadius: '0.5rem', 
                  fontWeight: 700, 
                  fontSize: '0.875rem', 
                  cursor: 'pointer', 
                  boxShadow: '0 2px 8px rgba(2,62,138,0.25)' 
                }}
              >
                <Plus size={16} /> Tambah Sensor
              </button>
            </div>
          </div>

          {loadingSensors ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: '#94a3b8', background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
              <RefreshCw className="animate-spin" size={24} style={{ margin: '0 auto 12px auto' }} />
              <span>Memuat data sensor...</span>
            </div>
          ) : (
            <>
              {/* Filter Bar */}
              <div style={{ 
                background: '#fff', 
                border: '1px solid #e2e8f0', 
                borderRadius: '0.75rem', 
                padding: '0.65rem 1rem', 
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)', 
                marginBottom: '1.25rem', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '1.25rem', 
                flexWrap: 'wrap' 
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: '0.625rem',
                    background: 'linear-gradient(135deg, #023e8a, #0077b6)',
                    boxShadow: '0 4px 10px rgba(2, 62, 138, 0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                  }}>
                    <MapPin size={17} color="#ffffff" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
                    <span style={{ whiteSpace: 'nowrap', fontSize: '0.875rem', fontWeight: 800, color: '#023e8a', letterSpacing: '-0.01em' }}>Filter</span>
                    <span style={{ whiteSpace: 'nowrap', fontSize: '0.6875rem', fontWeight: 600, color: '#64748b' }}>Wilayah &amp; Lokasi</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: '#f8fafc', border: 'none', borderRadius: '0.45rem', padding: '0.3rem 0.65rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Provinsi:</span>
                  <select
                    value={filterProvinsi}
                    onChange={e => {
                      setFilterProvinsi(e.target.value);
                      setFilterWilayah('all');
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">Semua Provinsi</option>
                    {uniqueProvinces.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: '#f8fafc', border: 'none', borderRadius: '0.45rem', padding: '0.3rem 0.65rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Wilayah:</span>
                  <select
                    value={filterWilayah}
                    onChange={e => setFilterWilayah(e.target.value)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      color: '#0f172a',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">Semua Wilayah</option>
                    {uniqueWilayahs.map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                {(filterProvinsi !== 'all' || filterWilayah !== 'all') && (
                  <button
                    onClick={() => {
                      setFilterProvinsi('all');
                      setFilterWilayah('all');
                    }}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#be123c',
                      cursor: 'pointer',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      textDecoration: 'underline'
                    }}
                  >
                    Reset Filter
                  </button>
                )}
              </div>

              <div style={{ background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.01)' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        {['ID Sensor', 'Nama Lokasi / Wilayah', 'Zona', 'Koordinat', 'Kedalaman', 'Daya Baterai', 'Status', 'Aksi'].map(h => (
                          <th key={h} style={{ padding: '1rem', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSensors.map((s, i) => (
                      <tr 
                        key={s.sensor_id} 
                        style={{ borderBottom: i < sensors.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background 0.2s' }} 
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} 
                        onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                      >
                        <td style={{ padding: '1rem', fontFamily: 'monospace', fontSize: '0.8125rem', color: '#023e8a', fontWeight: 700 }}>
                          {s.sensor_id}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.875rem' }}>{s.nama_lokasi}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2 }}>{s.wilayah}, {s.provinsi}</div>
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.8125rem', color: '#64748b', textTransform: 'capitalize' }}>
                          {s.zona ? s.zona.replace('_', ' ') : "-"}
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.8125rem', color: '#64748b', fontFamily: 'monospace' }}>
                          {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#475569', fontWeight: 500 }}>
                          {s.kedalaman_m}m
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 56, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${s.status_baterai}%`, height: '100%', background: s.status_baterai > 50 ? '#10b981' : s.status_baterai > 20 ? '#f59e0b' : '#ef4444', borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>{s.status_baterai}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: 6, 
                            padding: '0.25rem 0.625rem', 
                            borderRadius: 999, 
                            fontSize: '0.7rem', 
                            fontWeight: 700, 
                            textTransform: 'uppercase',
                            background: s.status_koneksi === 'online' ? '#dcfce7' : s.status_koneksi === 'maintenance' ? '#fef3c7' : '#fee2e2', 
                            color: s.status_koneksi === 'online' ? '#166534' : s.status_koneksi === 'maintenance' ? '#92400e' : '#991b1b' 
                          }}>
                            {s.status_koneksi === 'online' ? <Wifi size={11} /> : <WifiOff size={11} />}
                            {s.status_koneksi}
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button 
                              onClick={() => navigate(`/operator/sensors/edit/${s.sensor_id}`)} 
                              style={{ padding: '0.4rem 0.75rem', background: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '0.375rem', color: '#023e8a', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 700 }}
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <button 
                              onClick={() => handleDeleteSensor(s)} 
                              style={{ padding: '0.4rem 0.75rem', background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '0.375rem', color: '#be123c', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 700 }}
                            >
                              <Trash2 size={12} /> Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredSensors.length === 0 && (
                      <tr>
                        <td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                          {sensors.length === 0 
                            ? 'Belum ada sensor terdaftar untuk wilayah Anda.' 
                            : 'Tidak ada sensor yang cocok dengan filter yang dipilih.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
        </div>
      )}

      {/* === BIOTA TAB === */}
      {activeTab === 'biota' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Katalog Spesies Biota Laut <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 500 }}>(Total: {species.length})</span>
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                onClick={fetchSpecies} 
                style={{ padding: '0.625rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }} 
                title="Refresh"
              >
                <RefreshCw size={16} color="#023e8a" />
              </button>
              
              <button 
                onClick={() => navigate('/operator/biota/add')} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  padding: '0.625rem 1.25rem', 
                  background: 'linear-gradient(135deg, #0ea5e9, #023e8a)', 
                  color: '#fff', 
                  border: 'none', 
                  borderRadius: '0.5rem', 
                  fontWeight: 700, 
                  fontSize: '0.875rem', 
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(2,62,138,0.25)' 
                }}
              >
                <Plus size={16} /> Tambah Spesies
              </button>
            </div>
          </div>

          {loadingSpecies ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: '#94a3b8', background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
              <RefreshCw className="animate-spin" size={24} style={{ margin: '0 auto 12px auto' }} />
              <span>Memuat data biota...</span>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.25rem' }}>
              {species.map(s => {
                const statusColor = {
                  'Critically Endangered': { bg: '#fdf2f8', text: '#86198f', border: '#f5d0fe' },
                  'Endangered': { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
                  'Vulnerable': { bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
                  'Near Threatened': { bg: '#eff6ff', text: '#1e40af', border: '#bfdbfe' },
                  'Least Concern': { bg: '#f0fdf4', text: '#166534', border: '#bbf7d0' },
                  'Data Deficient': { bg: '#f8fafc', text: '#475569', border: '#e2e8f0' }
                }[s.status_konservasi] || { bg: '#f8fafc', text: '#475569', border: '#e2e8f0' };

                return (
                  <div 
                    key={s.biota_id} 
                    style={{ 
                      background: '#fff', 
                      border: '1px solid #e2e8f0', 
                      borderRadius: '1rem', 
                      padding: '1.25rem', 
                      boxShadow: '0 2px 8px rgba(0,0,0,0.01)', 
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      height: '240px'
                    }} 
                    onMouseEnter={e => {
                      e.currentTarget.style.boxShadow = '0 10px 20px rgba(0,0,0,0.04)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }} 
                    onMouseLeave={e => {
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.01)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div>
                      {/* Biota Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', gap: 6 }}>
                        <div style={{ overflow: 'hidden' }}>
                          <h3 style={{ fontWeight: 800, color: '#0f172a', margin: 0, fontSize: '0.975rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.nama_umum}</h3>
                          <p style={{ color: '#64748b', margin: '0.15rem 0 0 0', fontSize: '0.78rem', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.nama_ilmiah}</p>
                        </div>
                        <span style={{ 
                          padding: '0.2rem 0.625rem', 
                          background: statusColor.bg, 
                          border: `1px solid ${statusColor.border}`, 
                          borderRadius: 999, 
                          fontSize: '0.66rem', 
                          fontWeight: 700, 
                          color: statusColor.text, 
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}>
                          {s.status_konservasi}
                        </span>
                      </div>

                      {/* Description */}
                      <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0 0 1rem 0', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {s.deskripsi || "Tidak ada deskripsi."}
                      </p>
                    </div>

                    {/* Metadata & Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', marginTop: 'auto' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#94a3b8' }}>
                        <MapPin size={12} />
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>Kedalaman: {s.zona_kedalaman || "-"}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.375rem' }}>
                        <button 
                          onClick={() => navigate(`/operator/biota/edit/${s.biota_id}`)} 
                          style={{ padding: '0.3rem 0.625rem', background: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '0.375rem', color: '#023e8a', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteSpecies(s)} 
                          style={{ padding: '0.3rem 0.625rem', background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '0.375rem', color: '#be123c', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {species.length === 0 && (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', color: '#94a3b8', background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                  Belum ada biota terdaftar di database.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === OPERATOR TAB (ADMIN ONLY) === */}
      {activeTab === 'operator' && userRole === 'admin' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Manajemen Operator Wilayah <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 500 }}>(Total: {operators.length})</span>
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                onClick={fetchOperators} 
                style={{ padding: '0.625rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}
              >
                <RefreshCw size={16} color="#023e8a" />
              </button>
              
              <button 
                onClick={() => navigate('/operator/accounts/add')} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  padding: '0.625rem 1.25rem', 
                  background: 'linear-gradient(135deg, #0ea5e9, #023e8a)', 
                  color: '#fff', 
                  border: 'none', 
                  borderRadius: '0.5rem', 
                  fontWeight: 700, 
                  fontSize: '0.875rem', 
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(2,62,138,0.25)'
                }}
              >
                <Plus size={16} /> Tambah Operator
              </button>
            </div>
          </div>

          {loadingOperators ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: '#94a3b8', background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
              <RefreshCw className="animate-spin" size={24} style={{ margin: '0 auto 12px auto' }} />
              <span>Memuat data operator...</span>
            </div>
          ) : (
            <div style={{ background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.01)' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      {['Nama Operator', 'Email Akun', 'Wilayah / Provinsi Tugas', 'Hak Akses', 'Aksi Akun'].map(h => (
                        <th key={h} style={{ padding: '1rem', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {operators.map((op, i) => (
                      <tr 
                        key={op.id} 
                        style={{ borderBottom: i < operators.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} 
                        onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                      >
                        <td style={{ padding: '1rem', fontWeight: 700, color: '#0f172a', fontSize: '0.875rem' }}>
                          {op.nama}
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b', fontFamily: 'monospace' }}>
                          {op.email}
                        </td>
                        <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#475569', fontWeight: 500 }}>
                          {op.wilayah ? `${op.wilayah}, ${op.provinsi || ''}` : "Nasional (Semua Wilayah)"}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            gap: 6, 
                            padding: '0.25rem 0.625rem', 
                            borderRadius: 999, 
                            fontSize: '0.7rem', 
                            fontWeight: 700, 
                            textTransform: 'uppercase',
                            background: '#faf5ff', 
                            color: '#7c3aed', 
                            border: '1px solid #e9d5ff' 
                          }}>
                            <Shield size={11} /> {op.role}
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button 
                              onClick={() => navigate(`/operator/accounts/edit/${op.id}`)} 
                              style={{ padding: '0.4rem 0.75rem', background: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '0.375rem', color: '#023e8a', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 700 }}
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <button 
                              onClick={() => handleDeleteOp(op)} 
                              style={{ 
                                padding: '0.4rem 0.75rem', 
                                background: '#fff1f2', 
                                border: '1px solid #fecdd3', 
                                borderRadius: '0.375rem', 
                                color: '#be123c', 
                                cursor: 'pointer', 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: 4, 
                                fontSize: '0.78rem', 
                                fontWeight: 700 
                              }}
                            >
                              <Trash2 size={12} /> Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {operators.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                          Belum ada operator wilayah terdaftar.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: toast.type === 'success' ? '#10b981' : '#ef4444', color: '#fff', padding: '0.875rem 1.5rem', borderRadius: '0.625rem', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 4px 16px rgba(0,0,0,0.15)', zIndex: 99999 }}>
          {toast.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
