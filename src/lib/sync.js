const CHANNEL_NAME = 'dawai_saathi_sync';
const STORAGE_KEY = 'dawai_saathi_sync_payload';

export function broadcastSync(type, parentId = '') {
  const payload = { type, parentId, at: Date.now() };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore browser restrictions
  }
}

export function subscribeSync(onEvent) {
  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (e) => onEvent(e.data || {});
  }

  const onStorage = (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        onEvent(JSON.parse(e.newValue));
      } catch {
        onEvent({});
      }
    }
  };

  const onFocus = () => onEvent({ type: 'focus' });

  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', onFocus);

  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', onFocus);
    if (channel) channel.close();
  };
}
