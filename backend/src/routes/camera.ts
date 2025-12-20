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
// Returns a single JPEG frame by reading once and closing immediately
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
    
    // Proxy request to Home Assistant camera_proxy with cache-busting query param
    // Use Date.now() to ensure every request gets a fresh frame
    const haUrl = `${HA_BASE_URL}/api/camera_proxy/${id}?time=${Date.now()}`;
    
    const response = await axios.get(haUrl, {
      headers: {
        'Authorization': `Bearer ${HA_TOKEN}`,
      },
      responseType: 'stream',
    });
    
    // Set headers for single JPEG frame
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; script-src 'none'; style-src 'none';");
    
    // Read response once, then close connection immediately
    // This causes HA to send one JPEG frame and stop
    const chunks: Buffer[] = [];
    let frameComplete = false;
    
    response.data.on('data', (chunk: Buffer) => {
      if (!frameComplete) {
        chunks.push(chunk);
        const buffer = Buffer.concat(chunks);
        
        // Check for JPEG end marker (FF D9) - indicates complete frame
        if (buffer.includes(Buffer.from([0xFF, 0xD9]))) {
          frameComplete = true;
          // Send the complete JPEG frame
          res.send(buffer);
          res.end();
          // Close the HA connection immediately
          response.data.destroy();
        }
      }
    });
    
    response.data.on('end', () => {
      // If we didn't detect JPEG end marker, send what we have
      if (!frameComplete && chunks.length > 0) {
        const buffer = Buffer.concat(chunks);
        res.send(buffer);
        res.end();
      } else if (!frameComplete) {
        res.end();
      }
    });
    
    // Handle errors
    response.data.on('error', (error: any) => {
      console.error('Error fetching camera snapshot:', error);
      response.data.destroy();
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to fetch camera snapshot' });
      } else {
        res.end();
      }
    });
    
    // Handle client disconnect
    req.on('close', () => {
      response.data.destroy();
      if (!res.headersSent) {
        res.end();
      }
    });
    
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
// Returns MJPEG live stream by keeping connection open and piping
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
    
    // Proxy request to Home Assistant camera_proxy (no query params)
    const haUrl = `${HA_BASE_URL}/api/camera_proxy/${id}`;
    
    const response = await axios.get(haUrl, {
      headers: {
        'Authorization': `Bearer ${HA_TOKEN}`,
      },
      responseType: 'stream',
    });
    
    // Preserve Content-Type from Home Assistant (multipart/x-mixed-replace for MJPEG)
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
    
    // Pipe the stream directly to client - keep connection open
    // HA will stream MJPEG continuously until client disconnects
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
    
    // Handle HA response end (shouldn't happen for continuous stream)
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

