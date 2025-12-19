// Service call route

import { Router } from 'express';
import { callService } from '../services/haClient';
import { validateServiceCall } from '../services/validation';
import { ServiceCall } from '../types';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { domain, service, target, data } = req.body as ServiceCall;
    
    if (!domain || !service) {
      return res.status(400).json({ error: 'domain and service are required' });
    }
    
    // Validate against allowlist
    const validation = validateServiceCall(domain, service);
    if (!validation.valid) {
      return res.status(403).json({ error: validation.error });
    }
    
    const result = await callService({ domain, service, target, data });
    res.json(result);
  } catch (error: any) {
    console.error('Error calling service:', error);
    res.status(500).json({ error: error.message || 'Failed to call service' });
  }
});

export default router;

