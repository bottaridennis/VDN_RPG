import { validate } from '../src/core/validate';
const r = validate();
console.log('Contenuti:', Object.entries(r.stats).map(([k, v]) => `${v} ${k}`).join(', '));
r.warnings.forEach(w => console.warn('avviso ·', w));
r.errors.forEach(w => console.error('ERRORE ·', w));
console.log(r.errors.length ? `${r.errors.length} errori` : 'Grafo valido.');
if (r.errors.length) process.exit(1);
