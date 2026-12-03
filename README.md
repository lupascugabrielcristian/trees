# Grove

Grove is a simple daily task manager with an interactive Three.js forest.

```sh
npm install
npm run dev
```

Requires Node.js 22.13 or newer for its built-in SQLite module. Open the local URL printed by Vite. Run `npm run build` followed by `npm run preview` to try the production build locally with the same database. Run `npm test` to check the task model.

- **Daily task:** Finish a one-off task to plant a pine.
- **Goal:** Log one day of progress at a time. An oak appears on the first day and grows until the goal is complete.
- **Repeat:** Pick a start and end date. Each day you complete plants a cypress.

Use the arrows in the task panel to browse dates, and drag the forest to rotate it. The island and its path expand as the forest grows. Tasks and progress are saved in `grove.db` in the project root. Use **Database → Download .db** to back it up or **Database → Load database** to replace the current grove with a backup from Grove. This is a local, single-user app; don’t expose the server publicly. To remove the starter tasks, choose **How it works → Clear example tasks**.
