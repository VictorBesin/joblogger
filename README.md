<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1tkMGclCxYdVToujsp1jVzCNKu_0GsHY3

## Run Locally

**Prerequisites:** [Node.js](https://nodejs.org/) installed on your system.

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure API Key:**
   Ensure your `GEMINI_API_KEY` is set in the `.env.local` file for AI-powered insights.

3. **Run the application:**
   The following command will start the development server at `http://localhost:3000`:
   ```bash
   npm run dev
   ```

   > [!TIP]
   > **Windows User?** If you encounter "scripts are disabled" errors, use:
   > `npm.cmd run dev`

## Key Features
- **Zustand State**: Fast, persistent storage for your tasks and shifts.
- **Dynamic Tasks**: Click the **Settings** icon in the header to customize your task types, icons, and colors.
- **PWA Ready**: The app is installable! Open in Chrome/Edge and click the "Install" icon in the address bar to use it as a desktop app.
- **Auto-Migration**: Your old data is automatically preserved and moved to the new system on first run.
"# joblogger" 
