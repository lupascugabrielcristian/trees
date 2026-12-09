import '@fontsource-variable/manrope';
import '@fontsource-variable/fraunces';
import './style.css';
import { createForest } from './forest.js';
import { readGrove, writeGrove, writeRegion, importGrove, downloadGrove, exportGrove } from './database.js';
import { DEFAULT_REGION, REGIONS, isRegion, regionFor } from './regions.js';
import { TYPES, dateKey, dateOf, shiftDay, dayGap, inDay, isComplete, tasksForDay, treesFor, streakFor, loadTasks, saveTasks, toggleMark } from './tasks.js';
import { login, logout, register, watchAuth, sendLoginLink, isLoginLink, completeLoginLink, saveCloudBackup, loadCloudBackup } from './auth.js';

const paths = {
  sprout: '<path d="M12 21v-8m0 3C6 16 3 13 3 7c6 0 9 3 9 9Zm0-3c0-6 3-9 9-9 0 6-3 9-9 9Z"/>',
  pine: '<path d="m12 3 5 7h-2.5l4.5 7H5l4.5-7H7l5-7Zm0 14v4"/>',
  oak: '<path d="M12 16.3a3.6 3.6 0 0 1-5.8-.9 4 4 0 0 1-.4-6.5 3.3 3.3 0 0 1 3.8-3.2 3.2 3.2 0 0 1 5.9.3 3.5 3.5 0 0 1 3.1 3.5 3.9 3.9 0 0 1-.7 6 3.7 3.7 0 0 1-5.9.8ZM12 21v-8m0 2.5 2.5-2.5"/>',
  cypress: '<path d="M12 3c1.5 0 4.7 6.8 4.7 10.8a4.7 4.7 0 1 1-9.4 0C7.3 9.8 10.5 3 12 3Zm0 18v-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  settings: '<path d="M4 7h5m4 0h7M4 12h10m4 0h2M4 17h3m4 0h9"/><circle cx="11" cy="7" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="17" r="2"/>',
  maple: '<path d="M12 21v-5m0 1-7-3 2-2-2-4 4 1 3-6 3 6 4-1-2 4 2 2-7 3Z"/>',
  palm: '<path d="M11 21c1.8-4.3 2.2-8.4.5-13m.4-.4C9.5 4 6.2 4.2 4 6m7.9 1.6C8 6.4 5 8.1 4 11m7.9-3.4C13.4 4 17.5 4 20 6m-8.1 1.6C15.8 7 19.1 8.8 20 12"/>',
  fan: '<path d="M12 21v-5m0 0c-3.1 0-6.8-1.3-9-4.6C3.9 7.3 7 5.1 10 4l2 2 2-2c3 1.1 6.1 3.3 7 7.4-2.2 3.3-5.9 4.6-9 4.6Zm0 0-4.4-5m4.4 5 4.4-5"/>',
  acacia: '<path d="M12 21v-5"/><path d="M4 13c0-3.5 3.3-6 8-6s8 2.5 8 6c0 1.4-.8 2.4-1.8 2.4H5.8C4.8 15.4 4 14.4 4 13Z"/>',
  baobab: '<path d="M9.5 21C7 19.3 5.5 16.6 5.5 13.9c0-1.6.8-2.7 1.8-2.7h9.4c1 0 1.8 1.1 1.8 2.7 0 2.7-1.5 5.4-4 7.1"/><path d="M12 11.2c1.5 0 2.8 1 2.8 2.3 0 1.2-1.1 2.2-2.8 2.2S9.2 14.7 9.2 13.5c0-1.3 1.3-2.3 2.8-2.3Z"/>',
  eucalyptus: '<path d="M12 21V9"/><path d="M12 9C9 6.6 7.4 5.3 6.7 4.9c-.4-.3-.9 0-.6.5 2.3 4.3 2.6 6.2 2.6 7.6a3 3 0 0 0 6 0c0-1.4.3-3.3 2.6-7.6.3-.5-.2-.8-.6-.5-.7.4-2.3 1.7-4.7 4.1Z"/>',
  birch: '<path d="M12 21V9"/><path d="M12 9C9 6.9 7.2 5.7 6.4 5.2c-.4-.2-.9 0-.6.5 1.9 3.5 2.1 5.3 2.1 7.3a4 4 0 0 0 8 0c0-2 .2-3.8 2.1-7.3.3-.5-.2-.7-.6-.5-.8.5-2.6 1.7-5.4 3.8Z"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.4-3 4m.1 3h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  shrink: '<path d="M4 8h4V4m8 0v4h4M8 20v-4H4m12 4v-4h4"/>',
  reset: '<path d="M3 12a9 9 0 1 1 2.4 6.1M3 5v7h7"/>',
  shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.8-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
  wind: '<path d="M3 8h11a2.5 2.5 0 1 0-2.4-3M2 12h17a2.5 2.5 0 1 1-2.4 3M5 16h6a2.5 2.5 0 1 1-2.4 3"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  flame: '<path d="M12 22c-4.1 0-7-2.6-7-6.4 0-3.4 2.6-5.2 3.1-7.1 1 1 1.4 2 1.6 3.1 2.2-2.4 3.3-5.2 2.8-9.1 4 3.8 6.5 8.3 6.5 12.8 0 4-2.9 6.7-7 6.7Z"/><path d="M12.1 22c-1.9 0-3.2-1.4-3.2-3.1 0-1.2.6-2.1 1.2-2.8.3.7.7 1.1 1.1 1.5.9-.9 1.4-2.1 1.4-3.4 1.7 1.4 2.5 2.9 2.5 4.5 0 1.9-1.2 3.3-3 3.3Z"/>',
  flag: '<path d="M5 22V4m0 1c5-4 9 2 14-1v11c-5 3-9-3-14 1"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  pencil: '<path d="m4 16-1 5 5-1L20 8a2.8 2.8 0 0 0-4-4L4 16Zm10-10 4 4"/>',
  trash: '<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V3h6v3m-5 4v6m4-6v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const treeFor = type => regionFor(region).trees[type];
const iconButton = (name, label, attributes = '') => `<button type="button" class="icon-btn" aria-label="${label}" title="${label}" ${attributes}>${icon(name, 17)}</button>`;
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const shortDate = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
let now = dateKey();
let selectedDay = now;
let tasks;
let region = DEFAULT_REGION;
let pendingSave = Promise.resolve();
let databaseError = '';
const dirtyKey = 'grove-unsynced';
function unsynced(next) {
  try {
    if (next !== undefined) next ? localStorage.setItem(dirtyKey, '1') : localStorage.removeItem(dirtyKey);
    return localStorage.getItem(dirtyKey) === '1';
  } catch { return false; }
}
function cacheRegion(next) {
  try {
    if (next) localStorage.setItem('grove-region', next);
    return localStorage.getItem('grove-region');
  } catch { return null; }
}
try {
  const saved = await readGrove();
  tasks = saved.tasks;
  if (isRegion(saved.region)) region = saved.region;
  cacheRegion(region);
  if (tasks === null || unsynced()) {
    tasks = loadTasks(now);
    await writeGrove(tasks);
    unsynced(false);
  }
  saveTasks(tasks);
} catch {
  const cached = cacheRegion();
  if (isRegion(cached)) region = cached;
  tasks ??= loadTasks(now);
  databaseError = 'Browser storage is unavailable. Changes are kept in this browser until they can be saved.';
}
let completedOpen = false;
let modalType = 'daily';
let editing = null;
let confirmHandler = null;
let toastTimer;
let expanded = false;

function speciesList(id, preview = false) {
  const { trees } = regionFor(id);
  return Object.entries(TYPES).map(([key, type]) => `<div class="legend-item"><span class="species-icon ${key}"${preview ? ' style="--species-tint:' + trees[key].colors.at(-1) + '"' : ''}>${icon(trees[key].icon, 17)}</span><span><strong>${trees[key].name}</strong><small>${type.label}</small></span></div>`).join('');
}

const withArticle = name => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;

function taskDescription(type) {
  const name = treeFor(type).name;
  if (type === 'daily') return `A one-off task that plants ${withArticle(name)} when finished. If left undone, a dry tree appears after its day passes.`;
  if (type === 'goal') return `Work on it over several days. Your ${name} grows with each day of progress.`;
  return `A daily habit for a set time. Each completed day plants ${withArticle(name)}.`;
}

const app = document.querySelector('#app');
app.innerHTML = `
  <header class="site-header">
    <div class="shell header-inner">
      <a class="brand" href="./" aria-label="Grove home"><span class="brand-mark">${icon('sprout', 23)}</span><span>grove<span class="brand-dot">.</span></span></a>
      <div class="header-right">
        <span class="header-date">${icon('calendar', 17)} <span id="header-date-label">${longDate.format(dateOf(now))}</span></span>
        <button type="button" class="help-button" id="settings-button" aria-label="Settings" title="Settings">${icon('settings', 17)} <span>Settings</span></button>
        <button type="button" class="help-button" id="database-button" aria-label="Backup" title="Backup">${icon('database', 17)} <span>Backup</span></button>
        <button type="button" class="help-button" id="help-button" aria-label="How it works" title="How it works">${icon('help', 17)} <span>How it works</span></button>
        <button type="button" class="help-button" id="login-button" aria-label="Log in" title="Log in">${icon('user', 17)} <span>Log in</span></button>
      </div>
    </div>
  </header>
  <main class="shell page">
    <section class="intro" aria-labelledby="page-title">
      <div>
        <h1 id="page-title">Your daily forest<span>.</span></h1>
      </div>
      <button type="button" class="primary-button" data-add>${icon('plus', 19)} New task</button>
    </section>
    <div class="dashboard">
      <section class="forest-card" aria-label="Your 3D forest">
        <div class="stage" id="stage">
          <div class="forest-mount" id="forest-mount"></div>
          <div class="stage-top"><div class="stage-actions">${iconButton('shuffle', 'Shuffle landscape', 'id="shuffle-landscape"')}${iconButton('expand', 'Expand forest', 'id="expand" aria-pressed="false"')}</div></div>
          <div class="stage-bottom">
            <div class="view-controls"><div class="zoom-pair">${iconButton('minus', 'Zoom out', 'id="zoom-out"')}${iconButton('plus', 'Zoom in', 'id="zoom-in"')}</div>${iconButton('reset', 'Reset view', 'id="reset-view"')}</div>
          </div>
        </div>
        <div class="legend"><span class="legend-title">TREE SPECIES</span><div class="legend-items" id="forest-species"></div></div>
      </section>
      <section class="task-card" aria-labelledby="tasks-title">
        <div class="task-header">
          <div class="task-top">
            <div class="task-date" id="task-date"></div>
            <div class="date-controls">${iconButton('left', 'Previous day', 'id="previous-day"')}${iconButton('right', 'Next day', 'id="next-day"')}</div>
          </div>
          <h2 id="tasks-title">Today’s tasks</h2>
          <div class="day-progress" id="day-progress"></div>
        </div>
        <div class="task-body" id="task-body"></div>
        <div class="task-footer"><button type="button" class="text-add" data-add>${icon('plus', 17)} Add a task</button></div>
      </section>
    </div>
    <section class="stats" aria-label="Forest statistics" id="stats"></section>
    <footer class="footer"><span>${icon('sprout', 15)} A little growth every day.</span><span>GROVE <i></i> YOUR HABIT GARDEN</span></footer>
  </main>
  <dialog class="dialog" id="login-dialog" aria-labelledby="login-title">
    <form id="login-form">
      <div class="dialog-header"><div><div class="eyebrow"><span></span> WELCOME BACK</div><h2 id="login-title">Log in</h2></div>${iconButton('x', 'Close', 'data-close')}</div>
      <p id="login-description">Sign in with your email and password.</p>
      <div class="login-fields">
        <label class="form-field">Email<input type="email" name="email" required autocomplete="username" /></label>
        <label class="form-field" id="login-password-field">Password<input type="password" name="password" required autocomplete="current-password" /></label>
      </div>
      <p id="login-status" role="status" hidden></p>
      <div class="dialog-actions spread"><button type="button" class="secondary-button" id="toggle-register">Create account</button><button type="submit" class="primary-button" id="login-submit">Log in</button></div>
      <button type="button" class="text-add" id="toggle-email-link">Email me a sign-in link</button>
    </form>
  </dialog>
  <dialog class="dialog" id="task-dialog">
    <form id="task-form">
      <div class="dialog-header"><div><div class="eyebrow"><span></span> PLANT SOMETHING</div><h2 id="form-title">New task</h2></div>${iconButton('x', 'Close', 'data-close')}</div>
      <fieldset class="type-field" id="type-field"><legend>Task type</legend><div class="type-picker">${Object.entries(TYPES).map(([key, value]) => `<button type="button" data-type="${key}" class="type-button ${key}" aria-pressed="false">${icon(treeFor(key).icon, 20)}<span>${value.label}</span></button>`).join('')}</div></fieldset>
      <p class="type-description" id="type-description"></p>
      <label class="form-field">Task name<input required maxlength="85" name="name" placeholder="e.g. Read 10 pages" autocomplete="off" /></label>
      <div class="form-dates">
        <label class="form-field" id="start-field"><span id="start-label">Date</span><input required type="date" name="start" /></label>
        <label class="form-field" id="target-field" hidden>Days of progress<input type="number" name="target" min="2" max="365" value="7" /></label>
        <label class="form-field" id="end-field" hidden>End date<input type="date" name="end" /></label>
      </div>
      <div class="dialog-actions"><button class="secondary-button" type="button" data-close>Cancel</button><button class="primary-button" type="submit" id="submit-task">${icon('plus', 17)} Add task</button></div>
    </form>
  </dialog>
  <dialog class="dialog" id="help-dialog">
    <div class="dialog-header"><div><div class="eyebrow"><span></span> THE DAILY RITUAL</div><h2>How Grove works</h2></div>${iconButton('x', 'Close', 'data-close')}</div>
    <p>Finish small tasks to build a forest of your own. Everything you plant stays in your grove across days and is saved in your browser.</p>
    <div class="guide-types" id="guide-species"></div>
    <div class="dialog-actions spread"><button type="button" class="secondary-button" id="clear-examples">Clear example tasks</button><button type="button" class="primary-button" data-close>Got it</button></div>
  </dialog>
  <dialog class="dialog" id="settings-dialog" aria-labelledby="settings-title">
    <form id="settings-form">
      <div class="dialog-header"><div><div class="eyebrow"><span></span> MAKE IT YOURS</div><h2 id="settings-title">Grove settings</h2></div>${iconButton('x', 'Close', 'data-close')}</div>
      <label class="form-field">Geographic area<select id="region-select" name="region" aria-describedby="region-description">${Object.entries(REGIONS).map(([key, area]) => `<option value="${key}">${area.label}</option>`).join('')}</select></label>
      <p id="region-description">Changes the species in your grove, including trees you’ve already planted. Your tasks and progress stay the same.</p>
      <div class="settings-preview"><span class="legend-title">TREE SPECIES</span><div class="legend-items" id="region-preview" aria-live="polite"></div></div>
      <div class="location-setting">
        <p class="location-note">Grove looks up the current weather for this city and uses it to adjust the lighting in your 3D forest.</p>
        <label class="form-field">Your city<input type="text" name="location" placeholder="e.g. Lisbon" autocomplete="off" maxlength="80" /></label>
      </div>
      <div class="wind-setting" id="wind-setting">
        <div class="wind-setting-header">
          <label for="wind-strength">${icon('wind', 17)} Wind strength</label>
          <span id="wind-value" aria-hidden="true">35%</span>
        </div>
        <input id="wind-strength" name="wind" type="range" min="0" max="100" step="5" value="35">
      </div>
      <p id="settings-status" role="status" hidden></p>
      <div class="dialog-actions"><button type="button" class="secondary-button" data-close>Cancel</button><button type="submit" class="primary-button">Save settings</button></div>
    </form>
  </dialog>
  <dialog class="dialog" id="database-dialog" aria-labelledby="database-title">
    <div class="dialog-header"><div><div class="eyebrow"><span></span> KEEP YOUR GROVE</div><h2 id="database-title">Backup</h2></div>${iconButton('x', 'Close', 'data-close')}</div>
    <p>Your tasks and trees are saved in this browser. Download a backup or load another Grove backup.</p>
    <p class="database-status" id="database-status" role="status"></p>
    <input type="file" id="database-file" accept=".json,application/json" hidden />
    <div class="dialog-actions spread"><button type="button" class="secondary-button" id="load-database">Load</button><button type="button" class="secondary-button" id="cloud-backup" hidden>Save</button><button type="button" class="secondary-button" id="sync-backup" hidden>Sync</button><button type="button" class="primary-button" id="download-database">Download backup</button></div>
  </dialog>
  <dialog class="dialog" id="confirm-dialog">
    <div class="dialog-header"><h2 id="confirm-title"></h2>${iconButton('x', 'Close', 'data-close')}</div>
    <p id="confirm-copy"></p><div class="dialog-actions"><button class="secondary-button" type="button" data-close>Cancel</button><button class="danger-button" type="button" id="confirm-action">Remove</button></div>
  </dialog>
  <div class="toast" id="toast" role="status"></div>`;

const stage = document.querySelector('#stage');
const forest = createForest(document.querySelector('#forest-mount'));
if (!forest) {
  stage.classList.add('unavailable');
  document.querySelector('#forest-mount').innerHTML = `<div class="forest-fallback">${icon('pine', 42)}<p>The 3D view requires WebGL.</p><small>You can still complete tasks and grow your grove.</small></div>`;
  document.querySelector('#wind-setting').hidden = true;
}
const taskDialog = document.querySelector('#task-dialog');
const helpDialog = document.querySelector('#help-dialog');
const settingsDialog = document.querySelector('#settings-dialog');
const settingsForm = document.querySelector('#settings-form');
const regionSelect = document.querySelector('#region-select');
const settingsStatus = document.querySelector('#settings-status');
const windInput = settingsForm.elements.wind;
const windValue = document.querySelector('#wind-value');
const windKey = 'grove-wind-strength';
try {
  const savedWind = localStorage.getItem(windKey);
  if (savedWind !== null && /^\d{1,3}$/.test(savedWind)) windInput.value = savedWind;
} catch {}
let windStrength = windInput.valueAsNumber;
const locationInput = settingsForm.elements.location;
const locationKey = 'grove-location';
let locationName = '';
try { locationName = localStorage.getItem(locationKey) ?? ''; } catch {}
locationInput.value = locationName;

const weatherKey = 'grove-weather';
function applyWeather(profile) {
  forest?.setWeather(profile ? { cloud: profile.cloud, code: profile.code } : null);
}
function cachedWeather() {
  try {
    const raw = localStorage.getItem(weatherKey);
    if (!raw) return null;
    const profile = JSON.parse(raw);
    if (profile && Date.now() - profile.fetchedAt < 60 * 60 * 1000) return profile;
  } catch {}
  return null;
}
async function refreshWeather(city) {
  city = city.trim();
  if (!city) {
    try { localStorage.removeItem(weatherKey); } catch {}
    applyWeather(null);
    return null;
  }
  const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  if (!geoResponse.ok) throw new Error('Could not look up that city.');
  const geoData = await geoResponse.json();
  const place = geoData.results?.[0];
  if (!place) throw new Error(`Couldn’t find “${city}”.`);
  const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=weather_code,cloud_cover&timezone=auto`);
  if (!weatherResponse.ok) throw new Error('Could not fetch the weather.');
  const weatherData = await weatherResponse.json();
  const current = weatherData.current ?? {};
  const profile = {
    city: place.name ?? city,
    cloud: current.cloud_cover ?? 0,
    code: current.weather_code ?? 0,
    fetchedAt: Date.now(),
  };
  try { localStorage.setItem(weatherKey, JSON.stringify(profile)); } catch {}
  applyWeather(profile);
  return profile;
}

forest?.setWind(windStrength / 100);
let savingSettings = false;
const confirmDialog = document.querySelector('#confirm-dialog');
const databaseDialog = document.querySelector('#database-dialog');
const databaseFile = document.querySelector('#database-file');
const databaseStatus = document.querySelector('#database-status');
const form = document.querySelector('#task-form');
const taskBody = document.querySelector('#task-body');
const loginDialog = document.querySelector('#login-dialog');
const loginForm = document.querySelector('#login-form');
const loginStatus = document.querySelector('#login-status');
const loginButton = document.querySelector('#login-button');
let currentUser = null;
let registering = false;
let emailLinkMode = false;
let completingLink = isLoginLink();
function setRegistering(value) {
  registering = value;
  emailLinkMode = false;
  document.querySelector('#login-password-field').hidden = false;
  loginForm.elements.password.required = true;
  document.querySelector('#toggle-register').hidden = false;
  document.querySelector('#toggle-email-link').hidden = false;
  document.querySelector('#toggle-email-link').textContent = 'Email me a sign-in link';
  document.querySelector('#login-title').textContent = value ? 'Create account' : 'Log in';
  document.querySelector('#login-description').textContent = value ? 'Create an account with your email and password.' : 'Sign in with your email and password.';
  document.querySelector('#toggle-register').textContent = value ? 'Back to log in' : 'Create account';
  document.querySelector('#login-submit').textContent = value ? 'Create account' : 'Log in';
  loginForm.elements.password.autocomplete = value ? 'new-password' : 'current-password';
  loginForm.elements.password.value = '';
  loginStatus.hidden = true;
}
function setEmailLinkMode(completing = false) {
  registering = false;
  emailLinkMode = true;
  document.querySelector('#login-title').textContent = completing ? 'Finish signing in' : 'Email sign-in';
  document.querySelector('#login-description').textContent = completing ? 'Enter the email address you used to request this link.' : 'We’ll email you a link to sign in or create an account.';
  document.querySelector('#login-password-field').hidden = true;
  loginForm.elements.password.required = false;
  loginForm.elements.password.value = '';
  document.querySelector('#toggle-register').hidden = true;
  document.querySelector('#toggle-email-link').hidden = completing;
  document.querySelector('#toggle-email-link').textContent = 'Back to log in';
  document.querySelector('#login-submit').textContent = completing ? 'Finish sign-in' : 'Send link';
  loginStatus.hidden = true;
}
watchAuth(user => {
  currentUser = user;
  const label = user ? 'Log out' : 'Log in';
  loginButton.querySelector('span').textContent = label;
  loginButton.setAttribute('aria-label', label);
  loginButton.title = user ? `Log out (${user.email})` : label;
  document.querySelector('#cloud-backup').hidden = !user;
  document.querySelector('#sync-backup').hidden = !user;
});

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = loginForm.querySelector('[type="submit"]');
  submit.disabled = true;
  loginStatus.hidden = true;
  try {
    const email = loginForm.elements.email.value.trim();
    if (emailLinkMode && !completingLink) {
      await sendLoginLink(email);
      try { localStorage.setItem('grove-login-email', email); } catch { /* Ask for the email when the link is opened. */ }
      loginStatus.textContent = 'Check your email for your sign-in link.';
      loginStatus.hidden = false;
      return;
    }
    if (completingLink) {
      await completeLoginLink(email);
      try { localStorage.removeItem('grove-login-email'); } catch { /* Storage is optional. */ }
      completingLink = false;
      history.replaceState(null, '', new URL(import.meta.env.BASE_URL, window.location.origin).pathname);
    } else {
      const authenticate = registering ? register : login;
      await authenticate(email, loginForm.elements.password.value);
    }
    loginDialog.close();
    showToast(registering ? 'Your account is ready.' : 'You are logged in.');
  } catch (error) {
    loginStatus.textContent = error.code === 'auth/network-request-failed'
      ? 'Could not connect. Please check your internet connection.'
      : error.code === 'auth/email-already-in-use' ? 'An account already uses this email. Please log in instead.'
      : error.code === 'auth/weak-password' ? 'Please choose a stronger password.'
      : error.code === 'auth/invalid-email' ? 'Please enter a valid email address.'
      : emailLinkMode && error.code ? 'Could not complete email sign-in. Please check the link and try again.'
      : registering && error.code ? 'Could not create your account. Please check your details and try again.'
      : error.code ? 'Unable to log in. Check your email and password and try again.' : error.message;
    loginStatus.hidden = false;
  } finally {
    submit.disabled = false;
  }
});
loginDialog.addEventListener('close', () => loginForm.reset());
if (completingLink) {
  setEmailLinkMode(true);
  try { loginForm.elements.email.value = localStorage.getItem('grove-login-email') ?? ''; } catch { /* Email can be entered manually. */ }
  loginDialog.showModal();
  loginForm.elements.email.focus();
}

let renderedDay;
function renderTasks() {
  const sameDay = renderedDay === selectedDay;
  const listPositions = sameDay ? Array.from(taskBody.querySelectorAll('.task-list'), list => [list.id, list.scrollTop]) : [];
  const { open, complete } = tasksForDay(tasks, selectedDay, now);
  if (!sameDay || !complete.length) completedOpen = false;
  renderedDay = selectedDay;
  const total = open.length + complete.length;
  document.querySelector('#task-date').innerHTML = `${icon('calendar', 15)} <span>${shortDate.format(dateOf(selectedDay))}</span>${selectedDay !== now ? '<button type="button" class="back-today" id="back-today">Today</button>' : ''}`;
  document.querySelector('#tasks-title').textContent = selectedDay === now ? 'Today’s tasks' : 'Daily tasks';
  const percent = total ? Math.round(complete.length / total * 100) : 0;
  document.querySelector('#day-progress').innerHTML = `<div class="progress-copy"><span>${complete.length} of ${total} complete</span><strong>${percent}%</strong></div><div class="progress-track" role="progressbar" aria-label="Daily tasks completed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`;
  taskBody.innerHTML = total ? `
    ${open.length ? `<ul class="task-list task-list-open" id="open-list" aria-label="Open tasks">${open.map(taskRow).join('')}</ul>` : '<p class="all-done">All done for this day.</p>'}
    ${complete.length ? `<button class="completed-heading" type="button" id="toggle-completed" aria-expanded="${completedOpen}"${completedOpen ? ' aria-controls="completed-list"' : ''}><span>COMPLETED <b>${complete.length}</b></span><i></i>${icon('down', 14)}</button>${completedOpen ? `<ul class="task-list task-list-completed" id="completed-list" aria-label="Completed tasks">${complete.map(taskRow).join('')}</ul>` : ''}` : ''}`
    : `<div class="empty-tasks"><span>${icon('sprout', 27)}</span><strong>A little room to grow.</strong><p>No tasks are scheduled for this day.</p><button class="secondary-button" type="button" data-add>${icon('plus', 15)} New task</button></div>`;
  for (const [id, top] of listPositions) {
    const list = document.getElementById(id);
    if (list) list.scrollTop = top;
  }
}

function taskRow(task) {
  const done = isComplete(task, selectedDay);
  const meta = task.type === 'goal' ? `Goal · ${task.marks.filter(day => day <= selectedDay).length} of ${task.target} days` : task.type === 'repeat' ? `Repeat · Day ${dayGap(task.start, selectedDay) + 1} of ${dayGap(task.start, task.end) + 1}` : 'Daily task';
  const action = done ? 'Undo completion' : task.type === 'goal' ? 'Mark a day of progress' : 'Mark complete';
  const future = selectedDay > now;
  const goalLimit = task.type === 'goal' && !done && task.marks.length >= task.target;
  const hint = future ? 'You can complete this task on its scheduled day' : goalLimit ? 'This goal already has all its days of progress' : action;
  return `<li class="task-row${done ? ' is-done' : ''}">
    <span class="species-icon ${task.type}">${icon(treeFor(task.type).icon, 21)}</span>
    <div class="task-info"><strong>${escapeHTML(task.name)}</strong><small>${meta}</small></div>
    <details class="task-menu"><summary title="Task options" aria-label="Options for ${escapeHTML(task.name)}">${icon('more', 15)}</summary><div class="menu-popover"><button type="button" data-edit="${task.id}">${icon('pencil', 15)} Edit task</button><button type="button" data-delete="${task.id}">${icon('trash', 15)} Remove task</button></div></details>
    <button type="button" class="task-check" aria-label="${action}: ${escapeHTML(task.name)}" aria-pressed="${done}" title="${hint}" data-mark="${task.id}" ${future || goalLimit ? 'disabled' : ''}>${icon('check', 14)}</button>
  </li>`;
}

function renderSpecies() {
  document.querySelector('#forest-species').innerHTML = speciesList(region);
  document.querySelector('#guide-species').innerHTML = Object.entries(TYPES).map(([key, type]) => `<div><span class="species-icon ${key}">${icon(treeFor(key).icon, 21)}</span><span><strong>${type.label} · ${treeFor(key).name}</strong><small>${taskDescription(key)}</small></span></div>`).join('');
  form.querySelectorAll('[data-type]').forEach(button => {
    const key = button.dataset.type;
    button.innerHTML = `${icon(treeFor(key).icon, 20)}<span>${TYPES[key].label}</span>`;
  });
}

function render(animate = true, treeDelay = 0) {
  const trees = treesFor(tasks, now);
  const streak = streakFor(tasks, now);
  const goals = tasks.filter(task => task.type === 'goal' && task.marks.length >= task.target).length;
  renderTasks();
  document.querySelector('#stats').innerHTML = [
    ['pine', 'daily', trees.length, trees.length === 1 ? 'Tree planted' : 'Trees planted', 'Grown one task at a time'],
    ['flame', 'goal', streak, 'Day streak', 'Days with a task completed'],
    ['flag', 'repeat', goals, goals === 1 ? 'Goal complete' : 'Goals complete', 'Big things, small steps'],
  ].map(([name, type, value, label, caption]) => `<article class="stat"><span class="species-icon ${type}">${icon(name, 23)}</span><div><div class="stat-value"><strong>${value}</strong><span>${label}</span></div><p>${caption}</p></div></article>`).join('');
  forest?.update(trees, animate, region, treeDelay);
}

function persist(treeDelay = 0) {
  saveTasks(tasks);
  unsynced(true);
  const snapshot = JSON.stringify(tasks);
  pendingSave = pendingSave.then(async () => {
    try {
      await writeGrove(JSON.parse(snapshot));
      if (JSON.stringify(tasks) === snapshot) unsynced(false);
      databaseError = '';
    } catch {
      databaseError = 'Saving failed. Your changes are still in this browser.';
      showToast(databaseError, 'database');
    }
  });
  render(true, treeDelay);
}

let clickAudio;
function playCheckSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    clickAudio ??= new AudioContext();
    if (clickAudio.state === 'suspended') clickAudio.resume().catch(() => {});
    const oscillator = clickAudio.createOscillator();
    const gain = clickAudio.createGain();
    const time = clickAudio.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(900, time);
    oscillator.frequency.exponentialRampToValueAtTime(550, time + .055);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(.08, time + .005);
    gain.gain.exponentialRampToValueAtTime(.0001, time + .08);
    oscillator.connect(gain);
    gain.connect(clickAudio.destination);
    oscillator.start(time);
    oscillator.stop(time + .08);
  } catch {
    // Audio is optional when unavailable or blocked by the browser.
  }
}

