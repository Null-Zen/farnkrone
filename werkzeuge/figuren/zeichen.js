// Von Hand gezeichnete Zeichen, 12 × 12 Punkte. Jeder Buchstabe steht für eine Farbe.
const FARBE = { '.': -1, w: 0xf4f6ff, g: 0xffd060, h: 0xfff0a8, o: 0xe8a83c, d: 0x8a5428, r: 0xc23a46, R: 0xe85a50, b: 0x9ba8d0, B: 0x585d92, k: 0x0d0b1e, f: 0xff8a3c, y: 0xffe06a, n: 0x9be564, N: 0x3f8a3c, c: 0x7fd4ff, p: 0xd6a2ff, l: 0xb17c44 };
module.exports.ZEICHEN = {
  glutklinge: ['..........ww', '.........wyw', '........wyw.', '...f...wyw..', '..fyf.wyw...', '..fyfwyw....', '.fywfyw.....', '.fyyffo.....', '..fffoo.....', '...doo......', '..d..o......', '.d..........'],
  funkenschlag: ['.....y......', '..f..y..f...', '...f.y.f....', '....fwf.....', 'yy.fwwwf.yy.', '..yywwwyy...', 'yy.fwwwf.yy.', '....fwf.....', '...f.y.f....', '..f..y..f...', '.....y......', '............'],
  feuerspur: ['............', '........f...', '.......ff...', '....f..fyf..', '...ff.fyyf..', '.f.fyf.fyyff', 'ff.fyyffywyf', 'fyffywyfywyf', 'fywyfwyfyyyf', '.fyyfyyf.ff.', '..ff.ff.....', '............'],
  esse: ['...f..f..f..', '..fyffyffy..', '.fy......yf.', '.f...ww...f.', 'fy..wwww..yf', '.f..wbbw..f.', 'fy..wbbw..yf', '.f..wwww..f.', 'fy...ww...yf', '.fy......yf.', '..yffyffyf..', '...f..f..f..'],
  weissglut: ['f....ff....f', '.f..fyyf..f.', '..ffyyyyff..', '..fyywwyyf..', '.fyywwwwyyf.', 'fyywwwwwwyyf', 'fyywwwwwwyyf', '.fyywwwwyyf.', '..fyywwyyf..', '..ffyyyyff..', '.f..fyyf..f.', 'f....ff....f'],
  haertung: ['............', '.bbbbbbbbbb.', '.bwwwwbbbBb.', '.bwwwwbbbBb.', '.bwwffffbBb.', '.bwffyyffBb.', '.bwffyyffBb.', '.bbwffffBBb.', '..bwwbbBBb..', '..bbwbbBBb..', '...bbbBBb...', '.....bb.....'],
  adlerauge: ['............', '............', '...NNNNNN...', '..NnnnnnnN..', '.NnwwyywwnN.', 'NnwwyykywwnN', 'NnwwyykywwnN', '.NnwwyywwnN.', '..NnnnnnnN..', '...NNNNNN...', '............', '............'],
  faehrte: ['............', '...nn..nn...', '..nnn..nnn..', '..nnn..nnn..', '.n.nn..nn.n.', 'nnn......nnn', 'nnn.nnnn.nnn', '.n.nnnnnn.n.', '..nnnnnnnn..', '..nnnNNnnn..', '...nn..nn...', '............'],
  falkenstoss: ['w...........', '.ww.....l...', '..lww..ll...', '..lllwlll...', '...lllll....', '....lwwll...', '...llwwwll..', '..lll.wwwl..', '.ll....wwyy.', '.l......yky.', '..........y.', '............'],
  schwarm: ['l.....l.....', '.ll.ll......', '..lwl...n..n', '...l....nnnn', '.........nn.', '.n....n.....', '.nn..nn.....', '..nnnn..l..l', '...nn...llll', '.........ww.', '..........l.', '............'],
  jagdfieber: ['............', 'n...n...n...', 'nn..nn..nn..', '.nn..nn..nn.', '..nn..nn..nn', '..nn..nn..nn', '.nn..nn..nn.', 'nn..nn..nn..', 'n...n...n...', '............', '..NNNNNNNN..', '............'],
  erstschlag: ['..........n.', '.........nwn', '........wwn.', '.......wbw..', '......wbw...', '.....wbw....', '.n..wbw.....', '..nwbw......', '...nw.......', '..l.n.......', '.l...n......', 'l...........'],
  rueckenwind: ['.....cccc...', '....c....c..', '.........c..', 'cccccccccc..', '............', 'wwwwwwwwwww.', '...........w', '.......w...w', '........www.', 'cccccc......', '......c.....', '....cc......'],
  boee: ['...cc.......', '....ccc.....', '.....cwcc...', 'cc....cwcc..', '..ccc..cwwc.', '.....cccwwwc', '.....cccwwwc', '..ccc..cwwc.', 'cc....cwcc..', '.....cwcc...', '....ccc.....', '...cc.......'],
  windsprung: ['.....cc.....', '....cccc....', '............', '..cc.ww.cc..', '.cc.wwww.cc.', 'cc.wwccww.cc', 'cc.wwccww.cc', '.cc.wwww.cc.', '..cc.ww.cc..', '............', '....cccc....', '.....cc.....'],
  muehlsturm: ['...wwwww....', '.ww.....ww..', '.w........w.', 'w...ccc...w.', 'w..c...c...w', 'w..c.w.c...w', 'w..c...cc..w', '....ccc....w', 'w.........w.', 'ww.......ww.', 'www....www..', '...wwww.....'],
  fluegel: ['.ww.....cc..', '.www...cccc.', '..www.cccc..', '...wwlccc...', '....wllc....', '.....ll.....', '....cllw....', '...cccwww...', '..cccc.www..', '.cccc...www.', '..cc.....ww.', '............'],
  prallschlag: ['.........BBb', '..c......Bbb', '...c..y..BBb', 'cccww..y.bbB', 'cccwww.yyBBb', 'cccwwwwyybBb', 'cccwww.yyBBb', 'cccww..y.bbB', '...c..y..BBb', '..c......Bbb', '.........BBb', '............'],
  nachklang: ['...pppppp...', '..p......p..', '.p..pppp..p.', 'p..p....p..p', 'p.p..ww..p.p', 'p.p.wwww.p.p', 'p.p.wwww.p.p', 'p.p..ww..p.p', 'p..p....p..p', '.p..pppp..p.', '..p......p..', '...pppppp...'],
  glockenschlag: ['.....gg.....', '....gggg....', '...ghhggo...', '...ghhggo...', '..gghhgggo..', 'p.gghhgggo.p', 'p.gghhgggo.p', '..gghhgggo..', '.gggggggggo.', '.oooooooooo.', '.....gg.....', '............'],
  droehnen: ['..p..p..p...', '.....gg.....', '...ghhggo...', '..gghhgggo..', '..gghhgggo..', '.ggghhggggo.', '.oooooooooo.', '............', 'p.pppppppp.p', '.p...pp...p.', '..pp....pp..', '............'],
  gelaeut: ['p....pp....p', '.p..gggg..p.', '..pghhggop..', '...ghhggo...', 'p.gghhgggo.p', 'pggghhggggop', 'pggghhggggop', 'p.oooooooo.p', '.....gg.....', '..p......p..', '.p..pppp..p.', 'p..........p'],
  andacht: ['.....p......', '....ppp.....', '....pyp.....', '....yyy.....', '.....y......', '....www.....', '....wwbw....', '....wwbw....', '....wwbw....', '....wwbw....', '..ggggggggg.', '...ooooooo..'],
  schutzengel: ['....hhhh....', '..hh....hh..', '............', '.ww......ww.', 'wwww.rr.wwww', 'wbwwrRRrwwbw', 'wbbwrwRrwbbw', '.wbwrRrrwbw.', '..wwrrrrww..', '....rrrr....', '.....rr.....', '............'],
  funkenflug: ['..f.....y...', '.fyf........', '..f...cccc..', '.........cc.', 'ccccccccccc.', '...y........', '..yfy..ccccc', '...y.......c', 'cccccccc..c.', '........c...', '.f....cc..y.', 'fyf......yfy'],
  beutezug: ['...ff..ff...', '..fyf..fyf..', '..ffn..nff..', '.n.nn..nn.n.', 'nfn......nfn', 'nnn.nffn.nnn', '.n.nfyyfn.n.', '..nfyywyfn..', '..nffyyffn..', '...nn..nn...', '............', '............'],
  schmiedeglocke: ['.bbbbbb.....', 'bwwwwwBb....', 'bbbbbbBb.p..', '...dd...pppp', '...od..gg...', '...dd.gggo..', '...od.ghgo..', '...ddgghggo.', '...odgghggo.', '...ddoooooo.', '.......gg...', 'p.p.p.p.p.p.'],
  aufwind: ['.....c......', '....ccc.....', '...c.c.c....', '.....c......', '.l...c...l..', '..l..c..l...', '..ll.w.ll...', '...llwll....', '....lwl.....', '.....w......', '..c.....c...', '............'],
  weckruf: ['.....n......', '..n.nwn.n...', '.....n......', '....gggg....', '...ghhggo...', '..gghhgggo..', '..gghhgggo..', '.gggggggggo.', '.oooooooooo.', 'p....gg....p', '.pp......pp.', '...pppppp...'],
  kirchweih: ['..ggg.......', '.ghhgo..rr..', '.ghogo.rRrr.', '.ghogo.rrrr.', '.gggoo..rr..', '..ooo.......', '...p.ggg....', '..ppghhgo...', '.pppghogo...', '..p.ghogo...', '....gggoo...', '.....ooo....'],
  langklinge: ['..........ww', '.........wbw', '........wbw.', '.......wbw..', '......wbw...', '.....wbw....', '....wbw.....', '.o.wbw......', '.oobw.......', '..oo........', '.d.oo.......', 'd...........'],
  zweitakt: ['.........www', '...www.wwww.', '.wwww.www...', '.www.www....', 'www.www.....', 'ww.www......', 'ww.ww....gg.', 'w..ww...gghg', 'w..w....ghhg', '...w....gggg', '.........gg.', '............'],
  wirbel: ['...wwwww....', '.ww.....ww..', '.w........w.', 'w...bbb...w.', 'w..b...b...w', 'w..b.g.b...w', 'w..b...bb..w', '....bbb....w', 'w.........w.', 'ww.......ww.', 'www....www..', '...wwww.....'],
  lanzenstich: ['............', '............', '.b....bb....', '........bb..', 'bbb..o....w.', '.dddooowwwww', '.dddooowwwww', 'bbb..o....w.', '........bb..', '.b....bb....', '............', '............'],
  klingenwelle: ['....ww......', '......wb....', '.......wwb..', '........wwb.', 'bb......wwwb', '........wwwb', '.bbb....wwwb', '........wwwb', 'bb......wwb.', '.......wwb..', '......wb....', '....ww......'],
  hieb: ['..........ww', '.........wbw', '........wbw.', '.......wbw..', '......wbw...', '.....wbw....', '.o..wbw.....', '.oowbw......', '..oow.......', '..doo.......', '.d..oo......', 'd...........'],
  schluss: ['.....ww.....', '.....wb.....', '.....wb.....', '.....wb.....', '.....wb.....', '.....wb.....', '.....wb.....', 'w..w.wb.w..w', '.w..wwbw..w.', '..wwwwbwww..', '.wwwwwwwwww.', '............'],
  dash: ['............', '.b...ww.....', '......www...', 'bbb....www..', '........www.', '.bb.wwwwwwww', '....wwwwwwww', 'bbb.....www.', '.......www..', '.b....www...', '.....ww.....', '............'],
  ruf: ['............', '..........g.', '.g.......gg.', '.gg.....ghg.', '..gggggghhg.', '..ohhhhhhgg.', '...ooohhggg.', '....d.ooogg.', '...d.....og.', '...dddd...g.', '............', '............'],
  leben: ['............', '..rrr..rrr..', '.rRRRrrrrrr.', '.rRwRrrrrrr.', '.rRRrrrrrrr.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....', '............', '............'],
  muenze: ['............', '...gggggg...', '..ghhhhggo..', '.ghhggggggo.', '.ghggoogggo.', '.ghggoogggo.', '.ghggoogggo.', '.ghggoogggo.', '.gggggggggo.', '..gggggggo..', '...oooooo...', '............']
};
module.exports.alsBild = z => ({ b: z[0].length, h: z.length, ax: z[0].length >> 1, ay: z.length >> 1, i: z.flatMap(l => [...l].map(c => FARBE[c])) });
// Herz, das ein Gegner fallen lässt
module.exports.ZEICHEN.herz = ['..kk...kk..', '.krrk.krrk.', 'krRRrkrrrrk', 'krRwRrrrrrk', 'krRRrrrrrrk', '.krrrrrrrk.', '..krrrrrk..', '...krrrk...', '....krk....', '.....k.....'];
// Krone über Wegen, an denen ein Hauptmann wartet
module.exports.ZEICHEN.krone = ['k..kk..k', 'gk.gg.kg', 'gg.gg.gg', 'gggrrggg', 'ghgrrggo', 'gggggggo', '.oooooo.'];
// Ziffern für Schaden und Preise, 6 × 9 Punkte mit dunklem Rand. Das Spiel färbt sie ein
const ZIFFERN = ['.####.|######|##..##|##..##|##..##|##..##|##..##|######|.####.',
  '..##..|.###..|####..|..##..|..##..|..##..|..##..|######|######',
  '.####.|######|##..##|....##|...##.|..##..|.##...|######|######',
  '.####.|######|##..##|...###|...##.|...###|##..##|######|.####.',
  '...###|..####|.##.##|##..##|##..##|######|######|....##|....##',
  '######|######|##....|#####.|######|....##|##..##|######|.####.',
  '.####.|######|##....|#####.|######|##..##|##..##|######|.####.',
  '######|######|....##|...##.|...##.|..##..|..##..|.##...|.##...',
  '.####.|######|##..##|######|.####.|##..##|##..##|######|.####.',
  '.####.|######|##..##|##..##|######|.#####|....##|######|.####.'];
