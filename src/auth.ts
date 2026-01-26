import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { AuthCookies, SavedAuth } from './types';

const AUTH_FILE = '.mytweets-auth.json';

export async function getAuthCookies(forceLogin: boolean = false): Promise<AuthCookies> {
  // Check for cached auth
  if (!forceLogin) {
    const cached = loadCachedAuth();
    if (cached) {
      console.log('Using cached authentication...');
      return cached;
    }
  }

  // Need manual cookie input
  return await manualCookieInput();
}

function loadCachedAuth(): AuthCookies | null {
  const authPath = path.join(process.cwd(), AUTH_FILE);

  if (!fs.existsSync(authPath)) {
    return null;
  }

  try {
    const data = fs.readFileSync(authPath, 'utf-8');
    const saved: SavedAuth = JSON.parse(data);

    // Check if auth is older than 7 days
    const savedDate = new Date(saved.savedAt);
    const now = new Date();
    const daysDiff = (now.getTime() - savedDate.getTime()) / (1000 * 60 * 60 * 24);

    if (daysDiff > 7) {
      console.log('Cached auth is older than 7 days, need new cookies...');
      return null;
    }

    if (saved.cookies.auth_token && saved.cookies.ct0) {
      return saved.cookies;
    }
  } catch (e) {
    console.log('Failed to read cached auth...');
  }

  return null;
}

function saveCachedAuth(cookies: AuthCookies): void {
  const authPath = path.join(process.cwd(), AUTH_FILE);
  const saved: SavedAuth = {
    cookies,
    savedAt: new Date().toISOString()
  };
  fs.writeFileSync(authPath, JSON.stringify(saved, null, 2));
  console.log('Auth cookies saved for future use.');
}

async function manualCookieInput(): Promise<AuthCookies> {
  console.log('\n========================================');
  console.log('COOKIE EXTRACTION INSTRUCTIONS:');
  console.log('========================================');
  console.log('1. Open Twitter/X in your browser');
  console.log('2. Log in if not already logged in');
  console.log('3. Open DevTools (F12 or Cmd+Option+I)');
  console.log('4. Go to Application > Cookies > x.com (or twitter.com)');
  console.log('5. Find and copy these cookie values:');
  console.log('   - auth_token');
  console.log('   - ct0');
  console.log('========================================\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const question = (prompt: string): Promise<string> => {
    return new Promise((resolve) => {
      rl.question(prompt, (answer) => {
        resolve(answer.trim());
      });
    });
  };

  try {
    const authToken = await question('Paste auth_token value: ');
    if (!authToken) {
      throw new Error('auth_token is required');
    }

    const ct0 = await question('Paste ct0 value: ');
    if (!ct0) {
      throw new Error('ct0 is required');
    }

    const cookies: AuthCookies = {
      auth_token: authToken,
      ct0: ct0
    };

    // Validate the cookies
    console.log('\nValidating cookies...');
    const isValid = await validateAuth(cookies);

    if (!isValid) {
      throw new Error('Invalid cookies - authentication failed. Please check your cookies and try again.');
    }

    console.log('Cookies validated successfully!');
    saveCachedAuth(cookies);

    return cookies;
  } finally {
    rl.close();
  }
}

export async function validateAuth(cookies: AuthCookies): Promise<boolean> {
  try {
    const response = await fetch('https://twitter.com/i/api/1.1/account/verify_credentials.json', {
      headers: {
        'authorization': 'Bearer AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA',
        'cookie': `auth_token=${cookies.auth_token}; ct0=${cookies.ct0}`,
        'x-csrf-token': cookies.ct0
      }
    });
    return response.ok;
  } catch {
    return false;
  }
}
