import React from 'react';

const S = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    style={{ flex: 'none', verticalAlign: '-3px' }}>{children}</svg>
);

export const PinIcon = () => (
  <S><path d="M12 21s-7-5.3-7-11a7 7 0 1 1 14 0c0 5.7-7 11-7 11Z" /><circle cx="12" cy="10" r="2.6" /></S>
);

export const BedIcon = () => (
  <S><path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6" /><path d="M3 18h18" /><path d="M3 21v-3m18 3v-3" /><path d="M7 10V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3" /></S>
);

export const BathIcon = () => (
  <S><path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Z" /><path d="M6 12V5a2 2 0 0 1 4 0" /><path d="M7 21l-1 1m11-1 1 1" /></S>
);

export const AreaIcon = () => (
  <S><rect x="4" y="4" width="16" height="16" rx="1.5" /><path d="M9 4v3M4 9h3m10 6v3m-6 3h3" /></S>
);
