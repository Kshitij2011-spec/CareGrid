import { clearFieldEntry, fieldEntry, resolveFieldEntry } from '../field/entry.mjs';

const get = id => document.getElementById(id);
const invitationInput = get('crew-invitation');
const form = get('crew-entry-form');
const retry = get('retry-entry');
const signOut = get('leave-crew-session');
const controlsRoot = get('live-crew-controls');
const feedbackEl = get('live-crew-feedback');

const messages = {
  unauthenticated: '',
  'invalid-invitation': 'Enter a valid Crew invitation link or code.',
  'incorrect-role': 'This invitation is for another role. Ask Studio for a Crew invitation.',
  'access-unavailable': 'Crew access is unavailable. The invitation may have expired or been revoked. Ask Studio for a new invitation.',
  'expired-session': 'This session has expired. Ask Studio for a new Crew invitation.'
};

const HOSPITAL_NAMES = {
  A: 'Hospital A · Kurla West',
  B: 'Hospital B · Kurla North',
  C: 'Hospital C · Kurla East',
};

let activeAttempt = 0;
let retryEntry;
let refreshTimer;
let subscription;
let client;
let latestSnapshot = null;
let latestSecret = null;
let commandBusy = false;

function formatIST(minutesFrom1400) {
  if (minutesFrom1400 == null || !Number.isFinite(minutesFrom1400)) return 'Unknown';
  const hours = 14 + Math.floor(minutesFrom1400 / 60);
  const mins = ((minutesFrom1400 % 60) + 60) % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} IST`;
}

function randomCommandId() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function showFeedback(text, isError = false) {
  if (!feedbackEl) return;
  if (!text) {
    feedbackEl.hidden = true;
    feedbackEl.textContent = '';
    return;
  }
  feedbackEl.hidden = false;
  feedbackEl.textContent = text;
  feedbackEl.style.color = isError ? '#9e2336' : '#005fc7';
  feedbackEl.style.fontWeight = '600';
}

async function sendCrewCommand(kind, extra = {}) {
  if (!client || !latestSnapshot || !latestSecret || commandBusy) return false;
  commandBusy = true;
  showFeedback('');
  renderControls(latestSnapshot.data);
  try {
    await client.mutation('demo:command', {
      secret: latestSecret,
      version: latestSnapshot.version,
      commandId: randomCommandId(),
      issued: latestSnapshot.issued,
      kind,
      ...extra,
    });
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Command failed';
    if (msg.includes('STALE')) {
      showFeedback('State updated by Command or Hospital — synced latest snapshot.', false);
    } else if (kind !== 'reject_assignment') {
      showFeedback(`Action rejected (${msg}).`, true);
    }
    return false;
  } finally {
    commandBusy = false;
    if (latestSnapshot) renderControls(latestSnapshot.data);
  }
}

function makeButton(label, variantClass, onClick, disabled = false) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = variantClass ? `light-button ${variantClass}` : 'light-button';
  btn.textContent = label;
  btn.disabled = disabled || commandBusy;
  btn.onclick = onClick;
  return btn;
}

function renderControls(data) {
  if (!controlsRoot) return;
  controlsRoot.replaceChildren();

  const op = data.operation;
  const step = op?.step;
  const req = data.request;

  // Also offer a button to jump directly into the full-screen Map + Sheet #app view
  if (window.caregridLiveApp) {
    controlsRoot.append(
      makeButton('Open live Field map & sheet', 'light-button--bordered', () => {
        window.caregridLiveApp.activate(latestSnapshot, sendCrewCommand);
      }),
    );
  }

  // 1. Standby / Unassigned
  if (op && (step === 'waiting' || step === 'reported')) {
    const p = document.createElement('p');
    p.className = 'cg-meta';
    p.textContent = 'Standing by. Waiting for 108 Command to assign your unit to an incident.';
    controlsRoot.append(p);
    return;
  }

  // 2. Assigned -> Accept call
  if (op && step === 'assigned') {
    if (op.details) {
      const note = document.createElement('p');
      note.className = 'cg-meta';
      note.textContent = `Dispatch report: ${op.details}`;
      controlsRoot.append(note);
    }
    controlsRoot.append(
      makeButton('Accept assignment', '', () => sendCrewCommand('accept_assignment')),
    );
    return;
  }

  // 3. Accepted -> Navigate to pickup
  if (op && step === 'accepted') {
    controlsRoot.append(
      makeButton('Start travel to pickup', '', () => sendCrewCommand('navigate_pickup')),
    );
    return;
  }

  // 4. En route to pickup -> Arrived at pickup
  if (op && step === 'toPickup') {
    controlsRoot.append(
      makeButton('Arrived at pickup', '', () => sendCrewCommand('arrive_pickup')),
    );
    return;
  }

  // 5. At pickup -> Submit patient assessment
  if (op && step === 'pickup') {
    const label = document.createElement('p');
    label.style.fontWeight = '600';
    label.style.margin = '0';
    label.textContent = 'Patient needs assessment:';
    controlsRoot.append(label);

    const wrap = document.createElement('div');
    wrap.className = 'capabilities';
    const selected = new Set(['team', 'CT']);
    for (const [key, text] of [
      ['team', 'Trauma receiving team'],
      ['CT', 'CT imaging'],
      ['ICU', 'ICU bed'],
      ['ventilator', 'Ventilator'],
      ['blood', 'Blood availability'],
    ]) {
      const lbl = document.createElement('label');
      lbl.className = 'capability';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.onchange = () => {
        if (cb.checked) selected.add(key);
        else selected.delete(key);
      };
      lbl.append(cb, document.createTextNode(text));
      wrap.append(lbl);
    }
    controlsRoot.append(wrap);
    controlsRoot.append(
      makeButton('Submit assessment & view hospitals', '', () =>
        sendCrewCommand('assess', { needs: Array.from(selected) }),
      ),
    );
    return;
  }

  // 6. Assessed & no active hospital request -> Select & pre-alert / Depart & alert
  if ((!op || step === 'assessed') && !req && data.stage === 'Assigned') {
    const hdr = document.createElement('p');
    hdr.style.fontWeight = '600';
    hdr.style.margin = '0';
    hdr.textContent = `Needs: ${data.needs?.length ? data.needs.join(' + ') : 'Pending'} · Choose receiving hospital:`;
    controlsRoot.append(hdr);

    for (const row of data.rows || []) {
      const card = document.createElement('div');
      card.className = 'handover-card';
      card.style.padding = '12px';

      const top = document.createElement('div');
      top.style.display = 'flex';
      top.style.justifyContent = 'space-between';
      top.style.gap = '8px';
      top.style.alignItems = 'center';

      const name = document.createElement('strong');
      name.textContent = HOSPITAL_NAMES[row.id] || `Hospital ${row.id}`;
      const eta = document.createElement('span');
      eta.className = 'cg-meta';
      eta.textContent = row.trip ? `${row.trip.minutes} min · ETA ${formatIST(row.eta)}` : 'No route';
      top.append(name, eta);

      const reason = document.createElement('p');
      reason.className = 'cg-meta';
      reason.style.margin = '4px 0 8px';
      reason.textContent = `${row.status.toUpperCase()} — ${(row.reasons || []).join(' · ')}`;

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.gap = '8px';
      actions.style.flexWrap = 'wrap';
      const needsOverride = !data.needs?.length || row.status !== 'supported';
      const extra = needsOverride ? { id: row.id, reason: 'Operator direction' } : { id: row.id };

      actions.append(
        makeButton('Select & pre-alert', 'light-button--bordered', () => sendCrewCommand('select', extra)),
      );
      if (op) {
        actions.append(
          makeButton('Depart & alert', '', () => sendCrewCommand('depart_alert', extra)),
        );
      }

      card.append(top, reason, actions);
      controlsRoot.append(card);
    }
    return;
  }

  // 7. Hospital selected or En route
  if (req && ['Destination selected', 'En route'].includes(data.stage)) {
    const statusBox = document.createElement('div');
    statusBox.className = 'handover-card';
    statusBox.style.padding = '12px';

    const title = document.createElement('strong');
    title.textContent = `${HOSPITAL_NAMES[req.id] || `Hospital ${req.id}`} · ETA ${formatIST(req.eta)}`;
    const seenLine = document.createElement('p');
    seenLine.className = 'cg-meta';
    seenLine.style.margin = '4px 0 0';
    seenLine.textContent = req.seen !== null ? `Seen at ${formatIST(req.seen)}` : 'Pre-alert sent · awaiting hospital Seen';

    const answerLine = document.createElement('p');
    answerLine.style.margin = '6px 0 0';
    answerLine.style.fontWeight = '600';
    answerLine.textContent =
      req.answer === 'Ready' && req.reply
        ? `Hospital reply: Ready (${formatIST(req.reply.start)}–${formatIST(req.reply.end)})`
        : `Hospital reply: ${req.answer}${req.reason ? ` · ${req.reason}` : ''}`;

    statusBox.append(title, seenLine, answerLine);
    if (data.flood) {
      const flood = document.createElement('p');
      flood.className = 'cg-meta';
      flood.style.color = '#854900';
      flood.style.margin = '4px 0 0';
      flood.textContent = 'Road flood active — detour ETA applied.';
      statusBox.append(flood);
    }
    controlsRoot.append(statusBox);

    if (data.stage === 'Destination selected') {
      if (op && !op.driverPing) {
        controlsRoot.append(
          makeButton('Request Command phone check', 'light-button--bordered', () =>
            sendCrewCommand('ping_dispatch', {
              id: req.id,
              details: `Crew requested phone check for Hospital ${req.id}`,
            }),
          ),
        );
      }
      controlsRoot.append(
        makeButton(`Depart to Hospital ${req.id}`, '', () => sendCrewCommand('depart')),
      );
    } else {
      controlsRoot.append(
        makeButton(`Confirm arrival at Hospital ${req.id}`, '', () => sendCrewCommand('arrive')),
      );
    }
    return;
  }

  // 8. Arrived at Hospital -> Record handover & wait for Hospital acknowledgement
  if (data.stage === 'Arrived') {
    const info = document.createElement('p');
    info.style.margin = '0';
    info.style.fontWeight = '600';
    info.textContent = `Arrived at ${HOSPITAL_NAMES[req?.id] || `Hospital ${req?.id ?? ''}`}`;
    controlsRoot.append(info);

    if (op && !op.handoverRecorded) {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cg-input light-input';
      input.placeholder = 'Receiving clinician or team (e.g. Dr. Rao / Trauma Desk)';
      input.value = `Emergency Intake Team · Hospital ${req?.id ?? ''}`;
      controlsRoot.append(input);
      controlsRoot.append(
        makeButton('Record handover with receiving team', '', () =>
          sendCrewCommand('record_handover', { details: input.value.trim() }),
        ),
      );
    } else {
      const rec = document.createElement('p');
      rec.className = 'cg-meta';
      rec.textContent = op?.handoverRecorded
        ? `Handover recorded (${op.handoverRecorded.recipient}). Waiting for Hospital to click Confirm handover on /receive.`
        : 'Waiting for Hospital to confirm handover on /receive.';
      controlsRoot.append(rec);
    }
    return;
  }

  // 9. Handed over / Receiving issue / Transfer draft / Closed
  const done = document.createElement('p');
  done.className = 'cg-meta';
  done.style.fontWeight = '600';
  if (data.stage === 'Handed over') {
    done.textContent = `Handover acknowledged by Hospital ${req?.id ?? ''}. Waiting for Command to close ticket.`;
  } else if (data.stage === 'Receiving issue' || data.stage === 'Transfer draft') {
    done.textContent = `Stage: ${data.stage}. 108 Command is coordinating transfer.`;
  } else if (step === 'closed') {
    done.textContent = `Incident ${data.ref} closed. Ready for next assignment.`;
  } else {
    done.textContent = `Current stage: ${data.stage}`;
  }
  controlsRoot.append(done);
}

function showEntry(message = '', canRetry = false) {
  window.caregridLiveApp?.deactivate();
  const appEl = get('app');
  if (appEl) appEl.hidden = true;
  const entryEl = get('field-entry');
  if (entryEl) entryEl.hidden = false;
  get('entry-title').textContent = 'Join a Crew session';
  get('entry-status').textContent = message;
  get('active-crew-session').hidden = true;
  signOut.hidden = true;
  form.hidden = false;
  retry.hidden = !canRetry;
}

let launchedLiveApp = false;

function showSession(snapshot, restored) {
  const data = snapshot.data;
  get('entry-title').textContent = 'Crew session · Live';
  get('entry-status').textContent = restored ? 'Session resumed · Connected to Command & Hospital' : 'Connected to Command & Hospital';
  get('active-crew-session').hidden = false;
  signOut.hidden = false;
  form.hidden = true;
  retry.hidden = true;

  const step = data.operation?.step;
  const hasAssignment = data.ref && !['waiting', 'reported', 'closed'].includes(step);
  const clockEl = get('active-crew-clock');
  if (clockEl) clockEl.textContent = formatIST(data.now);
  get('active-crew-unit').textContent = data.unit ?? 'Crew unit';
  get('active-crew-incident').textContent = hasAssignment ? `Incident ${data.ref}` : 'No active assignment';
  const notice = hasAssignment ? data.operation?.operatorNotice?.message : '';
  get('active-crew-stage').textContent = hasAssignment
    ? 'Status · ' +
      (step && data.stage === 'Assigned' ? step.charAt(0).toUpperCase() + step.slice(1) : data.stage) +
      (notice ? ' · ' + notice : '')
    : '';
  get('active-crew-pickup').textContent = hasAssignment ? data.operation?.pickup ?? '' : '';
  renderControls(data);

  // Launch the full Map + Bottom Sheet Field UI in Live Mode (or keep updating it if open)
  if (window.caregridLiveApp && (!launchedLiveApp || !get('app')?.hidden)) {
    launchedLiveApp = true;
    window.caregridLiveApp.activate(snapshot, sendCrewCommand);
  }
}

function connect(entry) {
  const attempt = ++activeAttempt;
  subscription?.();
  clearTimeout(refreshTimer);
  retryEntry = entry.secret ? entry : undefined;
  latestSecret = entry.secret ?? null;
  if (!entry.secret) {
    latestSnapshot = null;
    showEntry(messages[entry.status]);
    return;
  }
  showEntry('Checking Crew access…');
  const connectionFailed = () => {
    if (attempt !== activeAttempt) return;
    showEntry('Could not reach dispatch. Check the connection and retry.', true);
  };
  try {
    const endpoint = document.querySelector('meta[name="caregrid-convex-url"]')?.content ||
      (['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:3210' : '');
    if (!endpoint) {
      showEntry('Crew access is unavailable here. Use the standalone preview.');
      return;
    }
    client ??= new window.convex.ConvexClient(endpoint);
    refreshTimer = setTimeout(connectionFailed, 6000);
    subscription = client.onUpdate('demo:snapshot', { secret: entry.secret }, snapshot => {
      if (attempt !== activeAttempt) return;
      clearTimeout(refreshTimer);
      const result = resolveFieldEntry(sessionStorage, entry.secret, snapshot, entry.status === 'initializing');
      if (!result.snapshot) {
        latestSnapshot = null;
        showEntry(messages[result.status]);
        return;
      }
      latestSnapshot = result.snapshot;
      showSession(result.snapshot, result.status === 'session-restored');
      refreshTimer = setTimeout(() => {
        clearFieldEntry(sessionStorage);
        connect({ status: 'expired-session' });
      }, Math.max(0, result.snapshot.expires - Date.now()));
    }, connectionFailed);
  } catch {
    connectionFailed();
  }
}

function extractInvitation(value) {
  const text = value.trim();
  try { return new URLSearchParams(new URL(text).hash.slice(1)).get('join') ?? text; }
  catch { return text; }
}

form.onsubmit = event => {
  event.preventDefault();
  const invitation = extractInvitation(invitationInput.value);
  invitationInput.value = '';
  connect(fieldEntry(sessionStorage, invitation));
};
retry.onclick = () => { if (retryEntry) connect(retryEntry); };
signOut.onclick = () => {
  launchedLiveApp = false;
  connect(clearFieldEntry(sessionStorage));
  invitationInput.focus();
};

const fragment = new URLSearchParams(location.hash.slice(1));
const invitation = fragment.get('join');
if (invitation !== null) {
  fragment.delete('join');
  history.replaceState(null, '', location.pathname + location.search + (fragment.size ? '#' + fragment : ''));
}
const initialEntry = fieldEntry(sessionStorage, invitation);
connect(initialEntry);

// Automatically connect when /crew is opened independently in another tab on the same browser
if (!initialEntry.secret && typeof BroadcastChannel !== 'undefined') {
  const requesterId = randomCommandId();
  const channel = new BroadcastChannel('caregrid.session.handshake');
  const ask = () => {
    if (!latestSecret) {
      channel.postMessage({ type: 'REQUEST_JOIN', role: 'Crew', facility: 'A', requesterId });
    }
  };
  channel.onmessage = event => {
    const msg = event.data;
    if (!msg) return;
    if (msg.type === 'RUN_AVAILABLE') {
      ask();
      return;
    }
    if (msg.type === 'GRANT_JOIN' && msg.requesterId === requesterId && msg.secret && !latestSecret) {
      connect(fieldEntry(sessionStorage, msg.secret));
    }
  };
  ask();
}
