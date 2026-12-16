import { clearFieldEntry, fieldEntry, resolveFieldEntry } from '../field/entry.mjs';

const get = id => document.getElementById(id);
const invitationInput = get('crew-invitation');
const form = get('crew-entry-form');
const retry = get('retry-entry');
const signOut = get('leave-crew-session');
const messages = {
  unauthenticated: '',
  'invalid-invitation': 'Enter a valid Crew invitation link or code.',
  'incorrect-role': 'This invitation is for another role. Ask Studio for a Crew invitation.',
  'access-unavailable': 'Crew access is unavailable. The invitation may have expired or been revoked. Ask Studio for a new invitation.',
  'expired-session': 'This session has expired. Ask Studio for a new Crew invitation.'
};
let activeAttempt = 0;
let retryEntry;
let refreshTimer;
let subscription;
let client;

function showEntry(message = '', canRetry = false) {
  get('entry-title').textContent = 'Join a Crew session';
  get('entry-status').textContent = message;
  get('active-crew-session').hidden = true;
  signOut.hidden = true;
  form.hidden = false;
  retry.hidden = !canRetry;
}

function showSession(data, restored) {
  get('entry-title').textContent = 'Crew session';
  get('entry-status').textContent = restored ? 'Session resumed' : 'Crew session joined';
  get('active-crew-session').hidden = false;
  signOut.hidden = false;
  form.hidden = true;
  retry.hidden = true;
  const step = data.operation?.step;
  const hasAssignment = data.ref && !['waiting', 'reported', 'closed'].includes(step);
  get('active-crew-unit').textContent = data.unit ?? 'Crew unit';
  get('active-crew-incident').textContent = hasAssignment ? 'Incident ' + data.ref : 'No active assignment';
  const notice = hasAssignment ? data.operation?.operatorNotice?.message : '';
  get('active-crew-stage').textContent = hasAssignment ? 'Dispatch status · ' +
    (step && data.stage === 'Assigned' ? step.charAt(0).toUpperCase() + step.slice(1) : data.stage) +
    (notice ? ' · ' + notice : '') : '';
  get('active-crew-pickup').textContent = hasAssignment ? data.operation?.pickup ?? '' : '';
}

function connect(entry) {
  const attempt = ++activeAttempt;
  subscription?.();
  clearTimeout(refreshTimer);
  retryEntry = entry.secret ? entry : undefined;
  if (!entry.secret) {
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
        showEntry(messages[result.status]);
        return;
      }
      showSession(result.snapshot.data, result.status === 'session-restored');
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
  connect(clearFieldEntry(sessionStorage));
  invitationInput.focus();
};

const fragment = new URLSearchParams(location.hash.slice(1));
const invitation = fragment.get('join');
if (invitation !== null) {
  fragment.delete('join');
  history.replaceState(null, '', location.pathname + location.search + (fragment.size ? '#' + fragment : ''));
}
connect(fieldEntry(sessionStorage, invitation));
