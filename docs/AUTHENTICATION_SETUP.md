# LAVENORA Authentication & Google OAuth Setup Guide

## Architecture Overview
LAVENORA employs an enterprise-grade authentication architecture powered by **Supabase Auth** (`@supabase/ssr`) and official **Google OAuth 2.0**:
- **Frontend Session Management:** Secure, HTTP-only cookie session handling with automated token refresh via Next.js 15 Middleware (`src/middleware.ts`).
- **Protected Routes:** Unauthenticated requests to `/`, `/chat`, `/studio/*`, `/library`, and `/settings` are intercepted and redirected to `/login` with preservation of the `next` destination.
- **Backend Authorization:** FastAPI endpoints enforce user isolation via Bearer JWT decoding and verification (`app/core/auth.py`), scoping conversations and generated assets to each user's unique `user_id`.
- **Zero Secret Exposure:** Only the public Anon Key is accessed client-side. The Google Client Secret and Supabase Service Role Key are strictly kept in provider dashboards and server environments.

---

## 1. Quick Local Configuration

### Step A: Configure Frontend Environment
Create or edit `frontend/.env.local`:
```bash
NEXT_PUBLIC_SUPABASE_URL="https://<your-project-id>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<your-supabase-anon-key>"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Step B: Configure Backend Environment
Edit `backend/.env`:
```bash
# Found in Supabase Project Settings -> API -> JWT Settings -> JWT Secret
SUPABASE_JWT_SECRET="<your-supabase-jwt-secret>"
```

---

## 2. Setting Up Google OAuth (Step-by-Step)

### A. Google Cloud Console
1. Visit the [Google Cloud Console Credentials Page](https://console.cloud.google.com/apis/credentials).
2. Click **Create Credentials** &rarr; **OAuth client ID**.
3. Set Application type to **Web application**.
4. Set Name to `LAVENORA AI`.
5. Under **Authorized redirect URIs**, add your Supabase Auth callback URL:
   ```
   https://<your-project-id>.supabase.co/auth/v1/callback
   ```
6. Click **Create** and copy your:
   - **Client ID**
   - **Client Secret**

### B. Supabase Dashboard
1. Open your project on [supabase.com/dashboard](https://supabase.com/dashboard).
2. Navigate to **Authentication** &rarr; **Providers** &rarr; **Google**.
3. Toggle Google to **Enabled**.
4. Paste the **Client ID** and **Client Secret** obtained from Google Cloud.
5. Under **Authentication** &rarr; **URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production domain).
   - In **Redirect URLs**, add `http://localhost:3000/auth/callback`.
6. Click **Save**.

---

## 3. Implemented Authentication Flows

| Route | Feature | Details |
| :--- | :--- | :--- |
| `/welcome` | **Welcome / Entry Page** | Luxury branded landing with emblem, tagline, Google OAuth, and navigation. |
| `/login` | **Sign In** | Email/Password login, password toggle, "Remember this device", forgot password link, Google OAuth. |
| `/signup` | **Registration** | Full name, email, password strength check (min 8 chars), password match validation, Google OAuth. |
| `/forgot-password`| **Password Recovery**| User enters email, receives recovery link. Prevents email enumeration. |
| `/reset-password` | **Password Reset** | Secure token-verified new password confirmation. |
| `/auth/callback` | **OAuth Callback** | Route handler that exchanges authorization codes for session tokens. |
| `/api/v1/user/me` | **User Profile API** | FastAPI protected endpoint returning user identity and personal preferences. |
