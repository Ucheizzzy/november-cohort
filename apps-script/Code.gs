/**
 * 10Alytics AI School — November 2026 Cohort Yearbook API
 *
 * Google Sheet  = database
 *    tab "Profiles"      one row per student
 *    tab "Facilitators"  one row per facilitator
 *    tab "Settings"      key / value pairs (e.g. pdfPublished)
 * Google Drive  = photo storage (one folder)
 * This script   = the API the Next.js site talks to (server-to-server only)
 *
 * Script Properties required (Project Settings → Script Properties):
 *   SHEET_ID     – ID of the Google Sheet
 *   FOLDER_ID    – ID of the Drive folder for photos
 *   API_SECRET   – long random string; must match APPS_SCRIPT_SECRET on Vercel
 *   ADMIN_EMAIL  – (optional) gets an email for every new / edited student profile
 *
 * Columns are matched by their header names, so you can reorder columns in the
 * Sheet freely. Missing columns are added to the right automatically.
 */

/* ───────────────────────── Tables ───────────────────────── */

const PROFILES = {
  name: 'Profiles',
  headers: [
    'id', 'createdAt', 'updatedAt', 'status',
    'fullName', 'preferredName', 'email', 'phone', 'location', 'headline',
    'bio', 'quote', 'memory', 'mostLikelyTo', 'favoriteTool', 'funFact',
    'linkedin', 'github', 'website',
    'photoFileId', 'editToken',
  ],
  limits: {
    fullName: 80, preferredName: 40, email: 120, phone: 30, location: 60, headline: 90,
    bio: 700, quote: 200, memory: 300, mostLikelyTo: 100, favoriteTool: 60,
    funFact: 200, linkedin: 200, github: 200, website: 200,
  },
  // Never includes email, phone or editToken.
  publicFields: [
    'id', 'createdAt', 'fullName', 'preferredName', 'location', 'headline',
    'bio', 'quote', 'memory', 'mostLikelyTo', 'favoriteTool', 'funFact',
    'linkedin', 'github', 'website', 'photoFileId',
  ],
  statuses: ['pending', 'approved', 'hidden'],
};

const FACILITATORS = {
  name: 'Facilitators',
  headers: [
    'id', 'createdAt', 'updatedAt', 'status', 'sortOrder',
    'fullName', 'role', 'email', 'phone', 'bio', 'note', 'linkedin', 'photoFileId',
  ],
  limits: { fullName: 80, role: 90, email: 120, phone: 30, bio: 900, note: 600, linkedin: 200 },
  publicFields: ['id', 'sortOrder', 'fullName', 'role', 'bio', 'note', 'linkedin', 'photoFileId'],
  statuses: ['visible', 'hidden'],
};

const SETTINGS = { name: 'Settings', headers: ['key', 'value'] };
const PUBLIC_SETTINGS = ['pdfPublished'];

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/* ───────────────────────── HTTP entry points ───────────────────────── */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (!authorised_(p.key)) return json_({ ok: false, error: 'unauthorised' });

    if (p.action === 'list') {
      const rows = readAll_(table_(PROFILES));
      return json_({
        ok: true,
        profiles: rows.filter(function (r) { return r.status === 'approved'; })
          .map(function (r) { return pick_(r, PROFILES.publicFields); }),
        submitted: rows.filter(function (r) { return r.status !== 'hidden'; }).length,
        facilitators: sortFacilitators_(readAll_(table_(FACILITATORS)))
          .filter(function (r) { return r.status === 'visible'; })
          .map(function (r) { return pick_(r, FACILITATORS.publicFields); }),
        settings: publicSettings_(),
      });
    }

    if (p.action === 'byToken') {
      const row = p.token
        ? readAll_(table_(PROFILES)).find(function (r) { return r.editToken === p.token; })
        : null;
      return json_(row ? { ok: true, profile: ownerView_(row) } : { ok: false, error: 'not_found' });
    }

    if (p.action === 'adminList') {
      return json_({
        ok: true,
        profiles: readAll_(table_(PROFILES)).map(adminView_),
        facilitators: sortFacilitators_(readAll_(table_(FACILITATORS))).map(function (r) {
          const o = pick_(r, FACILITATORS.headers);
          delete o._row;
          return o;
        }),
        settings: readSettings_(),
      });
    }

    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!authorised_(body.key)) return json_({ ok: false, error: 'unauthorised' });

    // One write at a time, so simultaneous submissions can't clash.
    lock.waitLock(20000);

    const actions = {
      submit: submit_,
      update: update_,
      adminSetStatus: adminSetStatus_,
      adminUpdate: adminUpdate_,
      adminDelete: adminDelete_,
      facilitatorSave: facilitatorSave_,
      facilitatorSetStatus: facilitatorSetStatus_,
      facilitatorMove: facilitatorMove_,
      facilitatorDelete: facilitatorDelete_,
      setSetting: setSetting_,
    };
    const fn = actions[body.action];
    return json_(fn ? fn(body) : { ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    const known = ['bad_photo_type', 'photo_too_large', 'photo_required'];
    const msg = String(err && err.message);
    return json_({ ok: false, error: known.indexOf(msg) >= 0 ? msg : 'server_error' });
  } finally {
    try { lock.releaseLock(); } catch (_) { /* not held */ }
  }
}

