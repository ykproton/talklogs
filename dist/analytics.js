// Only send canonical content paths. Never use the raw hash, query or page text.
(() => {
  if (location.hostname !== 'talklogs.app.workbuddy.host' || navigator.doNotTrack === '1') return;
  try {
    const option = new URLSearchParams(location.search).get('analytics');
    if (option === 'off') localStorage.setItem('umami.disabled', '1');
    if (option === 'on') localStorage.removeItem('umami.disabled');
    if (localStorage.getItem('umami.disabled')) return;
  } catch { return; }

  let current, ready = false, pending = [], source = '';
  try { source = new URL(document.referrer).origin; } catch {}
  function send(payload) {
    if (!ready) {
      if (pending.length < 50) pending.push(payload);
      return;
    }
    try {
      Promise.resolve(window.umami.track(props => ({
        website: props.website, hostname: location.hostname, language: props.language,
        screen: props.screen, ...payload
      }))).catch(() => {});
    } catch {} // Tracking must never interrupt reading or playback.
  }
  function event(name, data) {
    if (current) send({...current.page, name, data});
  }
  // Credit visible time for at most 60 seconds after the last interaction.
  let last = 0, activeUntil = 0, visible = !document.hidden;
  function tick() {
    const now = performance.now();
    if (visible && current?.reading) {
      current.ms += Math.max(0, Math.min(now, activeUntil) - last);
      for (const seconds of [60, 300]) {
        if (current.ms >= seconds * 1000 && current.reported < seconds) {
          current.reported = seconds;
          event('read-' + seconds + 's', current.data);
        }
      }
    }
    last = now;
  }
  function activity() { tick(); activeUntil = last + 60000; }
  function flush() {
    tick();
    if (current?.reading) {
      const total = Math.floor(current.ms / 1000);
      if (total > current.sent) {
        event('reading-time', {...current.data, seconds: total - current.sent});
        current.sent = total;
      }
    }
  }
  function view({url, title, reading, episode, kind, topic}) {
    activity();
    if (current?.page.url !== url) {
      flush();
      const page = {url, title, referrer: current ? location.origin + current.page.url : source};
      current = {page, reading, data: {episode, kind}, ms: 0, sent: 0, reported: 0};
      send(page);
    }
    if (topic && current.topic !== topic) event('topic-open', {episode, topic});
    current.topic = topic;
  }
  window.addEventListener('talklogs-view', e => view(e.detail));
  if (window.talklogsView) view(window.talklogsView);
  for (const type of ['pointerdown','keydown','wheel','touchmove','scroll'])
    window.addEventListener(type, activity, {passive:true});
  document.addEventListener('visibilitychange', () => {
    flush(); visible = !document.hidden;
    if (visible) activity();
  });
  window.addEventListener('pagehide', flush);
  setInterval(tick, 5000);
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (a && /(^|\.)(bilibili\.com|b23\.tv|bili2233\.cn)$/.test(a.hostname))
      event('replay-click', {...current?.data, episode:a.dataset.episode || current?.data.episode, topic:current?.topic});
  }, true);

  const script = document.createElement('script');
  script.src = 'https://cloud.umami.is/script.js';
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.dataset.websiteId = '83cbe795-efc7-486c-80a2-b7266164402f';
  script.dataset.autoTrack = 'false';
  script.dataset.excludeSearch = 'true';
  script.dataset.excludeHash = 'true';
  script.onload = () => { ready = true; pending.splice(0).forEach(send); };
  document.head.append(script);
})();
