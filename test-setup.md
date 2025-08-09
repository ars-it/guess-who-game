# Test Setup Guide

This guide will help you verify that your Akinator game is set up correctly.

## Prerequisites Check

1. **Node.js Version**
   ```bash
   node --version
   # Should be 18.0.0 or higher
   ```

2. **npm Version**
   ```bash
   npm --version
   # Should be 8.0.0 or higher
   ```

## Installation Verification

1. **Check Dependencies**
   ```bash
   # In the main directory
   npm list --depth=0
   
   # In the server directory
   cd server
   npm list --depth=0
   cd ..
   ```

2. **Verify File Structure**
   ```
   akinator/
   ├── src/app/
   │   ├── page.tsx          ✅ Landing page
   │   ├── game/page.tsx     ✅ Game page
   │   └── layout.tsx        ✅ Root layout
   ├── server/
   │   ├── index.ts          ✅ Express server
   │   ├── package.json      ✅ Server dependencies
   │   └── tsconfig.json     ✅ TypeScript config
   └── package.json          ✅ Main dependencies
   ```

## Running the Application

1. **Start Both Servers**
   ```bash
   npm run dev:full
   ```

2. **Verify Servers are Running**
   - Frontend: http://localhost:3000 (should show Akinator landing page)
   - Backend: http://localhost:3001 (should be accessible)

3. **Test API Endpoints**
   ```bash
   # Test player registration
   curl -X POST http://localhost:3001/api/store-player \
     -H "Content-Type: application/json" \
     -d '{"name":"Test Player"}'
   
   # Should return: {"name":"Test Player","session_id":"..."}
   ```

## Game Flow Test

1. **Open Browser**
   - Navigate to http://localhost:3000
   - Should see the Akinator landing page

2. **Enter Player Name**
   - Type a name in the input field
   - Click "Start Game"
   - Should redirect to /game

3. **Test Chat Interface**
   - Should see welcome message
   - Type a question like "Is this person famous?"
   - Should receive a mock response (Yes/No/Maybe/etc.)

4. **Test Logout**
   - Click logout button
   - Should redirect back to landing page

## Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Check what's using port 3000 or 3001
   netstat -ano | findstr :3000
   netstat -ano | findstr :3001
   ```

2. **TypeScript Errors**
   ```bash
   # Reinstall dependencies
   rm -rf node_modules package-lock.json
   npm install
   
   # In server directory
   cd server
   rm -rf node_modules package-lock.json
   npm install
   cd ..
   ```

3. **CORS Issues**
   - Ensure the backend is running on port 3001
   - Check that CORS is properly configured in server/index.ts

4. **LocalStorage Issues**
   - Ensure you're using a modern browser
   - Check browser console for errors

### Error Messages

- **"Failed to store player"**: Backend server not running
- **"Failed to get response"**: Backend server not running or CORS issue
- **"Player not found"**: Session ID not found in backend memory

## Support

If you encounter issues:
1. Check the browser console for errors
2. Check the terminal for server errors
3. Verify all dependencies are installed
4. Ensure both servers are running
5. Check the README.md for detailed setup instructions
