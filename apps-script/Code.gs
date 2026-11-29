/**
 * 10Alytics AI School — November 2026 Cohort Yearbook API
 *
 * Google Sheet  = database (tab "Profiles", one row per student)
 * Google Drive  = photo storage (one folder)
 * This script   = the API the Next.js site talks to (server-to-server only)
 *
 * Script Properties required (Project Settings → Script Properties):
 *   SHEET_ID     – ID of the Google Sheet
 *   FOLDER_ID    – ID of the Drive folder for photos
 *   API_SECRET   – long random string; must match APPS_SCRIPT_SECRET on Vercel
 *   ADMIN_EMAIL  – (optional) gets an email for every new / edited profile
 *
 * Moderation: new and edited profiles are saved with status "pending".
 * Change the status cell to "approved" in the Sheet to publish a profile,
 * or "hidden" to take it down.
 */

const SHEET_NAME = 'Profiles';

const HEADERS = [
  'id', 'createdAt', 'updatedAt', 'status',
  'fullName', 'preferredName', 'email', 'location', 'headline',
  'bio', 'quote', 'memory', 'mostLikelyTo', 'favoriteTool', 'funFact',
  'linkedin', 'github', 'website',
  'photoFileId', 'editToken',
];

const PUBLIC_FIELDS = [
  'id', 'createdAt', 'fullName', 'preferredName', 'location', 'headline',
  'bio', 'quote', 'memory', 'mostLikelyTo', 'favoriteTool', 'funFact',
  'linkedin', 'github', 'website', 'photoFileId',
];

const LIMITS = {
  fullName: 80, preferredName: 40, email: 120, location: 60, headline: 90,
  bio: 700, quote: 200, memory: 300, mostLikelyTo: 100, favoriteTool: 60,
  funFact: 200, linkedin: 200, github: 200, website: 200,
};

const STATUSES = ['pending', 'approved', 'hidden'];
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/* ───────────────────────── HTTP entry points ───────────────────────── */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (!authorised_(p.key)) return json_({ ok: false, error: 'unauthorised' });

    const rows = readAll_(sheet_());

    if (p.action === 'list') {
      const profiles = rows.filter(function (r) { return r.status === 'approved'; }).map(publicView_);
      const submitted = rows.filter(function (r) { return r.status !== 'hidden'; }).length;
      return json_({ ok: true, profiles: profiles, submitted: submitted });
    }

    if (p.action === 'byToken') {
      const row = p.token ? rows.find(function (r) { return r.editToken === p.token; }) : null;
      return json_(row ? { ok: true, profile: ownerView_(row) } : { ok: false, error: 'not_found' });
    }

    if (p.action === 'adminList') {
      return json_({ ok: true, profiles: rows.map(adminView_) });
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

    // One write at a time, so two students submitting together can't clash.
    lock.waitLock(20000);

    if (body.action === 'submit') return json_(submit_(body));
    if (body.action === 'update') return json_(update_(body));
    if (body.action === 'adminSetStatus') return json_(adminSetStatus_(body));
    if (body.action === 'adminUpdate') return json_(adminUpdate_(body));
    if (body.action === 'adminDelete') return json_(adminDelete_(body));
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    const known = ['bad_photo_type', 'photo_too_large', 'photo_required'];
    const msg = String(err && err.message);
    return json_({ ok: false, error: known.indexOf(msg) >= 0 ? msg : 'server_error' });
  } finally {
    try { lock.releaseLock(); } catch (_) { /* not held */ }
  }
}

/* ───────────────────────── Actions ───────────────────────── */

function submit_(body) {
  const data = clean_(body.data || {});
  if (!data.fullName || !data.email) return { ok: false, error: 'missing_fields' };
  if (!body.photo) return { ok: false, error: 'photo_required' };

  const sh = sheet_();
  const rows = readAll_(sh);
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

  sh.appendRow(HEADERS.map(function (h) { return safe_(record[h]); }));
  notify_('New yearbook submission', record);
  return { ok: true, id: id, editToken: record.editToken };
}

function update_(body) {
  const sh = sheet_();
  const rows = readAll_(sh);
  const row = body.token ? rows.find(function (r) { return r.editToken === body.token; }) : null;
  if (!row) return { ok: false, error: 'not_found' };

  // Student edits go back to the moderation queue; hidden profiles stay hidden.
  return applyEdit_(sh, rows, row, body, row.status === 'hidden' ? 'hidden' : 'pending', 'Yearbook profile edited');
}

/* ───────────────────────── Admin actions ───────────────────────── */

function findById_(rows, id) {
  return id ? rows.find(function (r) { return r.id === id; }) : null;
}

function adminSetStatus_(body) {
  if (STATUSES.indexOf(body.status) < 0) return { ok: false, error: 'bad_status' };
  const sh = sheet_();
  const row = findById_(readAll_(sh), body.id);
  if (!row) return { ok: false, error: 'not_found' };
  sh.getRange(row._row, HEADERS.indexOf('status') + 1).setValue(body.status);
  sh.getRange(row._row, HEADERS.indexOf('updatedAt') + 1).setValue(new Date().toISOString());
  return { ok: true };
}