function setType(type) {
  modalType = type;
  document.querySelectorAll('[data-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.type === type)));
  document.querySelector('#type-description').textContent = taskDescription(type);
  document.querySelector('#start-label').textContent = type === 'daily' ? 'Date' : 'Start date';
  document.querySelector('#target-field').hidden = type !== 'goal';
  document.querySelector('#end-field').hidden = type !== 'repeat';
  form.elements.target.required = type === 'goal';
  form.elements.end.required = type === 'repeat';
  form.elements.end.min = form.elements.start.value;
}

function openForm(task = null) {
  editing = task;
  form.reset();
  form.elements.name.value = task?.name ?? '';
  form.elements.start.value = task?.start ?? selectedDay;
  form.elements.end.value = task?.end ?? shiftDay(form.elements.start.value, 6);
  form.elements.target.value = task?.target ?? 7;
  document.querySelector('#form-title').textContent = task ? 'Edit task' : 'New task';
  document.querySelector('#type-field').disabled = Boolean(task);
  document.querySelector('#submit-task').innerHTML = task ? 'Save changes' : `${icon('plus', 17)} Add task`;
  setType(task?.type ?? 'daily');
  taskDialog.showModal();
  form.elements.name.focus();
}

function showToast(message, name = 'sprout') {
  const node = document.querySelector('#toast');
  node.innerHTML = `${icon(name, 20)} <span>${escapeHTML(message)}</span>`;
  node.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('visible'), 3200);
}

