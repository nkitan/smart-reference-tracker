# Deployment Guide

This guide covers different deployment options for Smart Reference Tracker.

## Prerequisites

- Supabase project set up with the provided SQL schema
- Environment variables configured
- Domain name (for production deployments)

## Environment Variables

All deployments require these environment variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Vercel (Recommended)

Vercel is the easiest way to deploy Next.js applications.

### Steps:

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Sign up/login with GitHub
   - Click "New Project"
   - Import your repository

3. **Configure Environment Variables**
   - In Vercel dashboard, go to Settings → Environment Variables
   - Add your Supabase credentials
   - Set environment to "Production"

4. **Deploy**
   - Vercel automatically deploys on every push to main
   - Custom domains can be configured in the Domains section

### Vercel Configuration

Create `vercel.json` (optional):

```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "installCommand": "npm install",
  "env": {
    "NEXT_PUBLIC_SUPABASE_URL": "@supabase-url",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "@supabase-anon-key"
  }
}
```

## Netlify

### Steps:

1. **Build Settings**
   - Build command: `npm run build`
   - Publish directory: `.next`

2. **Environment Variables**
   - Go to Site settings → Environment variables
   - Add your Supabase credentials

3. **Deploy**
   - Connect GitHub repository
   - Netlify auto-deploys on push

### Netlify Configuration

Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Railway

### Steps:

1. **Connect Repository**
   - Go to [railway.app](https://railway.app)
   - Connect your GitHub repository

2. **Configure**
   - Railway auto-detects Next.js
   - Add environment variables in the Variables tab

3. **Deploy**
   - Automatic deployment on push

## AWS Amplify

### Steps:

1. **Connect Repository**
   - Go to AWS Amplify Console
   - Connect your GitHub repository

2. **Build Settings**
   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm install
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: .next
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
   ```

3. **Environment Variables**
   - Add in Amplify console under App settings

## Docker Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --only=production

FROM node:18-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
      - NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}
    restart: unless-stopped
```

### Deploy Commands

```bash
# Build image
docker build -t smart-reference-tracker .

# Run container
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=your_url \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key \
  smart-reference-tracker
```

## DigitalOcean App Platform

### Steps:

1. **Create App**
   - Go to DigitalOcean Apps
   - Connect GitHub repository

2. **Configuration**
   - App Platform auto-detects Next.js
   - Add environment variables in the app settings

3. **Deploy**
   - Automatic deployment on push

### App Spec (app.yaml)

```yaml
name: smart-reference-tracker
services:
- name: web
  source_dir: /
  github:
    repo: yourusername/smart-reference-tracker
    branch: main
  run_command: npm start
  environment_slug: node-js
  instance_count: 1
  instance_size_slug: basic-xxs
  envs:
  - key: NEXT_PUBLIC_SUPABASE_URL
    value: your_supabase_url
  - key: NEXT_PUBLIC_SUPABASE_ANON_KEY
    value: your_supabase_anon_key
```

## Custom Server Deployment

### Using PM2

1. **Install PM2**
   ```bash
   npm install -g pm2
   ```

2. **Create ecosystem.config.js**
   ```javascript
   module.exports = {
     apps: [
       {
         name: 'smart-reference-tracker',
         script: 'npm',
         args: 'start',
         instances: 'max',
         exec_mode: 'cluster',
         env: {
           NODE_ENV: 'production',
           PORT: 3000
         }
       }
     ]
   }
   ```

3. **Deploy**
   ```bash
   npm run build
   pm2 start ecosystem.config.js
   ```

### Nginx Configuration

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## SSL/HTTPS Setup

### Using Certbot (Let's Encrypt)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## Environment-Specific Configurations

### Production
- Enable all security headers
- Use production Supabase project
- Configure proper domain CORS
- Set up monitoring and logging

### Staging
- Use staging Supabase project
- Basic authentication for access control
- Less aggressive caching

### Development
- Hot reload enabled
- Detailed error messages
- Development tools enabled

## Post-Deployment Checklist

- [ ] Verify environment variables are set
- [ ] Test user registration and login
- [ ] Verify database connections
- [ ] Test real-time functionality
- [ ] Check WhatsApp integration
- [ ] Verify mobile responsiveness
- [ ] Test dark/light theme switching
- [ ] Confirm offline functionality
- [ ] Set up monitoring and alerts
- [ ] Configure backup strategy
- [ ] Test error handling
- [ ] Verify security headers

## Monitoring and Maintenance

### Recommended Tools
- **Uptime Monitoring**: Pingdom, UptimeRobot
- **Performance**: Vercel Analytics, Google PageSpeed
- **Error Tracking**: Sentry, LogRocket
- **Database Monitoring**: Supabase Dashboard

### Maintenance Tasks
- Regular dependency updates
- Database backup verification
- Security audit reviews
- Performance optimization
- Log rotation and cleanup

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check Node.js version (18+)
   - Verify all dependencies are installed
   - Check for TypeScript errors

2. **Environment Variables**
   - Ensure all required variables are set
   - Check variable names match exactly
   - Verify Supabase URL and key format

3. **Database Connection**
   - Verify Supabase project is active
   - Check RLS policies are enabled
   - Ensure SQL schema is properly applied

4. **Performance Issues**
   - Enable caching headers
   - Optimize images and assets
   - Use CDN for static content
   - Monitor database queries

For additional help, check the [troubleshooting section](../README.md#troubleshooting) in the main README.
