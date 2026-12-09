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

Grove is meant to run locally. Firebase login does not protect the SQLite API or its data, so don’t expose it to the public internet.

## Firebase login

Enable **Email/Password** in Firebase Authentication. Add your web app's Firebase configuration to a local `.env.local` file:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
```

Restart the development server after changing the file. Firebase web configuration is included in the frontend and is not a secret. Use the login dialog to sign in or create an account.

For passwordless login, also enable **Email link (passwordless sign-in)** in Firebase Authentication's Email/Password provider. Add the app's domain under Authentication → Settings → Authorized domains (including `localhost` for local development if needed). Users can request a sign-in link from the login dialog; opening it on another device requires entering the same email address. Email-link sign-in can also create a Firebase account.

### Cloud backups

Set up Cloud Storage for Firebase in the Firebase console (Firebase may require a billing plan), and set `VITE_FIREBASE_STORAGE_BUCKET` to your bucket name. Publish the rules in `storage.rules` to that bucket using the Firebase console's Storage → Rules page. These rules restrict each backup to its authenticated owner; do not use public/test-mode rules for personal data.

Once signed in, choose **Backup → Save** to save a cloud backup. Each save replaces the account's previous cloud backup; it does not automatically sync data or change the local grove. Choose **Backup → Sync** to replace the local grove with that cloud backup after confirming. Download a local backup first if you want to keep your current grove. Cloud downloads require the bucket's CORS configuration to allow the app's origin and GET requests.

To configure CORS, create a `cors.json` file with your actual Railway origin (and `http://localhost:5173` if using the local development server):

```json
[
  {
    "origin": ["https://your-app.up.railway.app", "http://localhost:5173"],
    "method": ["GET"],
    "maxAgeSeconds": 3600
  }
]
```

Using the Google Cloud CLI with an account permitted to update the bucket, run `gcloud storage buckets update gs://YOUR_BUCKET_NAME --cors-file=cors.json`. CORS does not replace the Firebase Storage security rules. If your app uses a different domain or local port, add its exact origin too.

## Development

The interface uses vanilla JavaScript and CSS, the forest uses Three.js, and Vite serves the app. Data is stored in the browser with IndexedDB.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server. |
| `npm test` | Run the task-model and database startup tests. |
| `npm run build` | Build the frontend into `dist/`. |
| `npm run preview` | Serve the built app locally. Run the build first. |

Use `npm run preview` rather than opening `dist/index.html` directly so browser storage works reliably.
