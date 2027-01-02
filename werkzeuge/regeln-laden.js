// Lädt die Regeln und die KI in Node, in derselben Reihenfolge wie die Oberfläche.
const path = require('path');
for (const f of ['regeln/zufall', 'regeln/gunst', 'regeln/schwert', 'regeln/wald', 'regeln/level', 'regeln/raum', 'ki/gegner', 'regeln/kampf', 'regeln/uebung', 'regeln/quendel', 'regeln/begegnungen', 'regeln/prolog', 'regeln/geschichte', 'regeln/auswahl', 'regeln/stand', 'regeln/protokoll', 'ki/spieler']) require(path.join(__dirname, '../src', f + '.js'));
module.exports = globalThis.Farnkrone;
