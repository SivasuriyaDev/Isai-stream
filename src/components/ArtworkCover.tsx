import React, { useEffect, useState } from 'react';
import { Disc3, Heart, History, Music2 } from 'lucide-react';

interface ArtworkCoverProps {
  src: string;
  alt: string;
  className?: string;
}

const SVG_THEMES: Record<string, { bg: string; accent: string; icon?: 'heart' | 'history' | 'disc' }> = {
  'svg:liked': {
    bg: 'linear-gradient(135deg, #450AF5 0%, #8E8EE5 55%, #C4EFD9 100%)',
    accent: '#FFFFFF',
    icon: 'heart',
  },
  'svg:recent': {
    bg: 'linear-gradient(135deg, #065F46 0%, #10B981 100%)',
    accent: '#FFFFFF',
    icon: 'history',
  },
  'svg:rose': {
    bg: 'linear-gradient(135deg, #4C0519 0%, #BE123C 55%, #FB7185 100%)',
    accent: '#FFE4E6',
    icon: 'disc',
  },
  'svg:ocean': {
    bg: 'linear-gradient(135deg, #0F172A 0%, #0369A1 60%, #38BDF8 100%)',
    accent: '#E0F2FE',
    icon: 'disc',
  },
  'svg:amber': {
    bg: 'linear-gradient(135deg, #271504 0%, #B45309 60%, #F59E0B 100%)',
    accent: '#FEF3C7',
    icon: 'disc',
  },
  'svg:indigo': {
    bg: 'linear-gradient(135deg, #1E1B4B 0%, #4338CA 60%, #818CF8 100%)',
    accent: '#E0E7FF',
    icon: 'disc',
  },
};

export const ArtworkCover: React.FC<ArtworkCoverProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src.startsWith('svg:')) {
    const theme = SVG_THEMES[src] || SVG_THEMES['svg:indigo'];
    const Icon =
      theme.icon === 'heart' ? Heart : theme.icon === 'history' ? History : Disc3;
    return (
      <div
        role="img"
        aria-label={alt}
        style={{ background: theme.bg }}
        className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}
      >
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_25%,white,transparent_60%)]" />
        <Icon
          className="w-[42%] h-[42%] drop-shadow-md"
          style={{ color: theme.accent }}
          fill={theme.icon === 'heart' ? theme.accent : 'none'}
        />
      </div>
    );
  }

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-[#282828] to-[#141414] text-[#1DB954] ${className}`}
      >
        <Music2 className="w-[40%] h-[40%]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
};

export function useDominantColor(src: string | undefined, fallbackColor = '#1B5E3A'): string {
  const [color, setColor] = useState(fallbackColor);

  useEffect(() => {
    setColor(fallbackColor);
    if (!src || src.startsWith('svg:') || typeof document === 'undefined') return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const pr = data[i];
          const pg = data[i + 1];
          const pb = data[i + 2];
          // Skip near-black / near-white pixels for richer album tint
          const lum = (pr + pg + pb) / 3;
          if (lum > 24 && lum < 225) {
            r += pr;
            g += pg;
            b += pb;
            count++;
          }
        }
        if (count > 0) {
          const avgR = Math.round(r / count);
          const avgG = Math.round(g / count);
          const avgB = Math.round(b / count);
          setColor(`rgb(${avgR}, ${avgG}, ${avgB})`);
        }
      } catch {
        // Canvas tainted or unsupported; keep fallback
      }
    };

    return () => {
      cancelled = true;
    };
  }, [src, fallbackColor]);

  return color;
}
