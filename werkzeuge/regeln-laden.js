// Lädt die Regeln und die KI in Node, in derselben Reihenfolge wie die Oberfläche.
const path = require('path');
for (const f of ['regeln/zufall', 'regeln/zauber', 'regeln/level', 'regeln/raum', 'ki/gegner', 'regeln/kampf', 'regeln/stand', 'ki/spieler']) require(path.join(__dirname, '../src', f + '.js'));
module.exports = globalThis.Grabwacht;
