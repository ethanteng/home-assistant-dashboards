// Camera snapshot and stream routes

import { Router } from 'express';
import { getCameraSnapshot } from '../services/haClient';
import axios from 'axios';

const router = Router();

// Existing route for backward compatibility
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

// New snapshot endpoint: GET /:id/snapshot (mounted at /api/cameras)
// Returns a single JPEG frame, terminates after first frame
router.get('/:id/snapshot', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Camera ID is required' });
    }
    
    const HA_BASE_URL = process.env.HA_BASE_URL || 'http://homeassistant.local:8123';
    const HA_TOKEN = process.env.HA_TOKEN;
    
    if (!HA_TOKEN) {
      return res.status(500).json({ error: 'HA_TOKEN not configured' });
    }
    
    // Proxy request to Home Assistant camera_proxy with time=now
    const haUrl = `${HA_BASE_URL}/api/camera_proxy/${id}?time=now`;
    
    const response = await axios.get(haUrl, {
      headers: {
        'Authorization': `Bearer ${HA_TOKEN}`,
      },
      responseType: 'stream',
    });
    
    // Set headers for single JPEG frame
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-store');
    // Allow images to be displayed in any context (fix CSP issues)
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; script-src 'none'; style-src 'none';");
    
    // Pipe the stream directly - ?time=now should return a single frame
    // Terminate connection after first frame by destroying the stream when done
    response.data.on('end', () => {
      res.end();
    });
    
    response.data.on('error', (error: any) => {
      console.error('Error streaming camera snapshot:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to fetch camera snapshot' });
      } else {
        res.end();
      }
    });
    
    // Handle client disconnect - stop the stream
    req.on('close', () => {
      response.data.destroy();
      res.end();
    });
    
    // Pipe the response stream to the client
    response.data.pipe(res);
    
  } catch (error: any) {
    console.error('Error fetching camera snapshot:', error);
    if (!res.headersSent) {
      const status = error.response?.status || 500;
      const message = error.response?.data || error.message || 'Failed to fetch camera snapshot';
      res.status(status).json({ error: message });
    }
  }
});

// New stream endpoint: GET /:id/stream (mounted at /api/cameras)
// Returns MJPEG live stream, pipes directly to client
router.get('/:id/stream', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Camera ID is required' });
    }
    
    const HA_BASE_URL = process.env.HA_BASE_URL || 'http://homeassistant.local:8123';
    const HA_TOKEN = process.env.HA_TOKEN;
    
    if (!HA_TOKEN) {
      return res.status(500).json({ error: 'HA_TOKEN not configured' });
    }
    
    // Proxy request to Home Assistant camera_proxy
    const haUrl = `${HA_BASE_URL}/api/camera_proxy/${id}`;
    
    const response = await axios.get(haUrl, {
      headers: {
        'Authorization': `Bearer ${HA_TOKEN}`,
      },
      responseType: 'stream',
    });
    
    // Preserve headers from Home Assistant response
    const contentType = response.headers['content-type'];
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }
    
    // Copy other relevant headers
    if (response.headers['cache-control']) {
      res.setHeader('Cache-Control', response.headers['cache-control']);
    }
    
    // Set CSP headers to allow streaming content
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; script-src 'none'; style-src 'none';");
    
    // Pipe the stream directly to client
    response.data.pipe(res);
    
    // Handle errors
    response.data.on('error', (error: any) => {
      console.error('Error streaming camera:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to stream camera' });
      } else {
        res.end();
      }
    });
    
    // Handle client disconnect - stop the stream
    req.on('close', () => {
      response.data.destroy();
      res.end();
    });
    
    // Handle HA response end
    response.data.on('end', () => {
      res.end();
    });
    
  } catch (error: any) {
    console.error('Error starting camera stream:', error);
    if (!res.headersSent) {
      const status = error.response?.status || 500;
      const message = error.response?.data || error.message || 'Failed to start camera stream';
      res.status(status).json({ error: message });
    }
  }
});

export default router;