function openConfirm(title, message, callback, action = 'Remove') {
  document.querySelector('#confirm-title').textContent = title;
  document.querySelector('#confirm-copy').textContent = message;
  document.querySelector('#confirm-action').textContent = action;
  confirmHandler = callback;
  confirmDialog.showModal();
}

function changeDay(day) {
  selectedDay = day;
  renderTasks();
}

function setExpanded(value) {
  expanded = value;
  stage.classList.toggle('expanded', value);
  document.body.classList.toggle('forest-expanded', value);
  const button = document.querySelector('#expand');
  const label = value ? 'Close expanded view' : 'Expand forest';
  button.innerHTML = icon(value ? 'shrink' : 'expand', 17);
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed', String(value));
  button.title = label;
  document.querySelector('.site-header').inert = value;
  document.querySelector('.intro').inert = value;
  document.querySelector('.task-card').inert = value;
  document.querySelector('.stats').inert = value;
  document.querySelector('.footer').inert = value;
  button.focus();
}

taskBody.addEventListener('toggle', event => {
  const menu = event.target;
  if (!menu.matches('.task-menu[open]')) return;
  const trigger = menu.querySelector('summary').getBoundingClientRect();
  const popup = menu.querySelector('.menu-popover');
  const height = popup.offsetHeight;
  const stats = document.querySelector('#stats');
  const bottom = getComputedStyle(stats).position === 'fixed' ? stats.getBoundingClientRect().top : window.innerHeight;
  popup.style.top = `${trigger.bottom + height + 5 > bottom ? trigger.top - height - 4 : trigger.bottom + 4}px`;
  popup.style.left = `${Math.max(8, trigger.right - popup.offsetWidth)}px`;
}, true);
window.addEventListener('scroll', () => {
  for (const menu of taskBody.querySelectorAll('details[open]')) menu.open = false;
}, { capture: true, passive: true });