/* ───────────────────────── Student actions ───────────────────────── */

function submit_(body) {
  const data = clean_(body.data || {}, PROFILES.limits);
  if (!data.fullName || !data.email) return { ok: false, error: 'missing_fields' };
  if (!body.photo) return { ok: false, error: 'photo_required' };

  const t = table_(PROFILES);
  const rows = readAll_(t);
  const email = data.email.toLowerCase();
  if (rows.some(function (r) { return r.email.toLowerCase() === email; })) {
    return { ok: false, error: 'already_submitted' };
  }

  const id = uniqueId_(data.fullName, rows);
  const now = new Date().toISOString();
  const record = Object.assign({}, data, {
    id: id,
    createdAt: now,
    updatedAt: now,
    status: 'pending',
    photoFileId: savePhoto_(body.photo, id),
    editToken: Utilities.getUuid(),
  });

  writeRow_(t, record, null);
  notify_('New yearbook submission', record);
  return { ok: true, id: id, editToken: record.editToken };
}

function update_(body) {
  const t = table_(PROFILES);
  const rows = readAll_(t);
  const row = body.token ? rows.find(function (r) { return r.editToken === body.token; }) : null;
  if (!row) return { ok: false, error: 'not_found' };
  // Student edits go back to the moderation queue; hidden profiles stay hidden.
  return applyProfileEdit_(t, rows, row, body, row.status === 'hidden' ? 'hidden' : 'pending', 'Yearbook profile edited');
}

function adminSetStatus_(body) {
  if (PROFILES.statuses.indexOf(body.status) < 0) return { ok: false, error: 'bad_status' };
  const t = table_(PROFILES);
  const row = findById_(readAll_(t), body.id);
  if (!row) return { ok: false, error: 'not_found' };
  setCells_(t, row._row, { status: body.status, updatedAt: new Date().toISOString() });
  return { ok: true };
}

function adminUpdate_(body) {
  const t = table_(PROFILES);
  const rows = readAll_(t);
  const row = findById_(rows, body.id);
  if (!row) return { ok: false, error: 'not_found' };
  // Admin edits keep the current status.
  return applyProfileEdit_(t, rows, row, body, row.status, null);
}

function adminDelete_(body) {
  const t = table_(PROFILES);
  const row = findById_(readAll_(t), body.id);
  if (!row) return { ok: false, error: 'not_found' };
  trashPhoto_(row.photoFileId);
  t.sh.deleteRow(row._row);
  return { ok: true };
}

function applyProfileEdit_(t, rows, row, body, status, notifySubject) {
  const data = clean_(body.data || {}, PROFILES.limits);
  if (!data.fullName || !data.email) return { ok: false, error: 'missing_fields' };
  const email = data.email.toLowerCase();
  if (rows.some(function (r) { return r.id !== row.id && r.email.toLowerCase() === email; })) {
    return { ok: false, error: 'email_taken' };
  }

  let photoFileId = row.photoFileId;
  if (body.photo) {
    const newId = savePhoto_(body.photo, row.id);
    trashPhoto_(photoFileId);
    photoFileId = newId;
  }

  const record = Object.assign({}, row, data, {
    updatedAt: new Date().toISOString(),
    status: status,
    photoFileId: photoFileId,
  });
  writeRow_(t, record, row._row);
  if (notifySubject) notify_(notifySubject, record);
  return { ok: true, id: row.id };
}

/* ───────────────────────── Facilitator actions (admin only) ───────────────────────── */

/** Creates a facilitator (no id) or updates one (with id). */
function facilitatorSave_(body) {
  const data = clean_(body.data || {}, FACILITATORS.limits);
  if (!data.fullName || !data.role) return { ok: false, error: 'missing_fields' };

  const t = table_(FACILITATORS);
  const rows = readAll_(t);
  const now = new Date().toISOString();

  if (!body.id) {
    const id = uniqueId_(data.fullName, rows);
    const maxOrder = rows.reduce(function (m, r) { return Math.max(m, Number(r.sortOrder) || 0); }, 0);
    const record = Object.assign({}, data, {
      id: id,
      createdAt: now,
      updatedAt: now,
      status: 'visible',
      sortOrder: maxOrder + 1,
      photoFileId: body.photo ? savePhoto_(body.photo, 'facilitator-' + id) : '',
    });
    writeRow_(t, record, null);
    return { ok: true, id: id };
  }

  const row = findById_(rows, body.id);
  if (!row) return { ok: false, error: 'not_found' };
  let photoFileId = row.photoFileId;
  if (body.photo) {
    const newId = savePhoto_(body.photo, 'facilitator-' + row.id);
    trashPhoto_(photoFileId);
    photoFileId = newId;
  }
  writeRow_(t, Object.assign({}, row, data, { updatedAt: now, photoFileId: photoFileId }), row._row);
  return { ok: true, id: row.id };
}

