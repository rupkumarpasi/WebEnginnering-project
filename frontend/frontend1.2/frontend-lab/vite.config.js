import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        visualizer({ filename: 'dist/stats.html', gzipSize: true, open: false }),
    ],
    build: {
        sourcemap: true,
        chunkSizeWarningLimit: 250, // kB; fail your own review above this
        rollupOptions: {
            output: {
                // manualChunks: { // manual chuncks remove from 8th version of vite
                //   'react-vendor': ['react', 'react-dom', 'react-router-dom'],
                //   query: ['@tanstack/react-query'],
                // },
                codeSplitting: {
                    groups: [
                        {
                            name: 'react-vendor',
                            test: /node_modules\/(react|react-dom|react-router-dom)/,
                        },
                        {
                            name: 'query',
                            test: /node_modules\/@tanstack\/react-query/,
                        },
                    ],
                },
            },
        },
    }
    });