function adminUpdate_(body) {
  const sh = sheet_();
  const rows = readAll_(sh);
  const row = findById_(rows, body.id);
  if (!row) return { ok: false, error: 'not_found' };
  // Admin edits keep the current status.
  return applyEdit_(sh, rows, row, body, row.status, null);
}

function adminDelete_(body) {
  const sh = sheet_();
  const row = findById_(readAll_(sh), body.id);
  if (!row) return { ok: false, error: 'not_found' };
  if (row.photoFileId) {
    try { DriveApp.getFileById(row.photoFileId).setTrashed(true); } catch (_) { /* already gone */ }
  }
  sh.deleteRow(row._row);
  return { ok: true };
}

/* ───────────────────────── Shared edit logic ───────────────────────── */

function applyEdit_(sh, rows, row, body, status, notifySubject) {
  const data = clean_(body.data || {});
  if (!data.fullName || !data.email) return { ok: false, error: 'missing_fields' };
  const email = data.email.toLowerCase();
  if (rows.some(function (r) { return r.id !== row.id && r.email.toLowerCase() === email; })) {
    return { ok: false, error: 'email_taken' };
  }

  let photoFileId = row.photoFileId;
  if (body.photo) {
    const newId = savePhoto_(body.photo, row.id);
    if (photoFileId) {
      try { DriveApp.getFileById(photoFileId).setTrashed(true); } catch (_) { /* already gone */ }
    }
    photoFileId = newId;
  }

  const record = Object.assign({}, row, data, {
    updatedAt: new Date().toISOString(),
    status: status,
    photoFileId: photoFileId,
  });

  sh.getRange(row._row, 1, 1, HEADERS.length)
    .setValues([HEADERS.map(function (h) { return safe_(record[h]); })]);
  if (notifySubject) notify_(notifySubject, record);
  return { ok: true, id: row.id };
}

/* ───────────────────────── Helpers ───────────────────────── */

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

function sheet_() {
  const ss = SpreadsheetApp.openById(props_().SHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readAll_(sh) {
  const values = sh.getDataRange().getValues();
  const header = values.shift() || [];
  return values
    .map(function (row, i) {
      const o = { _row: i + 2 };
      header.forEach(function (h, j) {
        const v = row[j];
        o[h] = v instanceof Date ? v.toISOString() : String(v == null ? '' : v);
      });
      o.status = String(o.status || '').trim().toLowerCase();
      return o;
    })
    .filter(function (r) { return r.id; });
}

function publicView_(r) {
  const o = {};
  PUBLIC_FIELDS.forEach(function (f) { o[f] = r[f] || ''; });
  return o;
}

function ownerView_(r) {
  const o = publicView_(r);
  o.email = r.email;
  o.status = r.status;
  return o;
}

function adminView_(r) {
  const o = ownerView_(r);
  o.updatedAt = r.updatedAt;
  o.editToken = r.editToken;
  return o;
}

function clean_(data) {
  const out = {};
  Object.keys(LIMITS).forEach(function (k) {
    out[k] = String(data[k] == null ? '' : data[k]).trim().slice(0, LIMITS[k]);
  });
  return out;
}

/** Stops text like "=IMPORTXML(...)" being run as a formula in the Sheet. */
function safe_(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function uniqueId_(name, rows) {
  const base = String(name).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'student';
  const taken = {};
  rows.forEach(function (r) { taken[r.id] = true; });
  let id = base;
  while (taken[id]) id = base + '-' + Math.random().toString(36).slice(2, 6);
  return id;
}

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
      'Review it and set the status to "approved":\n' +
      'https://docs.google.com/spreadsheets/d/' + p.SHEET_ID
    );
  } catch (err) {
    console.warn('Email failed: ' + err);
  }
}

/* ───────────────────────── One-time setup ───────────────────────── */

/**
 * Run this ONCE from the editor (select "setup" → Run).
 * It checks your Script Properties, creates the header row, adds the
 * status dropdown, and asks Google for Sheets/Drive/Mail permission.
 */
function setup() {
  const p = props_();
  ['SHEET_ID', 'FOLDER_ID', 'API_SECRET'].forEach(function (k) {
    if (!p[k]) throw new Error('Missing Script Property: ' + k);
  });

  const sh = sheet_();
  const header = sh.getRange(1, 1, 1, HEADERS.length);
  header.setValues([HEADERS]).setFontWeight('bold').setBackground('#0E0F1A').setFontColor('#FFFFFF');

  const statusCol = HEADERS.indexOf('status') + 1;
  sh.getRange(2, statusCol, sh.getMaxRows() - 1, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build()
  );
  sh.setColumnWidth(HEADERS.indexOf('bio') + 1, 320);

  DriveApp.getFolderById(p.FOLDER_ID).getName(); // confirms folder access
  if (p.ADMIN_EMAIL) MailApp.getRemainingDailyQuota(); // requests mail permission

  console.log('Setup complete. Sheet "' + SHEET_NAME + '" is ready.');
}
