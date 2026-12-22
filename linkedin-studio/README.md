# AegisPost — IT & Defence LinkedIn Studio

A zero-dependency Node.js web app to **draft, enhance, OPSEC-check, preview, and publish** LinkedIn posts focused on IT, Cybersecurity, GovTech, and Defence.

## Features

- **IT & Defence Post Enhancer**: Sharpens rough drafts using domain-specific tone presets (*Executive Brief*, *Technical Deep-Dive*, *Thought Leadership*, *Tactical Lesson*, *Policy & Strategy*, *Career / Milestone*) and focus areas (*Zero Trust*, *Cybersecurity*, *Sovereign Cloud*, *C4ISR*, *Defence AI*, *DevSecOps*, *Dual-Use Tech*, *Procurement & Policy*).
- **Built-in OPSEC & Compliance Checker**: Automatically flags potential risks before publishing (classification markings, internal RFC1918 IP addresses, API keys/credentials, tender/contract IDs, specific CVE/exploit references, operational schedules, and emails).
- **Live Post Scoring & Hook Generator**: Scores Hook strength, Clarity, Domain authority, CTA, and OPSEC readiness, plus generates 4 swappable opening hooks.
- **LinkedIn Feed Preview**: Real-time mobile and desktop preview with LinkedIn's `...see more` fold.
- **Official LinkedIn OAuth 2.0 + Posts API**: Connect your own LinkedIn account (`openid`, `profile`, `w_member_social`), choose visibility (*Public* or *Connections only*), test with **Dry Run**, and publish directly.
- **Optional Gemini Live AI**: Add `GEMINI_API_KEY` in `.env` to upgrade rewrites with live Gemini AI; falls back automatically to the built-in enhancer when not configured.
- **Local Drafts & History Library**: Saves drafts, voice profile, and publish logs locally in `data/store.json` (git-ignored).

## Quick Start

```powershell
cd "C:\Users\ANUSH ANANYA\.gemini\antigravity\scratch\linkedin-it-defence-enhancer"
Copy-Item .env.example .env
npm start
```

Open `http://localhost:3000` in your browser.

## Connect Your LinkedIn Account

1. Go to the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps) and create an app.
2. Under **Products**, enable:
   - **Sign In with LinkedIn using OpenID Connect**
   - **Share on LinkedIn**
3. Under **Auth**, add this Redirect URL:
   ```
   http://localhost:3000/api/linkedin/callback
   ```
4. Add your `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` to `.env`, then restart `npm start`.
5. Open the **LinkedIn Connect** tab in the app and click **Connect with LinkedIn**.

## Security Notes

- `.env` and `data/` are excluded in `.gitignore` so credentials and OAuth tokens stay strictly on your machine.
- Use **Test Publish (Dry Run)** first to verify formatting and OPSEC posture before posting live.
