import { SEASON_THEMES } from '../utils/seasonThemes';

// 28 partículas determinísticas con delays negativos para aparición inmediata desde el segundo 0
const PARTICLE_SLOTS = [
  { left: '2%', delay: '-1.5s', duration: '9.5s', size: '1.35rem', opacity: 0.85, drift: '28px' },
  { left: '6%', delay: '-6.2s', duration: '12.5s', size: '1.05rem', opacity: 0.68, drift: '-22px' },
  { left: '10%', delay: '-3.4s', duration: '10.8s', size: '1.55rem', opacity: 0.88, drift: '32px' },
  { left: '14%', delay: '-8.1s', duration: '13.4s', size: '1.15rem', opacity: 0.72, drift: '-26px' },
  { left: '18%', delay: '-0.8s', duration: '11.2s', size: '1.45rem', opacity: 0.82, drift: '24px' },
  { left: '22%', delay: '-5.5s', duration: '14.0s', size: '1.0rem', opacity: 0.65, drift: '-30px' },
  { left: '26%', delay: '-2.7s', duration: '10.2s', size: '1.65rem', opacity: 0.9, drift: '35px' },
  { left: '30%', delay: '-9.0s', duration: '12.8s', size: '1.1rem', opacity: 0.7, drift: '-20px' },
  { left: '34%', delay: '-4.2s', duration: '11.5s', size: '1.4rem', opacity: 0.84, drift: '26px' },
  { left: '38%', delay: '-7.3s', duration: '13.8s', size: '1.2rem', opacity: 0.75, drift: '-28px' },
  { left: '42%', delay: '-1.1s', duration: '9.8s', size: '1.5rem', opacity: 0.86, drift: '30px' },
  { left: '46%', delay: '-6.8s', duration: '12.2s', size: '1.05rem', opacity: 0.68, drift: '-24px' },
  { left: '50%', delay: '-3.9s', duration: '10.6s', size: '1.7rem', opacity: 0.9, drift: '28px' },
  { left: '54%', delay: '-8.6s', duration: '13.2s', size: '1.15rem', opacity: 0.74, drift: '-32px' },
  { left: '58%', delay: '-2.1s', duration: '11.0s', size: '1.4rem', opacity: 0.84, drift: '22px' },
  { left: '62%', delay: '-5.9s', duration: '14.2s', size: '1.05rem', opacity: 0.66, drift: '-26px' },
  { left: '66%', delay: '-0.4s', duration: '10.0s', size: '1.6rem', opacity: 0.88, drift: '34px' },
  { left: '70%', delay: '-7.7s', duration: '12.6s', size: '1.15rem', opacity: 0.72, drift: '-22px' },
  { left: '74%', delay: '-4.6s', duration: '11.4s', size: '1.45rem', opacity: 0.85, drift: '26px' },
  { left: '78%', delay: '-9.4s', duration: '13.6s', size: '1.1rem', opacity: 0.7, drift: '-30px' },
  { left: '82%', delay: '-1.9s', duration: '9.6s', size: '1.55rem', opacity: 0.88, drift: '28px' },
  { left: '86%', delay: '-6.4s', duration: '12.4s', size: '1.2rem', opacity: 0.76, drift: '-24px' },
  { left: '90%', delay: '-3.1s', duration: '10.9s', size: '1.45rem', opacity: 0.84, drift: '30px' },
  { left: '94%', delay: '-8.2s', duration: '13.0s', size: '1.1rem', opacity: 0.72, drift: '-26px' },
  { left: '97%', delay: '-0.9s', duration: '11.6s', size: '1.35rem', opacity: 0.82, drift: '-18px' },
  { left: '16%', delay: '-10.5s', duration: '14.5s', size: '1.25rem', opacity: 0.78, drift: '20px' },
  { left: '52%', delay: '-11.2s', duration: '15.0s', size: '1.3rem', opacity: 0.8, drift: '-25px' },
  { left: '84%', delay: '-10.1s', duration: '14.0s', size: '1.25rem', opacity: 0.76, drift: '22px' }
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
              '--particle-opacity': slot.opacity,
              '--particle-drift': slot.drift
            }}
          >
            {symbol}
          </span>
        );
      })}
    </div>
  );
}
