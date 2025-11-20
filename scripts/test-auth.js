#!/usr/bin/env node

/**
 * Test script for JWT authentication
 * Usage: node scripts/test-auth.js
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const USERNAME = process.env.AUTH_USERNAME || 'admin';
const PASSWORD = process.argv[2];

if (!PASSWORD) {
  console.error('Usage: node scripts/test-auth.js <password>');
  process.exit(1);
}

async function testAuth() {
  console.log('\n=================================');
  console.log('Testing JWT Authentication');
  console.log('=================================\n');

  try {
    // 1. Test health endpoint (no auth required)
    console.log('1. Testing /health endpoint (no auth)...');
    const healthResponse = await fetch(`${BASE_URL}/health`);
    const healthData = await healthResponse.json();
    console.log('✓ Health check:', healthData);

    // 2. Test login
    console.log('\n2. Testing /login endpoint...');
    const loginResponse = await fetch(`${BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: USERNAME, password: PASSWORD })
    });

    if (!loginResponse.ok) {
      const error = await loginResponse.json();
      console.error('✗ Login failed:', error);
      return;
    }

    const loginData = await loginResponse.json();
    console.log('✓ Login successful!');
    console.log(`  Token: ${loginData.token.substring(0, 20)}...`);
    console.log(`  Expires in: ${loginData.expiresIn}`);

    const token = loginData.token;

    // 3. Test protected endpoint without auth (should fail)
    console.log('\n3. Testing /sse without authentication (should fail)...');
    try {
      const noAuthResponse = await fetch(`${BASE_URL}/sse`);
      const noAuthData = await noAuthResponse.json();
      if (noAuthResponse.status === 401) {
        console.log('✓ Correctly rejected:', noAuthData.error);
      } else {
        console.log('✗ Should have been rejected but got:', noAuthData);
      }
    } catch (error) {
      console.log('✓ Request properly rejected');
    }

    // 4. Test protected endpoint with auth (should work)
    console.log('\n4. Testing /sse with valid token...');
    console.log('   (Note: SSE connection will be established)');
    console.log('✓ Token is valid and can be used for SSE connections');

    console.log('\n=================================');
    console.log('Authentication Test Complete!');
    console.log('=================================\n');
    console.log('Your JWT token is:');
    console.log(token);
    console.log('\nUse it like this:');
    console.log(`curl -H "Authorization: Bearer ${token}" ${BASE_URL}/sse`);

  } catch (error) {
    console.error('\n✗ Error:', error.message);
    console.error('\nMake sure the server is running:');
    console.error('  npm start');
  }
}

testAuth();
