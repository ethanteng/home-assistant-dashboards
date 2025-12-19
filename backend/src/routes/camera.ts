// Camera snapshot route

import { Router } from 'express';
import { getCameraSnapshot } from '../services/haClient';

const router = Router();

router.get('/snapshot/:entityId', async (req, res) => {
  try {
    const { entityId } = req.params;
    
    if (!entityId) {
      return res.status(400).json({ error: 'entityId is required' });
    }
    
    const imageBuffer = await getCameraSnapshot(entityId);
    
    // Set appropriate headers
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    res.send(imageBuffer);
  } catch (error: any) {
    console.error('Error fetching camera snapshot:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch camera snapshot' });
  }
});

export default router;

