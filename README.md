# 3D Interactive Portfolio - Harini

A premium, highly interactive 3D portfolio web application built with Vanilla JS, Vite, Three.js, and GSAP.

---

## How to Run in VS Code

Follow these simple steps to load and run the portfolio locally on your system:

### 1. Open in VS Code
1. Launch **Visual Studio Code**.
2. Click **File > Open Folder...** from the top menu.
3. Paste or navigate to this folder path:
   ```
   C:\Users\harin\.gemini\antigravity\scratch\3d-portfolio
   ```
4. Click **Select Folder**.

### 2. Open the Integrated Terminal
- Press **Ctrl + `** (backtick) or select **Terminal > New Terminal** from the top menu.

### 3. Start the Development Server
In the terminal window at the bottom of VS Code, type:
```bash
npm run dev
```

*Note: The dependencies are already installed. If you ever move the project or clear node modules, run `npm install` first.*

### 4. Open in Browser
- Click on the local URL displayed in the terminal output (usually `http://localhost:5173`) to view and interact with the portfolio in your browser!

---

## How to Host/Deploy the Project

Since this is a static website powered by Vite, you can host it for free on several popular platforms. 

First, generate the production build in VS Code terminal:
```bash
npm run build
```
This compiles all files and outputs a clean `dist/` directory. You will deploy the contents of this `dist/` directory.

### Option 1: Netlify (Easiest - Drag & Drop)
1. Go to [Netlify](https://www.netlify.com/) and create a free account.
2. Log in and go to the **Team Overview** dashboard.
3. Select **Add new site > Deploy manually**.
4. Drag and drop the `dist` folder from your local project directory into the designated upload area.
5. Once uploaded, Netlify will generate a live URL for your portfolio instantly!

### Option 2: Vercel CLI (Fast Terminal Deploy)
1. In your VS Code terminal, install Vercel CLI globally:
   ```bash
   npm install -g vercel
   ```
2. Link your account and deploy by typing:
   ```bash
   vercel
   ```
3. Follow the prompts (use default values, and select the project root. When asked for directory override, Vercel automatically detects Vite configuration and builds `dist/`).

### Option 3: GitHub Pages
1. Push your project to a repository on [GitHub](https://github.com/).
2. In your repository, go to **Settings > Pages**.
3. Under **Build and deployment > Source**, select **GitHub Actions**.
4. Configure a static workflow for Vite (GitHub provides a default "Vite" template that builds and deploys automatically upon code push).

