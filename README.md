# RayHan life planner

Plain HTML, CSS and JavaScript. No build step and nothing to install except Node.js 18 or newer (https://nodejs.org).

## Run it in VS Code

1. Unzip the folder, then in VS Code choose **File > Open Folder** and pick `rayhan-life-planner`.
2. Open **Terminal > New Terminal** and type:

   ```
   npm start
   ```

3. Open http://localhost:5173 in your browser.

Edit any file and refresh the page to see the change. Stop the server with Ctrl+C.

You can also double-click `index.html`. Saving journal pages as pictures does not work that way, so `npm start` is better.

## Use it on your iPad or iPhone

With both devices on the same Wi-Fi, run `npm run ipad`. The terminal prints an address to open in Safari. Then use **Share > Add to Home Screen**. Only do this on a network you trust: anyone on it can open the app (their entries stay on their own device).

## Put it online as an app (GitHub Pages)

1. On GitHub, create an empty public repository called `rayhan-life-planner`.
2. In the VS Code terminal, inside this folder (use your own username):

   ```
   git init -b main
   git add .
   git commit -m "RayHan life planner"
   git remote add origin https://github.com/YOUR-USERNAME/rayhan-life-planner.git
   git push -u origin main
   ```

3. On GitHub: **Settings > Pages**, Source **Deploy from a branch**, branch **main**, folder **/ (root)**, **Save**.
4. After a minute or two it is live at `https://YOUR-USERNAME.github.io/rayhan-life-planner/`.

Install it from there. Chrome or Edge: the install icon in the address bar. iPhone and iPad: Safari, **Share > Add to Home Screen**. Android: Chrome menu, **Install app**.

The code is public; your entries are not, they stay on each device. To update the app later: `git add .`, `git commit -m "Update"`, `git push`.

## Where your entries are saved

In the browser you use, on that device (IndexedDB). They do not sync between devices here, and clearing the browser's site data removes them. Use **Personalize > Your data > Download a backup** regularly. The same file moves your planner between devices, or between this copy and the claude.ai one.

Always open the same address: `localhost:5173` and `127.0.0.1:5173` keep separate planners.

## ChatGPT inside the Content studio (optional)

1. Copy `.env.example` to `.env`.
2. Paste your OpenAI API key after `OPENAI_API_KEY=`. API use is billed by OpenAI separately from a ChatGPT subscription.
3. Restart with `npm start`.

Without a key, "Ask ChatGPT in a new tab" still works.

## What is where

| File | What it does |
| --- | --- |
| `index.html` | Page shell |
| `css/app.css` | All styling |
| `js/data.js` | Themes, materials, recipes, holidays, stickers, pets, avatars |
| `js/store.js` | Saving, photographs, backup |
| `js/ui.js` | Dialogs and the form builder |
| `js/app.js` | Navigation, themes, search, welcome |
| `js/home.js` | Dashboard sections |
| `js/calendar.js` | Day, week, month, repeats, calendar stickers |
| `js/sections.js` | Goals, finance, health, kitchen, family, bucket list, library, spirit, content studio |
| `js/work.js` | Studies, projects and ideas, career, focus timer |
| `js/journal.js` | Handwriting, typing, paper, notebooks |
| `js/atelier.js` | Personalize page and sample entries |
| `sw.js`, `manifest.json`, `js/install.js` | Offline use and installing as an app |
| `server.js` | Small local web server |

**Add a recipe to a cookbook:** add a line to `COOK` in `js/data.js`.
**Add a theme:** copy one in `THEMES` in `js/data.js` and change the materials and colours.
**Swap a photograph:** replace a file in `img/` and keep its name.

The photographs and 3D objects were made for this project as computer renders. Fonts are open source, from Google Fonts by way of Fontsource.