document.addEventListener('click', event => {
  const target = event.target.closest('button');
  for (const menu of taskBody.querySelectorAll('details[open]')) if (!menu.contains(event.target)) menu.open = false;
  if (!target) return;
  if (target.matches('[data-add]')) openForm();
  else if (target.matches('[data-close]')) target.closest('dialog')?.close();
  else if (target.matches('[data-type]')) setType(target.dataset.type);
  else if (target.id === 'login-button') {
    if (currentUser) logout().then(() => showToast('You are logged out.')).catch(() => showToast('Could not log out. Please try again.'));
    else { completingLink ? setEmailLinkMode(true) : setRegistering(false); loginDialog.showModal(); loginForm.elements.email.focus(); }
  }
  else if (target.id === 'toggle-register') setRegistering(!registering);
  else if (target.id === 'toggle-email-link') emailLinkMode ? setRegistering(false) : setEmailLinkMode();
  else if (target.id === 'previous-day') changeDay(shiftDay(selectedDay, -1));
  else if (target.id === 'next-day') changeDay(shiftDay(selectedDay, 1));
  else if (target.id === 'back-today') { changeDay(now); document.querySelector('#previous-day').focus(); }
  else if (target.id === 'zoom-in') forest?.zoom(1);
  else if (target.id === 'zoom-out') forest?.zoom(-1);
  else if (target.id === 'reset-view') forest?.reset();
  else if (target.id === 'shuffle-landscape') { forest?.reshuffle(); showToast('Your grove reshuffled into a new landscape.', 'reset'); }
  else if (target.id === 'expand' && forest) setExpanded(!expanded);
  else if (target.id === 'toggle-completed') {
    completedOpen = !completedOpen;
    renderTasks();
    document.querySelector('#toggle-completed')?.focus();
  } else if (target.id === 'settings-button') {
    regionSelect.value = region;
    windInput.value = windStrength;
    locationInput.value = locationName;
    renderRegionPreview();
    renderWindValue();
    settingsStatus.hidden = true;
    settingsDialog.showModal();
  } else if (target.id === 'database-button') {
    databaseStatus.textContent = databaseError;
    databaseDialog.showModal();
  } else if (target.id === 'load-database') {
    databaseFile.click();
  } else if (target.id === 'cloud-backup' && currentUser) {
    const userId = currentUser.uid;
    openConfirm('Save cloud backup?', 'This replaces your previous cloud backup for this account. Your local grove will not change.', async () => {
      target.disabled = true;
      databaseStatus.textContent = 'Saving cloud backup…';
      try {
        await pendingSave;
        if (databaseError || unsynced()) {
          const snapshot = JSON.stringify(tasks);
          await writeGrove(JSON.parse(snapshot));
          if (JSON.stringify(tasks) === snapshot) unsynced(false);
          databaseError = '';
        }
        const backup = await exportGrove();
        await saveCloudBackup(backup, userId);
        databaseStatus.textContent = 'Cloud backup saved.';
      } catch (error) {
        console.error('Cloud backup failed:', error);
        const detail = error?.code ? `${error.code}: ${error.message}` : error?.message;
        databaseStatus.textContent = `Cloud backup failed. ${detail || 'Check your connection and Firebase Storage setup, then try again.'}`;
      } finally { target.disabled = false; }
    }, 'Save backup');
  } else if (target.id === 'sync-backup' && currentUser) {
    const userId = currentUser.uid;
    openConfirm('Sync from cloud?', 'This replaces your current local tasks, trees, and geographic area with your cloud backup. Download a local backup first if you want to keep them.', () => {
      restoreBackup(async () => {
        const backup = await loadCloudBackup(userId);
        if (currentUser?.uid !== userId) throw new Error('Your account changed. Please try again.');
        return backup;
      }, 'Grove synced from cloud.');
    }, 'Sync');
  } else if (target.id === 'download-database') {
    target.disabled = true;
    (async () => {
      try {
        await pendingSave;
        if (databaseError || unsynced()) {
          await writeGrove(tasks);
          unsynced(false);
          databaseError = '';
        }
        await downloadGrove();
        databaseStatus.textContent = 'Backup downloaded.';
      } catch (error) { databaseStatus.textContent = error.message; }
      finally { target.disabled = false; }
    })();
  } else if (target.id === 'help-button') {
    document.querySelector('#clear-examples').hidden = !tasks.some(task => task.example);
    helpDialog.showModal();
  } else if (target.id === 'clear-examples') {
    openConfirm('Start with a fresh grove?', 'This removes the example tasks and their trees. Anything you added yourself will stay.', () => {
      tasks = tasks.filter(task => !task.example);
      helpDialog.close();
      persist();
      showToast('Your grove is ready to grow.');
    });
  } else if (target.id === 'confirm-action') {
    confirmDialog.close();
    confirmHandler?.();
    confirmHandler = null;
  } else if (target.dataset.mark) {
    const task = tasks.find(item => item.id === target.dataset.mark);
    if (!task || selectedDay > now) return;
    const wasDone = task.marks.includes(selectedDay);
    const alreadyPlanted = task.marks.length > 0;
    playCheckSound();
    toggleMark(task, selectedDay);
    persist(wasDone ? 0 : 400);
    const focusTarget = taskBody.querySelector(`[data-mark="${task.id}"]`) ?? taskBody.querySelector('#open-list [data-mark]:not(:disabled), #toggle-completed');
    focusTarget?.focus({ preventScroll: true });
    const { name, icon: speciesIcon } = treeFor(task.type);
    const planted = withArticle(name);
    showToast(wasDone ? 'Completion undone.' : task.type === 'goal' && alreadyPlanted ? (task.marks.length === task.target ? `Goal complete! Your ${name} is fully grown.` : `Day logged. Your ${name} grew a little!`) : `${planted[0].toUpperCase()}${planted.slice(1)} was planted in your grove.`, speciesIcon);
  } else if (target.dataset.edit) {
    target.closest('details').open = false;
    const task = tasks.find(item => item.id === target.dataset.edit);
    if (task) openForm(task);
  } else if (target.dataset.delete) {
    target.closest('details').open = false;
    const task = tasks.find(item => item.id === target.dataset.delete);
    if (task) openConfirm('Remove this task?', `“${task.name}” and any trees it grew will be removed.`, () => {
      tasks = tasks.filter(item => item !== task);
      persist();
      showToast('Task removed.');
    });
  }
});

