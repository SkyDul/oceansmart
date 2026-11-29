import { useState, useEffect, useCallback } from 'react';
import {
  FileWarning, Plus, CheckCircle2, XCircle, Clock, MapPin,
  Camera, Send, X, MessageSquare, Navigation, Calendar, Pencil, Trash2
} from 'lucide-react';
import api from '../api';

const CATEGORIES = [
  { value: 'ikan_mati_massal', label: 'Ikan Mati Massal', color: '#dc2626', bg: '#fef2f2' },
  { value: 'pencemaran', label: 'Pencemaran Laut', color: '#d97706', bg: '#fffbeb' },
  { value: 'biota_langka', label: 'Penampakan Biota Langka', color: '#0284c7', bg: '#f0f9ff' },
  { value: 'kerusakan_karang', label: 'Kerusakan Terumbu Karang', color: '#7c3aed', bg: '#f5f3ff' },
  { value: 'lainnya', label: 'Lainnya', color: '#475569', bg: '#f8fafc' },
];

const STATUS_META = {
  menunggu_review: { label: 'Menunggu Review', color: '#ffffff', bg: 'linear-gradient(135deg, #f59e0b, #d97706)', icon: Clock },
  terverifikasi: { label: 'Terverifikasi', color: '#ffffff', bg: 'linear-gradient(135deg, #10b981, #047857)', icon: CheckCircle2 },
  ditolak: { label: 'Ditolak', color: '#ffffff', bg: 'linear-gradient(135deg, #ef4444, #b91c1c)', icon: XCircle },
};

