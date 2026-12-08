(function () {
  'use strict';

  const CONFIG_KEY = 'routine_tracker_config_v2';
  const DAY_PREFIX = 'routine_tracker_day_v2_';
  const PREFS_KEY = 'routine_tracker_prefs_v2';

  const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function createDefaultConfig() {
    return {
      childName: '',
      bathDays: [0, 2, 4], // Sun, Tue, Thu
      anchors: {
        bathStart: '18:45',
        bedtimeStart: '19:00',
        lightsOut: '19:45',
        wakeUp: '06:00',
        outTheDoor: '06:50',
      },
      bedtimeSteps: [
        {
          id: 'bath',
          time: '18:45',
          emoji: '🛁',
          label: 'Bath time',
          detail: 'Warm bath on bath nights (2–3x/week)',
          bathOnly: true,
          mustDo: false,
        },
        {
          id: 'pajamas',
          time: '19:00',
          emoji: '👕',
          label: 'Head upstairs & change into pajamas',
          detail: 'Time to go up to bed and wind down',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'bathroom_start',
          time: '19:00',
          emoji: '🚽',
          label: 'Use the bathroom',
          detail: 'First evening bathroom trip',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'outfit',
          time: '19:05',
          emoji: '👖',
          label: "Pick out tomorrow's outfit",
          detail: 'Lay out shirt, pants, underwear & socks for the morning',
          bathOnly: false,
          mustDo: true,
        },
        {
          id: 'charge_devices',
          time: '19:05',
          emoji: '🔌',
          label: 'Plug in watch and tablet to charge',
          detail: 'Charge overnight so both are ready in the morning',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'gummy',
          time: '19:15',
          emoji: '🍬',
          label: 'Take bedtime gummy',
          detail: 'Evening bedtime gummy',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'brush_night',
          time: '19:15',
          emoji: '🪥',
          label: 'Brush teeth',
          detail: 'Clean teeth for 2 minutes after gummy',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'bathroom_final',
          time: '19:15',
          emoji: '🌙',
          label: 'Final bathroom trip',
          detail: 'Last trip before getting into bed',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'read_books',
          time: '19:25',
          emoji: '📚',
          label: 'Read books together',
          detail: 'Story time in bed to relax',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'lights_out',
          time: '19:45',
          emoji: '😴',
          label: 'Lights out & tuck in',
          detail: 'Goodnight and sweet dreams',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'prep_lunch',
          time: '19:50',
          emoji: '🥪',
          label: "Make & chill tomorrow's lunch + water bottle",
          detail: 'Prep lunchbox and fill water bottle for the fridge',
          bathOnly: false,
          mustDo: true,
        },
      ],
      morningSteps: [
        {
          id: 'wake_bathroom',
          time: '06:00',
          emoji: '⏰',
          label: 'Wake up & use bathroom',
          detail: 'Rise and shine, morning bathroom trip',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'brush_morning',
          time: '06:05',
          emoji: '🪥',
          label: 'Brush teeth',
          detail: 'Fresh morning brush',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'dressed',
          time: '06:10',
          emoji: '👕',
          label: 'Get dressed in picked-out outfit',
          detail: 'Put on clothes laid out last night',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'watch',
          time: '06:15',
          emoji: '⌚',
          label: 'Put on charged watch',
          detail: 'Double-check watch is on wrist and charged',
          bathOnly: false,
          mustDo: true,
        },
        {
          id: 'breakfast',
          time: '06:20',
          emoji: '🥣',
          label: 'Eat breakfast',
          detail: 'Fuel up for school',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'medicine',
          time: '06:25',
          emoji: '💊',
          label: 'Take morning medicine',
          detail: 'Confirm morning dose is taken',
          bathOnly: false,
          mustDo: true,
        },
        {
          id: 'pack_lunch_water',
          time: '06:35',
          emoji: '🎒',
          label: 'Put lunch box and water bottle into backpack',
          detail: 'Grab chilled lunch and water bottle from fridge',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'shoes_coat',
          time: '06:42',
          emoji: '🧥',
          label: 'Put on shoes and coat',
          detail: 'Ready by the front door',
          bathOnly: false,
          mustDo: false,
        },
        {
          id: 'out_door',
          time: '06:50',
          emoji: '🚗',
          label: 'Grab tablet & head out the door!',
          detail: 'Unplug tablet for the car ride and head out on time',
          bathOnly: false,
          mustDo: false,
        },
      ],
    };
  }

  // Date & Time Utilities
  function toDateKey(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function parseDateKey(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function shiftDateKey(dateKey, deltaDays) {
    const dt = parseDateKey(dateKey);
    dt.setDate(dt.getDate() + deltaDays);
    return toDateKey(dt);
  }

  function formatLongDate(dateKey) {
    return parseDateKey(dateKey).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatShortWeekday(dateKey) {
    return parseDateKey(dateKey).toLocaleDateString(undefined, { weekday: 'short' });
  }

  function parseTimeToMinutes(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return 0;
    const [h, m] = hhmm.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 0;
    return h * 60 + m;
  }

  function formatTime12(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return hhmm || '';
    const [hRaw, mRaw] = hhmm.split(':').map(Number);
    if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return hhmm;
    const suffix = hRaw >= 12 ? 'PM' : 'AM';
    const hour12 = hRaw % 12 || 12;
    return `${hour12}:${String(mRaw).padStart(2, '0')} ${suffix}`;
  }

  function formatMinutesDelta(mins) {
    const abs = Math.abs(Math.round(mins));
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} hr`;
    return `${h} hr ${m} min`;
  }

  function possessiveTitle(name) {
    const trimmed = (name || '').trim();
    if (!trimmed) return 'School Routine Tracker';
    return `${trimmed}'s School Routine Tracker`;
  }

  // Storage Helpers
  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return createDefaultConfig();
      const parsed = JSON.parse(raw);
      const defaults = createDefaultConfig();
      return {
        childName: typeof parsed.childName === 'string' ? parsed.childName : defaults.childName,
        bathDays: Array.isArray(parsed.bathDays) ? parsed.bathDays : defaults.bathDays,
        anchors: { ...defaults.anchors, ...(parsed.anchors || {}) },
        bedtimeSteps: Array.isArray(parsed.bedtimeSteps) && parsed.bedtimeSteps.length > 0
          ? parsed.bedtimeSteps
          : defaults.bedtimeSteps,
        morningSteps: Array.isArray(parsed.morningSteps) && parsed.morningSteps.length > 0
          ? parsed.morningSteps
          : defaults.morningSteps,
      };
    } catch {
      return createDefaultConfig();
    }
  }

  function saveConfig(nextConfig) {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(nextConfig));
    } catch (err) {
      console.error('Failed saving config:', err);
      showToast('Could not save settings to browser storage.', false);
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return { alertsEnabled: true, hideCompleted: false };
      const parsed = JSON.parse(raw);
      return {
        alertsEnabled: parsed.alertsEnabled !== false,
        hideCompleted: Boolean(parsed.hideCompleted),
      };
    } catch {
      return { alertsEnabled: true, hideCompleted: false };
    }
  }

  function savePrefs(nextPrefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
    } catch {
      // ignore storage errors
    }
  }

  function getDefaultDayRecord(dateKey) {
    const dayOfWeek = parseDateKey(dateKey).getDay();
    return {
      bathNight: config.bathDays.includes(dayOfWeek),
      completed: {},
    };
  }

  function loadDayRecord(dateKey) {
    try {
      const raw = localStorage.getItem(DAY_PREFIX + dateKey);
      if (!raw) return getDefaultDayRecord(dateKey);
      const parsed = JSON.parse(raw);
      return {
        bathNight: Boolean(parsed.bathNight),
        completed: typeof parsed.completed === 'object' && parsed.completed !== null ? parsed.completed : {},
      };
    } catch {
      return getDefaultDayRecord(dateKey);
    }
  }

  function saveDayRecord(dateKey, record) {
    try {
      localStorage.setItem(DAY_PREFIX + dateKey, JSON.stringify(record));
    } catch (err) {
      console.error('Failed saving day record:', err);
      showToast('Could not save checkmarks to browser storage.', false);
    }
  }

  function getDefaultModeByTime(dateObj = new Date()) {
    return dateObj.getHours() < 12 ? 'morning' : 'bedtime';
  }

  // Application State
  let config = loadConfig();
  let prefs = loadPrefs();
  let todayKey = toDateKey(new Date());
  let activeDateKey = todayKey;
  let activeMode = getDefaultModeByTime(); // 'morning' | 'bedtime'
  let userOverrodeMode = false;
  let extrasExpanded = false;
  let lastResetBackup = null;
  let toastTimeout = null;
  let deferredInstallPrompt = null;
  let customizeDraft = null;
  let currentNextStepId = null;
  const firedAlerts = new Set();

  function getActiveBedtimeSteps(record) {
    return config.bedtimeSteps.filter((step) => !step.bathOnly || record.bathNight);
  }

  function isDayComplete(dateKey) {
    const rec = loadDayRecord(dateKey);
    const bedSteps = getActiveBedtimeSteps(rec);
    const mornSteps = config.morningSteps;
    if (bedSteps.length + mornSteps.length === 0) return false;
    return (
      bedSteps.every((s) => Boolean(rec.completed[s.id])) &&
      mornSteps.every((s) => Boolean(rec.completed[s.id]))
    );
  }

  function hasAnyProgress(dateKey) {
    const rec = loadDayRecord(dateKey);
    return Object.values(rec.completed).some(Boolean);
  }

  function computeStreakAndWeekSummary() {
    let weekCompletedDays = 0;
    for (let i = 0; i < 7; i++) {
      if (isDayComplete(shiftDateKey(todayKey, -i))) {
        weekCompletedDays++;
      }
    }

    let streak = 0;
    let checkKey = isDayComplete(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
    while (isDayComplete(checkKey)) {
      streak++;
      checkKey = shiftDateKey(checkKey, -1);
      if (streak > 365) break;
    }

    return { streak, weekCompletedDays };
  }

  // Audio Chime (Web Audio API — zero external assets)
  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm triad

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.48);
      });
    } catch {
      // Audio playback blocked before user gesture
    }
  }

  function fireAlert(alertId, title, body) {
    const key = `${todayKey}:${alertId}`;
    if (firedAlerts.has(key)) return;
    firedAlerts.add(key);

    if (!prefs.alertsEnabled) return;
    playGentleChime();
    showToast(`${title} — ${body}`, false);

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: './icons/icon-192.png',
          tag: key,
        });
      } catch {
        // Notification fallback already handled by toast
      }
    }
  }

  // Toast & Screen Reader Announcements
  function announce(message) {
    const region = document.getElementById('srAnnouncer');
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  function showToast(message, allowUndo) {
    const toast = document.getElementById('toastMessage');
    const toastText = document.getElementById('toastText');
    const undoBtn = document.getElementById('toastUndoBtn');

    toastText.textContent = message;
    undoBtn.classList.toggle('hidden', !allowUndo);
    toast.classList.remove('hidden');

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.add('hidden');
    }, 4800);
  }

  function hideToast() {
    document.getElementById('toastMessage').classList.add('hidden');
  }

  // Helper to create SVG checkmark icon cleanly
  function createCheckSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '3');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('check-svg');

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('d', 'M5 13l4 4L19 7');
    svg.appendChild(path);
    return svg;
  }

  // Toggle Step Completion
  function toggleStep(stepId) {
    const rec = loadDayRecord(activeDateKey);
    const nextChecked = !Boolean(rec.completed[stepId]);
    rec.completed[stepId] = nextChecked;
    saveDayRecord(activeDateKey, rec);

    renderAll();

    const step =
      config.bedtimeSteps.find((s) => s.id === stepId) ||
      config.morningSteps.find((s) => s.id === stepId);
    if (step) {
      announce(`${step.label} ${nextChecked ? 'checked' : 'unchecked'}`);
    }

    if (nextChecked) {
      const row = document.querySelector(`[data-step-id="${CSS.escape(stepId)}"]`);
      if (row) {
        row.classList.remove('pop-animate');
        void row.offsetWidth;
        row.classList.add('pop-animate');
      }
    }
  }

  // Render Live Clock, Bedtime & Out-the-Door Countdown Banner
  function renderLiveScheduleBanner() {
    const now = new Date();
    const currentKey = toDateKey(now);
    if (currentKey !== todayKey) {
      const wasOnToday = activeDateKey === todayKey;
      todayKey = currentKey;
      if (wasOnToday) activeDateKey = todayKey;
      userOverrodeMode = false;
      activeMode = getDefaultModeByTime(now);
      renderAll();
      return;
    }

    if (!userOverrodeMode) {
      const autoMode = getDefaultModeByTime(now);
      if (autoMode !== activeMode) {
        activeMode = autoMode;
        renderAll();
        return;
      }
    }

    const clockPill = document.getElementById('liveClockPill');
    clockPill.textContent = now.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });

    const banner = document.getElementById('scheduleBanner');
    const iconEl = document.getElementById('scheduleBannerIcon');
    const titleEl = document.getElementById('scheduleBannerTitle');
    const subEl = document.getElementById('scheduleBannerSub');
    const pillEl = document.getElementById('scheduleBannerPill');

    const rec = loadDayRecord(todayKey);
    const nowMin = now.getHours() * 60 + now.getMinutes();

    const wakeMin = parseTimeToMinutes(config.anchors.wakeUp);
    const outMin = parseTimeToMinutes(config.anchors.outTheDoor);
    const bedStartStr = rec.bathNight ? config.anchors.bathStart : config.anchors.bedtimeStart;
    const bedStartMin = parseTimeToMinutes(bedStartStr);
    const lightsOutMin = parseTimeToMinutes(config.anchors.lightsOut);

    const morningMustMissing = config.morningSteps.filter(
      (s) => s.mustDo && !rec.completed[s.id]
    );
    const bedtimeMustMissing = getActiveBedtimeSteps(rec).filter(
      (s) => s.mustDo && !rec.completed[s.id]
    );
    const morningAllDone = config.morningSteps.every((s) => Boolean(rec.completed[s.id]));
    const bedtimeAllDone = getActiveBedtimeSteps(rec).every((s) => Boolean(rec.completed[s.id]));

    // Check timed alerts regardless of currently viewed mode
    const minsToOut = outMin - nowMin;
    if (nowMin >= wakeMin - 30 && nowMin <= outMin + 20) {
      if (minsToOut === 25 && morningMustMissing.length > 0) {
        fireAlert(
          'morning_must_check',
          'Morning Priority Check',
          `Don't forget: ${morningMustMissing.map((s) => s.label).join(', ')}`
        );
      }
      if (minsToOut === 10 && !morningAllDone) {
        const extra = morningMustMissing.length > 0
          ? ` Still unchecked: ${morningMustMissing.map((s) => s.label).join(', ')}.`
          : '';
        fireAlert('out_door_10', '10 Minutes Until Out the Door', `Target ${formatTime12(config.anchors.outTheDoor)}.${extra}`);
      }
      if (minsToOut === 0 && !morningAllDone) {
        const extra = morningMustMissing.length > 0
          ? ` Check: ${morningMustMissing.map((s) => s.label).join(', ')}!`
          : ' Time to head out!';
        fireAlert('out_door_now', 'Time to Head Out the Door!', extra.trim());
      }
    }

    const minsToUp = bedStartMin - nowMin;
    const minsToLights = lightsOutMin - nowMin;
    if (nowMin >= bedStartMin - 60 && nowMin <= lightsOutMin + 45) {
      if (minsToUp === 10 && !bedtimeAllDone) {
        fireAlert(
          'bedtime_10',
          '10 Minutes Until Bedtime',
          rec.bathNight
            ? `Bath time starts at ${formatTime12(bedStartStr)}.`
            : `Head upstairs at ${formatTime12(bedStartStr)}.`
        );
      }
      if (minsToUp === 0 && !bedtimeAllDone) {
        fireAlert(
          'bedtime_now',
          rec.bathNight ? 'Time for Bath & Bedtime!' : 'Time to Head Upstairs to Bed!',
          `Start school-night routine (${formatTime12(bedStartStr)}).`
        );
      }
      if (minsToLights === 0 && bedtimeMustMissing.length > 0) {
        fireAlert(
          'evening_prep_check',
          'Night-Before Prep Reminder',
          `Still unchecked: ${bedtimeMustMissing.map((s) => s.label).join(', ')}`
        );
      }
    }

    // Render compact Next Schedule Item + Anchor Countdown Banner
    const activeRec = loadDayRecord(activeDateKey);
    const activeSteps = activeMode === 'morning'
      ? config.morningSteps
      : getActiveBedtimeSteps(activeRec);
    const nextStep = activeSteps.find((s) => !activeRec.completed[s.id]);
    const activeMustMissing = activeSteps.filter((s) => s.mustDo && !activeRec.completed[s.id]);
    const nextCheckBtn = document.getElementById('nextStepCheckBtn');

    currentNextStepId = nextStep ? nextStep.id : null;
    nextCheckBtn.classList.toggle('hidden', !nextStep);
    if (nextStep) {
      nextCheckBtn.setAttribute('aria-label', `Check off next item: ${nextStep.label}`);
    }

    banner.className = 'schedule-banner';

    if (activeMode === 'morning') {
      if (!nextStep) {
        banner.classList.add('banner-done');
        iconEl.textContent = '🚀';
        titleEl.textContent = 'All morning steps done!';
        subEl.textContent = `Ready to roll out the door (${formatTime12(config.anchors.outTheDoor)})`;
        pillEl.textContent = minsToOut > 0 && activeDateKey === todayKey
          ? `${formatMinutesDelta(minsToOut)} spare`
          : 'Ready!';
      } else {
        const isMorningWindow = activeDateKey === todayKey && nowMin >= wakeMin - 30 && nowMin <= outMin + 20;
        const isUrgent = isMorningWindow && activeMustMissing.length > 0 && minsToOut <= 25;

        banner.classList.add(isUrgent ? 'banner-urgent' : 'banner-morning');
        iconEl.textContent = nextStep.emoji || (isUrgent ? '⚠️' : '☀️');
        titleEl.textContent = `Next · ${formatTime12(nextStep.time)} — ${nextStep.label}`;

        if (isUrgent) {
          subEl.textContent = `Don't miss before ${formatTime12(config.anchors.outTheDoor)}: ${activeMustMissing.map((s) => s.label).join(', ')}`;
          pillEl.textContent = minsToOut > 0 ? `Out in ${formatMinutesDelta(minsToOut)}` : 'Leave now!';
        } else if (isMorningWindow) {
          subEl.textContent = `Out the door at ${formatTime12(config.anchors.outTheDoor)}`;
          pillEl.textContent = minsToOut > 0 ? `Out in ${formatMinutesDelta(minsToOut)}` : 'Leave now';
        } else {
          subEl.textContent = `Wake ${formatTime12(config.anchors.wakeUp)} · Out by ${formatTime12(config.anchors.outTheDoor)}`;
          pillEl.textContent = `Out ${formatTime12(config.anchors.outTheDoor)}`;
        }
      }
      return;
    }

    // Bedtime mode banner
    if (!nextStep) {
      banner.classList.add('banner-done');
      iconEl.textContent = '🌟';
      titleEl.textContent = 'All bedtime steps done!';
      subEl.textContent = "Tomorrow's outfit & lunch are ready.";
      pillEl.textContent = 'All set';
    } else {
      const activeBedStartStr = activeRec.bathNight ? config.anchors.bathStart : config.anchors.bedtimeStart;
      const isEveningWindow = activeDateKey === todayKey && nowMin >= bedStartMin - 60 && nowMin <= lightsOutMin + 45;
      const isUrgent = isEveningWindow && activeMustMissing.length > 0 && minsToLights <= 15;

      banner.classList.add(isUrgent ? 'banner-urgent' : 'banner-evening');
      iconEl.textContent = nextStep.emoji || (activeRec.bathNight ? '🛁' : '🌙');
      titleEl.textContent = `Next · ${formatTime12(nextStep.time)} — ${nextStep.label}`;

      if (isUrgent) {
        subEl.textContent = `Still needed for tomorrow: ${activeMustMissing.map((s) => s.label).join(', ')}`;
        pillEl.textContent = minsToLights > 0 ? `Lights ${formatMinutesDelta(minsToLights)}` : 'Lights out';
      } else if (isEveningWindow && minsToUp > 0) {
        subEl.textContent = activeRec.bathNight
          ? `Bath Night starts ${formatTime12(activeBedStartStr)} · Lights out ${formatTime12(config.anchors.lightsOut)}`
          : `Head upstairs ${formatTime12(activeBedStartStr)} · Lights out ${formatTime12(config.anchors.lightsOut)}`;
        pillEl.textContent = `Bed in ${formatMinutesDelta(minsToUp)}`;
      } else if (isEveningWindow) {
        subEl.textContent = `Lights out at ${formatTime12(config.anchors.lightsOut)}`;
        pillEl.textContent = minsToLights > 0 ? `${formatMinutesDelta(minsToLights)} left` : 'Lights out';
      } else {
        subEl.textContent = activeRec.bathNight
          ? `Bath ${formatTime12(activeBedStartStr)} · Lights out ${formatTime12(config.anchors.lightsOut)}`
          : `Upstairs ${formatTime12(activeBedStartStr)} · Lights out ${formatTime12(config.anchors.lightsOut)}`;
        pillEl.textContent = `Bed ${formatTime12(activeBedStartStr)}`;
      }
    }
  }

  // Render Can't-Miss Priorities Strip (scoped to active mode)
  function renderMustDoStrip() {
    const rec = loadDayRecord(activeDateKey);
    const panel = document.querySelector('.must-do-panel');
    const headingEl = document.getElementById('mustDoHeading');
    const grid = document.getElementById('mustDoGrid');
    const summaryEl = document.getElementById('mustDoSummary');

    const isMorning = activeMode === 'morning';
    headingEl.textContent = isMorning ? "Morning Can't-Miss" : "Night-Before Can't-Miss";

    const items = isMorning
      ? config.morningSteps
          .filter((s) => s.mustDo)
          .map((step) => ({ step, period: 'Morning', periodEmoji: '☀️' }))
      : getActiveBedtimeSteps(rec)
          .filter((s) => s.mustDo)
          .map((step) => ({ step, period: 'Night Before', periodEmoji: '🌙' }));

    if (items.length === 0) {
      panel.classList.add('hidden');
      return;
    }

    panel.classList.remove('hidden');
    let checkedCount = 0;

    const nodes = items.map(({ step, period, periodEmoji }) => {
      const checked = Boolean(rec.completed[step.id]);
      if (checked) checkedCount++;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'must-do-pill';
      btn.setAttribute('role', 'checkbox');
      btn.setAttribute('aria-checked', String(checked));

      const box = document.createElement('span');
      box.className = 'must-do-check';
      box.setAttribute('aria-hidden', 'true');
      box.appendChild(createCheckSvg());

      const body = document.createElement('div');
      body.className = 'must-do-pill-body';

      const meta = document.createElement('div');
      meta.className = 'must-do-pill-meta';
      meta.textContent = `${periodEmoji} ${period} · ${formatTime12(step.time)}`;

      const label = document.createElement('div');
      label.className = 'must-do-pill-label';
      label.textContent = `${step.emoji} ${step.label}`;

      body.append(meta, label);
      btn.append(box, body);
      btn.addEventListener('click', () => toggleStep(step.id));
      return btn;
    });

    grid.replaceChildren(...nodes);
    const allDone = checkedCount === items.length;
    panel.classList.toggle('all-done', allDone);
    summaryEl.textContent = allDone
      ? `All ${items.length} checked!`
      : `${checkedCount} / ${items.length} checked`;
  }

  // Render Header, Compact Top Bar, Collapsible Drawer & 7-Day History
  function renderHeader() {
    const isMorning = activeMode === 'morning';
    document.body.dataset.mode = activeMode;

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isMorning ? '#FAF7F2' : '#F3F4FB');
    }

    const fullTitle = possessiveTitle(config.childName);
    document.title = fullTitle;
    const trimmedName = (config.childName || '').trim();
    const compactHeading = trimmedName
      ? `${trimmedName}'s ${isMorning ? 'Morning' : 'Bedtime'}`
      : (isMorning ? 'Morning Routine' : 'Bedtime Routine');
    document.getElementById('appHeading').textContent = compactHeading;

    const isToday = activeDateKey === todayKey;
    document.getElementById('currentDateDisplay').textContent = isToday
      ? `Today · ${formatLongDate(activeDateKey)}`
      : `Reviewing · ${formatLongDate(activeDateKey)}`;

    const pastBanner = document.getElementById('pastDayBanner');
    pastBanner.classList.toggle('hidden', isToday);
    if (!isToday) {
      document.getElementById('pastDayText').textContent = `Reviewing ${formatLongDate(activeDateKey)}`;
    }

    // Collapsible drawer state
    document.getElementById('toggleExtrasBtn').setAttribute('aria-expanded', String(extrasExpanded));
    document.getElementById('headerExtrasPanel').classList.toggle('hidden', !extrasExpanded);

    const { streak, weekCompletedDays } = computeStreakAndWeekSummary();
    document.getElementById('streakDisplay').textContent =
      `${streak} ${streak === 1 ? 'day' : 'days'}`;
    document.getElementById('weekSummaryDisplay').textContent = `${weekCompletedDays} / 7 days`;

    // Reminder status indicator dot
    document.getElementById('reminderStatusDot').classList.toggle('active', prefs.alertsEnabled);

    // Bath Night toggle & compact chip (Bedtime mode only)
    const rec = loadDayRecord(activeDateKey);
    const bathBtn = document.getElementById('bathToggleBtn');
    const bathBadge = document.getElementById('bathBadge');
    bathBtn.classList.toggle('hidden', isMorning);
    bathBtn.setAttribute('aria-pressed', String(rec.bathNight));
    bathBadge.textContent = rec.bathNight ? 'ON' : 'OFF';
    document.getElementById('bathIndicatorChip').classList.toggle('hidden', isMorning || !rec.bathNight);

    // Compact AM/PM Mode Switcher
    document.getElementById('modeMorningBtn').setAttribute('aria-pressed', String(isMorning));
    document.getElementById('modeBedtimeBtn').setAttribute('aria-pressed', String(!isMorning));

    // Reset button label matches active routine
    document.getElementById('resetBtnLabel').textContent = isMorning ? 'Reset Morning' : 'Reset Bedtime';

    // Show only the active routine card
    document.getElementById('morningCard').classList.toggle('hidden', !isMorning);
    document.getElementById('bedtimeCard').classList.toggle('hidden', isMorning);

    renderHistoryStrip();
  }

  function renderHistoryStrip() {
    const strip = document.getElementById('historyStrip');
    const buttons = [];

    for (let offset = -6; offset <= 0; offset++) {
      const key = shiftDateKey(todayKey, offset);
      const isSelected = key === activeDateKey;
      const isCurrentToday = key === todayKey;
      const complete = isDayComplete(key);
      const partial = !complete && hasAnyProgress(key);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `history-day${isSelected ? ' selected' : ''}`;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.setAttribute('aria-label', `${formatLongDate(key)}${complete ? ', complete' : partial ? ', in progress' : ''}`);

      const wk = document.createElement('span');
      wk.className = 'history-weekday';
      wk.textContent = isCurrentToday ? 'Today' : formatShortWeekday(key);

      const num = document.createElement('span');
      num.className = 'history-date-num';
      num.textContent = String(parseDateKey(key).getDate());

      btn.append(wk, num);

      if (complete) {
        const check = document.createElement('span');
        check.className = 'history-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = '✅';
        btn.appendChild(check);
      } else {
        const dot = document.createElement('span');
        dot.className = `history-dot${partial ? ' partial' : ''}`;
        dot.setAttribute('aria-hidden', 'true');
        btn.appendChild(dot);
      }

      btn.addEventListener('click', () => {
        activeDateKey = key;
        renderAll();
      });
      buttons.push(btn);
    }

    strip.replaceChildren(...buttons);
  }

  // Create Checklist Row Element (DOM APIs only — zero XSS risk)
  function createStepListItem(step, isChecked, theme) {
    const li = document.createElement('li');
    li.setAttribute('data-step-id', step.id);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'checkbox');
    btn.setAttribute('aria-checked', String(isChecked));
    btn.className = `task-row theme-${theme}${isChecked ? ' is-checked' : ''}${step.mustDo ? ' is-must-do' : ''}`;

    const circle = document.createElement('span');
    circle.className = 'check-circle';
    circle.setAttribute('aria-hidden', 'true');
    circle.appendChild(createCheckSvg());

    const body = document.createElement('div');
    body.className = 'task-body';

    const badges = document.createElement('div');
    badges.className = 'task-badges';

    if (step.time) {
      const timePill = document.createElement('span');
      timePill.className = `time-pill time-pill-${theme}`;
      timePill.textContent = formatTime12(step.time);
      badges.appendChild(timePill);
    }

    if (step.mustDo) {
      const prio = document.createElement('span');
      prio.className = 'priority-pill';
      prio.textContent = isChecked ? '✓ Can\'t-Miss Done' : '⚡ Can\'t-Miss';
      badges.appendChild(prio);
    }

    if (step.bathOnly) {
      const bathPill = document.createElement('span');
      bathPill.className = 'bath-pill';
      bathPill.textContent = 'Bath Night';
      badges.appendChild(bathPill);
    }

    const labelEl = document.createElement('div');
    labelEl.className = 'task-label';
    labelEl.textContent = `${step.emoji ? step.emoji + ' ' : ''}${step.label}`;

    body.append(badges, labelEl);

    if (step.detail) {
      const detailEl = document.createElement('p');
      detailEl.className = 'task-detail';
      detailEl.textContent = step.detail;
      body.appendChild(detailEl);
    }

    btn.append(circle, body);
    btn.addEventListener('click', () => toggleStep(step.id));
    li.appendChild(btn);
    return li;
  }

  function updateHideDoneButton(btn, doneCount) {
    btn.setAttribute('aria-pressed', String(prefs.hideCompleted));
    if (prefs.hideCompleted) {
      btn.textContent = doneCount > 0 ? `Show ${doneCount} done` : 'Hiding done';
    } else {
      btn.textContent = 'Hide done';
    }
  }

  function renderRoutines() {
    const rec = loadDayRecord(activeDateKey);
    const childSuffix = config.childName.trim() ? `, ${config.childName.trim()}` : '';

    // Bedtime Card
    const bedtimeStartLabel = rec.bathNight
      ? `Bath Night: Starts ${formatTime12(config.anchors.bathStart)} · Lights out ${formatTime12(config.anchors.lightsOut)}`
      : `Head upstairs ${formatTime12(config.anchors.bedtimeStart)} · Lights out ${formatTime12(config.anchors.lightsOut)}`;
    document.getElementById('bedtimeWindow').textContent = bedtimeStartLabel;

    const activeBedSteps = getActiveBedtimeSteps(rec);
    let bedDone = 0;
    const bedNodes = [];
    activeBedSteps.forEach((step) => {
      const checked = Boolean(rec.completed[step.id]);
      if (checked) bedDone++;
      if (!prefs.hideCompleted || !checked) {
        bedNodes.push(createStepListItem(step, checked, 'evening'));
      }
    });
    document.getElementById('bedtimeList').replaceChildren(...bedNodes);

    const bedTotal = activeBedSteps.length;
    const bedPct = bedTotal > 0 ? Math.round((bedDone / bedTotal) * 100) : 0;
    document.getElementById('bedtimeCountBadge').textContent = `${bedDone} / ${bedTotal}`;
    document.getElementById('bedtimeProgressBar').style.width = `${bedPct}%`;
    updateHideDoneButton(document.getElementById('bedtimeHideDoneBtn'), bedDone);
    document.getElementById('bedtimeCompleteTitle').textContent = `Bedtime Routine Complete! Sweet dreams${childSuffix}!`;
    document.getElementById('bedtimeCompleteBanner').classList.toggle('hidden', !(bedTotal > 0 && bedDone === bedTotal));

    // Morning Card
    document.getElementById('morningWindow').textContent =
      `Wake up ${formatTime12(config.anchors.wakeUp)} · Out the door ${formatTime12(config.anchors.outTheDoor)}`;

    let mornDone = 0;
    const mornNodes = [];
    config.morningSteps.forEach((step) => {
      const checked = Boolean(rec.completed[step.id]);
      if (checked) mornDone++;
      if (!prefs.hideCompleted || !checked) {
        mornNodes.push(createStepListItem(step, checked, 'morning'));
      }
    });
    document.getElementById('morningList').replaceChildren(...mornNodes);

    const mornTotal = config.morningSteps.length;
    const mornPct = mornTotal > 0 ? Math.round((mornDone / mornTotal) * 100) : 0;
    document.getElementById('morningCountBadge').textContent = `${mornDone} / ${mornTotal}`;
    document.getElementById('morningProgressBar').style.width = `${mornPct}%`;
    updateHideDoneButton(document.getElementById('morningHideDoneBtn'), mornDone);
    document.getElementById('morningCompleteTitle').textContent = `Morning Routine Complete! Ready to roll${childSuffix}!`;
    document.getElementById('morningCompleteBanner').classList.toggle('hidden', !(mornTotal > 0 && mornDone === mornTotal));
  }

  function renderAll() {
    renderHeader();
    renderMustDoStrip();
    renderRoutines();
    renderLiveScheduleBanner();
  }

  // ---- Customize Dialog ----
  function openCustomizeDialog() {
    customizeDraft = structuredClone(config);
    populateCustomizeForm();
    selectCustomizeTab('tabGeneral');
    document.getElementById('customizeDialog').showModal();
  }

  function populateCustomizeForm() {
    document.getElementById('childNameInput').value = customizeDraft.childName;
    document.getElementById('bathStartInput').value = customizeDraft.anchors.bathStart;
    document.getElementById('bedtimeStartInput').value = customizeDraft.anchors.bedtimeStart;
    document.getElementById('lightsOutInput').value = customizeDraft.anchors.lightsOut;
    document.getElementById('wakeUpInput').value = customizeDraft.anchors.wakeUp;
    document.getElementById('outDoorInput').value = customizeDraft.anchors.outTheDoor;

    renderBathDaysSelector();
    renderEditTaskList('bedtime');
    renderEditTaskList('morning');
  }

  function renderBathDaysSelector() {
    const grid = document.getElementById('bathDaysGrid');
    const chips = WEEKDAY_SHORT.map((name, dayIdx) => {
      const active = customizeDraft.bathDays.includes(dayIdx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-chip-btn';
      btn.setAttribute('aria-pressed', String(active));
      btn.textContent = name;
      btn.addEventListener('click', () => {
        if (customizeDraft.bathDays.includes(dayIdx)) {
          customizeDraft.bathDays = customizeDraft.bathDays.filter((d) => d !== dayIdx);
        } else {
          customizeDraft.bathDays = [...customizeDraft.bathDays, dayIdx].toSorted((a, b) => a - b);
        }
        renderBathDaysSelector();
      });
      return btn;
    });
    grid.replaceChildren(...chips);
  }

  function renderEditTaskList(kind) {
    const isBedtime = kind === 'bedtime';
    const steps = isBedtime ? customizeDraft.bedtimeSteps : customizeDraft.morningSteps;
    const container = document.getElementById(isBedtime ? 'editBedtimeList' : 'editMorningList');

    const cards = steps.map((step, index) => {
      const card = document.createElement('div');
      card.className = `edit-task-card${step.mustDo ? ' is-priority-edit' : ''}`;

      const topRow = document.createElement('div');
      topRow.className = 'edit-row-top';

      // Time input
      const timeWrap = document.createElement('div');
      const timeId = `edit-time-${kind}-${index}`;
      const timeLabel = document.createElement('label');
      timeLabel.className = 'visually-hidden';
      timeLabel.setAttribute('for', timeId);
      timeLabel.textContent = 'Task time';
      const timeInput = document.createElement('input');
      timeInput.id = timeId;
      timeInput.type = 'time';
      timeInput.className = 'edit-input-sm';
      timeInput.value = step.time || '';
      timeInput.addEventListener('input', (e) => {
        step.time = e.target.value;
      });
      timeWrap.append(timeLabel, timeInput);

      // Emoji input
      const emojiWrap = document.createElement('div');
      const emojiId = `edit-emoji-${kind}-${index}`;
      const emojiLabel = document.createElement('label');
      emojiLabel.className = 'visually-hidden';
      emojiLabel.setAttribute('for', emojiId);
      emojiLabel.textContent = 'Task icon emoji';
      const emojiInput = document.createElement('input');
      emojiInput.id = emojiId;
      emojiInput.type = 'text';
      emojiInput.maxLength = 4;
      emojiInput.className = 'edit-input-sm edit-emoji-input';
      emojiInput.value = step.emoji || '';
      emojiInput.addEventListener('input', (e) => {
        step.emoji = e.target.value;
      });
      emojiWrap.append(emojiLabel, emojiInput);

      // Label input
      const labelWrap = document.createElement('div');
      labelWrap.className = 'edit-label-wrap';
      const labelId = `edit-label-${kind}-${index}`;
      const labelEl = document.createElement('label');
      labelEl.className = 'visually-hidden';
      labelEl.setAttribute('for', labelId);
      labelEl.textContent = 'Task name';
      const labelInput = document.createElement('input');
      labelInput.id = labelId;
      labelInput.type = 'text';
      labelInput.className = 'edit-input-sm';
      labelInput.placeholder = 'Task name';
      labelInput.value = step.label || '';
      labelInput.addEventListener('input', (e) => {
        step.label = e.target.value;
      });
      labelWrap.append(labelEl, labelInput);

      topRow.append(timeWrap, emojiWrap, labelWrap);

      // Detail input
      const detailId = `edit-detail-${kind}-${index}`;
      const detailLabel = document.createElement('label');
      detailLabel.className = 'visually-hidden';
      detailLabel.setAttribute('for', detailId);
      detailLabel.textContent = 'Task note';
      const detailInput = document.createElement('input');
      detailInput.id = detailId;
      detailInput.type = 'text';
      detailInput.className = 'edit-input-sm';
      detailInput.placeholder = 'Helpful note (optional)';
      detailInput.value = step.detail || '';
      detailInput.addEventListener('input', (e) => {
        step.detail = e.target.value;
      });

      // Bottom toggles & reorder controls
      const bottomRow = document.createElement('div');
      bottomRow.className = 'edit-row-bottom';

      const toggles = document.createElement('div');
      toggles.className = 'edit-toggles';

      const mustLabel = document.createElement('label');
      mustLabel.className = 'inline-check';
      const mustCheck = document.createElement('input');
      mustCheck.type = 'checkbox';
      mustCheck.checked = Boolean(step.mustDo);
      mustCheck.addEventListener('change', (e) => {
        step.mustDo = e.target.checked;
        card.classList.toggle('is-priority-edit', step.mustDo);
      });
      mustLabel.append(mustCheck, document.createTextNode("⚡ Can't-Miss"));
      toggles.appendChild(mustLabel);

      if (isBedtime) {
        const bathLabel = document.createElement('label');
        bathLabel.className = 'inline-check';
        const bathCheck = document.createElement('input');
        bathCheck.type = 'checkbox';
        bathCheck.checked = Boolean(step.bathOnly);
        bathCheck.addEventListener('change', (e) => {
          step.bathOnly = e.target.checked;
        });
        bathLabel.append(bathCheck, document.createTextNode('🛁 Bath Night only'));
        toggles.appendChild(bathLabel);
      }

      const orderBtns = document.createElement('div');
      orderBtns.className = 'edit-order-btns';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'mini-icon-btn';
      upBtn.textContent = '↑';
      upBtn.setAttribute('aria-label', `Move ${step.label || 'task'} up`);
      upBtn.disabled = index === 0;
      upBtn.addEventListener('click', () => {
        if (index === 0) return;
        const arr = isBedtime ? customizeDraft.bedtimeSteps : customizeDraft.morningSteps;
        [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
        renderEditTaskList(kind);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'mini-icon-btn';
      downBtn.textContent = '↓';
      downBtn.setAttribute('aria-label', `Move ${step.label || 'task'} down`);
      downBtn.disabled = index === steps.length - 1;
      downBtn.addEventListener('click', () => {
        const arr = isBedtime ? customizeDraft.bedtimeSteps : customizeDraft.morningSteps;
        if (index >= arr.length - 1) return;
        [arr[index + 1], arr[index]] = [arr[index], arr[index + 1]];
        renderEditTaskList(kind);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-icon-btn delete-btn';
      delBtn.textContent = '✕';
      delBtn.setAttribute('aria-label', `Delete ${step.label || 'task'}`);
      delBtn.addEventListener('click', () => {
        if (isBedtime) {
          customizeDraft.bedtimeSteps = customizeDraft.bedtimeSteps.toSpliced(index, 1);
        } else {
          customizeDraft.morningSteps = customizeDraft.morningSteps.toSpliced(index, 1);
        }
        renderEditTaskList(kind);
      });

      orderBtns.append(upBtn, downBtn, delBtn);
      bottomRow.append(toggles, orderBtns);
      card.append(topRow, detailLabel, detailInput, bottomRow);
      return card;
    });

    container.replaceChildren(...cards);
  }

  function addDraftTask(kind) {
    const isBedtime = kind === 'bedtime';
    const newStep = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      time: isBedtime ? customizeDraft.anchors.bedtimeStart : customizeDraft.anchors.wakeUp,
      emoji: isBedtime ? '🌙' : '☀️',
      label: '',
      detail: '',
      bathOnly: false,
      mustDo: false,
    };
    if (isBedtime) {
      customizeDraft.bedtimeSteps.push(newStep);
    } else {
      customizeDraft.morningSteps.push(newStep);
    }
    renderEditTaskList(kind);
    const listEl = document.getElementById(isBedtime ? 'editBedtimeList' : 'editMorningList');
    const lastLabel = listEl.querySelector('.edit-task-card:last-child .edit-label-wrap input');
    if (lastLabel) lastLabel.focus();
  }

  function saveCustomizeDraft() {
    customizeDraft.childName = document.getElementById('childNameInput').value.trim();
    customizeDraft.anchors.bathStart = document.getElementById('bathStartInput').value || '18:45';
    customizeDraft.anchors.bedtimeStart = document.getElementById('bedtimeStartInput').value || '19:00';
    customizeDraft.anchors.lightsOut = document.getElementById('lightsOutInput').value || '19:45';
    customizeDraft.anchors.wakeUp = document.getElementById('wakeUpInput').value || '06:00';
    customizeDraft.anchors.outTheDoor = document.getElementById('outDoorInput').value || '06:50';

    customizeDraft.bedtimeSteps = customizeDraft.bedtimeSteps
      .map((s) => ({ ...s, label: (s.label || '').trim(), detail: (s.detail || '').trim(), emoji: (s.emoji || '').trim() }))
      .filter((s) => s.label.length > 0);
    customizeDraft.morningSteps = customizeDraft.morningSteps
      .map((s) => ({ ...s, label: (s.label || '').trim(), detail: (s.detail || '').trim(), emoji: (s.emoji || '').trim() }))
      .filter((s) => s.label.length > 0);

    config = structuredClone(customizeDraft);
    saveConfig(config);
    document.getElementById('customizeDialog').close();
    renderAll();
    showToast('Routine saved!', false);
  }

  function selectCustomizeTab(tabId) {
    const tabs = ['tabGeneral', 'tabBedtime', 'tabMorning'];
    const panels = {
      tabGeneral: 'panelGeneral',
      tabBedtime: 'panelBedtime',
      tabMorning: 'panelMorning',
    };
    tabs.forEach((id) => {
      const isSelected = id === tabId;
      const btn = document.getElementById(id);
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
      document.getElementById(panels[id]).classList.toggle('hidden', !isSelected);
    });
  }

  // ---- Reminders & .ics Calendar Export ----
  function updateNotificationStatusUI() {
    const statusEl = document.getElementById('notifPermStatus');
    const enableBtn = document.getElementById('enableNotifBtn');

    if (!('Notification' in window)) {
      statusEl.textContent = 'Browser notifications are not supported here — use in-app chime or the calendar export below.';
      enableBtn.disabled = true;
      return;
    }

    if (Notification.permission === 'granted') {
      statusEl.textContent = '✅ Browser notifications are enabled while the app is open.';
      enableBtn.textContent = '✅ Notifications Enabled';
    } else if (Notification.permission === 'denied') {
      statusEl.textContent = 'Browser notifications are blocked in browser settings. You can still use the chime & calendar reminders below.';
      enableBtn.textContent = '🔔 Notifications Blocked';
    } else {
      statusEl.textContent = 'Click above if you want pop-up browser notifications while the tab or PWA is open.';
      enableBtn.textContent = '🔔 Enable Browser Notifications';
    }
  }

  function buildCalendarRemindersModel() {
    const namePrefix = config.childName.trim() ? `${config.childName.trim()}: ` : '';
    const morningMust = config.morningSteps.filter((s) => s.mustDo).map((s) => s.label);
    const bedtimeMust = config.bedtimeSteps.filter((s) => s.mustDo).map((s) => s.label);

    const outMin = parseTimeToMinutes(config.anchors.outTheDoor);
    const wakeMin = parseTimeToMinutes(config.anchors.wakeUp);
    const medCheckMin = Math.max(wakeMin + 5, outMin - 25);
    const medCheckHHMM = `${String(Math.floor(medCheckMin / 60)).padStart(2, '0')}:${String(medCheckMin % 60).padStart(2, '0')}`;

    return [
      {
        uid: 'routine-bedtime-upstairs',
        summary: `${namePrefix}Head upstairs for bedtime`,
        description: `Time to start the school-night routine. Tonight's must-dos: ${bedtimeMust.join(', ') || 'Outfit & lunch'}.`,
        time: config.anchors.bedtimeStart,
        byDay: 'SU,MO,TU,WE,TH',
        alarmMinutesBefore: 10,
        displayDays: 'Sun–Thu',
      },
      {
        uid: 'routine-night-prep',
        summary: `${namePrefix}Prep tomorrow's lunch & outfit`,
        description: `Can't-Miss night-before check: ${bedtimeMust.join(', ') || "Pick out tomorrow's outfit & make/chill lunch + water bottle"}.`,
        time: config.anchors.lightsOut,
        byDay: 'SU,MO,TU,WE,TH',
        alarmMinutesBefore: 0,
        displayDays: 'Sun–Thu',
      },
      {
        uid: 'routine-morning-must',
        summary: `${namePrefix}Watch & Morning Medicine check`,
        description: `Morning Can't-Miss check: ${morningMust.join(', ') || 'Put on charged watch & take morning medicine'}.`,
        time: medCheckHHMM,
        byDay: 'MO,TU,WE,TH,FR',
        alarmMinutesBefore: 0,
        displayDays: 'Mon–Fri',
      },
      {
        uid: 'routine-out-door',
        summary: `${namePrefix}Out the door!`,
        description: `Final check before leaving (${formatTime12(config.anchors.outTheDoor)}): ${morningMust.join(', ') || 'Watch & medicine'}, lunchbox, backpack, tablet.`,
        time: config.anchors.outTheDoor,
        byDay: 'MO,TU,WE,TH,FR',
        alarmMinutesBefore: 10,
        displayDays: 'Mon–Fri',
      },
    ];
  }

  function openRemindersDialog() {
    document.getElementById('enableChimeToggle').checked = prefs.alertsEnabled;
    updateNotificationStatusUI();

    const previewList = document.getElementById('icsPreviewList');
    const items = buildCalendarRemindersModel().map((ev) => {
      const li = document.createElement('li');
      li.textContent = `${ev.displayDays} at ${formatTime12(ev.time)} — ${ev.summary}`;
      return li;
    });
    previewList.replaceChildren(...items);

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    document.getElementById('iosInstallHint').classList.toggle('hidden', !(isIOS && !isStandalone));

    document.getElementById('remindersDialog').showModal();
  }

  function escapeIcsText(str) {
    return String(str)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  }

  function downloadIcsReminders() {
    const events = buildCalendarRemindersModel();
    const now = new Date();
    const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const baseDate = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//School Routine Tracker//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
    ];

    events.forEach((ev) => {
      const [h, m] = ev.time.split(':').map(Number);
      const startMin = h * 60 + m;
      const endMin = startMin + 15;
      const startStr = `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
      const endH = Math.floor(endMin / 60) % 24;
      const endM = endMin % 60;
      const endStr = `${String(endH).padStart(2, '0')}${String(endM).padStart(2, '0')}00`;

      lines.push(
        'BEGIN:VEVENT',
        `UID:${ev.uid}@school-routine-tracker`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART:${baseDate}T${startStr}`,
        `DTEND:${baseDate}T${endStr}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${ev.byDay}`,
        `SUMMARY:${escapeIcsText(ev.summary)}`,
        `DESCRIPTION:${escapeIcsText(ev.description)}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(ev.summary)}`,
        `TRIGGER:-PT${ev.alarmMinutesBefore}M`,
        'END:VALARM',
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const icsContent = lines.join('\r\n') + '\r\n';
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (config.childName.trim() || 'school').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug}-routine-reminders.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded calendar reminders (.ics) — open it to add alerts to your phone!', false);
  }

  // Fallback light-dismiss for browsers without native dialog closedby="any" (per Modern Web Guidance)
  function attachDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) {
          dialog.close();
        }
      });
    }
  }

  // PWA Service Worker & Install Prompt
  function setupPWA() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    }

    const installBtn = document.getElementById('installAppBtn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installBtn.classList.remove('hidden');
    });

    installBtn.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        installBtn.classList.add('hidden');
        showToast('App installed! You can launch it from your home screen.', false);
      }
      deferredInstallPrompt = null;
    });

    window.addEventListener('appinstalled', () => {
      installBtn.classList.add('hidden');
      deferredInstallPrompt = null;
    });
  }

  // Bind All UI Events
  function bindEvents() {
    document.getElementById('modeMorningBtn').addEventListener('click', () => {
      activeMode = 'morning';
      userOverrodeMode = true;
      renderAll();
    });
    document.getElementById('modeBedtimeBtn').addEventListener('click', () => {
      activeMode = 'bedtime';
      userOverrodeMode = true;
      renderAll();
    });
    document.getElementById('toggleExtrasBtn').addEventListener('click', () => {
      extrasExpanded = !extrasExpanded;
      renderHeader();
    });

    document.getElementById('nextStepCheckBtn').addEventListener('click', () => {
      if (!currentNextStepId) return;
      toggleStep(currentNextStepId);
      const banner = document.getElementById('scheduleBanner');
      banner.classList.remove('pop-animate');
      void banner.offsetWidth;
      banner.classList.add('pop-animate');
    });

    const toggleHideDone = () => {
      prefs.hideCompleted = !prefs.hideCompleted;
      savePrefs(prefs);
      renderRoutines();
      announce(prefs.hideCompleted ? 'Hiding completed items' : 'Showing all items');
    };
    document.getElementById('bedtimeHideDoneBtn').addEventListener('click', toggleHideDone);
    document.getElementById('morningHideDoneBtn').addEventListener('click', toggleHideDone);

    document.getElementById('bathToggleBtn').addEventListener('click', () => {
      const rec = loadDayRecord(activeDateKey);
      rec.bathNight = !rec.bathNight;
      saveDayRecord(activeDateKey, rec);
      renderAll();
      showToast(
        rec.bathNight
          ? `Bath Night ON (${formatTime12(config.anchors.bathStart)} step shown)`
          : 'Bath Night turned OFF for this day',
        false
      );
    });

    document.getElementById('resetTodayBtn').addEventListener('click', () => {
      const rec = loadDayRecord(activeDateKey);
      lastResetBackup = {
        dateKey: activeDateKey,
        record: structuredClone(rec),
      };
      const stepsToClear = activeMode === 'morning' ? config.morningSteps : config.bedtimeSteps;
      stepsToClear.forEach((s) => {
        delete rec.completed[s.id];
      });
      saveDayRecord(activeDateKey, rec);
      renderAll();
      const modeName = activeMode === 'morning' ? 'Morning' : 'Bedtime';
      showToast(`${modeName} checkmarks cleared.`, true);
    });

    document.getElementById('toastUndoBtn').addEventListener('click', () => {
      if (!lastResetBackup) return;
      saveDayRecord(lastResetBackup.dateKey, lastResetBackup.record);
      activeDateKey = lastResetBackup.dateKey;
      lastResetBackup = null;
      renderAll();
      hideToast();
    });

    document.getElementById('jumpTodayBtn').addEventListener('click', () => {
      activeDateKey = todayKey;
      renderAll();
    });

    document.getElementById('printBtn').addEventListener('click', () => {
      window.print();
    });

    // Customize modal
    document.getElementById('openCustomizeBtn').addEventListener('click', openCustomizeDialog);
    document.getElementById('closeCustomizeBtn').addEventListener('click', () => {
      document.getElementById('customizeDialog').close();
    });
    document.getElementById('cancelCustomizeBtn').addEventListener('click', () => {
      document.getElementById('customizeDialog').close();
    });
    document.getElementById('saveCustomizeBtn').addEventListener('click', saveCustomizeDraft);
    document.getElementById('addBedtimeTaskBtn').addEventListener('click', () => addDraftTask('bedtime'));
    document.getElementById('addMorningTaskBtn').addEventListener('click', () => addDraftTask('morning'));

    const tabOrder = ['tabGeneral', 'tabBedtime', 'tabMorning'];
    tabOrder.forEach((tabId, idx) => {
      const btn = document.getElementById(tabId);
      btn.addEventListener('click', () => selectCustomizeTab(tabId));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const nextIdx = e.key === 'ArrowRight'
            ? (idx + 1) % tabOrder.length
            : (idx - 1 + tabOrder.length) % tabOrder.length;
          const nextId = tabOrder[nextIdx];
          selectCustomizeTab(nextId);
          document.getElementById(nextId).focus();
        }
      });
    });

    // Restore Defaults confirmation modal
    const confirmDialog = document.getElementById('confirmRestoreDialog');
    document.getElementById('restoreDefaultsBtn').addEventListener('click', () => {
      confirmDialog.showModal();
    });
    confirmDialog.addEventListener('close', () => {
      const result = confirmDialog.returnValue;
      confirmDialog.returnValue = '';
      if (result === 'confirm') {
        customizeDraft = createDefaultConfig();
        populateCustomizeForm();
        showToast('Defaults loaded — click Save Changes to apply.', false);
      }
    });

    // Reminders modal
    document.getElementById('openRemindersBtn').addEventListener('click', openRemindersDialog);
    document.getElementById('closeRemindersBtn').addEventListener('click', () => {
      document.getElementById('remindersDialog').close();
    });
    document.getElementById('doneRemindersBtn').addEventListener('click', () => {
      document.getElementById('remindersDialog').close();
    });
    document.getElementById('enableChimeToggle').addEventListener('change', (e) => {
      prefs.alertsEnabled = e.target.checked;
      savePrefs(prefs);
      renderHeader();
    });
    document.getElementById('testChimeBtn').addEventListener('click', () => {
      playGentleChime();
      showToast('Chime test! Reminder alerts sound like this while the app is open.', false);
    });
    document.getElementById('enableNotifBtn').addEventListener('click', async () => {
      if (!('Notification' in window)) return;
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
      updateNotificationStatusUI();
    });
    document.getElementById('downloadIcsBtn').addEventListener('click', downloadIcsReminders);
  }

  // Initialize
  window.addEventListener('DOMContentLoaded', () => {
    attachDialogLightDismissFallback();
    bindEvents();
    setupPWA();
    renderAll();
    setInterval(renderLiveScheduleBanner, 15000);
  });
})();