function renderRegionPreview() {
  document.querySelector('#region-preview').innerHTML = speciesList(regionSelect.value, true);
}
function renderWindValue() {
  const value = windInput.valueAsNumber;
  const label = value ? `${value}%` : 'Calm';
  windValue.textContent = label;
  windInput.setAttribute('aria-valuetext', label);
}
regionSelect.addEventListener('change', renderRegionPreview);
windInput.addEventListener('input', renderWindValue);
settingsDialog.addEventListener('cancel', event => { if (savingSettings) event.preventDefault(); });
settingsForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (savingSettings) return;
  const next = regionSelect.value;
  const regionChanged = next !== region;
  const nextWind = windInput.valueAsNumber;
  const nextLocation = locationInput.value.trim();
  savingSettings = true;
  const controls = [...settingsForm.elements];
  controls.forEach(control => { control.disabled = true; });
  settingsStatus.hidden = true;
  try {
    if (regionChanged) {
      await writeRegion(next);
      region = next;
      cacheRegion(region);
      renderSpecies();
      render(false);
      showToast(`Your grove now uses species from ${regionFor(region).label}.`);
    }
    if (nextWind !== windStrength) {
      windStrength = nextWind;
      forest?.setWind(windStrength / 100);
      try { localStorage.setItem(windKey, String(windStrength)); } catch {}
    }
    if (nextLocation !== locationName) {
      locationName = nextLocation;
      try { localStorage.setItem(locationKey, locationName); } catch {}
      const profile = await refreshWeather(locationName);
      showToast(profile ? `Lighting tuned for ${profile.city}.` : 'Location cleared.', 'cloud');
    }
    settingsDialog.close();
  } catch (error) {
    settingsStatus.textContent = error.message;
    settingsStatus.hidden = false;
  } finally {
    savingSettings = false;
    controls.forEach(control => { control.disabled = false; });
  }
});

