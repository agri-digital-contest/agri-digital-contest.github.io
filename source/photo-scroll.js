// Native desktop scrolling. Let the browser handle momentum and cancellation.
(() => {
  if (new URLSearchParams(location.search).get('scroll') === 'classic') {
    setupClassic();
    return;
  }
  const root = document.documentElement;
  const toggle = document.querySelector('#snap');
  if (!toggle || !root.classList.contains('contest-scroll')) return;
  const style = document.createElement('style');
  style.textContent = `
    @media (min-width: 1100px) and (prefers-reduced-motion: no-preference) {
      html.desktop-stops { scroll-snap-type: y mandatory; scroll-padding-block: 0; }
      html.desktop-stops .flow-chapter { scroll-snap-align: start; scroll-snap-stop: always; }
    }`;
  document.head.append(style);
  function configure() {
    root.classList.remove('has-snap');
    root.classList.toggle('desktop-stops', toggle.checked);
  }
  toggle.onchange = configure;
  configure();
})();

function setupClassic() {

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 1099px)');
  const toggle = document.querySelector('#snap');
  const chapters = [...document.querySelectorAll('.flow-chapter')];
  let frame = 0, idle = 0, target = scrollY, previous = 0;
  let mode = '', start = 0, origin = 0, duration = 0;
  let pointerDown = false;
  let gestureStart = scrollY, direction = 0;
  let wheelDistance = 0, wheelDirection = 0;
  let stepped = false, softSamples = 0, strongSamples = 0;
  let lastWheelAt = 0;
  let wheelY = scrollY;
  const limit = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const clamp = y => Math.max(0, Math.min(limit(), y));
  const locked = () => document.body.style.overflow === 'hidden' || !!document.querySelector('dialog[open]');
  function readingStops() {
    const points = [0, limit()];
    chapters.forEach(section => {
      const top = section.getBoundingClientRect().top + scrollY;
      points.push(clamp(top));
      // Expanded school lists get additional reading stops, so no rows are skipped.
      const children = [...section.children];
      const bottom = Math.max(top, ...children.map(el => el.getBoundingClientRect().bottom + scrollY));
      const end = Math.min(top + section.offsetHeight - innerHeight * .35, bottom - innerHeight * .84);
      if (end > top + innerHeight * .25) {
        for (let y = top + innerHeight * .65; y < end - innerHeight * .2; y += innerHeight * .65) points.push(clamp(y));
        points.push(clamp(end));
      }
    });
    return [...new Set(points.map(Math.round))].sort((a, b) => a - b);
  }
  function stop() {
    cancelAnimationFrame(frame); clearTimeout(idle);
    frame = 0; mode = ''; target = scrollY;
    stepped = false; wheelDistance = 0;
  }
  function queueMagnet() {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (compact.matches || preference.matches || !toggle.checked || locked() || pointerDown || frame) return;
      const points = readingStops();
      let nearest = points.reduce((a, b) => Math.abs(b - scrollY) < Math.abs(a - scrollY) ? b : a);
      // A deliberate small scroll advances; it no longer gets stuck between chapters.
      if (direction && Math.abs(scrollY - gestureStart) > 35) {
        const next = direction > 0 ? points.find(y => y > gestureStart + 8) : [...points].reverse().find(y => y < gestureStart - 8);
        if (next !== undefined && (direction > 0 ? scrollY < next : scrollY > next)) nearest = next;
      }
      const distance = Math.abs(nearest - scrollY);
      if (distance > 2) animateTo(nearest, Math.min(1050, 650 + distance * .3), 'magnet');

    }, 220);
  }
  function tick(now) {
    if (locked() || preference.matches) { stop(); return; }
    if (mode === 'wheel') {
      const dt = Math.min(48, now - previous || 16.7);
      wheelY += (target - wheelY) * (1 - Math.exp(-dt / 145));
      scrollTo({top: wheelY, behavior: 'instant'});
      if (Math.abs(target - wheelY) < 1.5) {
        scrollTo({top: target, behavior: 'instant'});
        frame = 0; mode = ''; queueMagnet(); return;
      }
    } else {
      const t = Math.min(1, (now - start) / duration);
      const eased = mode === 'step' ? 1 - (1-t) ** 3 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      scrollTo({top: origin + (target - origin) * eased, behavior: 'instant'});
      if (t === 1) {
        frame = 0;
        mode = '';
        // Keep the gesture consumed until fresh input interrupts its momentum.
        return;
      }
    }
    previous = now; frame = requestAnimationFrame(tick);
  }
  function animateTo(y, ms, kind) {
    stop(); origin = scrollY; target = clamp(y); duration = ms;
    mode = kind; start = performance.now(); frame = requestAnimationFrame(tick);
  }
  function stepTo(sign) {
    const points = readingStops();
    const next = sign > 0 ? points.find(y => y > scrollY + 3)
      : points.reverse().find(y => y < scrollY - 3);
    if (next === undefined) return;
    animateTo(next, Math.min(320, 235 + Math.abs(next - scrollY) * .08), 'step');
    stepped = true;
    direction = 0;
  }
  function nestedScroll(node, delta) {
    for (let el = node instanceof Element ? node : null; el && el !== document.body; el = el.parentElement) {
      if (el.matches('textarea,select,input,[contenteditable="true"]')) return true;
      const style = getComputedStyle(el);
      if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1 &&
        (delta < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
    }
    return false;
  }
  addEventListener('wheel', event => {
    if (compact.matches || preference.matches || locked() || event.ctrlKey || event.metaKey || event.shiftKey ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY || nestedScroll(event.target, event.deltaY)) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if ((scrollY <= 0 && delta < 0) || (scrollY >= limit() && delta > 0)) { stop(); return; }
    event.preventDefault(); clearTimeout(idle);
    const now = event.timeStamp || performance.now();
    const sign = Math.sign(delta);
    const gap = now - lastWheelAt;
    lastWheelAt = now;
    if (toggle.checked) {
      const size = Math.abs(delta);
      const reversed = sign !== wheelDirection;
      // A fresh swipe can arrive while the previous momentum is still fading.
      // Require a quiet tail and two strong samples, never a single spike.
      const paused = gap >= 215;
      if (paused || reversed) {
        wheelDistance = softSamples = strongSamples = 0;
        stepped = false;
      }
      wheelDirection = sign;
      if (mode === 'step' && Math.sign(target - origin) === sign) {
        stepped = true;
        wheelDistance = 0;
        softSamples = size <= 4 ? softSamples + 1 : 0;
        strongSamples = 0;
        return;
      }
      if (stepped) {
        if (size <= 4) softSamples++;
        if (gap > 90 && size > 4) softSamples = 0;
        if (gap > 70) strongSamples = 0;
        strongSamples = size >= 12 && softSamples >= 3 ? strongSamples + 1 : 0;
        if (strongSamples < 2) return;
        wheelDistance = 12;
      }
      wheelDistance += size;
      if (wheelDistance < 24) return;
      softSamples = strongSamples = 0;
      stepTo(sign);
      return;
    }
    if (mode !== 'wheel') {
      stop();
      mode = 'wheel';
      wheelY = scrollY;
    }
    target = clamp(target + delta * .85);
    if (!frame) { previous = performance.now(); frame = requestAnimationFrame(tick); }
  }, {passive: false});
  addEventListener('scroll', () => { if (!frame) queueMagnet(); }, {passive: true});
  addEventListener('pointerdown', () => { pointerDown = true; stop(); }, {passive: true});
  addEventListener('pointerup', () => { pointerDown = false; }, {passive: true});
  addEventListener('touchstart', stop, {passive: true});
  addEventListener('keydown', event => {
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) {
      stop(); gestureStart = scrollY;
      direction = ['ArrowUp','PageUp','Home'].includes(event.key) || (event.key === ' ' && event.shiftKey) ? -1 : 1;
    }
  });
  addEventListener('resize', stop);
  preference.addEventListener('change', stop);
  compact.addEventListener('change', stop);
  toggle.onchange = () => { document.documentElement.classList.remove('has-snap'); stop(); };
  document.addEventListener('click', event => {
    if (compact.matches) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    const y = section.getBoundingClientRect().top + scrollY;
    if (preference.matches) { stop(); scrollTo({top: y, behavior: 'instant'}); }
    else animateTo(y, Math.min(1300, 850 + Math.abs(y - scrollY) * .045), 'link');
  });

}