function compressImageFile(file, maxW = 720, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(null);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function ReportsPage() {
  const userRole = localStorage.getItem('ocean_role') || 'pengguna';
  const userWilayah = localStorage.getItem('ocean_wilayah') || '';
  const savedUser = JSON.parse(localStorage.getItem('ocean_user') || '{}');
  const userName = savedUser?.name || savedUser?.nama || 'Warga Pesisir';

  const [reports, setReports] = useState([]);
  const [wilayahList, setWilayahList] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [wilayahFilter, setWilayahFilter] = useState(() => (userRole === 'operator' ? userWilayah : 'all'));
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    wilayah: userWilayah || 'Pangandaran',
    lokasi: '',
    kategori: 'pencemaran',
    deskripsi: '',
    foto_url: '',
    created_at: '',
  });

  const [verifyTarget, setVerifyTarget] = useState(null);
  const [operatorNote, setOperatorNote] = useState('');
  const [detailReport, setDetailReport] = useState(null);

  const showMsg = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchReports = useCallback(() => {
    const params = {};
    if (statusFilter !== 'all') params.status = statusFilter;
    if (userRole !== 'operator' && wilayahFilter !== 'all') params.wilayah = wilayahFilter;
    api.get('/reports', { params })
      .then(res => setReports(Array.isArray(res.data) ? res.data : []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [statusFilter, wilayahFilter, userRole]);

  useEffect(() => {
    api.get('/wilayah').then(res => setWilayahList(res.data || [])).catch(() => { });
    api.get('/sensors').then(res => setSensors(res.data || [])).catch(() => { });
  }, []);

  useEffect(() => {
    fetchReports();
    const timer = setInterval(fetchReports, 15000);
    return () => clearInterval(timer);
  }, [fetchReports]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file);
    if (compressed) setForm(prev => ({ ...prev, foto_url: compressed }));
  };

  const handleStartEdit = (r) => {
    setEditingId(r.id);
    let localDt = '';
    if (r.created_at) {
      const d = new Date(r.created_at);
      if (!Number.isNaN(d.getTime())) {
        const pad = n => String(n).padStart(2, '0');
        localDt = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
    }
    setForm({
      wilayah: r.wilayah || userWilayah || 'Pangandaran',
      lokasi: r.lokasi || '',
      kategori: r.kategori || 'pencemaran',
      deskripsi: r.deskripsi || '',
      foto_url: r.foto_url || '',
      created_at: localDt,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Hapus laporan ini?')) return;
    try {
      await api.delete(`/reports/${reportId}`);
      showMsg('Laporan berhasil dihapus.');
      fetchReports();
    } catch {
      showMsg('Gagal menghapus laporan.');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!form.deskripsi.trim()) return;
    setSubmitting(true);
    try {
      const refSensor = sensors.find(s => (s.wilayah || '').toLowerCase() === form.wilayah.toLowerCase());
      if (editingId) {
        await api.put(`/reports/${editingId}`, {
          wilayah: form.wilayah,
          lokasi: form.lokasi.trim() || form.wilayah,
          kategori: form.kategori,
          deskripsi: form.deskripsi.trim(),
          foto_url: form.foto_url || null,
          ...(form.created_at ? { created_at: form.created_at } : {}),
        });
        showMsg('Laporan berhasil diperbarui.');
      } else {
        await api.post('/reports', {
          pelapor: userName,
          wilayah: form.wilayah,
          lokasi: form.lokasi.trim() || form.wilayah,
          lat: refSensor?.lat ?? -7.71,
          lng: refSensor?.lng ?? 108.65,
          kategori: form.kategori,
          deskripsi: form.deskripsi.trim(),
          foto_url: form.foto_url || null,
          ...(form.created_at ? { created_at: form.created_at } : {}),
        });
        showMsg('Laporan berhasil dikirim dan menunggu review operator.');
      }
      setEditingId(null);
      setForm({ wilayah: userWilayah || 'Pangandaran', lokasi: '', kategori: 'pencemaran', deskripsi: '', foto_url: '', created_at: '' });
      setShowForm(false);
      fetchReports();
    } catch (err) {
      showMsg(err?.response?.data?.detail || 'Gagal menyimpan laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAction = async (reportId, nextStatus) => {
    try {
      await api.patch(`/reports/${reportId}/verify`, {
        status_verifikasi: nextStatus,
        catatan_operator: operatorNote,
      });
      setVerifyTarget(null);
      setOperatorNote('');
      showMsg(`Laporan berhasil diperbarui menjadi ${STATUS_META[nextStatus]?.label || nextStatus}.`);
      fetchReports();
    } catch {
      showMsg('Gagal memperbarui status laporan.');
    }
  };

  const countPending = reports.filter(r => r.status_verifikasi === 'menunggu_review').length;
  const countVerified = reports.filter(r => r.status_verifikasi === 'terverifikasi').length;
  const countRejected = reports.filter(r => r.status_verifikasi === 'ditolak').length;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <header className="page-header" style={{ padding: '1rem 1.5rem', background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Laporan Masyarakat & Nelayan</h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0.15rem 0 0' }}>
            {userRole === 'operator' ? `Verifikasi laporan kejadian laut wilayah ${userWilayah}` : 'Laporkan temuan pencemaran, kerusakan karang, atau biota langka'}
          </p>
        </div>

        {(userRole === 'pengguna' || userRole === 'admin') && (
          <button
            onClick={() => setShowForm(!showForm)}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '0.6rem 1.1rem', borderRadius: '0.65rem', border: 'none',
              background: 'linear-gradient(135deg, #023e8a, #0284c7)', color: '#fff',
              fontSize: '0.8125rem', fontWeight: 700, cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)'
            }}
          >
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? 'Tutup Form' : 'Buat Laporan'}
          </button>
        )}
      </header>

      <div className="page-body fade-in" style={{ padding: '1.5rem' }}>
        {toast && (
          <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: '0.75rem', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '0.8125rem', fontWeight: 600 }}>
            {toast}
          </div>
        )}

        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
          {[
            { key: 'menunggu_review', label: 'Menunggu Review', value: countPending, icon: <Clock size={20} color="#fff" />, color: 'linear-gradient(135deg, #f59e0b, #d97706)' },
            { key: 'terverifikasi', label: 'Terverifikasi', value: countVerified, icon: <CheckCircle2 size={20} color="#fff" />, color: 'linear-gradient(135deg, #10b981, #047857)' },
            { key: 'ditolak', label: 'Ditolak', value: countRejected, icon: <XCircle size={20} color="#fff" />, color: 'linear-gradient(135deg, #ef4444, #b91c1c)' },
          ].map(({ key, label, value, icon, color }) => (
            <div
              key={key}
              onClick={() => setStatusFilter(prev => prev === key ? 'all' : key)}
              style={{
                background: color, borderRadius: '1rem', padding: '1.15rem 1.4rem',
                display: 'flex', alignItems: 'center', gap: '1rem', color: '#fff',
                cursor: 'pointer',
                transform: statusFilter === key ? 'translateY(-2px)' : 'none',
                boxShadow: statusFilter === key ? '0 10px 24px rgba(15, 23, 42, 0.18)' : '0 4px 14px rgba(0,0,0,0.06)',
                transition: 'transform 0.15s, box-shadow 0.15s',
              }}
            >
              <div style={{ width: 42, height: 42, borderRadius: '0.625rem', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {icon}
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, lineHeight: 1.15 }}>{value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Create / Edit Report Form */}
        {showForm && (
          <form onSubmit={handleSubmitReport} style={{ background: '#fff', borderRadius: '1rem', padding: '1.35rem', border: 'none', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', boxShadow: '0 10px 28px -6px rgba(15, 23, 42, 0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{
                  width: 34, height: 34, borderRadius: '0.625rem',
                  background: 'linear-gradient(135deg, #023e8a, #0077b6)',
                  boxShadow: '0 4px 10px rgba(2, 62, 138, 0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <FileWarning size={17} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                    {editingId ? 'Edit Laporan Kejadian Laut' : 'Form Laporan Kejadian Laut'}
                  </h3>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 500 }}>
                    Lengkapi informasi lokasi, waktu, dan deskripsi kondisi lapangan
                  </div>
                </div>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm({ wilayah: userWilayah || 'Pangandaran', lokasi: '', kategori: 'pencemaran', deskripsi: '', foto_url: '', created_at: '' });
                    setShowForm(false);
                  }}
                  style={{ border: 'none', background: '#f1f5f9', color: '#475569', borderRadius: '0.45rem', padding: '0.4rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Batal Edit
                </button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 5 }}>Wilayah Pesisir</label>
                <select
                  value={form.wilayah}
                  onChange={e => setForm(prev => ({ ...prev, wilayah: e.target.value }))}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.55rem', border: 'none', fontSize: '0.8125rem', fontWeight: 600, color: '#0f172a', background: '#f1f5f9', outline: 'none', fontFamily: 'inherit' }}
                >
                  {wilayahList.length > 0
                    ? wilayahList.map(w => <option key={w.wilayah} value={w.wilayah}>{w.wilayah} ({w.provinsi})</option>)
                    : <option value="Pangandaran">Pangandaran</option>}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 5 }}>Kategori Kejadian</label>
                <select
                  value={form.kategori}
                  onChange={e => setForm(prev => ({ ...prev, kategori: e.target.value }))}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.55rem', border: 'none', fontSize: '0.8125rem', fontWeight: 600, color: '#0f172a', background: '#f1f5f9', outline: 'none', fontFamily: 'inherit' }}
                >
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 5 }}>Lokasi Spesifik</label>
                <input
                  type="text"
                  placeholder="Contoh: Pantai Timur / Dermaga..."
                  value={form.lokasi}
                  onChange={e => setForm(prev => ({ ...prev, lokasi: e.target.value }))}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '0.55rem', border: 'none', fontSize: '0.8125rem', fontWeight: 500, color: '#0f172a', background: '#f1f5f9', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 5 }}>Tanggal &amp; Jam (Kosong = Otomatis)</label>
                <input
                  type="datetime-local"
                  value={form.created_at}
                  onChange={e => setForm(prev => ({ ...prev, created_at: e.target.value }))}
                  style={{ width: '100%', padding: '0.56rem 0.75rem', borderRadius: '0.55rem', border: 'none', fontSize: '0.8125rem', fontWeight: 500, color: '#0f172a', background: '#f1f5f9', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 5 }}>Deskripsi Kejadian *</label>
              <textarea
                required
                rows={3}
                placeholder="Jelaskan kondisi yang ditemukan di lapangan..."
                value={form.deskripsi}
                onChange={e => setForm(prev => ({ ...prev, deskripsi: e.target.value }))}
                style={{ width: '100%', padding: '0.65rem 0.8rem', borderRadius: '0.55rem', border: 'none', fontSize: '0.8125rem', lineHeight: 1.55, color: '#0f172a', background: '#f1f5f9', resize: 'vertical', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0.5rem 0.9rem', borderRadius: '0.5rem', background: form.foto_url ? '#e0f2fe' : '#f1f5f9', color: form.foto_url ? '#0369a1' : '#334155', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                <Camera size={15} /> {form.foto_url ? 'Foto Terlampir ✓ (Klik untuk ganti)' : 'Lampirkan Foto Bukti (Opsional)'}
                <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
              </label>
              <button
                type="submit"
                disabled={submitting}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.6rem 1.35rem', borderRadius: '0.5rem', border: 'none', background: 'linear-gradient(135deg, #023e8a, #0077b6)', boxShadow: '0 4px 12px rgba(2, 62, 138, 0.22)', color: '#fff', fontSize: '0.8125rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <Send size={14} /> {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Kirim Laporan'}
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div style={{ background: '#fff', border: 'none', borderRadius: '0.875rem', padding: '0.65rem 1rem', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexShrink: 0, marginRight: '0.25rem' }}>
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
              <span style={{ whiteSpace: 'nowrap', fontSize: '0.6875rem', fontWeight: 600, color: '#64748b' }}>Status &amp; Wilayah</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: '#f8fafc', borderRadius: '0.45rem', padding: '0.3rem 0.65rem' }}>
            <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#64748b' }}>Status:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: 600, color: '#0f172a', fontSize: '0.8125rem', cursor: 'pointer' }}
            >
              <option value="all">Semua Status</option>
              <option value="menunggu_review">Menunggu Review</option>
              <option value="terverifikasi">Terverifikasi</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>
          {userRole !== 'operator' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: '#f8fafc', borderRadius: '0.45rem', padding: '0.3rem 0.65rem' }}>
              <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#64748b' }}>Wilayah:</span>
              <select
                value={wilayahFilter}
                onChange={e => setWilayahFilter(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontWeight: 600, color: '#0f172a', fontSize: '0.8125rem', cursor: 'pointer' }}
              >
                <option value="all">Semua Wilayah</option>
                {wilayahList.map(w => <option key={w.wilayah} value={w.wilayah}>{w.wilayah}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* Reports List */}
        {loading ? (
          <div className="loading-container"><div className="spinner" /></div>
        ) : reports.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: '1rem', padding: '3rem 1.5rem', textAlign: 'center', border: '1px solid #e2e8f0', color: '#64748b' }}>
            <FileWarning size={36} color="#94a3b8" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>Belum ada laporan masuk</div>
            <div style={{ fontSize: '0.8125rem' }}>Laporan kejadian laut dari masyarakat akan tampil di sini.</div>
          </div>
        ) : (
          <div className="reports-grid">
            {reports.map(r => {
              const cat = CATEGORIES.find(c => c.value === r.kategori) || CATEGORIES[4];
              const st = STATUS_META[r.status_verifikasi] || STATUS_META.menunggu_review;
              const StIcon = st.icon;
              const formattedDate = r.created_at
                ? new Date(r.created_at).toLocaleString('id-ID', {
                  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                })
                : '-';
              const isLongDesc = (r.deskripsi || '').length > 90;
              return (
                <div
                  key={r.id}
                  style={{
                    background: '#ffffff',
                    color: '#0f172a',
                    borderRadius: '1rem',
                    border: 'none',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 10px 28px -6px rgba(15, 23, 42, 0.09), 0 2px 8px -2px rgba(15, 23, 42, 0.04)',
                  }}
                >
                  {/* Cover Foto Full-Bleed di Atas (atau Visual Kategori jika belum ada foto) */}
                  <div
                    onClick={() => setDetailReport(r)}
                    style={{
                      position: 'relative',
                      height: 172,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      background: r.foto_url ? '#e2e8f0' : 'linear-gradient(135deg, #023e8a 0%, #0077b6 60%, #00b4d8 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {r.foto_url ? (
                      <img
                        src={r.foto_url}
                        alt="Bukti laporan"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.88)' }}>
                        <Camera size={28} strokeWidth={1.75} />
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.03em' }}>{cat.label}</span>
                      </div>
                    )}
                  </div>

                  {/* Body Konten Clean */}
                  <div style={{ padding: '1.05rem 1.1rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: 1 }}>
                    {/* Eyebrow Kategori & Status Dot (tanpa kotak bertumpuk) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {cat.label}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: r.status_verifikasi === 'terverifikasi' ? '#059669' : r.status_verifikasi === 'ditolak' ? '#dc2626' : '#d97706', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', flexShrink: 0 }}>
                        <StIcon size={11} /> {st.label}
                      </span>
                    </div>

                    {/* Judul Lokasi */}
                    <div
                      onClick={() => setDetailReport(r)}
                      style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', cursor: 'pointer', minHeight: '2.45rem' }}
                      title={r.lokasi || r.wilayah}
                    >
                      {r.lokasi || r.wilayah}
                    </div>

                    {/* Meta Wilayah & Tanggal (clean inline icon, tanpa kotak) */}
                    <div style={{ fontSize: '0.7rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {r.wilayah && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: '#334155' }}>
                          <Navigation size={11} color="#0284c7" /> {r.wilayah}
                        </span>
                      )}
                      <span style={{ color: '#cbd5e1' }}>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={11} /> {formattedDate}
                      </span>
                    </div>

                    {/* Deskripsi 3 baris + Selengkapnya */}
                    <div style={{ flex: 1 }}>
                      <p style={{
                        margin: 0,
                        fontSize: '0.785rem',
                        color: '#475569',
                        lineHeight: 1.55,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}>
                        {r.deskripsi}
                      </p>
                      {(isLongDesc || r.catatan_operator) && (
                        <button
                          type="button"
                          onClick={() => setDetailReport(r)}
                          style={{
                            marginTop: 4,
                            padding: 0,
                            border: 'none',
                            background: 'transparent',
                            color: '#0284c7',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Selengkapnya →
                        </button>
                      )}
                    </div>

                    {/* Footer Minimalis */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: '0.4rem' }}>
                      <div style={{ minWidth: 0, fontSize: '0.6875rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {(userRole === 'operator' || userRole === 'admin')
                          ? <strong style={{ color: '#334155' }}>{r.pelapor}</strong>
                          : <span>{r.laporan_id}</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          title="Edit laporan"
                          onClick={() => handleStartEdit(r)}
                          style={{ width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '0.35rem', border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer' }}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          title="Hapus laporan"
                          onClick={() => handleDeleteReport(r.id)}
                          style={{ width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '0.35rem', border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {(userRole === 'operator' || userRole === 'admin') && (
                      <div style={{ paddingTop: '0.25rem' }}>
                        {verifyTarget === r.id ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <input
                              type="text"
                              placeholder="Catatan verifikasi operator (opsional)..."
                              value={operatorNote}
                              onChange={e => setOperatorNote(e.target.value)}
                              style={{ padding: '0.45rem 0.65rem', borderRadius: '0.45rem', border: 'none', fontSize: '0.75rem', background: '#f1f5f9', color: '#0f172a' }}
                            />
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => handleVerifyAction(r.id, 'terverifikasi')} style={{ flex: 1, padding: '0.45rem', borderRadius: '0.45rem', border: 'none', background: '#10b981', color: '#fff', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                                Verifikasi
                              </button>
                              <button onClick={() => handleVerifyAction(r.id, 'ditolak')} style={{ flex: 1, padding: '0.45rem', borderRadius: '0.45rem', border: 'none', background: '#ef4444', color: '#fff', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                                Tolak
                              </button>
                              <button onClick={() => { setVerifyTarget(null); setOperatorNote(''); }} style={{ padding: '0.45rem 0.7rem', borderRadius: '0.45rem', border: 'none', background: '#f1f5f9', color: '#475569', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                                Batal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => { setVerifyTarget(r.id); setOperatorNote(r.catatan_operator || ''); }}
                            style={{ width: '100%', padding: '0.45rem', borderRadius: '0.45rem', border: 'none', background: 'linear-gradient(135deg, #023e8a, #0077b6)', color: '#ffffff', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {r.status_verifikasi === 'menunggu_review' ? 'Tinjau & Verifikasi Laporan' : 'Ubah Status Verifikasi'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Detail Modal (Lihat Selengkapnya) */}
        {detailReport && (() => {
          const cat = CATEGORIES.find(c => c.value === detailReport.kategori) || CATEGORIES[4];
          const st = STATUS_META[detailReport.status_verifikasi] || STATUS_META.menunggu_review;
          const StIcon = st.icon;
          const detailDate = detailReport.created_at
            ? new Date(detailReport.created_at).toLocaleString('id-ID', {
              day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
            })
            : '-';
          return (
            <div
              onClick={() => setDetailReport(null)}
              style={{
                position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', zIndex: 1000,
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                style={{
                  background: '#ffffff', borderRadius: '1rem', maxWidth: 520, width: '100%',
                  overflow: 'hidden', boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
                }}
              >
                <div style={{ background: 'linear-gradient(135deg, #023e8a, #0077b6)', color: '#fff', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.25rem 0.55rem', borderRadius: '0.35rem', background: 'rgba(255,255,255,0.18)' }}>{cat.label}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.25rem 0.55rem', borderRadius: '0.35rem', background: st.bg, color: st.color, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <StIcon size={12} /> {st.label}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <button
                      type="button"
                      title="Edit laporan"
                      onClick={() => {
                        const target = detailReport;
                        setDetailReport(null);
                        handleStartEdit(target);
                      }}
                      style={{ border: 'none', background: 'transparent', color: 'rgba(255,255,255,0.9)', width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      title="Hapus laporan"
                      onClick={async () => {
                        const targetId = detailReport.id;
                        await handleDeleteReport(targetId);
                        setDetailReport(null);
                      }}
                      style={{ border: 'none', background: 'transparent', color: '#fca5a5', width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                    >
                      <Trash2 size={15} />
                    </button>
                    <button type="button" title="Tutup" onClick={() => setDetailReport(null)} style={{ border: 'none', background: 'transparent', color: 'rgba(255,255,255,0.9)', width: 26, height: 26, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}>
                      <X size={17} />
                    </button>
                  </div>
                </div>
                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: '78vh', overflowY: 'auto' }}>
                  {detailReport.foto_url && (
                    <img src={detailReport.foto_url} alt="Bukti laporan" style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: '0.65rem' }} />
                  )}
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{detailReport.lokasi || detailReport.wilayah}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 4 }}>
                      {detailReport.wilayah} · {detailReport.laporan_id}
                      {(userRole === 'operator' || userRole === 'admin') && (
                        <> · Pelapor: <strong style={{ color: '#0f172a' }}>{detailReport.pelapor}</strong></>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 600, marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Calendar size={13} /> {detailDate}
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#334155', lineHeight: 1.65 }}>{detailReport.deskripsi}</p>
                  {detailReport.catatan_operator && (
                    <div style={{ padding: '0.75rem', borderRadius: '0.5rem', background: '#f0f9ff', fontSize: '0.8rem', color: '#0369a1', display: 'flex', gap: 8 }}>
                      <MessageSquare size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span><strong>Catatan Operator:</strong> {detailReport.catatan_operator}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
