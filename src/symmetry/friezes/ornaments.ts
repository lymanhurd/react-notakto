// Ornamental tiles for frieze patterns, drawn as strokes in the same 100 × 100 cells as the letters,
// with the middle line of the strip at y = 50. Tiles meant to join up (zigzags, waves, stems) meet
// the cell edges at matching heights, so a row of them reads as one continuous border.
// Each tile's own symmetries are given as a letter category (see CATEGORIES in letters.ts).

export const ORNAMENTS: Record<string, { path: string; category: string }> = {
  wave: { path: 'M0 90 L100 90 M0 76 C28 76 30 22 60 20 C84 18 92 44 76 50 C64 54 58 42 67 37 M86 46 C92 62 94 76 100 76', category: 'e' },
  key: { path: 'M15 85 L85 85 L85 15 L15 15 L15 68 L68 68 L68 32 L32 32 L32 51 L51 51', category: 'e' },
  palmette: { path: 'M50 80 Q59 44.8 50 16 Q41 44.8 50 80 Z M50 80 Q44.3 47.6 26.4 27 Q29.7 54.1 50 80 Z M50 80 Q70.3 54.1 73.6 27 Q55.7 47.6 50 80 Z M50 80 Q34.3 57.7 13.2 49.1 Q25.3 68.4 50 80 Z M50 80 Q74.7 68.4 86.8 49.1 Q65.7 57.7 50 80 Z M50 80 Q32.2 69.4 15.1 71.3 Q29.3 81 50 80 Z M50 80 Q70.7 81 84.9 71.3 Q67.8 69.4 50 80 Z M0 88 L100 88 M30 88 Q50 72 70 88', category: 'ev' },
  lotus: { path: 'M0 88 L100 88 M50 86 Q58 57.4 50 34 Q42 57.4 50 86 Z M50 86 C30 70 18 50 22 18 M50 86 C70 70 82 50 78 18', category: 'ev' },
  egg: { path: 'M0 12 L100 12 M8 12 L8 40 A42 46 0 0 0 92 40 L92 12 M50 18 C30 18 26 40 30 52 C34 64 44 72 50 72 C56 72 66 64 70 52 C74 40 70 18 50 18 Z', category: 'ev' },
  dart: { path: 'M0 12 L100 12 M50 12 L50 70 M38 58 L50 82 L62 58 Z', category: 'ev' },
  laurel: { path: 'M0 50 L100 50 M18 50 Q44.5 42.2 53.2 20.4 Q30.3 25.3 18 50 Z M18 50 Q30.3 74.7 53.2 79.6 Q44.5 57.8 18 50 Z M56 50 Q79.3 43.5 86.6 24.3 Q66.4 28.2 56 50 Z M56 50 Q66.4 71.8 86.6 75.7 Q79.3 56.5 56 50 Z', category: 'eh' },
  volute: { path: 'M40 50 L100 50 M0 50 L40 50 M40 50 C40 30 60 14 76 22 C88 28 84 42 72 40 C64 38 66 30 72 30 M40 50 C40 70 60 86 76 78 C88 72 84 58 72 60 C64 62 66 70 72 70', category: 'eh' },
  sSpiral: { path: 'M28 52 L27.6 52.3 L27.2 52.5 L26.7 52.6 L26.1 52.6 L25.5 52.5 L24.8 52.3 L24.2 51.9 L23.7 51.4 L23.2 50.8 L22.8 50 L22.6 49.1 L22.5 48.2 L22.6 47.2 L22.8 46.2 L23.2 45.2 L23.8 44.3 L24.6 43.4 L25.6 42.7 L26.7 42.1 L28 41.7 L29.4 41.5 L30.8 41.5 L32.2 41.7 L33.6 42.2 L35 43 L36.3 44 L37.4 45.2 L38.3 46.6 L39 48.3 L39.5 50 L39.7 51.8 L39.5 53.7 L39.1 55.7 L38.3 57.5 L37.3 59.3 L35.9 60.8 L34.2 62.2 L32.3 63.3 L30.2 64.2 L28 64.7 L25.7 64.8 L23.3 64.6 L20.9 63.9 L18.6 62.9 L16.5 61.5 L14.6 59.7 L13 57.7 L11.6 55.3 L10.7 52.7 L10.2 50 L10.1 47.2 L10.4 44.3 L11.3 41.5 L12.5 38.8 L14.3 36.3 L16.4 34 L18.9 32.1 L21.7 30.6 L24.8 29.6 L28 29 L72 71 L75.2 70.4 L78.3 69.4 L81.1 67.9 L83.6 66 L85.7 63.7 L87.5 61.2 L88.7 58.5 L89.6 55.7 L89.9 52.8 L89.8 50 L89.3 47.3 L88.4 44.7 L87 42.3 L85.4 40.3 L83.5 38.5 L81.4 37.1 L79.1 36.1 L76.7 35.4 L74.3 35.2 L72 35.3 L69.8 35.8 L67.7 36.7 L65.8 37.8 L64.1 39.2 L62.7 40.7 L61.7 42.5 L60.9 44.3 L60.5 46.3 L60.3 48.2 L60.5 50 L61 51.7 L61.7 53.4 L62.6 54.8 L63.7 56 L65 57 L66.4 57.8 L67.8 58.3 L69.2 58.5 L70.6 58.5 L72 58.3 L73.3 57.9 L74.4 57.3 L75.4 56.6 L76.2 55.7 L76.8 54.8 L77.2 53.8 L77.4 52.8 L77.5 51.8 L77.4 50.9 L77.2 50 L76.8 49.2 L76.3 48.6 L75.8 48.1 L75.2 47.7 L74.5 47.5 L73.9 47.4 L73.3 47.4 L72.8 47.5 L72.4 47.7 L72 48', category: 'er' },
  oval: { path: 'M0 50 L100 50 M14 50 A36 20 0 1 1 86 50 A36 20 0 1 1 14 50 Z', category: 'all' },
  reel: { path: 'M0 50 L100 50 M38 28 L38 72 M62 28 L62 72 M38 28 A6 22 0 0 0 38 72 M62 28 A6 22 0 0 1 62 72 M38 28 A6 22 0 0 1 38 72 M62 28 A6 22 0 0 0 62 72', category: 'all' },
  ring: { path: 'M0 50 L20 50 M80 50 L100 50 M20 50 A30 30 0 1 1 80 50 A30 30 0 1 1 20 50 Z M43 34 L57 34 L57 43 L66 43 L66 57 L57 57 L57 66 L43 66 L43 57 L34 57 L34 43 L43 43 Z', category: 'all' },
  leaf: { path: 'M0 50 L100 50 M25 50 Q35 12 82 14 Q68 46 25 50 Z', category: 'e' },
  crest: { path: 'M0 50 C30 0, 70 0, 100 50', category: 'ev' },
  zig: { path: 'M0 82 L100 18', category: 'er' },
  battlement: { path: 'M0 78 L50 78 L50 22 L100 22', category: 'er' },
};
