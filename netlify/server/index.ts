import { app } from '../../backend/dist/app.js';

export const config = {
  path: ['/api/*', '/uploads/*'],
};

export default app;
