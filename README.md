# Groove
Grove is a local, single-user daily task manager that turns your progress into an interactive 3D forest. Trees stay in the grove across days, and the island and its winding path expand as you plant more.

## Getting started

You’ll need **Node.js 24** (recommended) or **Node.js 22.12 or later** with npm. Grove stores its data in your browser, so you don’t need a database server.

From the project folder, run:

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), or use the URL printed in your terminal if Vite picks a different port. Press `Ctrl+C` in the terminal to stop the server. On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution is blocked.

## Using Grove

| Task type | What happens in the forest |
| --- | --- |
| **Daily task** | Finish a one-off task to plant a tree. If its day passes unfinished, a dry tree appears instead; completing it later restores the healthy tree. |
| **Goal** | Set a target number of days. The first day of progress plants a tree, and each later day grows that same tree until the goal is complete. |
| **Repeat** | Pick a start and end date. Each completed day plants a new tree. |

- Drag the forest to rotate it, and scroll or pinch to zoom. Use the arrows in the task panel to browse dates.
- Change **Settings → Geographic area** to try species from Temperate Europe, the Pacific Northwest, East Asia, or the Tropical Americas. The trees change species without moving or losing progress, and the animal on the path changes too.
- To remove the starter tasks and their trees, choose **How it works → Clear example tasks**.

## Storage and backups

Grove saves your tasks, progress, and geographic area in your browser using IndexedDB. No account is required, and nothing is sent to a server.

- **Backup → Download backup** exports a JSON file (`grove.json`).
- **Backup → Load backup** restores a Grove backup. It replaces the current grove after you confirm, so download a backup first if you want to keep both.

Your grove lives in this browser, so clearing site data or using a different browser or device means starting fresh. Download a backup to keep a copy you can restore.

Grove is meant to run locally. It does not have user accounts or authentication, so don’t expose it to the public internet.

## Development

The interface uses vanilla JavaScript and CSS, the forest uses Three.js, and Vite serves the app. Data is stored in the browser with IndexedDB.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server. |
| `npm test` | Run the task-model and database startup tests. |
| `npm run build` | Build the frontend into `dist/`. |
| `npm run preview` | Serve the built app locally. Run the build first. |

Use `npm run preview` rather than opening `dist/index.html` directly so browser storage works reliably.
