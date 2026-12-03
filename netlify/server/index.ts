import { app } from '../../backend/dist/app.js';

export const config = {
  path: ['/api/*', '/uploads/*'],
};

const port = Number(process.env.PORT) || 3000;
app.listen(port);