const rand = l => { const b = l[0].length + 2, h = l.length + 2, an = (x, y) => l[y] && l[y][x] === '#'; return Array.from({ length: h }, (_, y) => Array.from({ length: b }, (_, x) => { const u = x - 1, v = y - 1; return an(u, v) ? 'w' : [-1, 0, 1].some(i => [-1, 0, 1].some(j => an(u + i, v + j))) ? 'k' : '.'; }).join('')); };
ZIFFERN.forEach((z, i) => { module.exports.ZEICHEN['n' + i] = rand(z.split('|')); });
// Flammen, vier Bilder im Wechsel
['...f...|...f...|..ff...|..fyf..|.fyyf.f|.fyyyff|ffywyyf|fyywwyf|fyywwyf|.fyyyf.|..fff..',
  '.......|....f..|.f..f..|.ff.ff.|..fyyf.|.fyyyf.|ffywyff|fywwyyf|fywwyyf|.fyyyf.|..fff..',
  '...f...|..f....|..ff.f.|.ffyf..|.fyyff.|ffyyyf.|fyywyff|fyywwyf|fyywwyf|.fyyyf.|..fff..',
  '.......|.......|...f...|..ff.f.|..fyff.|.fyyyf.|.fywyff|fyywwyf|fyywwyf|.fyyyf.|..fff..'].forEach((z, i) => { module.exports.ZEICHEN['flamme' + i] = z.split('|'); });
