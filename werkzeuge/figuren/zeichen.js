// Von Hand gezeichnete Zeichen, 12 × 12 Punkte. Jeder Buchstabe steht für eine Farbe.
const FARBE = { '.': -1, w: 0xf4f6ff, g: 0xffd060, h: 0xfff0a8, o: 0xe8a83c, d: 0x8a5428, r: 0xc23a46, R: 0xe85a50, b: 0x9ba8d0, B: 0x585d92, t: 0x6bf0c8, k: 0x0d0b1e, v: 0xb070f0 };
module.exports.ZEICHEN = {
  schildwurf: ['............', '.gggggggggg.', '.goooooooog.', '.goohwwhoog.', '.goohwwhoog.', '.gwwwwwwwwg.', '.goohwwhoog.', '.goohwwhoog.', '..gohwwhog..', '..goohhoog..', '...ggoogg...', '.....gg.....'],
  boden: ['.....w......', '..w..h..w...', '..h..g..h...', '..g.wg..g.w.', '..g.hg..g.h.', '..g.gg..g.g.', '.....g......', '..gggggggg..', '.go......og.', '.g..oooo..g.', '.go......og.', '..gggggggg..'],
  lanze: ['........wwww', '.......whhhw', '.......whhhw', '.......whhhw', '......gwwww.', '.....og.....', '..h.og......', '...og...h...', '..og........', '.og..h......', 'og..........', 'o...........'],
  aura: ['...tttttt...', '..t......t..', '.t...ww...t.', 't...wbbw...t', 't..wbbbbw..t', 't..wbbbbw..t', 't..wbbbbw..t', 't...wbbw...t', 't....ww....t', '.t........t.', '..t......t..', '...tttttt...'],
  klinge: ['..........ww', '.........wbw', '........wbw.', '.......wbw..', '......wbw...', '.....wbw....', '.o..wbw.....', '.oowbw......', '..oow.......', '..doo.......', '.d..oo......', 'd...........'],
  hammer: ['....bbbbbb..', '...bwwwwwBb.', '...bwwwwwBb.', '...gbbbbbbg.', '....bBBBBb..', '......dd....', '......od....', '......dd....', '......od....', '......dd....', '......od....', '......gg....'],
  kraft: ['.....hh.....', '..h..hh..h..', '...h.hh.h...', '....wwww....', 'hh.wwwwww.hh', 'hhhwwwwwwhhh', 'hhhwwwwwwhhh', 'hh.wwwwww.hh', '....wwww....', '...h.hh.h...', '..h..hh..h..', '.....hh.....'],
  nachhall: ['...gggggg...', '..g......g..', '.g..gggg..g.', 'g..g....g..g', 'g.g..hh..g.g', 'g.g.hwwh.g.g', 'g.g.hwwh.g.g', 'g.g..hh..g.g', 'g..g....g..g', '.g..gggg..g.', '..g......g..', '...gggggg...'],
  segen: ['....gggg....', '...g....g...', '....gggg....', '............', '..rrr..rrr..', '.rRRRrrrrrr.', '.rRwRrrrrrr.', '.rRRrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....'],
  tanz: ['.........ww.', '..b.....wbw.', '.b.....wbw..', 'b.....wbw...', 'b..o.wbw..b.', 'b..oobw....b', '.b..oo.....b', '..bd.oo....b', '..d.......b.', '.........b..', '..b....bb...', '...bbbb.....'],
  parade: ['..w......r..', '..ww....rr..', '..wbw..rrr..', '...wbw.dd...', '....wbwd....', '.....wbw....', '....hhwbw...', '...h.h.wbw..', '..h..h..wbo.', '........ooo.', '.........odo', '...........d'],
  wirbel: ['...wwwww....', '.ww.....ww..', '.w........w.', 'w...bbb...w.', 'w..b...b...w', 'w..b.g.b...w', 'w..b...bb..w', '....bbb....w', 'w.........w.', 'ww.......ww.', 'www....www..', '...wwww.....'],
  beben: ['............', '..w.........', '..w...w.....', '..ww..w...w.', '.wBw.ww..ww.', '.wBwwBw.wBw.', 'oBBBwBBwBBBo', 'dddddddddddd', '.d.dd.d.dd.d', '..d..dd..d..', '...d..d.d...', '............'],
  anlauf: ['............', '......bbbb..', 'bb...bwwwwb.', '.....bwwwwb.', '.bbb.gbbbbg.', '......bBBb..', 'bb.....dd...', '......od....', '.bbb..dd....', '.....od.....', 'bb...dd.....', '....gg......'],
kegel: ['.w..........', '.ww....ww...', '..ww..wwww..', 'h.www..wwww.', '.h.wwww.wwww', 'h...wwwwwwww', '.hh..wwwwwww', '......wwwww.', '.......www..', 'oooooooooooo', 'dddddddddddd', '............'],
  leben: ['............', '..rrr..rrr..', '.rRRRrrrrrr.', '.rRwRrrrrrr.', '.rRRrrrrrrr.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....', '............', '............'],
  sprint: ['............', '.b...ww.....', '......www...', 'bbb....www..', '........www.', '.bb.wwwwwwww', '....wwwwwwww', 'bbb.....www.', '.......www..', '.b....www...', '.....ww.....', '............'],
  licht: ['............', '.......hh...', '......hwwh..', '.gg...hwwh..', 'gggg...hh...', '.gggg.hhhh..', 'ggggghwwwwh.', '.gggghwwwwh.', 'ggggg.hwwh..', '.gg...h..h..', '.....hh..hh.', '............'],
  atem: ['....hhhh....', '..hh....hh..', '............', '.ww......ww.', 'wwww.rr.wwww', 'wbwwrRRrwwbw', 'wbbwrwRrwbbw', '.wbwrRrrwbw.', '..wwrrrrww..', '....rrrr....', '.....rr.....', '............'],
  plus: ['............', '............', '.....BB.....', '.....BB.....', '.....BB.....', '..BBBBBBBB..', '..BBBBBBBB..', '.....BB.....', '.....BB.....', '.....BB.....', '............', '............']
};
module.exports.alsBild = z => ({ b: z[0].length, h: z.length, ax: z[0].length >> 1, ay: z.length >> 1, i: z.flatMap(l => [...l].map(c => FARBE[c])) });
// Heilkugel
module.exports.ZEICHEN.kugel = ['..kkkkk..', '.krrrrrk.', 'krRRrrrrk', 'krRwRrrrk', 'krRRrrrrk', 'krrrrrrrk', 'krrrrrrrk', '.krrrrrk.', '..kkkkk..'];
