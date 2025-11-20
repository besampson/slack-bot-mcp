#!/usr/bin/env node

/**
 * Utility script to generate bcrypt password hashes
 * Usage: node scripts/generate-password-hash.js yourpassword
 */

const bcrypt = require('bcrypt');

const password = process.argv[2];

if (!password) {
  console.error('Usage: node scripts/generate-password-hash.js <password>');
  process.exit(1);
}

const saltRounds = 10;
const hash = bcrypt.hashSync(password, saltRounds);

console.log('\n=================================');
console.log('Password Hash Generated');
console.log('=================================');
console.log('\nAdd this to your .env file:');
console.log(`\nAUTH_PASSWORD_HASH="${hash}"\n`);
console.log('Keep this hash secret and secure!');
console.log('=================================\n');
