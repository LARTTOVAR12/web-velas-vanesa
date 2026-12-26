import { useState, useEffect } from 'react';
import { ClockIcon } from './StoreIcons';

const parseTargetTime = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T23:59:59` : trimmed;
  const ms = new Date(normalized).getTime();
  return Number.isFinite(ms) ? ms : null;
};

const getRemaining = (targetMs) => {
  const diff = targetMs - Date.now();
  if (diff <= 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
};

export default function SeasonCountdown({ enabled, targetDate, label }) {
  const targetMs = parseTargetTime(targetDate);
  const [remaining, setRemaining] = useState(() => (enabled && targetMs ? getRemaining(targetMs) : null));

  useEffect(() => {
    if (!enabled || !targetMs) {
      setRemaining(null);
      return undefined;
    }
    setRemaining(getRemaining(targetMs));
    const timer = setInterval(() => {
      const next = getRemaining(targetMs);
      setRemaining(next);
      if (!next) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [enabled, targetMs]);

  if (!enabled || !remaining) return null;

  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div className="season-countdown-box" role="timer" aria-live="off">
      <div className="season-countdown-label">
        <ClockIcon size={14} />
        <span>{label?.trim() || 'Tiempo restante de temporada'}</span>
      </div>
      <div className="season-countdown-digits">
        <span className="countdown-unit">
          <strong>{pad(remaining.days)}</strong>
          <small>días</small>
        </span>
        <span className="countdown-sep">:</span>
        <span className="countdown-unit">
          <strong>{pad(remaining.hours)}</strong>
          <small>hrs</small>
        </span>
        <span className="countdown-sep">:</span>
        <span className="countdown-unit">
          <strong>{pad(remaining.minutes)}</strong>
          <small>min</small>
        </span>
        <span className="countdown-sep">:</span>
        <span className="countdown-unit">
          <strong>{pad(remaining.seconds)}</strong>
          <small>seg</small>
        </span>
      </div>
    </div>
  );
}
