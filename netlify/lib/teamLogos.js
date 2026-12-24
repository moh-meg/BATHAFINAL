const KNOWN_LOGO_FILENAMES = [
  'Arsenal.png',
  'Aston Villa.png',
  'BIRMINGHAM.PNG',
  'BLACKBURN.png',
  'BOURNMOUTH.png',
  'BRENTDORD.png',
  'BRISTOL.PNG',
  'BURNLEY.png',
  'Brighton.png',
  'CARDIFF.PNG',
  'CRY PALAS.png',
  'Chelsea.png',
  'Coventry City.png',
  'DERBY COUNTY.png',
  'FORREST.png',
  'Hull City.png',
  'Ipswich Town.png',
  'LIVERPOOL.png',
  'MIDDLESBROUGH.PNG',
  'MILLWAL.PNG',
  'NORWICH.png',
  'Newcastle.png',
  'PRESTON.PNG',
  'QPR.png',
  'SHEFFILED.png',
  'SOUTHAMPTON.PNG',
  'STOCK CITY.png',
  'SUNDARLAND.png',
  'SWANSEA CITY.png',
  'WEST BROM.png',
  'WOLVES.png',
  'Watford.png',
  'bolton.PNG',
  'everton.png',
  'fulham.png',
  'leeds.png',
  'man city.png',
  'man utd.png',
  'spurs.png',
  'west ham.png',
  'اولاد الدليل.png',
  'اولاد الزيبان.png',
  'اولاد زبانة.png',
  'بني مزاب.png',
];

const LOGO_LOOKUP_BY_KEY = new Map(
  KNOWN_LOGO_FILENAMES.map((filename) => [
    filename
      .replace(/\.[^.]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase(),
    filename,
  ]),
);

export function resolveExactTeamLogoUrl(teamName) {
  const trimmed = typeof teamName === 'string' ? teamName.trim() : '';
  if (!trimmed) {
    return '';
  }
  const normalizedKey = trimmed.replace(/\s+/g, ' ').toLowerCase();
  const matchedFilename = LOGO_LOOKUP_BY_KEY.get(normalizedKey);
  if (matchedFilename) {
    return `/logos/${encodeURIComponent(matchedFilename)}`;
  }
  return `/logos/${encodeURIComponent(trimmed)}.png`;
}

export function hasKnownTeamLogo(teamName) {
  const trimmed = typeof teamName === 'string' ? teamName.trim() : '';
  if (!trimmed) {
    return false;
  }
  const normalizedKey = trimmed.replace(/\s+/g, ' ').toLowerCase();
  return LOGO_LOOKUP_BY_KEY.has(normalizedKey);
}
