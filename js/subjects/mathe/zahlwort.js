const EINER = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
const TEENS = { 16: 'sechzehn', 17: 'siebzehn' };

function unter100(n) {
  if (n === 1) return 'eins';
  if (n <= 12) return EINER[n];
  if (n < 20) return TEENS[n] ?? EINER[n - 10] + 'zehn';
  const e = n % 10;
  return (e ? EINER[e] + 'und' : '') + ZEHNER[Math.floor(n / 10)];
}

export function zahlwort(n) {
  if (n === 1000) return 'eintausend';
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return (h ? EINER[h] + 'hundert' : '') + (rest ? unter100(rest) : '');
}
