// src/components/common/ChristmasOverlay.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';

const STORAGE_KEY = 'fitgo_christmas_effect';

interface SnowParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
}

const BULB_COLORS = ['#EF4444', '#FBBF24', '#FEF3C7', '#22C55E', '#F87171', '#F59E0B'];
const BULB_COUNT = 26;

const ChristmasOverlay: React.FC = () => {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const toggleEffect = () => {
    setEnabled((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const setCanvasSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setCanvasSize();

    const flakeCount = width < 768 ? 42 : 78;
    const flakes: SnowParticle[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.2 + Math.random() * 2.8,
      speedY: 0.45 + Math.random() * 1.15,
      driftX: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.28 + Math.random() * 0.58,
    }));

    let tick = 0;

    const render = () => {
      if (document.hidden) {
        animationFrameId = window.requestAnimationFrame(render);
        return;
      }

      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.y += flake.speedY;
        flake.x += Math.sin(tick + flake.phase) * flake.driftX;

        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 250, ${flake.opacity})`;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.45)';
        ctx.shadowBlur = flake.radius > 2.6 ? 6 : 2;
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);
    window.addEventListener('resize', setCanvasSize);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', setCanvasSize);
    };
  }, [enabled]);

  return (
    <>
      {enabled && (
        <>
          {/* Guirnalda sutil de luces navideñas en borde superior */}
          <div className="christmas-garland" aria-hidden="true">
            {Array.from({ length: BULB_COUNT }).map((_, i) => {
              const color = BULB_COLORS[i % BULB_COLORS.length];
              return (
                <span
                  key={i}
                  className="christmas-bulb"
                  style={{
                    backgroundColor: color,
                    boxShadow: `0 0 8px ${color}, 0 0 16px ${color}`,
                    animationDelay: `${(i % 6) * 0.45}s`,
                  }}
                />
              );
            })}
          </div>

          {/* Nieve animada en Canvas */}
          <canvas
            ref={canvasRef}
            className="christmas-snow-canvas"
            aria-hidden="true"
          />
        </>
      )}

      {/* Botón flotante discreto para activar / desactivar efecto */}
      <button
        type="button"
        onClick={toggleEffect}
        className={`christmas-toggle-btn ${enabled ? 'is-active' : ''}`}
        title={enabled ? 'Desactivar efecto de Navidad' : 'Activar efecto de Navidad'}
        aria-pressed={enabled}
      >
        <Snowflake size={15} />
        <span>{enabled ? 'Navidad ON' : 'Navidad OFF'}</span>
      </button>
    </>
  );
};

export default ChristmasOverlay;

