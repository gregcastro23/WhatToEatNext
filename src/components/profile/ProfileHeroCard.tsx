'use client';

import React from 'react';
import type { NatalChart } from '@/types/natalChart';
import { formatBirthCoordinatesSummary } from '@/utils/astrology/birthDisplay';
import { extractPlanetaryPositions } from '@/utils/astrology/chartDataUtils';

interface ProfileHeroCardProps {
  userName: string;
  email: string;
  natalChart: NatalChart;
  /** Operators (admin role plus an allowlisted email) are the only tier left. */
  isOperator: boolean;
  onEditProfile: () => void;
  onOpenSettings: () => void;
}

const SIGN_SYMBOLS: Record<string, string> = {
  aries: '\u2648', taurus: '\u2649', gemini: '\u264A', cancer: '\u264B',
  leo: '\u264C', virgo: '\u264D', libra: '\u264E', scorpio: '\u264F',
  sagittarius: '\u2650', capricorn: '\u2651', aquarius: '\u2652', pisces: '\u2653',
};

function formatDeg(position: number | undefined): string {
  if (!position || position <= 0) return '';
  const degInSign = position % 30;
  const deg = Math.floor(degInSign);
  const min = Math.round((degInSign - deg) * 60);
  return `${deg}\u00B0${min}\u2032`;
}

