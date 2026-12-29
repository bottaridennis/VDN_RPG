/** Arredi aggiunti alle mappe: stanno contro i muri o fuori dai percorsi. Voce: [modello, x, z, orientamento, raggio che blocca (0 = si calpesta), variante, scala]. */
const A = {
  archivio_laendor: [['pila_libri', 8.8, 4.2, 0, 0, 1], ['pila_libri', 15.7, 11.6, 0, 0, 3], ['pila_libri', 4.6, 9.8, 0, 0, 5], ['cocci', 16.5, 12.7, 0, 0.4, 2], ['baule', 17, 8.6, -1.57, 0.5], ['sgabello', 6.7, 6.2, 0.4, 0]],
  archivio_ferro: [['catena', 18.4, 9.4, 0, 0, 1], ['catena', 5, 14.4, 0, 0, 4], ['gabbia', 20.6, 9.4, 0, 0.4, 0.3], ['gabbia', 20.7, 10.2, 0, 0.4, 0.2, 0.8], ['pila_libri', 10.4, 12.1, 0, 0, 2], ['pila_libri', 4.1, 6.4, 0, 0, 4], ['rastrelliera', 14.6, 4, 0, 0.5]],
  biblioteca: [['pila_libri', 9.4, 14.2, 0, 0, 1], ['pila_libri', 18.6, 13, 0, 0, 2], ['pila_libri', 29.5, 22.2, 0, 0, 4], ['pila_libri', 12.4, 21.4, 0, 0, 5], ['pila_libri', 27.4, 6.5, 0, 0, 3], ['leggio_legno', 33.4, 14, 0.4, 0.3], ['leggio_legno', 5, 12, 1.2, 0.3], ['cocci', 41.4, 12.4, 0, 0.4, 1], ['baule', 42, 25, -1.57, 0.5], ['sgabello', 34.6, 10.6, 0.3, 0]],
  sala_ardesia: [['pila_libri', 4.8, 14, 0, 0, 1], ['pila_libri', 27, 9.8, 0, 0, 3], ['pila_libri', 7.2, 17.8, 0, 0, 5], ['leggio_legno', 14.6, 5, 0, 0.3], ['cocci', 26.7, 17.8, 0, 0.4, 2], ['scudo', 13, 3.62, 0, 0]],
  stanza: [['pila_libri', 12.6, 10.7, 0, 0, 2]],
  eco_precettori: [],
  vasche: [['ampolle', 15, 4.75, 0, 0], ['credenza', 7.4, 4.95, 0, 0.6], ['pila_libri', 17.4, 5.3, 0, 0, 3], ['pila_libri', 5, 11.6, 0, 0, 1], ['sgabello', 8, 10.4, 0.4, 0], ['calderone', 19.6, 14.4, 0, 0.5], ['bancarella', 9.4, 19.3, 0, 0.9, 0], ['bancarella', 34.4, 19.3, 0, 0.9, 1], ['vasi', 24.6, 19.2, 0, 0.4, 1], ['corda', 38.6, 23, 0, 0, 1], ['botte_supporto', 39.4, 7.2, -1.57, 0.6]],
  mythern: [['bancarella', 22.4, 24.8, 0.1, 0.9, 0], ['bancarella', 27.4, 24.7, 0, 0.9, 1], ['bancarella', 21, 28.6, 1.57, 0.9, 1], ['vasi', 25, 24.5, 0, 0.4, 1], ['vasi', 30.2, 34.8, 0, 0.4, 3], ['botte_supporto', 29.2, 34.8, 3.14, 0.6], ['corda', 20.4, 34.6, 0, 0, 1], ['corda', 44.8, 29.8, 0, 0, 2], ['corda', 47, 26.6, 0, 0, 4], ['baule', 53, 29.4, -1.57, 0.5], ['calderone', 14.6, 35.2, 0, 0.5]],
  borgo: [['bancarella', 24.2, 16.6, 0.1, 0.9, 0], ['bancarella', 20.4, 23.2, 2.7, 0.9, 1], ['vasi', 17.2, 13.4, 0, 0.4, 2], ['botte_supporto', 26.8, 9.2, 0.1, 0.6], ['calderone', 25.8, 12.2, 0, 0.5], ['vasi', 14.6, 18.6, 0, 0.4, 1], ['incudine', 34.2, 13.6, 0.4, 0.4]],
  fortezza: [['rastrelliera', 15, 27.2, 0, 0.5], ['rastrelliera', 30.4, 14.2, 0, 0.5], ['manichino', 28, 36.6, 3.1, 0.4], ['manichino', 31, 37, 3.0, 0.4], ['manichino', 34, 36.8, 3.3, 0.4], ['manichino', 12.4, 21.4, 2.4, 0.4], ['incudine', 9.4, 33.4, 0.6, 0.4], ['botte_supporto', 1.4, 31.6, 1.57, 0.6], ['calderone', 4.4, 29.2, 0, 0.5], ['vasi', 5.2, 34, 0, 0.4, 2], ['baule', 45.4, 31.4, -1.57, 0.5], ['sgabello', 43.6, 33.6, 0.3, 0], ['scudo', 16.4, 26.62, 0, 0], ['scudo', 23.4, 26.62, 0, 0], ['scudo', 21, 13.62, 0, 0], ['credenza', 38, 14.95, 0, 0.6], ['pila_libri', 43, 20.4, 0, 0, 2], ['corda', 31.8, 28, 0, 0, 1]],
  montacarichi: [['botte_supporto', 14.6, 6.1, 0, 0.6], ['calderone', 16.8, 13.8, 0, 0.5], ['catena', 12.4, 13.6, 0, 0, 1], ['gabbia', 10.3, 12, 0, 0.4, 0.2], ['corda', 16.9, 11, 0, 0, 2], ['vasi', 2.4, 10.9, 0, 0.4, 1]],
  mulino_vecchio: [['baule', 21.2, 11.6, -1.57, 0.5], ['sgabello', 16, 13.6, 0.5, 0], ['cocci', 12.6, 15.1, 0, 0.4, 1], ['corda', 19.4, 14.8, 0, 0, 1]],
  eco_laendor: [['vasi', 23, 6, 0, 0.4, 1], ['botte_supporto', 12.6, 8.6, 1.0, 0.6], ['secchio', 29.8, 9.2, 0, 0.4], ['incudine', 20.2, 6.4, 0.5, 0.4], ['corda', 34.2, 17, 0, 0, 1]],
  laendor: [['cocci', 23.4, 7.4, 0, 0.4, 1], ['cocci', 15.6, 11.8, 0, 0.4, 3], ['corda', 38.2, 20.6, 0, 0, 1]],
  ritorno: [['vasi', 23.4, 7.4, 0, 0.4, 1], ['incudine', 20.6, 7.6, 0.5, 0.4], ['botte_supporto', 14.6, 12.6, 1.0, 0.6]],
  ponte_basso: [['baule', 5.4, 20, 0.6, 0.5], ['calderone', 11.4, 20.6, 0, 0.5], ['sgabello', 9, 20.4, 0.4, 0], ['rastrelliera', 13, 9.8, 0.2, 0.5], ['rastrelliera', 42.6, 11.4, -0.3, 0.5], ['corda', 14, 18.6, 0, 0, 1]],
  tende: [['cocci', 22, 10.4, 0, 0.4, 1], ['baule', 12.6, 9, 0.5, 0.5], ['sgabello', 18.6, 11.8, 0.9, 0], ['calderone', 22.4, 13.6, 0, 0.5]],
  fossa: [['rastrelliera', 10, 20.4, 0.7, 0.5], ['calderone', 14.6, 15, 0, 0.5], ['baule', 38.8, 27.6, -0.6, 0.5], ['corda', 25.2, 25, 0, 0, 1]],
};
/** Aggiunge gli arredi alla mappa, prima di scriverla. */
export const arreda = m => { for (const [n, x, z, r = 0, solid = 0, v, s = 1] of A[m.id] ?? []) m.props.push({ m: n, x, z, s, r, ...(solid ? { solid } : {}), ...(v !== undefined ? { v } : {}) }); return m; };
