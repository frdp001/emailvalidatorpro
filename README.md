# EmailValidator Pro - Deployment Guide

EmailValidator Pro is a full-stack application built with React (Vite) and Express. This guide explains how to deploy the application to various platforms.

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`.

## Production Build

To create a production-ready build:

1. Build the frontend assets:
   ```bash
   npm run build
   ```
   This generates the static files in the `dist/` directory.

2. Start the production server:
   ```bash
   npm start
   ```
   The Express server will serve the static files from `dist/` and handle API requests.

---

## Deployment Options

### 1. Cloudflare Pages (Full-Stack)

Since this app uses an Express backend for DNS lookups, you have two options for Cloudflare:

#### Option A: Cloudflare Pages + Functions (Recommended)
1. **Convert API to Functions**: Move the logic from `server.ts` into the `functions/api` directory using [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/platform/functions/).
2. **DNS Lookups**: Use the `dns` module compatible with the Cloudflare Workers runtime (or a Web-based DNS-over-HTTPS API).
3. **Deploy**:
   - Connect your GitHub repository to Cloudflare Pages.
   - Build command: `npm run build`
   - Build output directory: `dist`

#### Option B: Cloudflare Workers (Proxy)
Deploy the frontend to Pages and the Express backend to a Cloudflare Worker (using `itty-router` or `hono`) or another Node.js host.

### 2. Railway / Render / Heroku (Node.js Host)

These platforms are the easiest for full-stack Node.js apps like this one.

1. **Connect Repository**: Link your GitHub/GitLab repo.
2. **Configure Build Settings**:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
3. **Environment Variables**:
   - `NODE_ENV`: `production`
   - `PORT`: `3000` (or as provided by the platform)

### 3. Vercel

Vercel supports Vite and Serverless Functions automatically.

1. **Project Setup**: Import the project into Vercel.
2. **API Routes**: Vercel will automatically treat files in an `api/` directory as Serverless Functions. You may need to rename `server.ts` logic to fit the Vercel `api/` structure.
3. **Build Settings**:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`

---

## Technical Considerations

- **DNS Restrictions**: Some serverless environments (like standard Cloudflare Workers) have restricted access to the native Node.js `dns` module. For these environments, consider using a DNS-over-HTTPS API (like Google or Cloudflare's) for MX record lookups.
- **Concurrency**: The app is configured to handle 30 concurrent DNS lookups. In high-traffic production environments, you may want to adjust this in `server.ts` based on your server's capacity.
- **Timeouts**: Large bulk uploads (5,000+) are chunked on the frontend to avoid gateway timeouts. Ensure your hosting provider's timeout limit is at least 30 seconds.