async function restoreBackup(getBackup, successMessage) {
  databaseStatus.textContent = 'Loading backup…';
  const buttons = [...databaseDialog.querySelectorAll('button')];
  buttons.forEach(button => { button.disabled = true; });
  const keepOpen = event => event.preventDefault();
  databaseDialog.addEventListener('cancel', keepOpen);
  try {
    await pendingSave;
    const backup = await getBackup();
    const restored = await importGrove(backup);
    tasks = restored.tasks;
    region = restored.region;
    cacheRegion(region);
    renderSpecies();
    saveTasks(tasks);
    unsynced(false);
    databaseError = '';
    selectedDay = now;
    completedOpen = false;
    render(false);
    databaseDialog.close();
    showToast(successMessage, 'database');
  } catch (error) {
    console.error('Backup restore failed:', error);
    databaseStatus.textContent = error?.code === 'storage/object-not-found'
      ? 'No cloud backup was found for this account.'
      : `Backup restore failed. ${error?.message || 'Please try again.'}`;
  } finally {
    databaseDialog.removeEventListener('cancel', keepOpen);
    buttons.forEach(button => { button.disabled = false; });
  }
}

databaseFile.addEventListener('change', () => {
  const file = databaseFile.files[0];
  databaseFile.value = '';
  if (!file) return;
  openConfirm('Load this grove?', `“${file.name}” will replace the current tasks and trees. Download a backup first if you want to keep them.`, () => restoreBackup(() => file, 'Grove loaded.'));
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && expanded) setExpanded(false);
});

