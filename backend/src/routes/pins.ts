// Pins management routes

import { Router } from 'express';
import {
  getPins,
  addPin,
  removePin,
  addHidden,
  removeHidden,
} from '../services/pinsManager';

const router = Router();

router.get('/', (req, res) => {
  try {
    const pins = getPins();
    res.json(pins);
  } catch (error: any) {
    console.error('Error getting pins:', error);
    res.status(500).json({ error: error.message || 'Failed to get pins' });
  }
});

router.post('/pin', (req, res) => {
  try {
    const { entity_id } = req.body;
    
    if (!entity_id || typeof entity_id !== 'string') {
      return res.status(400).json({ error: 'entity_id is required' });
    }
    
    const pins = addPin(entity_id);
    res.json(pins);
  } catch (error: any) {
    console.error('Error pinning entity:', error);
    res.status(500).json({ error: error.message || 'Failed to pin entity' });
  }
});

router.post('/unpin', (req, res) => {
  try {
    const { entity_id } = req.body;
    
    if (!entity_id || typeof entity_id !== 'string') {
      return res.status(400).json({ error: 'entity_id is required' });
    }
    
    const pins = removePin(entity_id);
    res.json(pins);
  } catch (error: any) {
    console.error('Error unpinning entity:', error);
    res.status(500).json({ error: error.message || 'Failed to unpin entity' });
  }
});

router.post('/hide', (req, res) => {
  try {
    const { entity_id } = req.body;
    
    if (!entity_id || typeof entity_id !== 'string') {
      return res.status(400).json({ error: 'entity_id is required' });
    }
    
    const pins = addHidden(entity_id);
    res.json(pins);
  } catch (error: any) {
    console.error('Error hiding entity:', error);
    res.status(500).json({ error: error.message || 'Failed to hide entity' });
  }
});

router.post('/unhide', (req, res) => {
  try {
    const { entity_id } = req.body;
    
    if (!entity_id || typeof entity_id !== 'string') {
      return res.status(400).json({ error: 'entity_id is required' });
    }
    
    const pins = removeHidden(entity_id);
    res.json(pins);
  } catch (error: any) {
    console.error('Error unhiding entity:', error);
    res.status(500).json({ error: error.message || 'Failed to unhide entity' });
  }
});

export default router;

