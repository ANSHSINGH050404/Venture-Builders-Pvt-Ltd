import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@config': path.resolve(__dirname, './src/config'),
      '@controllers': path.resolve(__dirname, './src/controllers'),
      '@middlewares': path.resolve(__dirname, './src/middlewares'),
      '@models': path.resolve(__dirname, './src/models'),
      '@repositories': path.resolve(__dirname, './src/repositories'),
      '@services': path.resolve(__dirname, './src/services'),
      '@queues': path.resolve(__dirname, './src/queues'),
      '@validators': path.resolve(__dirname, './src/validators'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@socket': path.resolve(__dirname, './src/socket'),
      '@swagger': path.resolve(__dirname, './src/swagger'),
      '@routes': path.resolve(__dirname, './src/routes'),
    },
  },
});