// On phones, settle after the native swipe and its momentum have finished.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('contest-scroll')) return;

  const phone = matchMedia('(max-width: 767px) and (prefers-reduced-motion: no-preference)');
  const topics = [...document.querySelectorAll('.flow-top > .flow-intro, .hero-season, .flow-chapter:not(.flow-top)')];
  const locked = () => document.body.classList.contains('menu-open') || !!document.querySelector('dialog[open]');
  let touching = false;
  let origin = null;
  let idle = 0;
  let frame = 0;

  function cancel() {
    clearTimeout(idle);
    cancelAnimationFrame(frame);
    frame = 0;
    origin = null;
  }

  function configure() {
    cancel();
    root.classList.toggle('phone-smooth-scroll', phone.matches);
  }

  function begin() {
    if (!phone.matches || locked()) return;
    if (frame) cancel();
    origin ??= scrollY;
  }

  function settle() {
    clearTimeout(idle);
    if (origin === null || touching || locked() || !phone.matches) return;

    const start = origin;
    const current = Math.max(0, scrollY);
    origin = null;
    if (Math.abs(current - start) < 3) return;

    const viewport = innerHeight;
    const limit = Math.max(0, root.scrollHeight - viewport);
    const ranges = topics.map(topic => {
      const rect = topic.getBoundingClientRect();
      const margin = parseFloat(getComputedStyle(topic).scrollMarginTop) || 0;
      const first = Math.min(limit, Math.max(0, Math.round(current + rect.top - margin)));
      const last = Math.min(limit, Math.max(first, Math.round(current + rect.bottom - viewport)));
      return {first, last};
    });

    const points = ranges.map(({first, last}) => Math.min(last, Math.max(first, current)));
    let target = points.reduce((best, point) =>
      Math.abs(point - current) < Math.abs(best - current) ? point : best
    );
    // A deliberate opening swipe should reach the schedule without needing a half-screen drag.
    if (start <= 3 && current < ranges[1].first && current >= ranges[1].first * .28) {
      target = ranges[1].first;
    }

    const distance = target - current;
    if (Math.abs(distance) < 1) return;
    const duration = Math.min(450, Math.max(260, 240 + Math.abs(distance) * .45));
    const began = performance.now();

    function glide(now) {
      const progress = Math.min(1, (now - began) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      scrollTo({top: current + distance * eased, behavior: 'instant'});
      frame = progress < 1 ? requestAnimationFrame(glide) : 0;
    }

    frame = requestAnimationFrame(glide);
  }

  function schedule() {
    clearTimeout(idle);
    if (!touching && origin !== null) idle = setTimeout(settle, 120);
  }

  addEventListener('touchstart', event => {
    cancel();
    touching = event.touches.length === 1;
    if (touching) begin();
  }, {passive: true});
  addEventListener('touchend', event => {
    touching = event.touches.length > 0;
    schedule();
  }, {passive: true});
  addEventListener('touchcancel', event => {
    // Browser-driven scrolling can cancel touch delivery before momentum has ended.
    // Keep the gesture start so scrollend can still align the current topic.
    touching = event.touches.length > 0;
    schedule();
  }, {passive: true});
  addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    begin();
    schedule();
  }, {passive: true});
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('scrollend', settle);
  document.addEventListener('click', event => {
    if (event.target.closest('a,button')) cancel();
  });
  phone.addEventListener('change', configure);
  configure();
})();
