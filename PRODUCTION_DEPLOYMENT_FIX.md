# Production Deployment Fix Guide

## Issues Fixed

1. **CORS Configuration** - API calls failing from production frontend
2. **Session Configuration** - Authentication issues in production  
3. **Leave Request Approval** - API endpoint errors

## Required Changes for Production Deployment

### 1. Update Backend .env File

Copy the `.env.production.example` file content to your production `.env` file and update these critical values:

```env
# Change from local to production
APP_ENV=production
APP_DEBUG=false
APP_URL=https://back.hr3workforceops.jampzdev.com

# Update session domain for production
SESSION_DOMAIN=.hr3workforceops.jampzdev.com
SESSION_SECURE_COOKIE=true

# CRITICAL: Add your production frontend URL(s)
ALLOWED_ORIGINS=https://front.hr3workforceops.jampzdev.com,https://hr3workforceops.jampzdev.com

# Update HR4 backend URL if needed
HR4_BACKEND_URL=https://hr4armai.jampzdev.com

# Set log level to error for production
LOG_LEVEL=error
```

### 2. Clear Cache After Changes

After updating the .env file, run these commands:

```bash
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear
```

### 3. Verify CORS Configuration

The `config/cors.php` file uses: `explode(',', env('ALLOWED_ORIGINS'))`

This means you can add multiple origins separated by commas:
```
ALLOWED_ORIGINS=https://domain1.com,https://domain2.com,https://domain3.com
```

### 4. Database Migrations

Ensure all migrations are run in production:
```bash
php artisan migrate --force
```

### 5. Frontend Environment

Make sure your frontend also points to the correct production API:

**frontend/.env.production:**
```env
VITE_API_URL=https://back.hr3workforceops.jampzdev.com
VITE_AUTH_URL=https://auth.jolitravel.local
VITE_HR4_URL=https://hr4armai.jampzdev.com
```

### 6. SSL/HTTPS Configuration

Ensure your web server (Apache/Nginx) is configured with:
- Valid SSL certificates
- HTTPS redirect
- Proper reverse proxy settings if using one

### 7. Session Configuration

For cross-domain sessions to work:
- `SESSION_SAME_SITE=none` (required for cross-domain)
- `SESSION_SECURE_COOKIE=true` (required when using HTTPS)
- `SESSION_DOMAIN=.hr3workforceops.jampzdev.com` (note the leading dot for subdomains)

## Troubleshooting

### Issue: "Failed to approve leave request"
**Cause:** CORS blocking the POST request or authentication session not working

**Solutions:**
1. Check browser console for exact error
2. Verify ALLOWED_ORIGINS includes your frontend URL
3. Check SESSION_DOMAIN matches your production domain
4. Verify SESSION_SECURE_COOKIE=true when using HTTPS

### Issue: "XHR failed loading: GET claims-requests/reimbursements"
**Cause:** CORS policy blocking or incorrect API endpoint

**Solutions:**
1. Verify ALLOWED_ORIGINS in production .env
2. Check that credentials are being sent with requests
3. Verify backend routes are registered: `php artisan route:list`

### Issue: Authentication not persisting
**Cause:** Session configuration mismatch

**Solutions:**
1. Check SESSION_DOMAIN matches your production domain
2. Ensure SESSION_SECURE_COOKIE=true for HTTPS
3. Verify SESSION_SAME_SITE=none for cross-domain
4. Clear browser cookies and try again

## Testing Production Deployment

1. Test CORS by opening browser console at your production URL
2. Check Network tab for API request headers
3. Verify `Access-Control-Allow-Origin` header in responses
4. Test all critical features:
   - Login/Authentication
   - Leave request approval
   - Claims submission
   - Reimbursements loading

## Quick Checklist

- [ ] Updated .env with production values
- [ ] Set ALLOWED_ORIGINS to production frontend URL
- [ ] Set SESSION_DOMAIN to production domain
- [ ] Set SESSION_SECURE_COOKIE=true
- [ ] Set APP_DEBUG=false
- [ ] Ran `php artisan config:clear`
- [ ] Ran `php artisan cache:clear`
- [ ] Verified SSL certificate is valid
- [ ] Tested authentication flow
- [ ] Tested leave approval
- [ ] Tested claims/reimbursements loading
