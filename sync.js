(function () {
  'use strict';

  const SYNC_STATE_KEY = 'routine_tracker_sync_v1';
  const SYNC_QUEUE_KEY = 'routine_tracker_sync_queue_v1';
  const SUPABASE_ESM_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

  const WORDS_A = [
    'SUNNY', 'COZY', 'HAPPY', 'BRIGHT', 'WARM', 'CALM', 'LUCKY', 'SWEET',
    'MERRY', 'STARRY', 'GENTLE', 'GOLDEN', 'MINTY', 'PEACHY', 'BREEZY', 'JOLLY',
    'SNUG', 'CHEERY', 'CORAL', 'MAPLE', 'HONEY', 'CEDAR', 'CLOVER', 'WILLOW',
    'AMBER', 'BERRY', 'MEADOW', 'RIVER', 'PEBBLE', 'ACORN', 'DAISY', 'ROBINS',
  ];

  const WORDS_B = [
    'OTTER', 'PANDA', 'KOALA', 'BUNNY', 'TIGER', 'WHALE', 'FINCH', 'FOX',
    'BEAR', 'DUCK', 'OWL', 'SEAL', 'DEER', 'FAWN', 'LYNX', 'WREN',
    'GECKO', 'MOOSE', 'LLAMA', 'ZEBRA', 'CRANE', 'EAGLE', 'HERON', 'PUFFIN',
    'TURTLE', 'DOLPHIN', 'BADGER', 'FERRET', 'ALPACA', 'QUOKKA', 'WALRUS', 'BEAVER',
  ];

  const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  let supabaseModulePromise = null;
  let supabaseClient = null;
  let clientSignature = '';
  let activeChannel = null;
  let isChannelSubscribed = false;
  let isFlushing = false;
  let isPulling = false;
  let lastPullMs = 0;
  let status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected' | 'offline' | 'error'
  let statusDetail = '';

  const callbacks = {
    onStatusChange: () => {},
    onRemoteDays: () => {},
    onBroadcastUpdate: () => {},
  };

  function generateDeviceId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return 'dev_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    }
    return 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function normalizeFamilyCode(raw) {
    return String(raw || '').trim().replace(/\s+/g, '').toUpperCase();
  }

  function generateFamilyCode() {
    const bytes = new Uint8Array(8);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const wordA = WORDS_A[bytes[0] % WORDS_A.length];
    const wordB = WORDS_B[bytes[1] % WORDS_B.length];
    let suffix = '';
    for (let i = 2; i < 8; i++) {
      suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    return `${wordA}-${wordB}-${suffix}`;
  }

  function loadSyncState() {
    try {
      const raw = localStorage.getItem(SYNC_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const state = {
          deviceId: typeof parsed.deviceId === 'string' && parsed.deviceId ? parsed.deviceId : generateDeviceId(),
          memberName: typeof parsed.memberName === 'string' ? parsed.memberName.trim().slice(0, 24) : '',
          familyCode: typeof parsed.familyCode === 'string' ? normalizeFamilyCode(parsed.familyCode) : '',
          customUrl: typeof parsed.customUrl === 'string' ? parsed.customUrl.trim() : '',
          customKey: typeof parsed.customKey === 'string' ? parsed.customKey.trim() : '',
        };
        if (!parsed.deviceId) saveSyncState(state);
        return state;
      }
    } catch {
      // ignore storage errors
    }
    const fresh = {
      deviceId: generateDeviceId(),
      memberName: '',
      familyCode: '',
      customUrl: '',
      customKey: '',
    };
    saveSyncState(fresh);
    return fresh;
  }

  function saveSyncState(nextState) {
    try {
      localStorage.setItem(SYNC_STATE_KEY, JSON.stringify(nextState));
    } catch {
      // ignore storage errors
    }
  }

  function loadPendingQueue() {
    try {
      const raw = localStorage.getItem(SYNC_QUEUE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function savePendingQueue(queue) {
    try {
      if (!queue || Object.keys(queue).length === 0) {
        localStorage.removeItem(SYNC_QUEUE_KEY);
      } else {
        localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
      }
    } catch {
      // ignore storage errors
    }
  }

  let syncState = loadSyncState();

  function getBackendConfig() {
    const fileCfg = window.ROUTINE_SYNC_CONFIG || {};
    const url = (syncState.customUrl || fileCfg.supabaseUrl || '').trim().replace(/\/+$/, '');
    const key = (syncState.customKey || fileCfg.supabaseAnonKey || '').trim();
    const fromFile = Boolean((fileCfg.supabaseUrl || '').trim() && (fileCfg.supabaseAnonKey || '').trim());
    return {
      url,
      key,
      configured: Boolean(url && key && isValidSupabaseUrl(url)),
      fromFile,
    };
  }

  function isValidSupabaseUrl(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:') return true;
      return parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    } catch {
      return false;
    }
  }

  function setStatus(nextStatus, detail = '') {
    status = nextStatus;
    statusDetail = detail;
    callbacks.onStatusChange(status, statusDetail);
  }

  async function computeChannelTopic(code) {
    const input = 'routine-channel:' + normalizeFamilyCode(code);
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
      const data = new TextEncoder().encode(input);
      const hashBuf = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
      return 'routine:' + hex.slice(0, 32);
    }
    // Non-secure-context fallback (e.g. plain HTTP LAN testing)
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'routine:' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  async function getSupabaseClient() {
    const cfg = getBackendConfig();
    if (!cfg.configured) {
      throw new Error('Supabase URL and publishable/anon key are not configured yet.');
    }

    const sig = `${cfg.url}|${cfg.key}`;
    if (supabaseClient && clientSignature === sig) {
      return supabaseClient;
    }

    await teardownChannel();

    if (!supabaseModulePromise) {
      supabaseModulePromise = import(SUPABASE_ESM_URL).catch((err) => {
        supabaseModulePromise = null;
        throw new Error('Could not load Supabase sync library (are you offline?).', { cause: err });
      });
    }

    const mod = await supabaseModulePromise;
    supabaseClient = mod.createClient(cfg.url, cfg.key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          apikey: cfg.key,
          eventsPerSecond: 10,
        },
      },
    });
    clientSignature = sig;
    return supabaseClient;
  }

  async function teardownChannel() {
    isChannelSubscribed = false;
    if (activeChannel && supabaseClient) {
      try {
        await supabaseClient.removeChannel(activeChannel);
      } catch {
        // ignore channel cleanup errors
      }
    }
    activeChannel = null;
  }

  function isNewerIso(incomingIso, existingIso) {
    if (!incomingIso) return false;
    if (!existingIso) return true;
    const inMs = Date.parse(incomingIso);
    const exMs = Date.parse(existingIso);
    if (Number.isNaN(inMs)) return false;
    if (Number.isNaN(exMs)) return true;
    return inMs >= exMs;
  }

  async function subscribeRealtime() {
    if (!syncState.familyCode) return;
    const cfg = getBackendConfig();
    if (!cfg.configured) return;

    if (!navigator.onLine) {
      setStatus('offline', 'Offline — changes will sync automatically when back online.');
      return;
    }

    setStatus('connecting', 'Connecting to family routine…');

    try {
      const client = await getSupabaseClient();
      await teardownChannel();

      const topic = await computeChannelTopic(syncState.familyCode);
      const channel = client.channel(topic, {
        config: {
          broadcast: { self: false },
          private: false,
        },
      });

      channel.on('broadcast', { event: 'day_update' }, (msg) => {
        const payload = msg && msg.payload;
        if (!payload || typeof payload !== 'object') return;
        if (payload.senderDeviceId && payload.senderDeviceId === syncState.deviceId) return;
        callbacks.onBroadcastUpdate(payload);
      });

      activeChannel = channel;

      channel.subscribe((subStatus, err) => {
        if (channel !== activeChannel) return;
        if (subStatus === 'SUBSCRIBED') {
          isChannelSubscribed = true;
          setStatus('connected', 'Live sync active');
          flushPendingQueue();
          pullDays({ force: true });
        } else if (subStatus === 'TIMED_OUT' || subStatus === 'CHANNEL_ERROR') {
          isChannelSubscribed = false;
          if (!navigator.onLine) {
            setStatus('offline', 'Offline — changes will sync when back online.');
          } else {
            setStatus('error', err ? String(err.message || err) : 'Realtime connection interrupted — retrying…');
          }
        } else if (subStatus === 'CLOSED') {
          isChannelSubscribed = false;
          if (syncState.familyCode) {
            setStatus(navigator.onLine ? 'connecting' : 'offline', navigator.onLine ? 'Reconnecting…' : 'Offline');
          }
        }
      });
    } catch (err) {
      isChannelSubscribed = false;
      setStatus(
        navigator.onLine ? 'error' : 'offline',
        navigator.onLine ? (err && err.message ? err.message : 'Could not connect to Supabase.') : 'Offline — changes saved locally.'
      );
    }
  }

  function broadcastUpdate(payload) {
    if (!activeChannel || !isChannelSubscribed) return;
    activeChannel.send({
      type: 'broadcast',
      event: 'day_update',
      payload: {
        ...payload,
        senderDeviceId: syncState.deviceId,
        senderName: syncState.memberName,
      },
    }).catch(() => {
      // Broadcast is best-effort; Postgres RPC + reconnect pull guarantees consistency
    });
  }

  async function pullDays({ sinceDateKey = null, force = false } = {}) {
    if (!syncState.familyCode) return { ok: false, error: 'not_connected' };
    const cfg = getBackendConfig();
    if (!cfg.configured) return { ok: false, error: 'not_configured' };
    if (!navigator.onLine) return { ok: false, error: 'offline' };

    const nowMs = Date.now();
    if (!force && (isPulling || nowMs - lastPullMs < 8000)) {
      return { ok: true, skipped: true };
    }

    isPulling = true;
    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.rpc('routine_fetch_days', {
        p_code: syncState.familyCode,
        p_since: sinceDateKey,
      });

      if (error) {
        throw new Error(error.message || 'Failed fetching shared routine', { cause: error });
      }
      if (!data || !data.ok) {
        return { ok: false, error: (data && data.error) || 'unknown' };
      }

      lastPullMs = Date.now();
      if (Array.isArray(data.days) && data.days.length > 0) {
        callbacks.onRemoteDays(data.days);
      }
      if (isChannelSubscribed) {
        setStatus('connected', 'Live sync active');
      }
      return { ok: true, days: data.days || [] };
    } catch (err) {
      if (!navigator.onLine) {
        setStatus('offline', 'Offline — changes saved locally.');
      }
      return { ok: false, error: err && err.message ? err.message : 'network_error' };
    } finally {
      isPulling = false;
    }
  }

  function queueDayUpdate({ dateKey, items = null, bathNight = null, bathNightUpdatedAt = null }) {
    if (!syncState.familyCode || !dateKey) return;
    const cfg = getBackendConfig();
    if (!cfg.configured) return;

    const queue = loadPendingQueue();
    const existing = queue[dateKey] || { items: {} };
    if (!existing.items || typeof existing.items !== 'object') {
      existing.items = {};
    }

    if (items && typeof items === 'object') {
      for (const [stepId, entry] of Object.entries(items)) {
        const prev = existing.items[stepId];
        if (!prev || isNewerIso(entry.at, prev.at)) {
          existing.items[stepId] = entry;
        }
      }
    }

    if (typeof bathNight === 'boolean') {
      const nextAt = bathNightUpdatedAt || new Date().toISOString();
      if (!existing.bathNightUpdatedAt || isNewerIso(nextAt, existing.bathNightUpdatedAt)) {
        existing.bathNight = bathNight;
        existing.bathNightUpdatedAt = nextAt;
      }
    }

    queue[dateKey] = existing;
    savePendingQueue(queue);

    broadcastUpdate({
      dateKey,
      items: items || undefined,
      bathNight: typeof bathNight === 'boolean' ? bathNight : undefined,
      bathNightUpdatedAt: typeof bathNight === 'boolean' ? (bathNightUpdatedAt || new Date().toISOString()) : undefined,
    });

    flushPendingQueue();
  }

  async function flushPendingQueue() {
    if (isFlushing || !syncState.familyCode || !navigator.onLine) return;
    const cfg = getBackendConfig();
    if (!cfg.configured) return;

    const initialQueue = loadPendingQueue();
    const dateKeys = Object.keys(initialQueue);
    if (dateKeys.length === 0) return;

    isFlushing = true;
    try {
      const client = await getSupabaseClient();

      for (const dateKey of dateKeys) {
        const snapshot = loadPendingQueue()[dateKey];
        if (!snapshot) continue;

        const itemsToSend = snapshot.items && Object.keys(snapshot.items).length > 0 ? snapshot.items : {};
        const hasBath = typeof snapshot.bathNight === 'boolean';
        if (Object.keys(itemsToSend).length === 0 && !hasBath) {
          const cur = loadPendingQueue();
          delete cur[dateKey];
          savePendingQueue(cur);
          continue;
        }

        const { data, error } = await client.rpc('routine_merge_day', {
          p_code: syncState.familyCode,
          p_date_key: dateKey,
          p_items: itemsToSend,
          p_bath_night: hasBath ? snapshot.bathNight : null,
          p_bath_night_updated_at: hasBath ? (snapshot.bathNightUpdatedAt || new Date().toISOString()) : null,
        });

        if (error) {
          throw new Error(error.message || 'Failed syncing update', { cause: error });
        }

        // Remove only the entries that haven't been superseded by newer taps while RPC was in flight
        const latestQueue = loadPendingQueue();
        const latestEntry = latestQueue[dateKey];
        if (latestEntry) {
          if (latestEntry.items) {
            for (const [stepId, sentVal] of Object.entries(itemsToSend)) {
              const curVal = latestEntry.items[stepId];
              if (curVal && curVal.at === sentVal.at && curVal.done === sentVal.done) {
                delete latestEntry.items[stepId];
              }
            }
          }
          if (hasBath && latestEntry.bathNightUpdatedAt === snapshot.bathNightUpdatedAt) {
            delete latestEntry.bathNight;
            delete latestEntry.bathNightUpdatedAt;
          }
          const remainingItems = latestEntry.items ? Object.keys(latestEntry.items).length : 0;
          if (remainingItems === 0 && typeof latestEntry.bathNight !== 'boolean') {
            delete latestQueue[dateKey];
          } else {
            latestQueue[dateKey] = latestEntry;
          }
          savePendingQueue(latestQueue);
        }

        if (data && data.ok && data.day) {
          callbacks.onRemoteDays([data.day]);
        }
      }
    } catch (err) {
      if (!navigator.onLine) {
        setStatus('offline', 'Offline — changes queued locally.');
      } else {
        console.warn('Routine sync flush deferred:', err);
      }
    } finally {
      isFlushing = false;
      // If more changes arrived while flushing and we're online, flush again
      const leftover = loadPendingQueue();
      if (Object.keys(leftover).length > 0 && navigator.onLine && syncState.familyCode) {
        setTimeout(() => {
          if (!isFlushing) flushPendingQueue();
        }, 1200);
      }
    }
  }

  async function createHousehold(rawCode, memberName, seedDays = []) {
    const code = normalizeFamilyCode(rawCode || generateFamilyCode());
    if (code.length < 6) {
      return { ok: false, error: 'invalid_code', message: 'Family code must be at least 6 characters.' };
    }
    const cleanName = String(memberName || '').trim().slice(0, 24);
    if (!cleanName) {
      return { ok: false, error: 'missing_name', message: 'Please enter your name (e.g. Mom or Dad).' };
    }

    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.rpc('routine_connect_household', {
        p_code: code,
        p_create: true,
      });

      if (error) {
        return { ok: false, error: 'rpc_error', message: error.message || 'Could not reach Supabase.' };
      }
      if (!data || !data.ok) {
        return { ok: false, error: (data && data.error) || 'unknown', message: 'Could not create shared routine.' };
      }

      syncState.familyCode = code;
      syncState.memberName = cleanName;
      saveSyncState(syncState);
      savePendingQueue({});

      // Push existing local progress for recent days so partner sees today's checkmarks right away
      for (const seed of seedDays) {
        if (!seed || !seed.dateKey) continue;
        const hasItems = seed.items && Object.keys(seed.items).length > 0;
        const hasBath = typeof seed.bathNight === 'boolean';
        if (hasItems || hasBath) {
          queueDayUpdate(seed);
        }
      }

      await subscribeRealtime();
      await flushPendingQueue();
      return { ok: true, code, created: Boolean(data.created) };
    } catch (err) {
      return {
        ok: false,
        error: 'network',
        message: err && err.message ? err.message : 'Could not connect to Supabase.',
      };
    }
  }

  async function joinHousehold(rawCode, memberName) {
    const code = normalizeFamilyCode(rawCode);
    if (code.length < 6) {
      return { ok: false, error: 'invalid_code', message: 'Please enter a valid Family Code (at least 6 characters).' };
    }
    const cleanName = String(memberName || '').trim().slice(0, 24);
    if (!cleanName) {
      return { ok: false, error: 'missing_name', message: 'Please enter your name (e.g. Mom or Dad).' };
    }

    try {
      const client = await getSupabaseClient();
      const { data, error } = await client.rpc('routine_connect_household', {
        p_code: code,
        p_create: false,
      });

      if (error) {
        return { ok: false, error: 'rpc_error', message: error.message || 'Could not reach Supabase.' };
      }
      if (!data || !data.ok) {
        if (data && data.error === 'not_found') {
          return {
            ok: false,
            error: 'not_found',
            message: 'Family Code not found. Double-check the code or invite link.',
          };
        }
        return { ok: false, error: (data && data.error) || 'unknown', message: 'Could not join shared routine.' };
      }

      syncState.familyCode = code;
      syncState.memberName = cleanName;
      saveSyncState(syncState);
      savePendingQueue({});

      await pullDays({ force: true });
      await subscribeRealtime();
      return { ok: true, code };
    } catch (err) {
      return {
        ok: false,
        error: 'network',
        message: err && err.message ? err.message : 'Could not connect to Supabase.',
      };
    }
  }

  async function disconnect() {
    await teardownChannel();
    syncState.familyCode = '';
    saveSyncState(syncState);
    savePendingQueue({});
    setStatus('disconnected', '');
  }

  function setMemberName(nextName) {
    syncState.memberName = String(nextName || '').trim().slice(0, 24);
    saveSyncState(syncState);
  }

  function setCustomBackend(url, key) {
    syncState.customUrl = String(url || '').trim().replace(/\/+$/, '');
    syncState.customKey = String(key || '').trim();
    saveSyncState(syncState);
  }

  function buildInviteLink(code) {
    const cleanCode = normalizeFamilyCode(code || syncState.familyCode);
    const url = new URL(window.location.href);
    url.hash = '';
    url.search = '';
    if (cleanCode) {
      url.searchParams.set('family', cleanCode);
    }
    return url.toString();
  }

  function init(opts = {}) {
    if (typeof opts.onStatusChange === 'function') callbacks.onStatusChange = opts.onStatusChange;
    if (typeof opts.onRemoteDays === 'function') callbacks.onRemoteDays = opts.onRemoteDays;
    if (typeof opts.onBroadcastUpdate === 'function') callbacks.onBroadcastUpdate = opts.onBroadcastUpdate;

    window.addEventListener('online', () => {
      if (!syncState.familyCode) return;
      if (!isChannelSubscribed) {
        subscribeRealtime();
      } else {
        flushPendingQueue();
        pullDays({ force: true });
      }
    });

    window.addEventListener('offline', () => {
      if (syncState.familyCode) {
        setStatus('offline', 'Offline — changes will sync automatically when back online.');
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !syncState.familyCode) return;
      if (!navigator.onLine) return;
      if (!isChannelSubscribed) {
        subscribeRealtime();
      } else {
        flushPendingQueue();
        pullDays({ force: true });
      }
    });

    window.addEventListener('focus', () => {
      if (!syncState.familyCode || !navigator.onLine) return;
      flushPendingQueue();
      pullDays({ force: false });
    });

    if (syncState.familyCode && getBackendConfig().configured) {
      subscribeRealtime();
    } else {
      setStatus('disconnected', '');
    }
  }

  window.RoutineSync = {
    init,
    getState: () => ({
      ...syncState,
      connected: Boolean(syncState.familyCode && getBackendConfig().configured),
      status,
      statusDetail,
      pendingCount: Object.keys(loadPendingQueue()).length,
      backend: getBackendConfig(),
    }),
    normalizeFamilyCode,
    generateFamilyCode,
    isValidSupabaseUrl,
    setMemberName,
    setCustomBackend,
    createHousehold,
    joinHousehold,
    disconnect,
    queueDayUpdate,
    flushPendingQueue,
    pullDays,
    buildInviteLink,
  };
})();
