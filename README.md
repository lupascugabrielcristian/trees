# Groove
Grove is a local, single-user daily task manager that turns your progress into an interactive 3D forest. Trees stay in the grove across days, and the island and its winding path expand as you plant more.

## Getting started

You’ll need **Node.js 24** (recommended) or **Node.js 22.13 or later** with npm. Grove uses Node’s built-in SQLite module, so you don’t need to install a separate database server.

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

Grove saves your tasks, progress, and geographic area in `grove.db` at the project root. No account is required.

- **Database → Download .db** exports a SQLite backup.
- **Database → Load database** restores a Grove backup. It replaces the current grove after you confirm, so download a backup first if you want to keep both.

If startup reports that `grove.db` is damaged, stop the server and copy the damaged file somewhere safe before replacing it with a known-good Grove backup. Git treats `grove.db` as binary: if both branches changed it, keep a backup of each version and choose one for the merge rather than combining their contents.

Grove is meant to run locally. It does not have user accounts or authentication, so don’t expose it to the public internet.

## Development

The interface uses vanilla JavaScript and CSS, the forest uses Three.js, and Vite serves the app and its local SQLite API.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server. |
| `npm test` | Run the task-model and database startup tests. |
| `npm run build` | Build the frontend into `dist/`. |
| `npm run preview` | Serve the built app locally with the SQLite API. Run the build first. |

Use `npm run preview` rather than opening `dist/index.html` directly if you want SQLite saving and backups to work.
