#!/bin/bash

# Quick setup script for JWT authentication

echo "===================================="
echo "JWT Authentication Setup"
echo "===================================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "Creating .env file from .env.example..."
    cp .env.example .env
    echo "✓ .env file created"
else
    echo "✓ .env file already exists"
fi

echo ""
echo "Next steps:"
echo ""
echo "1. Generate a JWT secret:"
echo "   openssl rand -base64 32"
echo ""
echo "2. Add it to your .env file:"
echo "   JWT_SECRET=your-generated-secret"
echo ""
echo "3. Set your username in .env:"
echo "   AUTH_USERNAME=admin"
echo ""
echo "4. Generate a password hash:"
echo "   node scripts/generate-password-hash.js yourpassword"
echo ""
echo "5. Add the hash to your .env file:"
echo "   AUTH_PASSWORD_HASH=\$2b\$10\$..."
echo ""
echo "6. Make sure your SLACK_TOKEN is set in .env"
echo ""
echo "7. Build and start the server:"
echo "   npm run build && npm start"
echo ""
echo "8. Test authentication:"
echo "   node scripts/test-auth.js yourpassword"
echo ""
echo "===================================="
