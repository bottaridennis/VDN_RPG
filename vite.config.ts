import { defineConfig, type Plugin } from 'vite';
/** Un modulo ES non si apre da file://: si consegna uno script classico, con caratteri tipografici incorporati. */
const classic = (): Plugin => ({ name: 'script-classico', enforce: 'post', transformIndexHtml: { order: 'post', handler: h => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"') } });
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], plugins: [classic()], build: { target: 'es2022', assetsInlineLimit: 200000, chunkSizeWarningLimit: 20000, rollupOptions: { output: { format: 'iife', entryFileNames: 'gioco-[hash].js', assetFileNames: '[name]-[hash][extname]' } } } });
