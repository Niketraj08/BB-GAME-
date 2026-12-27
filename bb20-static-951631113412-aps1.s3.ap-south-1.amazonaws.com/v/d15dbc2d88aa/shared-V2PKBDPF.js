function touchButtons(root, {
    selector,
    immediate,
    enabled,
    signal
}) {
    const bind = (node, event, listener, options) => node.addEventListener(event, listener, { ...options,
        signal
    });
    const owners = new Map,
        lastTap = new WeakMap;

    function release(id) {
        const press = owners.get(id);
        if (!press) return;
        owners.delete(id);
        press.button.classList.remove("finger-down");
        if (press.button.hasPointerCapture(id)) press.button.releasePointerCapture(id);
        return press
    }

    function reset() {
        for (const id of owners.keys()) release(id)
    }
    bind(root, "touchstart", e => {
        if (e.cancelable && enabled() && e.target.closest(selector)) e.preventDefault()
    }, {
        capture: true,
        passive: false
    });
    bind(root, "pointerdown", e => {
        if (e.pointerType !== "touch" || !enabled()) return;
        const button = e.target.closest(selector);
        if (!button || button.disabled) return;
        e.preventDefault();
        if (button.classList.contains("finger-down")) return;
        button.setPointerCapture(e.pointerId);
        button.classList.add("finger-down");
        const instant = immediate(button);
        owners.set(e.pointerId, {
            button,
            instant,
            label: button.getAttribute("aria-label")
        });
        if (instant) button.click()
    }, {
        capture: true,
        passive: false
    });
    bind(root, "pointerup", e => {
        const press = release(e.pointerId);
        if (!press) return;
        const {
            button,
            label
        } = press;
        lastTap.set(button, e.timeStamp);
        if (!enabled() || press.instant || button.disabled || button.hidden || label !== button.getAttribute("aria-label")) return;
        const rect = button.getBoundingClientRect();
        if (rect.width && rect.height && e.clientX >= rect.left - 6 && e.clientX <= rect.right + 6 && e.clientY >= rect.top - 6 && e.clientY <= rect.bottom + 6) button.click()
    }, {
        capture: true
    });
    for (const event of ["pointercancel", "lostpointercapture"]) {
        bind(root, event, e => release(e.pointerId), {
            capture: true
        })
    }
    bind(root, "click", e => {
        if (!e.isTrusted || !enabled()) return;
        const button = e.target.closest(selector);
        const compatibility = !e.pointerType && e.detail && e.timeStamp - lastTap.get(button) < 500;
        if (button && (e.pointerType === "touch" || e.sourceCapabilities ? .firesTouchEvents || compatibility)) {
            e.preventDefault();
            e.stopImmediatePropagation()
        }
    }, {
        capture: true
    });
    bind(root, "contextmenu", e => {
        if (enabled() && e.target.closest(selector + ",#viewport,#stick,#speak,.race-stick")) e.preventDefault()
    });
    bind(window, "blur", reset);
    bind(document, "visibilitychange", () => {
        if (document.hidden) reset()
    });
    signal ? .addEventListener("abort", reset, {
        once: true
    });
    return reset
}

function holdButton(button, down, up) {
    let owner = null;
    button.onpointerdown = e => {
        if (e.button !== 0 || owner !== null) return;
        e.preventDefault();
        owner = e.pointerId;
        button.setPointerCapture(owner);
        down(e)
    };

    function release(e) {
        if (owner === null || e && e.pointerId !== owner) return;
        const id = owner;
        owner = null;
        if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
        up()
    }
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
    return () => release()
}
export {
    touchButtons,
    holdButton
};