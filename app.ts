// Monta a aplicação Express: cabeçalhos de segurança/CORS, leitor de JSON, rotas e erros.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { HttpError } from './http/erros.js';
import { montarRouter } from './http/express.js';
import { tratarErros } from './http/middlewares.js';
import { criarRotas } from './http/rotas.js';
import type { Dependencias } from './http/tipos.js';

export function criarApp(deps: Dependencias): Express {
  const app = express();
  app.disable('x-powered-by');

  // CORS: só a origem do front-end pode chamar a API a partir do navegador.
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const origem = req.headers.origin;
    if (origem && origem === deps.config.origemFront) {
      res.setHeader('Access-Control-Allow-Origin', origem);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' })); // 2 MB: cabe uma planilha grande em CSV
  app.use('/api', montarRouter(criarRotas(deps), deps));

  // Publicação em um endereço só: se o front-end foi compilado (frontend/dist), a API também o serve.
  const pastaFront = join(deps.config.raiz, '..', 'frontend', 'dist');
  if (existsSync(join(pastaFront, 'index.html'))) {
    app.use(express.static(pastaFront));
    app.get(/^\/(?!api(\/|$)).*/, (_req: Request, res: Response) => res.sendFile(join(pastaFront, 'index.html')));
  }

  app.use((_req: Request, _res: Response, next: NextFunction) => next(new HttpError(404, 'Rota não encontrada.')));
  app.use(tratarErros);
  return app;
}
