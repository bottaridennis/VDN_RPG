import { expect, it } from 'vitest';
import { play } from './bot';
it('40 partite casuali senza vicoli ciechi · blocco 2', async () => { for (let i = 0; i < 40; i++) { const l = await play(`caso-1-${i}`, undefined, { style: (['normale', 'speciale', 'passivo', 'normale'] as const)[i % 4], curious: (i % 5) / 2 }); expect(l.ending).toBeTruthy(); } }, 60000);
