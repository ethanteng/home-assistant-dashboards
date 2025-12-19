// Optional Basic Auth middleware

import { Request, Response, NextFunction } from 'express';

const DASH_USER = process.env.DASH_USER;
const DASH_PASS = process.env.DASH_PASS;

export function basicAuth(req: Request, res: Response, next: NextFunction): void {
  // Skip auth if credentials not configured
  if (!DASH_USER || !DASH_PASS) {
    return next();
  }
  
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Security Dashboard"');
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  
  const credentials = Buffer.from(authHeader.slice(6), 'base64').toString('utf-8');
  const [username, password] = credentials.split(':');
  
  if (username === DASH_USER && password === DASH_PASS) {
    next();
  } else {
    res.setHeader('WWW-Authenticate', 'Basic realm="Security Dashboard"');
    res.status(401).json({ error: 'Invalid credentials' });
  }
}

