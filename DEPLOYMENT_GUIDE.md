# 🚀 Complete Deployment Guide - "Guess Who!" Game

## **Step-by-Step Deployment Process**

### **Phase 1: Database Setup (Supabase) ✅**
You should have completed this and have your database connection string.

### **Phase 2: Deploy Backend API (Railway)**

#### **2.1 Create Railway Account**
1. Go to [railway.app](https://railway.app)
2. Click **"Login"** → **"Login with GitHub"**
3. Authorize Railway to access your GitHub

#### **2.2 Create New Project**
1. Click **"New Project"**
2. Select **"Deploy from GitHub repo"**
3. Choose your akinator repository
4. Select **"Deploy Now"**

#### **2.3 Configure Backend Service**
1. Railway will detect your Node.js app automatically
2. Click on your deployed service
3. Go to **"Settings"** tab
4. Set **Root Directory** to: `server`
5. Set **Start Command** to: `npm run start:prod`

#### **2.4 Add Environment Variables**
1. Go to **"Variables"** tab
2. Add these variables:

```
DATABASE_URL=your_supabase_connection_string_here
OPENAI_API_KEY=your_openai_api_key_here
NODE_ENV=production
PORT=3001
```

3. **Replace** `your_supabase_connection_string_here` with your actual Supabase URL
4. **Replace** `your_openai_api_key_here` with your OpenAI API key

#### **2.5 Deploy Backend**
1. Click **"Deploy"** 
2. Wait for deployment (2-3 minutes)
3. You'll get a URL like: `https://your-app-name.up.railway.app`
4. **Save this URL** - this is your backend API URL!

#### **2.6 Test Backend**
1. Visit: `https://your-app-name.up.railway.app/health`
2. You should see: `{"status":"healthy",...}`
3. If you see this, your backend is working! 🎉

---

### **Phase 3: Deploy Frontend (Vercel)**

#### **3.1 Create Vercel Account**
1. Go to [vercel.com](https://vercel.com)
2. Click **"Sign Up"** → **"Continue with GitHub"**
3. Authorize Vercel

#### **3.2 Import Project**
1. Click **"Add New..."** → **"Project"**
2. Find your akinator repository
3. Click **"Import"**

#### **3.3 Configure Frontend**
1. **Framework Preset**: Next.js (auto-detected)
2. **Root Directory**: Leave empty (default)
3. **Build Command**: `npm run build`
4. **Output Directory**: `.next`

#### **3.4 Add Environment Variables**
1. Click **"Environment Variables"**
2. Add this variable:

```
NEXT_PUBLIC_API_URL=https://your-railway-backend-url.up.railway.app
```

3. **Replace** with your actual Railway backend URL from Step 2.5

#### **3.5 Deploy Frontend**
1. Click **"Deploy"**
2. Wait for deployment (2-3 minutes)
3. You'll get a URL like: `https://your-app-name.vercel.app`
4. **This is your live game URL!** 🚀

---

### **Phase 4: Final Configuration**

#### **4.1 Update Backend CORS**
1. Go back to Railway → Your backend service
2. Add this environment variable:

```
FRONTEND_URL=https://your-vercel-frontend-url.vercel.app
```

3. **Replace** with your actual Vercel URL from Step 3.5
4. Redeploy the backend service

#### **4.2 Set Up Database**
1. Open terminal in your project folder
2. Navigate to server directory: `cd server`
3. Run database migration:

```bash
DATABASE_URL="your_supabase_connection_string" npx prisma migrate deploy
```

4. Generate Prisma client:

```bash
DATABASE_URL="your_supabase_connection_string" npx prisma generate
```

---

## **🎉 Your App is Live!**

### **URLs You Now Have:**
- **Game URL**: `https://your-app-name.vercel.app`
- **Admin Panel**: `https://your-app-name.vercel.app/admin`
- **Backend API**: `https://your-app-name.up.railway.app`

### **Test Your Deployment:**
1. Visit your game URL
2. Enter a name and start playing
3. Visit `/admin` and login with password: `admin123`
4. Set a target person and test the game

### **Share with Users:**
Your game is now accessible worldwide at your Vercel URL!

---

## **Troubleshooting**

### **If Backend Doesn't Work:**
1. Check Railway logs: Service → "Deployments" → Click latest deployment
2. Verify environment variables are set correctly
3. Check database connection string format

### **If Frontend Doesn't Work:**
1. Check Vercel logs: Project → "Functions" → View logs
2. Verify `NEXT_PUBLIC_API_URL` points to your Railway backend
3. Ensure backend is responding at `/health`

### **If Database Doesn't Work:**
1. Verify Supabase connection string is correct
2. Check if database migration ran successfully
3. Test connection in Supabase SQL editor

---

## **Free Tier Limits:**
- **Supabase**: 500MB database, 2GB bandwidth/month
- **Railway**: $5 credit/month (should cover your usage)
- **Vercel**: 100GB bandwidth, unlimited deployments

These limits are more than enough for 500+ daily users! 🎯
