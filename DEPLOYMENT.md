# Deploying SmartStock Pro to Render

This guide walks you through deploying SmartStock Pro to Render, a cloud platform that will host both your backend API and frontend application.

## Prerequisites

- [x] GitHub account
- [x] Render account (free tier available at [render.com](https://render.com))
- [x] Supabase PostgreSQL database (already configured)
- [x] Project pushed to a GitHub repository

## Deployment Architecture

Your application will be deployed as:
- **Backend**: Web Service (Node.js Express API)
- **Frontend**: Static Site (React application)
- **Database**: Supabase PostgreSQL (external)

## Step 1: Prepare Your Repository

1. **Commit all changes**:
   ```bash
   git add .
   git commit -m "Add Render deployment configuration"
   git push origin main
   ```

2. **Verify files are in your repository**:
   - `render.yaml` at project root
   - Updated `backend/package.json` with build script
   - Updated `backend/src/server.js` with CORS configuration
   - Updated `frontend/vite.config.js` with build configuration
   - Updated `frontend/src/services/api.js` with environment-aware API URL

## Step 2: Create Render Account

1. Go to [render.com](https://render.com)
2. Sign up or log in (you can use GitHub authentication)
3. You'll be directed to your Render Dashboard

## Step 3: Deploy Using Blueprint

Render Blueprint automates the deployment of both frontend and backend services.

1. **Connect Your Repository**:
   - Click **"New +"** → **"Blueprint"**
   - Click **"Connect to GitHub"** (if not already connected)
   - Authorize Render to access your repositories
   - Select your SmartStock Pro repository

2. **Configure Blueprint**:
   - Render will detect your `render.yaml` file
   - Click **"Apply Blueprint"**
   - You'll see two services being created:
     - `smartstock-backend` (Web Service)
     - `smartstock-frontend` (Static Site)

3. **Set Environment Variables**:
   
   > **Important**: You need to manually set these environment variables for the backend service.

   For **smartstock-backend** service:
   - Click on the backend service name
   - Go to **"Environment"** tab
   - Add the following environment variables:

   | Variable | Value | Notes |
   |----------|-------|-------|
   | `DATABASE_URL` | Your Supabase pooler URL | Copy from your `.env` file |
   | `DIRECT_URL` | Your Supabase direct URL | Copy from your `.env` file |
   | `JWT_SECRET` | Your JWT secret | Copy from your `.env` file or generate a new one |
   | `NODE_ENV` | `production` | Manually set to "production" |
   | `FRONTEND_URL` | (will be set after frontend deploys) | Leave blank for now |

   **Finding Your Backend URL**:
   - After backend deploys, you'll see a URL like: `https://smartstock-backend.onrender.com`
   - Copy this URL

4. **Update Frontend URL in Backend**:
   - After your frontend deploys (you'll get a URL like `https://smartstock-frontend.onrender.com`)
   - Go back to your backend service → **Environment** tab
   - Add/Update `FRONTEND_URL` with your frontend URL (e.g., `https://smartstock-frontend.onrender.com`)
   - Save changes (backend will redeploy automatically)

## Step 4: Monitor Deployment

1. **Backend Deployment**:
   - Click on `smartstock-backend` service
   - Go to **"Logs"** tab
   - Watch for:
     ```
     ✅ Database connected successfully
     🚀 Server is running on port 10000
     ```
   - This may take 5-10 minutes on first deploy (installing dependencies + running migrations)

2. **Frontend Deployment**:
   - Click on `smartstock-frontend` service
   - Go to **"Logs"** tab
   - Watch for successful build completion
   - This usually takes 2-5 minutes

## Step 5: Verify Deployment

### Backend Health Check

1. Visit your backend URL: `https://your-backend-name.onrender.com/api/health`
2. You should see:
   ```json
   {
     "status": "ok",
     "message": "SmartStock Pro API is running"
   }
   ```

### Frontend Application

1. Visit your frontend URL: `https://your-frontend-name.onrender.com`
2. You should see the SmartStock Pro login page
3. Open browser DevTools (F12) → Console
4. Check for any errors (there should be none)

### Test Login

1. Try logging in with your credentials
2. Check browser DevTools → Network tab
3. API calls should go to your backend URL
4. You should be successfully authenticated and redirected to the dashboard

## Step 6: Database Migration Verification

Your database migrations should run automatically during backend deployment.

To verify:
1. Check backend logs for migration messages
2. Or connect to your Supabase database and verify tables exist:
   - Go to Supabase Dashboard → Your Project → Table Editor
   - You should see tables like: `users`, `items`, `stock_movements`, `warehouses`, etc.

## Important Notes

### Free Tier Limitations

Render's free tier has some limitations:
- **Services spin down after 15 minutes of inactivity**
- First request after spin-down takes 30-60 seconds to wake up
- 750 hours/month of runtime (sufficient for development/testing)

### Environment Variables

> **Security**: Never commit `.env` files to your repository. Environment variables are set in Render's dashboard and kept secure.

### Custom Domain (Optional)

To use your own domain:
1. Go to service → **Settings** tab
2. Scroll to **Custom Domains**
3. Click **Add Custom Domain**
4. Follow instructions to configure DNS

## Troubleshooting

### Backend Won't Start

**Issue**: Backend logs show database connection errors

**Solution**: 
- Verify `DATABASE_URL` and `DIRECT_URL` in environment variables
- Make sure URLs are from Supabase (pooler and direct connection)
- Check Supabase dashboard to ensure database is running

### Frontend Can't Connect to Backend

**Issue**: Frontend shows network errors or "Failed to fetch" errors

**Solution**:
- Verify `VITE_API_URL` is set to your backend URL
- Check backend logs to ensure it's running
- Verify CORS: Make sure `FRONTEND_URL` is set in backend environment variables
- Check browser console for CORS errors

### Build Fails

**Issue**: Deployment fails during build

**Solution**:
- Check logs for specific error messages
- Common issues:
  - Missing dependencies in `package.json`
  - Build script errors
  - Environment variable issues

### Migrations Fail

**Issue**: "Error running migrations" in logs

**Solution**:
- Verify `DIRECT_URL` is correct (not the pooler URL)
- Check Prisma schema syntax
- Ensure database is accessible from Render

### Backend Spins Down (Free Tier)

**Issue**: First request takes very long after inactivity

**Solution**:
- This is expected behavior on free tier
- Consider upgrading to a paid plan for production use
- Or use a separate service to ping your backend every 10 minutes (various free options available)

## Post-Deployment Checklist

- [ ] Backend health check returns success
- [ ] Frontend loads without errors
- [ ] Can log in successfully
- [ ] Dashboard displays correctly
- [ ] Can create/read/update items
- [ ] Can record stock movements
- [ ] Database operations work correctly
- [ ] File uploads work (if using them)

## Updating Your Application

To deploy updates:

1. Make changes to your code locally
2. Test locally
3. Commit and push to GitHub:
   ```bash
   git add .
   git commit -m "Your update message"
   git push origin main
   ```
4. Render will automatically detect changes and redeploy
5. Monitor deployment in Render dashboard

## Getting Support

- **Render Documentation**: [render.com/docs](https://render.com/docs)
- **Render Community**: [community.render.com](https://community.render.com)
- **Supabase Documentation**: [supabase.com/docs](https://supabase.com/docs)

## Next Steps

Once deployed successfully:
1. Change the default OWNER password
2. Set up proper backup strategy
3. Monitor application logs regularly
4. Consider setting up custom domain
5. Review and update CORS settings if needed
6. Set up monitoring/alerting (Render provides basic metrics)

---

**Congratulations!** 🎉 Your SmartStock Pro application is now live on Render!
