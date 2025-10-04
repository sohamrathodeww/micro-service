@echo off
echo ════════════════════════════════════════════════════════
echo   Blog Microservices Setup Script
echo ════════════════════════════════════════════════════════
echo.

REM Step 1: Setup MySQL Databases
echo Step 1: Setting up MySQL databases...
echo Please enter your MySQL root password when prompted:
mysql -u root -p < database/1_create_databases.sql
mysql -u root -p < database/2_users_schema.sql
mysql -u root -p < database/3_posts_schema.sql
mysql -u root -p < database/4_comments_schema.sql
echo [OK] Databases created successfully
echo.

REM Step 2: Install dependencies
echo Step 2: Installing dependencies...

echo Installing user-service dependencies...
cd user-service
call npm install
cd ..

echo Installing post-service dependencies...
cd post-service
call npm install
cd ..

echo Installing comment-service dependencies...
cd comment-service
call npm install
cd ..

echo Installing api-gateway dependencies...
cd api-gateway
call npm install
cd ..

echo [OK] All dependencies installed
echo.

REM Step 3: Create .env files
echo Step 3: Creating .env files...

(
echo PORT=3001
echo DB_HOST=localhost
echo DB_PORT=3306
echo DB_USER=root
echo DB_PASSWORD=
echo JWT_SECRET=your-secret-key-change-in-production
echo POST_SERVICE_URL=http://localhost:3002
echo COMMENT_SERVICE_URL=http://localhost:3003
echo NODE_ENV=development
) > user-service/.env

(
echo PORT=3002
echo DB_HOST=localhost
echo DB_PORT=3306
echo DB_USER=root
echo DB_PASSWORD=
echo USER_SERVICE_URL=http://localhost:3001
echo COMMENT_SERVICE_URL=http://localhost:3003
echo NODE_ENV=development
) > post-service/.env

(
echo PORT=3003
echo DB_HOST=localhost
echo DB_PORT=3306
echo DB_USER=root
echo DB_PASSWORD=
echo USER_SERVICE_URL=http://localhost:3001
echo POST_SERVICE_URL=http://localhost:3002
echo NODE_ENV=development
) > comment-service/.env

(
echo PORT=3000
echo USER_SERVICE_URL=http://localhost:3001
echo POST_SERVICE_URL=http://localhost:3002
echo COMMENT_SERVICE_URL=http://localhost:3003
) > api-gateway/.env

echo [OK] Environment files created
echo.

echo ════════════════════════════════════════════════════════
echo Setup completed successfully!
echo ════════════════════════════════════════════════════════
echo.
echo To start the services, open 4 command prompts and run:
echo.
echo Terminal 1: cd user-service ^&^& npm start
echo Terminal 2: cd post-service ^&^& npm start
echo Terminal 3: cd comment-service ^&^& npm start
echo Terminal 4: cd api-gateway ^&^& npm start
echo.
echo Then access: http://localhost:3000
echo.
pause