// Pins JSON file management

import * as fs from 'fs';
import * as path from 'path';
import { PinsData } from '../types';

const DATA_DIR = path.join(process.cwd(), 'data');
const PINS_FILE = path.join(DATA_DIR, 'pins.json');

const DEFAULT_PINS: PinsData = {
  pinned: [],
  hidden: [],
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readPinsFile(): PinsData {
  ensureDataDir();
  
  if (!fs.existsSync(PINS_FILE)) {
    writePinsFile(DEFAULT_PINS);
    return DEFAULT_PINS;
  }
  
  try {
    const content = fs.readFileSync(PINS_FILE, 'utf-8');
    const data = JSON.parse(content) as PinsData;
    
    // Ensure structure is valid
    return {
      pinned: Array.isArray(data.pinned) ? data.pinned : [],
      hidden: Array.isArray(data.hidden) ? data.hidden : [],
    };
  } catch (error) {
    console.error('Error reading pins file:', error);
    return DEFAULT_PINS;
  }
}

function writePinsFile(data: PinsData): void {
  ensureDataDir();
  
  try {
    fs.writeFileSync(PINS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing pins file:', error);
    throw new Error('Failed to write pins file');
  }
}

export function getPins(): PinsData {
  return readPinsFile();
}

export function addPin(entityId: string): PinsData {
  const pins = readPinsFile();
  
  if (!pins.pinned.includes(entityId)) {
    pins.pinned.push(entityId);
    writePinsFile(pins);
  }
  
  return pins;
}

export function removePin(entityId: string): PinsData {
  const pins = readPinsFile();
  pins.pinned = pins.pinned.filter(id => id !== entityId);
  writePinsFile(pins);
  return pins;
}

export function addHidden(entityId: string): PinsData {
  const pins = readPinsFile();
  
  if (!pins.hidden.includes(entityId)) {
    pins.hidden.push(entityId);
    writePinsFile(pins);
  }
  
  return pins;
}

export function removeHidden(entityId: string): PinsData {
  const pins = readPinsFile();
  pins.hidden = pins.hidden.filter(id => id !== entityId);
  writePinsFile(pins);
  return pins;
}

