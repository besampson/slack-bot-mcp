#!/usr/bin/env node

/**
 * User Management CLI
 * Manage users in the Slack MCP Server database
 */

import { config } from 'dotenv';
import { db } from '../src/database.js';
import readline from 'readline';

config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function listUsers() {
  console.log('\n📋 Listing all users...\n');
  const users = await db.listUsers(true);
  
  if (users.length === 0) {
    console.log('No users found.');
    return;
  }

  console.table(users.map(u => ({
    ID: u.id,
    Username: u.username,
    Email: u.email || 'N/A',
    Active: u.is_active ? '✓' : '✗',
    'Last Login': u.last_login ? new Date(u.last_login).toLocaleString() : 'Never',
    Created: new Date(u.created_at).toLocaleDateString()
  })));
}

async function createUser() {
  console.log('\n➕ Create New User\n');
  
  const username = await question('Username: ');
  const password = await question('Password: ');
  const email = await question('Email (optional): ');

  try {
    const user = await db.createUser({
      username,
      password,
      email: email || undefined
    });

    console.log('\n✅ User created successfully!');
    console.log(`   ID: ${user.id}`);
    console.log(`   Username: ${user.username}`);
    console.log(`   Email: ${user.email || 'N/A'}`);
  } catch (error: any) {
    if (error.code === '23505') {
      console.error('\n❌ Error: Username already exists');
    } else {
      console.error('\n❌ Error creating user:', error.message);
    }
  }
}

async function updateUserPassword() {
  console.log('\n🔑 Update User Password\n');
  
  const username = await question('Username: ');
  const newPassword = await question('New Password: ');

  try {
    const user = await db.getUserByUsername(username);
    
    if (!user) {
      console.error('\n❌ User not found');
      return;
    }

    await db.updateUser(user.id, { password: newPassword });
    console.log('\n✅ Password updated successfully!');
  } catch (error: any) {
    console.error('\n❌ Error updating password:', error.message);
  }
}

async function deactivateUser() {
  console.log('\n🚫 Deactivate User\n');
  
  const username = await question('Username to deactivate: ');
  const confirm = await question(`Are you sure you want to deactivate "${username}"? (yes/no): `);

  if (confirm.toLowerCase() !== 'yes') {
    console.log('❌ Cancelled');
    return;
  }

  try {
    const user = await db.getUserByUsername(username);
    
    if (!user) {
      console.error('\n❌ User not found');
      return;
    }

    await db.deactivateUser(user.id);
    console.log('\n✅ User deactivated successfully!');
  } catch (error: any) {
    console.error('\n❌ Error deactivating user:', error.message);
  }
}

async function deleteUser() {
  console.log('\n🗑️  Delete User\n');
  console.log('⚠️  WARNING: This will permanently delete the user and all associated data!');
  
  const username = await question('Username to delete: ');
  const confirm1 = await question(`Type "${username}" to confirm deletion: `);
  
  if (confirm1 !== username) {
    console.log('❌ Cancelled - username did not match');
    return;
  }

  const confirm2 = await question('Are you absolutely sure? (yes/no): ');
  
  if (confirm2.toLowerCase() !== 'yes') {
    console.log('❌ Cancelled');
    return;
  }

  try {
    const user = await db.getUserByUsername(username);
    
    if (!user) {
      console.error('\n❌ User not found');
      return;
    }

    await db.deleteUser(user.id);
    console.log('\n✅ User deleted successfully!');
  } catch (error: any) {
    console.error('\n❌ Error deleting user:', error.message);
  }
}

async function showMenu() {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║    Slack MCP User Management CLI       ║');
  console.log('╚════════════════════════════════════════╝\n');
  console.log('1. List all users');
  console.log('2. Create new user');
  console.log('3. Update user password');
  console.log('4. Deactivate user');
  console.log('5. Delete user (permanent)');
  console.log('6. Exit\n');

  const choice = await question('Select an option (1-6): ');

  switch (choice) {
    case '1':
      await listUsers();
      break;
    case '2':
      await createUser();
      break;
    case '3':
      await updateUserPassword();
      break;
    case '4':
      await deactivateUser();
      break;
    case '5':
      await deleteUser();
      break;
    case '6':
      console.log('\nGoodbye! 👋\n');
      rl.close();
      await db.close();
      process.exit(0);
      break;
    default:
      console.log('\n❌ Invalid option. Please try again.');
  }

  await showMenu();
}

async function main() {
  try {
    await db.initialize();
    await showMenu();
  } catch (error: any) {
    console.error('Error:', error.message);
    rl.close();
    process.exit(1);
  }
}

main();
