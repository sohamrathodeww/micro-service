#!/bin/bash

echo "════════════════════════════════════════════════════════"
echo "  Blog Microservices Setup Script"
echo "════════════════════════════════════════════════════════"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Setup MySQL Databases
echo -e "${BLUE}Step 1: Setting up MySQL databases...${NC}"
echo "Please enter your MySQL root password when prompted:"
mysql -u root -p < database/1_create_databases.sql
mysql -u root -p < database/2_users_schema.sql
mysql -u root -p < database/3_posts_schema.sql
mysql -u root -p < database/4_comments_schema.sql
echo -e "${GREEN}✓ Databases created successfully${NC}"
echo ""

# Step 2: Install dependencies
echo -e "${BLUE}Step 2: Installing dependencies...${NC}"

echo "Installing user-service dependencies..."
cd user-service && npm install
cd ..

echo "Installing post-service dependencies..."
cd post-service && npm install
cd ..

echo "Installing comment-service dependencies..."
cd comment-service && npm install
cd ..

echo "Installing api-gateway dependencies..."
cd api-gateway && npm install
cd ..

echo -e "${GREEN}✓ All dependencies installed${NC}"
echo ""

# Step 3: Create .env files
echo -e "${BLUE}Step 3: Creating .env files...${NC}"

cat > user-service/.env << EOF
PORT=3001
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
JWT_SECRET=your-secret-key-change-in-production
POST_SERVICE_URL=http://localhost:3002
COMMENT_SERVICE_URL=http://localhost:3003
NODE_ENV=development
EOF

cat > post-service/.env << EOF
PORT=3002
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
USER_SERVICE_URL=http://localhost:3001
COMMENT_SERVICE_URL=http://localhost:3003
NODE_ENV=development
EOF

cat > comment-service/.env << EOF
PORT=3003
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
USER_SERVICE_URL=http://localhost:3001
POST_SERVICE_URL=http://localhost:3002
NODE_ENV=development
EOF

cat > api-gateway/.env << EOF
PORT=3000
USER_SERVICE_URL=http://localhost:3001
POST_SERVICE_URL=http://localhost:3002
COMMENT_SERVICE_URL=http://localhost:3003
EOF

echo -e "${GREEN}✓ Environment files created${NC}"
echo ""

echo "════════════════════════════════════════════════════════"
echo -e "${GREEN}Setup completed successfully!${NC}"
echo "════════════════════════════════════════════════════════"
echo ""
echo "To start the services, open 4 terminal windows and run:"
echo ""
echo -e "${YELLOW}Terminal 1:${NC} cd user-service && npm start"
echo -e "${YELLOW}Terminal 2:${NC} cd post-service && npm start"
echo -e "${YELLOW}Terminal 3:${NC} cd comment-service && npm start"
echo -e "${YELLOW}Terminal 4:${NC} cd api-gateway && npm start"
echo ""
echo "Then access: http://localhost:3000"
echo ""