function facilitatorSetStatus_(body) {
  if (FACILITATORS.statuses.indexOf(body.status) < 0) return { ok: false, error: 'bad_status' };
  const t = table_(FACILITATORS);
  const row = findById_(readAll_(t), body.id);
  if (!row) return { ok: false, error: 'not_found' };
  setCells_(t, row._row, { status: body.status, updatedAt: new Date().toISOString() });
  return { ok: true };
}

/** Swaps a facilitator with its neighbour ("up" or "down") in the display order. */
function facilitatorMove_(body) {
  const t = table_(FACILITATORS);
  const rows = sortFacilitators_(readAll_(t));
  const i = rows.findIndex(function (r) { return r.id === body.id; });
  if (i < 0) return { ok: false, error: 'not_found' };
  const j = body.direction === 'up' ? i - 1 : i + 1;
  if (j < 0 || j >= rows.length) return { ok: true };
  // Renumber everything so orders are always 1..n, then swap the pair.
  const order = rows.map(function (r) { return r.id; });
  const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
  rows.forEach(function (r) {
    const n = order.indexOf(r.id) + 1;
    if (Number(r.sortOrder) !== n) setCells_(t, r._row, { sortOrder: n });
  });
  return { ok: true };
}

function facilitatorDelete_(body) {
  const t = table_(FACILITATORS);
  const row = findById_(readAll_(t), body.id);
  if (!row) return { ok: false, error: 'not_found' };
  trashPhoto_(row.photoFileId);
  t.sh.deleteRow(row._row);
  return { ok: true };
}

/* ───────────────────────── Settings ───────────────────────── */

function readSettings_() {
  const out = {};
  readAll_(table_(SETTINGS), 'key').forEach(function (r) { out[r.key] = r.value; });
  return out;
}

function publicSettings_() {
  const all = readSettings_();
  const out = {};
  PUBLIC_SETTINGS.forEach(function (k) { out[k] = all[k] || ''; });
  return out;
}

function setSetting_(body) {
  const key = String(body.settingKey || '');
  if (!/^[a-zA-Z]{1,40}$/.test(key)) return { ok: false, error: 'bad_setting' };
  const value = String(body.value == null ? '' : body.value).slice(0, 200);
  const t = table_(SETTINGS);
  const row = readAll_(t, 'key').find(function (r) { return r.key === key; });
  if (row) setCells_(t, row._row, { value: value });
  else writeRow_(t, { key: key, value: value }, null);
  return { ok: true };
}

/* ───────────────────────── Sheet helpers ───────────────────────── */

