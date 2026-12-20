import { SEASON_THEMES } from '../utils/seasonThemes';

// Posiciones y tiempos determinísticos para 14 partículas ligeras en GPU
const PARTICLE_SLOTS = [
  { left: '4%', delay: '0s', duration: '11s', size: '0.9rem', opacity: 0.45 },
  { left: '11%', delay: '3.2s', duration: '14s', size: '0.75rem', opacity: 0.35 },
  { left: '19%', delay: '1.4s', duration: '12.5s', size: '1.05rem', opacity: 0.42 },
  { left: '27%', delay: '5.1s', duration: '15s', size: '0.8rem', opacity: 0.32 },
  { left: '35%', delay: '2.3s', duration: '11.5s', size: '0.95rem', opacity: 0.4 },
  { left: '44%', delay: '6.4s', duration: '13.5s', size: '0.75rem', opacity: 0.35 },
  { left: '52%', delay: '0.9s', duration: '12s', size: '1rem', opacity: 0.42 },
  { left: '60%', delay: '4.5s', duration: '14.5s', size: '0.8rem', opacity: 0.34 },
  { left: '68%', delay: '1.8s', duration: '11.8s', size: '0.9rem', opacity: 0.4 },
  { left: '76%', delay: '5.8s', duration: '13.2s', size: '0.85rem', opacity: 0.36 },
  { left: '83%', delay: '2.9s', duration: '12.8s', size: '1rem', opacity: 0.42 },
  { left: '90%', delay: '0.4s', duration: '14.2s', size: '0.75rem', opacity: 0.34 },
  { left: '95%', delay: '4.1s', duration: '11.2s', size: '0.9rem', opacity: 0.4 },
  { left: '48%', delay: '7.5s', duration: '15.5s', size: '0.8rem', opacity: 0.3 }
];

export default function SeasonalEffects({ themeId = 'clasica', enabled = true }) {
  if (!enabled || !themeId || themeId === 'clasica') return null;

  const theme = SEASON_THEMES[themeId];
  if (!theme || theme.effectType === 'none' || !theme.particles?.length) return null;

  const animClass = theme.effectType === 'float' ? 'season-particle-float' : 'season-particle-fall';

  return (
    <div className={`season-effects-layer season-effects-${theme.id}`} aria-hidden="true">
      {PARTICLE_SLOTS.map((slot, index) => {
        const symbol = theme.particles[index % theme.particles.length];
        return (
          <span
            key={index}
            className={`season-particle ${animClass}`}
            style={{
              left: slot.left,
              animationDelay: slot.delay,
              animationDuration: slot.duration,
              fontSize: slot.size,
              '--particle-opacity': slot.opacity
            }}
          >
            {symbol}
          </span>
        );
      })}
    </div>
  );
}
