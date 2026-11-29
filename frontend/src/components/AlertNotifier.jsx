import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import api, { getSandboxState } from '../api';
import warningSound from '../assets/warning.mp3';

export const AlertContext = createContext();

// Shared AudioContext unlocked on user gesture so background polls can play sound
let sharedAudioCtx = null;
function getAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

let activeWarningAudio = null;

function stopAlertTone() {
  if (activeWarningAudio) {
    activeWarningAudio.pause();
    activeWarningAudio.currentTime = 0;
    activeWarningAudio = null;
  }
}

// Play warning.mp3 for 'bahaya', soft chime for 'waspada', and gentle recovery chime for 'normal'
function playAlertTone(level = 'bahaya') {
  try {
    if (level === 'bahaya') {
      stopAlertTone();
      const audio = new Audio(warningSound);
      audio.volume = 0.75;
      activeWarningAudio = audio;
      audio.play().catch(() => {});
      return;
    }

    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playNote = (freq, offset, dur, vol) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(vol, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.02);
    };

    if (level === 'normal') {
      playNote(523, 0, 0.12, 0.07);
      playNote(659, 0.1, 0.16, 0.08);
    } else {
      playNote(587, 0, 0.18, 0.11);
    }
  } catch {
    // Ignore autoplay restrictions before user interaction
  }
}