function props_() {
  return PropertiesService.getScriptProperties().getProperties();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function authorised_(key) {
  const secret = props_().API_SECRET;
  return !!secret && typeof key === 'string' && key === secret;
}

/**
 * Opens (or creates) a tab and makes sure every expected column exists.
 * Returns { sh, header } where header is the Sheet's actual column order.
 */
function table_(def) {
  const ss = SpreadsheetApp.openById(props_().SHEET_ID);
  let sh = ss.getSheetByName(def.name);
  if (!sh) sh = ss.insertSheet(def.name);

  if (sh.getLastRow() === 0) {
    sh.appendRow(def.headers);
    sh.setFrozenRows(1);
  }
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const header = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  const missing = def.headers.filter(function (h) { return header.indexOf(h) < 0; });
  if (missing.length) {
    sh.getRange(1, header.length + 1, 1, missing.length).setValues([missing]);
    missing.forEach(function (h) { header.push(h); });
  }
  return { sh: sh, header: header };
}

function readAll_(t, idField) {
  const key = idField || 'id';
  const last = t.sh.getLastRow();
  if (last < 2) return [];
  const values = t.sh.getRange(2, 1, last - 1, t.header.length).getValues();
  return values
    .map(function (row, i) {
      const o = { _row: i + 2 };
      t.header.forEach(function (h, j) {
        if (!h) return;
        const v = row[j];
        o[h] = v instanceof Date ? v.toISOString() : String(v == null ? '' : v);
      });
      if (o.status !== undefined) o.status = String(o.status).trim().toLowerCase();
      return o;
    })
    .filter(function (r) { return r[key]; });
}

/** Writes a whole record in the Sheet's own column order (append when rowNum is null). */
function writeRow_(t, record, rowNum) {
  const values = t.header.map(function (h) { return h ? safe_(record[h]) : ''; });
  if (rowNum) t.sh.getRange(rowNum, 1, 1, values.length).setValues([values]);
  else t.sh.appendRow(values);
}

function setCells_(t, rowNum, fields) {
  Object.keys(fields).forEach(function (k) {
    const col = t.header.indexOf(k) + 1;
    if (col > 0) t.sh.getRange(rowNum, col).setValue(safe_(fields[k]));
  });
}

function findById_(rows, id) {
  return id ? rows.find(function (r) { return r.id === id; }) : null;
}

function pick_(r, fields) {
  const o = {};
  fields.forEach(function (f) { o[f] = r[f] || ''; });
  return o;
}

function ownerView_(r) {
  const o = pick_(r, PROFILES.publicFields);
  o.email = r.email;
  o.phone = r.phone || '';
  o.status = r.status;
  return o;
}

function adminView_(r) {
  const o = ownerView_(r);
  o.updatedAt = r.updatedAt;
  o.editToken = r.editToken;
  return o;
}

function sortFacilitators_(rows) {
  return rows.slice().sort(function (a, b) {
    return (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) || a.fullName.localeCompare(b.fullName);
  });
}

function clean_(data, limits) {
  const out = {};
  Object.keys(limits).forEach(function (k) {
    out[k] = String(data[k] == null ? '' : data[k]).trim().slice(0, limits[k]);
  });
  return out;
}

/**
 * Stops text like "=IMPORTXML(...)" being run as a formula in the Sheet.
 * Numbers (like sortOrder) are written as-is.
 */
function safe_(v) {
  if (typeof v === 'number') return v;
  const s = v == null ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function uniqueId_(name, rows) {
  const base = String(name).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'person';
  const taken = {};
  rows.forEach(function (r) { taken[r.id] = true; });
  let id = base;
  while (taken[id]) id = base + '-' + Math.random().toString(36).slice(2, 6);
  return id;
}

/* ───────────────────────── Photos & email ───────────────────────── */

function savePhoto_(photo, id) {
  const mime = String((photo && photo.mimeType) || '');
  if (ALLOWED_MIME.indexOf(mime) < 0) throw new Error('bad_photo_type');
  const b64 = String(photo.base64 || '').replace(/^data:[^,]+,/, '');
  if (!b64) throw new Error('photo_required');
  const bytes = Utilities.base64Decode(b64);
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('photo_too_large');

  const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];
  const blob = Utilities.newBlob(bytes, mime, id + '-' + Date.now() + '.' + ext);
  const file = DriveApp.getFolderById(props_().FOLDER_ID).createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

function trashPhoto_(fileId) {
  if (!fileId) return;
  try { DriveApp.getFileById(fileId).setTrashed(true); } catch (_) { /* already gone */ }
}

function notify_(subject, r) {
  const p = props_();
  if (!p.ADMIN_EMAIL) return;
  try {
    MailApp.sendEmail(
      p.ADMIN_EMAIL,
      subject + ': ' + r.fullName,
      r.fullName + ' (' + r.email + ')\n' +
      'Headline: ' + r.headline + '\n' +
      'Status: ' + r.status + '\n\n' +
      'Review it in the admin dashboard, or set the status to "approved" in the Sheet:\n' +
      'https://docs.google.com/spreadsheets/d/' + p.SHEET_ID
    );
  } catch (err) {
    console.warn('Email failed: ' + err);
  }
}

/* ───────────────────────── One-time setup ───────────────────────── */

/**
 * Run this once from the editor (select "setup" → Run). Safe to run again:
 * it never reorders or deletes columns, it only adds what's missing,
 * styles the header rows, adds status dropdowns and requests permissions.
 */
function setup() {
  const p = props_();
  ['SHEET_ID', 'FOLDER_ID', 'API_SECRET'].forEach(function (k) {
    if (!p[k]) throw new Error('Missing Script Property: ' + k);
  });

  [PROFILES, FACILITATORS, SETTINGS].forEach(function (def) {
    const t = table_(def);
    t.sh.getRange(1, 1, 1, t.header.length)
      .setFontWeight('bold').setBackground('#0E0F1A').setFontColor('#FFFFFF');
    const statusCol = t.header.indexOf('status') + 1;
    if (statusCol > 0 && def.statuses) {
      t.sh.getRange(2, statusCol, Math.max(t.sh.getMaxRows() - 1, 1), 1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(def.statuses, true).setAllowInvalid(false).build()
      );
    }
  });

  DriveApp.getFolderById(p.FOLDER_ID).getName(); // confirms folder access
  if (p.ADMIN_EMAIL) MailApp.getRemainingDailyQuota(); // requests mail permission

  console.log('Setup complete: Profiles, Facilitators and Settings tabs are ready.');
}