form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));
form.elements.start.addEventListener('change', () => {
  form.elements.end.min = form.elements.start.value;
  if (form.elements.end.value < form.elements.start.value) form.elements.end.value = form.elements.start.value;
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  if (!name) {
    form.elements.name.setCustomValidity('Give your task a name.');
    form.elements.name.reportValidity();
    return;
  }
  const start = form.elements.start.value;
  const target = modalType === 'goal' ? Number(form.elements.target.value) : undefined;
  const end = modalType === 'repeat' ? form.elements.end.value : undefined;
  if (editing) {
    const next = { ...editing, name, start, target, end };
    if (modalType === 'daily' && editing.marks.length) next.marks = start <= now ? [start] : [];
    else if (modalType !== 'daily') {
      const keep = editing.marks.map((day, index) => ({ day, index })).filter(({ day }) => day >= start && (modalType !== 'repeat' || day <= end));
      if (modalType === 'goal') keep.sort((a, b) => a.day.localeCompare(b.day)).splice(target);
      next.marks = keep.map(({ day }) => day);
      if (editing.spots) next.spots = keep.map(({ index }) => editing.spots[index]);
    }
    tasks = tasks.map(task => task === editing ? next : task);
  } else {
    tasks.push({ id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, name, type: modalType, start, target, end, marks: [] });
  }
  const wasEditing = Boolean(editing);
  const activeTask = wasEditing ? tasks.find(task => task.id === editing.id) : tasks.at(-1);
  if (!inDay(activeTask, selectedDay)) selectedDay = start;
  taskDialog.close();
  persist();
  showToast(wasEditing ? 'Task updated.' : 'New task added.');
});

function refreshDay() {
  const current = dateKey();
  if (current === now) return;
  if (selectedDay === now) selectedDay = current;
  now = current;
  document.querySelector('#header-date-label').textContent = longDate.format(dateOf(now));
  render(false);
}

taskDialog.addEventListener('close', () => form.elements.name.setCustomValidity(''));
document.addEventListener('visibilitychange', refreshDay);
setInterval(refreshDay, 30_000);
renderSpecies();
render(false);
if (locationName) {
  const cached = cachedWeather();
  if (cached?.city === locationName) applyWeather(cached);
  refreshWeather(locationName).catch(() => {});
}