export const AlertProvider = ({ children }) => {
  const [alerts, setAlerts] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(() => localStorage.getItem('ocean_alarm_muted') === 'true');
  const isMutedRef = useRef(isMuted);
  const seenAlertKeysRef = useRef(new Set());
  const initialLoadDoneRef = useRef(false);
  const esRef = useRef(null);
  const reconnectTimer = useRef(null);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      isMutedRef.current = next;
      localStorage.setItem('ocean_alarm_muted', String(next));
      if (next) {
        stopAlertTone();
      } else {
        playAlertTone('waspada');
      }
      return next;
    });
  }, []);

  // Fetch initial alerts — only active (unresolved, non-normal) alerts
  const fetchAlerts = useCallback(() => {
    api.get('/alerts?active_only=true&limit=200')
      .then(res => {
        if (Array.isArray(res.data)) {
          const active = res.data.filter(a => a.level !== 'normal');
          active.forEach(a => seenAlertKeysRef.current.add(`${a.sensor_id}_${a.parameter}`));
          initialLoadDoneRef.current = true;
          setAlerts(active);
        }
      })
      .catch(err => console.error('Error fetching alerts:', err));
  }, []);

  // Connect SSE stream
  const connectSSE = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
    }

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
    const es = new EventSource(`${apiUrl}/alerts/stream`);
    esRef.current = es;

    es.onopen = () => {
      setIsConnected(true);
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === 'ping' || data.type === 'connected') return;

        const eventType = data.event_type;
        const role = localStorage.getItem('ocean_role') || 'pengguna';
        const wilayah = localStorage.getItem('ocean_wilayah') || '';

        if (eventType === 'resolved' || data.is_resolved === true) {
          setAlerts(prev => prev.filter(a => a.id !== data.id));

        } else if (eventType === 'update') {
          setAlerts(prev =>
            prev.map(a =>
              a.id === data.id
                ? { ...a, value: data.value, level: data.level, message: data.message }
                : a
            )
          );

        } else {
          // New alert from SSE — DON'T add directly (SSE has no role filter)
          // The 10s poll will pick it up with proper wilayah filtering
          // Only update if already exists in state (safe update)
          if (data.level === 'normal') return;

          setAlerts(prev => {
            const idx = prev.findIndex(
              a => a.sensor_id === data.sensor_id && a.parameter === data.parameter && !a.is_resolved
            );
            if (idx >= 0) {
              // Update existing alert that's already in filtered state
              const updated = [...prev];
              updated[idx] = { ...updated[idx], ...data };
              return updated;
            }
            // Don't add new — poll will sync with proper filtering
            return prev;
          });
        }
      } catch (err) {
        console.error('Error parsing SSE data:', err);
      }
    };

    es.onerror = () => {
      setIsConnected(false);
      es.close();
      esRef.current = null;
      // Reconnect after 5s
      reconnectTimer.current = setTimeout(() => connectSSE(), 5000);
    };
  }, []);

  useEffect(() => {
    fetchAlerts();
    connectSSE();

    // Poll every 10s — sync state with active alerts on server
    const poll = setInterval(() => {
      api.get('/alerts?active_only=true&limit=200')
        .then(res => {
          if (!Array.isArray(res.data)) return;
          setAlerts(prev => {
            const incomingMap = new Map(res.data.map(a => [a.id, a]));
            const now = new Date();
            
            // Keep alerts that are either:
            // 1. Returned in the latest poll (active on server)
            // 2. Very recently created in the last 15 seconds (to prevent SSE race conditions)
            const updatedAlerts = prev.filter(a => {
              if (incomingMap.has(a.id)) return true;
              const ageMs = now - new Date(a.created_at);
              return ageMs < 15000;
            }).map(a => {
              const incoming = incomingMap.get(a.id);
              return incoming ? { ...a, ...incoming } : a;
            });
            
            // Add any new alerts from the poll that are not in the state yet
            const existingIds = new Set(updatedAlerts.map(a => a.id));
            let hasNewDanger = false;
            let hasNewWarn = false;
            for (const incoming of res.data) {
              if (!existingIds.has(incoming.id) && !incoming.is_resolved && incoming.level !== 'normal') {
                updatedAlerts.push(incoming);
                const key = `${incoming.sensor_id}_${incoming.parameter}`;
                if (initialLoadDoneRef.current && !seenAlertKeysRef.current.has(key)) {
                  seenAlertKeysRef.current.add(key);
                  if (incoming.level === 'bahaya') hasNewDanger = true;
                  else hasNewWarn = true;
                }
              }
            }
            if (!isMutedRef.current && (hasNewDanger || hasNewWarn)) {
              playAlertTone(hasNewDanger ? 'bahaya' : 'waspada');
            }
            
            // Sort: newer first
            updatedAlerts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            return updatedAlerts;
          });
        })
        .catch(() => {});
    }, 10000);

    const prevSbInit = getSandboxState();
    let prevAnomaly = prevSbInit.active_anomaly || 'normal';
    let prevDrain = Boolean(prevSbInit.drain_battery);

    const onSandboxUpdate = () => {
      const sb = getSandboxState();
      const nextAnomaly = sb.active_anomaly || 'normal';
      const nextDrain = Boolean(sb.drain_battery);

      if (!isMutedRef.current) {
        if (nextAnomaly !== 'normal' && nextAnomaly !== prevAnomaly) {
          playAlertTone('bahaya');
        } else if (nextAnomaly === 'normal' && prevAnomaly !== 'normal') {
          stopAlertTone();
          playAlertTone('normal');
        } else if (nextDrain && !prevDrain) {
          playAlertTone('waspada');
        }
      } else if (nextAnomaly === 'normal') {
        stopAlertTone();
      }

      prevAnomaly = nextAnomaly;
      prevDrain = nextDrain;
      fetchAlerts();
    };
    const unlockAudio = () => { getAudioCtx(); };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('ocean_sandbox_updated', onSandboxUpdate);

    return () => {
      clearInterval(poll);
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('ocean_sandbox_updated', onSandboxUpdate);
      if (esRef.current) esRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [fetchAlerts, connectSSE]);

  return (
    <AlertContext.Provider value={{ alerts, setAlerts, isConnected, isMuted, toggleMute }}>
      {children}
    </AlertContext.Provider>
  );
};

export const useAlert = () => useContext(AlertContext) || {
  alerts: [],
  setAlerts: () => {},
  isConnected: false,
  isMuted: false,
  toggleMute: () => {},
};
