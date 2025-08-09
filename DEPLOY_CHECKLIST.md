# ✅ **Simple Deployment Checklist**

## **Before You Start - What You Need:**
- GitHub account (to store your code)
- OpenAI API key (you already have this)
- 30 minutes of time

---

## **Step 1: Push Code to GitHub (5 minutes)**

1. **Create GitHub Repository:**
   - Go to [github.com](https://github.com) and login
   - Click **"New repository"**
   - Name: `guess-who-game`
   - Make it **Public**
   - Click **"Create repository"**

2. **Upload Your Code:**
   - Download GitHub Desktop or use command line
   - Push your entire `akinator` folder to the repository

---

## **Step 2: Database Setup (5 minutes)**

1. **Go to [supabase.com](https://supabase.com)**
2. **Sign up with GitHub**
3. **Create new project:**
   - Name: `guess-who-db`
   - Strong password (save it!)
   - Region: closest to you
4. **Copy connection string:**
   - Settings → Database → Connection string (URI format)
   - Save this URL!

---

## **Step 3: Deploy Backend (10 minutes)**

1. **Go to [railway.app](https://railway.app)**
2. **Login with GitHub**
3. **New Project → Deploy from GitHub**
4. **Select your `guess-who-game` repository**
5. **Configure:**
   - Root Directory: `server`
   - Start Command: `npm run start:prod`
6. **Add Environment Variables:**
   ```
   DATABASE_URL=your_supabase_url_here
   OPENAI_API_KEY=your_openai_key_here
   NODE_ENV=production
   ```
7. **Deploy and copy the Railway URL**

---

## **Step 4: Deploy Frontend (5 minutes)**

1. **Go to [vercel.com](https://vercel.com)**
2. **Sign up with GitHub**
3. **Import your `guess-who-game` repository**
4. **Add Environment Variable:**
   ```
   NEXT_PUBLIC_API_URL=your_railway_url_here
   ```
5. **Deploy and get your live game URL!**

---

## **Step 5: Setup Database (5 minutes)**

1. **Open terminal in your project**
2. **Run these commands:**
   ```bash
   cd server
   DATABASE_URL="your_supabase_url" npx prisma migrate deploy
   DATABASE_URL="your_supabase_url" npx prisma generate
   ```

---

## **🎉 Done! Your Game is Live!**

**Your URLs:**
- **Game**: `https://your-app.vercel.app`
- **Admin**: `https://your-app.vercel.app/admin` (password: admin123)

**Test it:**
1. Visit your game URL
2. Play a game
3. Check admin panel
4. Share with friends!

---

## **Need Help?**
- Railway not working? Check the "Deployments" tab for error logs
- Vercel not working? Check "Functions" tab for error logs
- Database issues? Verify your connection string in Supabase

**Your game will be accessible worldwide once deployed!** 🌍
