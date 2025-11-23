import { NextResponse } from 'next/server';

// API endpoint to sync with local storage (for development)
// This allows the server to read/write to a shared storage location

const STORAGE_FILE = '.koalab-storage.json';
const fs = require('fs').promises;
const path = require('path');

const getStoragePath = () => {
  return path.join(process.cwd(), STORAGE_FILE);
};

const readStorage = async () => {
  try {
    const filePath = getStoragePath();
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist, return empty structure
    return { assignments: [], files: [] };
  }
};

const writeStorage = async (data) => {
  try {
    const filePath = getStoragePath();
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing storage:', error);
  }
};

// GET - Read from storage
export async function GET() {
  try {
    const data = await readStorage();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error reading storage:', error);
    return NextResponse.json({ assignments: [], files: [] });
  }
}

// POST - Write to storage
export async function POST(request) {
  try {
    const body = await request.json();
    await writeStorage(body);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error writing storage:', error);
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  }
}

