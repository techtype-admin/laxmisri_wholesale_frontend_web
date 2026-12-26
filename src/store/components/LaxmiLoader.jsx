const LOADER_STYLES = `
  @keyframes laxmiHaloSpin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
  @keyframes laxmiPulseGlow {
    0%, 100% {
      opacity: 0.45;
      transform: scale(0.96);
    }
    50% {
      opacity: 0.9;
      transform: scale(1.04);
    }
  }
  @keyframes laxmiCoinSpin {
    0% {
      transform: perspective(700px) rotateY(0deg);
    }
    100% {
      transform: perspective(700px) rotateY(360deg);
    }
  }
  .laxmi-halo-spin {
    animation: laxmiHaloSpin 7s linear infinite;
  }
  .laxmi-pulse-glow {
    animation: laxmiPulseGlow 2.4s ease-in-out infinite;
  }
  .laxmi-coin-spin {
    animation: laxmiCoinSpin 3.2s ease-in-out infinite;
    transform-style: preserve-3d;
  }
`;

/**
 * @param {Object} props
 * @param {string} [props.src='/logo.png'] - Path or imported URL of logo.png
 * @param {string} [props.label='Curating Laxmi Sri Art Jewellers...']
 * @param {'halo' | 'coin'} [props.variant='halo'] - 'halo' spins a golden ring around the emblem; 'coin' does a 3D Y-axis spin
 * @param {boolean} [props.fullscreen=false] - Renders as a centered overlay
 */
export default function LaxmiLoader({
  src = '/logo.png',
  label = 'Curating Laxmi Sri Art Jewellers...',
  variant = 'halo',
  fullscreen = false,
}) {
  const containerClass = fullscreen
    ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF7F2]/92 backdrop-blur-sm px-4'
    : 'flex flex-col items-center justify-center py-12 px-4';

  return (
    <div className={containerClass} role="status" aria-live="polite">
      <style>{LOADER_STYLES}</style>

      <div className="relative flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center">
        {/* Soft radial gold glow */}
        <div
          className="laxmi-pulse-glow pointer-events-none absolute inset-2 rounded-full bg-amber-400/20 blur-xl"
          aria-hidden="true"
        />

        {/* Spinning golden filigree halo ring */}
        <svg
          viewBox="0 0 200 200"
          className="laxmi-halo-spin pointer-events-none absolute inset-0 h-full w-full text-amber-600/80"
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="8 6"
          />
          <circle
            cx="100"
            cy="100"
            r="84"
            fill="none"
            stroke="url(#laxmiGoldGrad)"
            strokeWidth="3"
            strokeDasharray="110 75 40 75"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="laxmiGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
        </svg>

        {/* Emblem */}
        <div
          className={`relative z-10 flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border border-amber-500/30 bg-[#FAF7F2] p-2.5 shadow-md ${
            variant === 'coin' ? 'laxmi-coin-spin' : ''
          }`}
        >
          <img
            src={src}
            alt="Laxmi Sri Art Jewellers"
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      {label && (
        <p className="mt-4 text-center font-serif text-sm sm:text-base font-medium tracking-wide text-stone-700">
          {label}
        </p>
      )}
    </div>
  );
}