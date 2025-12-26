# JobLogger: Web Deployment Guide (Vercel)

This guide will help you put JobLogger on the public internet so you can access it from any device (Phone, Laptop, Tablet) without worrying about Wi-Fi or Firewalls.

## Prerequisites
1.  **GitHub Account**: [Sign up here](https://github.com/) if you don't have one.
2.  **Vercel Account**: [Sign up here](https://vercel.com/signup) (Login with your GitHub account).

---

## Step 1: Put the Code on GitHub

We need to upload your local code to a GitHub repository.

### Option A: Using Visual Studio Code (Easiest)
1.  Open the **Source Control** tab (Icon with 3 nodes on the left sidebar).
2.  Click **Initialize Repository**.
3.  Type a message like "Initial commit" in the message box and press **Commit** (Checkmark).
4.  Click **Publish Branch**.
5.  Select **"Publish to GitHub public repository"**.
6.  Follow the prompts to sign in.

### Option B: Using Terminal (Standard)
1.  Go to [github.com/new](https://github.com/new) and create a repository named `joblogger`.
2.  Open your terminal/command prompt in the `c:\NPM\joblogger` folder.
3.  Run these commands one by one:
    ```bash
    git init
    git add .
    git commit -m "Initial commit"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/joblogger.git
    git push -u origin main
    ```
    *(Replace `YOUR_USERNAME` with your actual GitHub username)*

---

## Step 2: Connect to Vercel

1.  Go to your [Vercel Dashboard](https://vercel.com/dashboard).
2.  Click **"Add New..."** -> **"Project"**.
3.  You should see your `joblogger` repository in the list. Click **Import**.

---

## Step 3: Configure Environment Variables

**CRITICAL STEP**: Vercel needs your Supabase keys to make the app work.

1.  In the Vercel "Configure Project" screen, look for **Environment Variables**.
2.  Open your local `.env` file (where you pasted the keys earlier).
3.  Add the variables one by one:

    | Name | Value |
    | :--- | :--- |
    | `VITE_SUPABASE_URL` | *(Paste your Supabase URL)* |
    | `VITE_SUPABASE_ANON_KEY` | *(Paste your Supabase Anon Key)* |
    | `VITE_GEMINI_API_KEY` | *(Paste your Gemini API Key if you have one)* |

4.  Click **Add** for each one.

---

## Step 4: Deploy

1.  Click **Deploy**.
2.  Wait about 1-2 minutes. Vercel is building your site.
3.  Once done, you will see a big "Congratulations!" screen.
4.  Click the **Entity / Domain** link (e.g., `joblogger-tau.vercel.app`).

**That's it!**
*   Send that link to your phone.
*   "Add to Home Screen" on your phone to install it as an app.
*   Login with the account you made earlier.
*   **All your data is now synced seamlessly.**
