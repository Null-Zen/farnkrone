// Von Hand gezeichnete Zeichen, 12 × 12 Punkte. Buchstaben stehen für Farbnummern der Palette.
const FARBE = { '.': 255, w: 11, g: 34, h: 35, o: 33, d: 31, r: 22, R: 23, b: 9, B: 7, t: 18, k: 0, v: 37 };
module.exports.ZEICHEN = {
  schildwurf: ['............', '.gggggggggg.', '.goooooooog.', '.goohwwhoog.', '.goohwwhoog.', '.gwwwwwwwwg.', '.goohwwhoog.', '.goohwwhoog.', '..gohwwhog..', '..goohhoog..', '...ggoogg...', '.....gg.....'],
  boden: ['.....w......', '..w..h..w...', '..h..g..h...', '..g.wg..g.w.', '..g.hg..g.h.', '..g.gg..g.g.', '.....g......', '..gggggggg..', '.go......og.', '.g..oooo..g.', '.go......og.', '..gggggggg..'],
  lanze: ['........wwww', '.......whhhw', '.......whhhw', '.......whhhw', '......gwwww.', '.....og.....', '..h.og......', '...og...h...', '..og........', '.og..h......', 'og..........', 'o...........'],
  aura: ['...tttttt...', '..t......t..', '.t...ww...t.', 't...wbbw...t', 't..wbbbbw..t', 't..wbbbbw..t', 't..wbbbbw..t', 't...wbbw...t', 't....ww....t', '.t........t.', '..t......t..', '...tttttt...'],
  klinge: ['..........ww', '.........wbw', '........wbw.', '.......wbw..', '......wbw...', '.....wbw....', '.o..wbw.....', '.oowbw......', '..oow.......', '..doo.......', '.d..oo......', 'd...........'],
  leben: ['............', '..rrr..rrr..', '.rRRRrrrrrr.', '.rRwRrrrrrr.', '.rRRrrrrrrr.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....', '............', '............'],
  sprint: ['............', '.b...ww.....', '......www...', 'bbb....www..', '........www.', '.bb.wwwwwwww', '....wwwwwwww', 'bbb.....www.', '.......www..', '.b....www...', '.....ww.....', '............'],
  plus: ['............', '............', '.....BB.....', '.....BB.....', '.....BB.....', '..BBBBBBBB..', '..BBBBBBBB..', '.....BB.....', '.....BB.....', '.....BB.....', '............', '............']
};
module.exports.alsBild = z => ({ b: z[0].length, h: z.length, ax: z[0].length >> 1, ay: z.length >> 1, i: z.flatMap(l => [...l].map(c => FARBE[c])) });
// Heilkugel
module.exports.ZEICHEN.kugel = ['..kkkkk..', '.krrrrrk.', 'krRRrrrrk', 'krRwRrrrk', 'krRRrrrrk', 'krrrrrrrk', 'krrrrrrrk', '.krrrrrk.', '..kkkkk..'];
