// All Bigg Boss entry pages share this guard, including the standalone games.
// Keep normal one-finger scrolling, form controls and game pointer events.
(() => {
    const root = document.documentElement;
    if (root.hasAttribute('data-touch-viewport')) return;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const tablet = navigator.maxTouchPoints > 1 &&
        (matchMedia('(hover: none)').matches || /iPad|iPhone|Android/.test(navigator.userAgent) || navigator.platform === 'MacIntel');
    if (!coarse && !tablet) return;

    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
        const keep = viewport.content.split(',').map(s => s.trim())
            .filter(s => s && !/^(?:minimum-scale|maximum-scale|user-scalable)\s*=/i.test(s));
        viewport.content = [...keep, 'minimum-scale=1', 'maximum-scale=1', 'user-scalable=no'].join(', ');
    }
    root.setAttribute('data-touch-viewport', '');
    const style = document.createElement('style');
    style.textContent = `
    html[data-touch-viewport] { touch-action: pan-x pan-y; }
    /* Prevent automatic form zoom in mobile Safari, even in a dialog. */
    @supports (-webkit-touch-callout: none) {
      html[data-touch-viewport] :is(input:not([type]),input[type="text"],input[type="password"],
        input[type="email"],input[type="search"],input[type="number"],input[type="tel"],
        input[type="url"],textarea,select,[contenteditable="true"]) {
        font-size: max(16px, 1em) !important;
      }
    }`;
    document.head.append(style);

    // Safari may ignore viewport scale limits. Never cancel single-finger taps,
    // stop event propagation, or use a time-based double-tap filter. The game
    // needs every pointerdown/up and rapid presses on the same control.
    const capture = {
        capture: true,
        passive: false
    };
    const block = e => {
        if (e.cancelable) e.preventDefault();
    };
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
        document.addEventListener(type, block, capture);
    }
    document.addEventListener('touchmove', e => {
        if (e.touches.length > 1) block(e);
    }, capture);
})();

// Desktop play only. Ask for the game keys, never Esc or system modifiers.
// Keep normal editing, menus, browser navigation and non-game pages alone.
(() => {
    if (typeof window === 'undefined' || !document.body || window.bbGameKeys) return;
    const codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyE', 'KeyF', 'KeyT', 'KeyQ'];
    const control = code => code === 'ControlLeft' || code === 'ControlRight';
    const editing = el => el ? .closest ? .('input,textarea,select,[contenteditable=true]');

    function playing() {
        return document.body.classList.contains('in-game') ||
            !!document.querySelector('#city ~ #hud:not([hidden]),#arena ~ #entry[hidden]');
    }

    function active() {
        return !document.hidden && playing() && !editing(document.activeElement) &&
            !document.querySelector('dialog[open]:not(#deathmatch)');
    }
    let locked = false,
        held = false;
    const keyboard = navigator.keyboard;

    function refresh() {
        const want = !!document.fullscreenElement && active();
        if (!keyboard ? .lock || want === locked) return;
        locked = want;
        try {
            if (want) keyboard.lock(codes).catch(() => {
                locked = false;
            });
            else keyboard.unlock();
        } catch {
            locked = false;
        }
    }

    function leave(e) {
        if (!held || !active() || window.bbGameKeys.departing) return;
        e.preventDefault();
        e.returnValue = true;
    }

    function release() {
        held = false;
        window.removeEventListener('beforeunload', leave);
    }
    window.bbGameKeys = {
        departing: false
    };
    window.addEventListener('keydown', e => {
        if (e.altKey || e.metaKey || e.isComposing || editing(e.target) || !active()) return;
        if (control(e.code) || e.ctrlKey) {
            if (!held) {
                held = true;
                window.addEventListener('beforeunload', leave);
            }
            if (e.ctrlKey && codes.includes(e.code)) e.preventDefault();
        }
    }, true);
    window.addEventListener('keyup', e => {
        if (control(e.code) || !e.ctrlKey) release();
    }, true);
    window.addEventListener('blur', release);
    window.addEventListener('pagehide', release);
    document.addEventListener('fullscreenchange', refresh);
    document.addEventListener('visibilitychange', refresh);
    document.addEventListener('focusin', refresh);
    document.addEventListener('focusout', () => queueMicrotask(refresh));
    const watch = new MutationObserver(refresh);
    for (const el of [document.body, ...document.querySelectorAll('#hud,#entry,dialog')])
        watch.observe(el, {
            attributes: true,
            attributeFilter: ['class', 'hidden', 'open']
        });
    refresh();
})();