function CosmicSigil({ natalChart }: { natalChart: NatalChart }): React.JSX.Element {
  const el = natalChart.elementalBalance;
  const elements = [
    { name: 'Fire', value: el.Fire, color: '#ef4444', angle: -90 },
    { name: 'Air', value: el.Air, color: '#a78bfa', angle: 0 },
    { name: 'Water', value: el.Water, color: '#60a5fa', angle: 90 },
    { name: 'Earth', value: el.Earth, color: '#34d399', angle: 180 },
  ];
  const r = 32;
  const cx = 44;
  const cy = 44;

  return (
    <svg width="88" height="88" viewBox="0 0 88 88" className="flex-shrink-0">
      <defs>
        <radialGradient id="sigil-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(139,92,246,0.2)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r="42" fill="url(#sigil-bg)" />
      <circle cx={cx} cy={cy} r="36" fill="rgba(15,15,20,0.7)" stroke="rgba(139,92,246,0.2)" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(139,92,246,0.12)" strokeWidth="0.5" />
      {elements.map((elem) => {
        const rad = (elem.angle * Math.PI) / 180;
        const dist = r * Math.min(elem.value * 2.2, 0.95);
        const x = cx + dist * Math.cos(rad);
        const y = cy + dist * Math.sin(rad);
        const size = 3 + elem.value * 10;
        return (
          <g key={elem.name}>
            <circle cx={x} cy={y} r={size + 2} fill={elem.color} opacity={0.1} />
            <circle cx={x} cy={y} r={size} fill={elem.color} opacity={0.8} className="transition-all duration-700" />
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={3} fill="#a78bfa" />
      <circle cx={cx} cy={cy} r={1.5} fill="white" opacity="0.9" />
    </svg>
  );
}

function HeroBigThreeGrid({ natalChart }: { natalChart: NatalChart }): React.JSX.Element {
  const natalPositions = extractPlanetaryPositions(natalChart);
  const sunSign = (natalPositions.Sun ?? '') as string;
  const moonSign = (natalPositions.Moon ?? '') as string;
  const { ascendant } = natalChart;
  const sunPlanet = natalChart.planets.find((p) => p.name === 'Sun');
  const moonPlanet = natalChart.planets.find((p) => p.name === 'Moon');
  const ascPlanet = natalChart.planets.find((p) => p.name === 'Ascendant');

  const items = [
    { label: 'Sun', sign: sunSign, pos: sunPlanet?.position, sub: 'Solar', labelCls: 'group-hover/planet:text-amber-400', symCls: 'text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.6)]', textCls: 'group-hover/planet:text-amber-50' },
    { label: 'Moon', sign: moonSign, pos: moonPlanet?.position, sub: 'Lunar', labelCls: 'group-hover/planet:text-blue-400', symCls: 'text-blue-400 drop-shadow-[0_0_15px_rgba(59,130,246,0.6)]', textCls: 'group-hover/planet:text-blue-50' },
    { label: 'Rising', sign: ascendant, pos: ascPlanet?.position, sub: 'Horizon', labelCls: 'group-hover/planet:text-purple-400', symCls: 'text-purple-400 drop-shadow-[0_0_15px_rgba(167,139,250,0.6)]', textCls: 'group-hover/planet:text-purple-50' },
  ];

  return (
    <div className="flex-1 grid grid-cols-3 gap-8">
      {items.map((item) => (
        <div key={item.label} className="group/planet">
          <div className={`text-white/20 text-[9px] font-black uppercase tracking-[0.3em] mb-2 transition-colors ${item.labelCls}`}>{item.label}</div>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl group-hover/planet:scale-110 transition-transform duration-500 ${item.symCls}`}>
              {SIGN_SYMBOLS[item.sign.toLowerCase()] ?? ''}
            </span>
            <span className={`text-white font-black capitalize text-2xl tracking-tighter transition-colors ${item.textCls}`}>{item.sign}</span>
          </div>
          <div className="text-white/20 font-mono text-[10px] mt-1.5 tracking-tighter opacity-70">{formatDeg(item.pos)} {item.sub}</div>
        </div>
      ))}
    </div>
  );
}

function BirthCoordinatesStrip({ natalChart, onEditProfile }: { natalChart: NatalChart; onEditProfile: () => void }): React.JSX.Element {
  const birthSummary = formatBirthCoordinatesSummary(natalChart.birthData);
  return (
    <div
      data-testid="birth-coordinates-summary-strip"
      className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/70"
    >
      {birthSummary.dateLabel && <span className="font-semibold text-white/85">{birthSummary.dateLabel}</span>}
      {birthSummary.timeLabel && <span className="font-mono text-white/75">{birthSummary.timeLabel}</span>}
      {birthSummary.locationLabel ? (
        <span className="text-purple-200 font-medium">{birthSummary.locationLabel}</span>
      ) : (
        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-500/25 transition-colors"
        >
          Set birth city
        </button>
      )}
      {birthSummary.timezoneWithOffsetLabel && (
        <span className="ml-auto rounded-lg bg-purple-500/15 border border-purple-400/25 px-2.5 py-0.5 font-mono text-[11px] text-purple-200">
          {birthSummary.timezoneWithOffsetLabel}
        </span>
      )}
    </div>
  );
}

export const ProfileHeroCard: React.FC<ProfileHeroCardProps> = ({
  userName,
  email: _email,
  natalChart,
  isOperator,
  onEditProfile,
  onOpenSettings,
}) => (
  <div className="glass-card-premium rounded-[3.5rem] overflow-hidden border-white/10 shadow-3xl group">
    <div className="p-8 md:p-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[40%] h-[60%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse transition-all duration-1000" />
      <div className="absolute bottom-0 left-0 w-[30%] h-[40%] bg-amber-600/5 blur-[100px] rounded-full transition-all duration-700" />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-5 mb-2">
              <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter alchm-gradient-text">{userName}</h1>
              <span className={`text-[10px] font-black px-4 py-1 rounded-full uppercase tracking-[0.3em] ${isOperator ? 'bg-amber-400 text-amber-950 shadow-[0_0_20px_rgba(251,191,36,0.5)]' : 'glass-base text-white/40 border border-white/10'}`}>
                {isOperator ? 'Admin' : 'Initiate'}
              </span>
            </div>
            <p className="text-white/25 text-[10px] font-black tracking-[0.4em] uppercase opacity-80 flex items-center gap-2">
              <span className="w-8 h-px bg-white/10" />
              Alchemical Identity Profile
            </p>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onEditProfile} className="px-6 py-2.5 glass-base text-white/70 rounded-full hover:bg-white/10 hover:text-white transition-all text-[10px] font-black uppercase tracking-[0.25em] border border-white/10">
              Edit Birth Chart
            </button>
            <button type="button" onClick={onOpenSettings} className="p-3 glass-base text-white/30 rounded-full hover:bg-white/10 hover:text-white transition-all border border-white/5" title="Settings" aria-label="Open settings">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-12">
          <div className="animate-slow-spin hover:pause transition-all hover:scale-110 duration-700 cursor-help"><CosmicSigil natalChart={natalChart} /></div>
          <HeroBigThreeGrid natalChart={natalChart} />
        </div>
        <BirthCoordinatesStrip natalChart={natalChart} onEditProfile={onEditProfile} />
        <div className="flex flex-wrap gap-4 mt-8 pt-6 border-t border-white/5">
          <span className="text-[9px] font-black px-5 py-2 rounded-full glass-base text-white/40 border border-white/10 uppercase tracking-[0.3em] hover:bg-white/10 hover:text-white transition-all cursor-default">ELEMENT: {natalChart.dominantElement}-DOMINANT</span>
          <span className="text-[9px] font-black px-5 py-2 rounded-full glass-base text-white/40 border border-white/10 uppercase tracking-[0.3em] hover:bg-white/10 hover:text-white transition-all cursor-default">MODALITY: {natalChart.dominantModality.toUpperCase()}</span>
        </div>
      </div>
    </div>
  </div>
);
