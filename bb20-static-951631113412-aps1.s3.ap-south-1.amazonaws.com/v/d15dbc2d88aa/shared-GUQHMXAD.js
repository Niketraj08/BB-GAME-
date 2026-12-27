import {
    applyMix,
    graphicsMode,
    microphoneId,
    mixDefaults,
    openMicrophone,
    previewGraphics,
    qualityNames,
    selectMicrophone
} from "./shared-RXQK6WWH.js";
import {
    facePresets
} from "./shared-JOPXZGWY.js";
var root = document.documentElement;
var mobile = () => matchMedia("(pointer: coarse)").matches;
var active = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
var appWindow = () => navigator.standalone === true || matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;
var canEnter = () => Boolean(document.fullscreenEnabled && root.requestFullscreen || document.webkitFullscreenEnabled && root.webkitRequestFullscreen);
var events = new EventTarget;
var preference = "auto";
var lockPending = false;
var locked = false;
var generation = 0;
var screenPending = false;
var fullscreenMessage = "";
var orientationMessage = "";
var changed = () => events.dispatchEvent(new Event("change"));

function releaseOrientation() {
    if (locked || lockPending) {
        generation++;
        try {
            screen.orientation ? .unlock()
        } catch {}
    }
    locked = lockPending = false
}
async function setPhoneOrientation(value) {
    preference = value;
    orientationMessage = "";
    if (!mobile() || value === "auto" || !(active() || appWindow())) {
        releaseOrientation()
    } else if (!screen.orientation ? .lock) {
        orientationMessage = "Turn your phone sideways with system auto-rotate enabled."
    } else if (!locked && !lockPending) {
        const request = ++generation;
        lockPending = true;
        try {
            await screen.orientation.lock("landscape");
            if (request === generation) locked = true
        } catch {
            if (request === generation) orientationMessage = "Turn your phone sideways with system auto-rotate enabled."
        } finally {
            if (request === generation) lockPending = false
        }
    }
    changed()
}
async function enterFullscreen() {
    if (active() || appWindow()) return setPhoneOrientation(preference);
    if (!canEnter() || screenPending) return;
    fullscreenMessage = "";
    screenPending = true;
    changed();
    try {
        if (root.requestFullscreen && document.fullscreenEnabled) await root.requestFullscreen({
            navigationUI: "hide"
        });
        else await root.webkitRequestFullscreen()
    } catch {
        fullscreenMessage = "Fullscreen didn\u2019t open. Tap Enter fullscreen to try again."
    } finally {
        screenPending = false;
        changed()
    }
}
async function toggleFullscreen() {
    if (!active()) return enterFullscreen();
    try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await document.webkitExitFullscreen()
    } catch {
        fullscreenMessage = "Use the browser\u2019s fullscreen control to exit.";
        changed()
    }
}

function modeChanged() {
    fullscreenMessage = "";
    void setPhoneOrientation(preference)
}
document.addEventListener("fullscreenchange", modeChanged);
document.addEventListener("webkitfullscreenchange", modeChanged);
window.addEventListener("pagehide", releaseOrientation);
window.addEventListener("pageshow", modeChanged);
var touchDisplay = mobile;
var immersiveDisplay = () => active() || appWindow();

function mountGameplayDisplay() {
    const viewport = document.getElementById("viewport"),
        play = document.getElementById("playarea");
    const loading = document.getElementById("scene-wait"),
        title = document.getElementById("title-fullscreen");
    const invite = document.getElementById("fullscreen-invite");
    let shown = false,
        hidePrompt, hideCursor;
    try {
        shown = sessionStorage.getItem("bb20-fullscreen-invite") === "seen"
    } catch {}

    function remember() {
        shown = true;
        try {
            sessionStorage.setItem("bb20-fullscreen-invite", "seen")
        } catch {}
    }

    function dismiss() {
        clearTimeout(hidePrompt);
        invite.hidden = true;
        remember()
    }
    title.onclick = () => enterFullscreen();
    invite.querySelector("[data-enter]").onclick = async () => {
        await enterFullscreen();
        if (immersiveDisplay()) dismiss()
    };
    invite.querySelector("[data-dismiss]").onclick = dismiss;

    function refresh() {
        const available = canEnter() && !immersiveDisplay();
        title.hidden = !available;
        if (!available || play.hidden || !loading.hidden) {
            invite.hidden = true;
            clearTimeout(hidePrompt);
            return
        }
        if (!shown) {
            invite.hidden = false;
            remember();
            hidePrompt = setTimeout(() => {
                if (!invite.matches(":focus-within,:hover")) dismiss()
            }, 14e3)
        }
    }
    events.addEventListener("change", refresh);
    const observer = new MutationObserver(refresh);
    for (const node of [play, loading]) observer.observe(node, {
        attributes: true,
        attributeFilter: ["hidden"]
    });
    refresh();

    function conceal() {
        clearTimeout(hideCursor);
        viewport.classList.add("cursor-resting")
    }
    conceal();
    viewport.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse" || document.pointerLockElement) return;
        viewport.classList.remove("cursor-resting");
        clearTimeout(hideCursor);
        hideCursor = setTimeout(conceal, 850)
    });
    viewport.addEventListener("pointerleave", conceal);
    document.addEventListener("pointerlockchange", conceal);
    window.addEventListener("keydown", e => {
        if (!play.hidden && !e.altKey && !e.ctrlKey && !e.metaKey && !document.querySelector("dialog[open]") && !["Tab", "Escape"].includes(e.key)) conceal()
    })
}

function mountScreenSettings(container, settings2, save) {
    container.innerHTML = `<div class="setting-row"><span>Fullscreen</span><button class="screen-toggle" type="button"></button></div>
    <div class="phone-display" hidden>
      <label class="setting-row">Go fullscreen when playing <input type="checkbox" name="auto-fullscreen"></label>
      <label for="phone-orientation">Screen orientation</label>
      <select id="phone-orientation"><option value="auto">Follow phone rotation</option><option value="landscape">Landscape in fullscreen</option></select>
    </div><p class="input-hint screen-status" role="status" hidden></p>`;
    const button = container.querySelector("button"),
        phone = container.querySelector(".phone-display");
    const automatic = phone.querySelector("input"),
        select = phone.querySelector("select");
    const status = container.querySelector("[role=status]");
    button.onclick = toggleFullscreen;
    automatic.checked = settings2.autoFullscreen;
    automatic.onchange = () => {
        settings2.autoFullscreen = automatic.checked;
        save()
    };
    select.value = settings2.orientation;
    select.onchange = () => {
        settings2.orientation = select.value;
        save();
        void setPhoneOrientation(select.value)
    };

    function refresh() {
        const installed = !active() && appWindow();
        const supported = canEnter();
        button.textContent = active() ? "Exit fullscreen" : installed ? "App window" : supported ? "Enter fullscreen" : "Unavailable";
        button.disabled = screenPending || installed || !active() && !supported;
        phone.hidden = !mobile();
        automatic.disabled = !supported || installed;
        let hint = fullscreenMessage;
        if (!hint && !supported && !installed && !active()) {
            hint = mobile() ? "For a larger view, use your browser\u2019s Add to Home Screen option and open the game from there." : "Fullscreen is unavailable in this browser window."
        }
        if (mobile() && settings2.orientation === "landscape") {
            const rotation = orientationMessage || (!(active() || installed) && supported ? "Enter fullscreen to apply landscape." : "");
            if (rotation) hint = [hint, rotation].filter(Boolean).join(" ")
        }
        status.textContent = hint;
        status.hidden = !hint
    }
    events.addEventListener("change", refresh);
    refresh();
    return () => events.removeEventListener("change", refresh)
}
var house = 1;
var hurdle = 2;
var arcade = 4;
var driving = 8;
var village = 16;
var seek = 32;
var onFoot = house | hurdle | arcade | village | seek;
var arenas = hurdle | arcade;
var all = onFoot | driving;
var action = (label, group, scope, ...codes) => ({
    label,
    group,
    scope,
    codes
});
var actions = {
    forward: action("Move forward", "Movement", onFoot, "KeyW", "ArrowUp"),
    back: action("Move back", "Movement", onFoot, "KeyS", "ArrowDown"),
    left: action("Move left", "Movement", onFoot, "KeyA", "ArrowLeft"),
    right: action("Move right", "Movement", onFoot, "KeyD", "ArrowRight"),
    jump: action("Jump", "Movement", onFoot, "Space"),
    run: action("Hold to run", "Movement", house | seek, "ShiftLeft"),
    crouch: action("Toggle crouch", "Movement", house | village | seek, "KeyC"),
    camera: action("Switch camera", "Movement", house | driving | village, "KeyV"),
    voice: action("Talk key", "Voice & menus", all, "KeyT"),
    menu: action("Open game menu", "Voice & menus", all),
    interact: action("Interact", "House", house | seek, "KeyE"),
    backpack: action("Toggle backpack / hold for inventory", "House", house, "KeyQ"),
    greet: action("Greet", "House", house, "KeyH"),
    guard: action("Guard", "House", house, "KeyR"),
    spar: action("Strike / combo", "House", house, "KeyF"),
    map: action("Expand minimap", "House", house, "KeyM"),
    seasonBoard: action("House board", "House", house, "KeyJ"),
    seasonPower: action("Contestant ability", "House", house, "KeyG"),
    arenaUse: action("Grip / arena action", "Minigames", arenas, "KeyE"),
    dive: action("Dive / alternate arena action", "Minigames", arenas, "ShiftLeft", "ShiftRight"),
    grab: action("Grab rival", "Minigames", arenas, "KeyQ"),
    fire: action("Fire", "Minigames", arenas, "KeyF"),
    capture: action("Hold to carry or rescue (alternate)", "Minigames", village, "KeyG"),
    arenaDoor: action("Door / hold to pick up or drop", "Minigames", village, "KeyE"),
    kitWheel: action("Loadout wheel", "Minigames", village, "KeyQ"),
    arenaMap: action("Arena map", "Minigames", village, "KeyM"),
    seekVision: action("Maze flashlight", "Minigames", seek, "KeyL"),
    pistolFire: action("Fire", "Minigames", village | seek, "KeyF"),
    reload: action("Reload", "Minigames", village, "KeyR"),
    signature: action("Signature ability", "Minigames", arenas, "KeyR"),
    accelerate: action("Accelerate", "Driving", driving, "KeyW", "ArrowUp"),
    reverse: action("Reverse", "Driving", driving, "KeyS", "ArrowDown"),
    steerLeft: action("Steer left", "Driving", driving, "KeyA", "ArrowLeft"),
    steerRight: action("Steer right", "Driving", driving, "KeyD", "ArrowRight"),
    brake: action("Brake", "Driving", driving, "ShiftLeft", "ShiftRight", "KeyE"),
    handbrake: action("Handbrake / drift", "Driving", driving, "Space"),
    standings: action("Race standings", "Minigames", arenas | driving),
    follow: action("Spectate next player", "Minigames", arenas | driving | village | seek, "KeyN"),
    accept: action("Accept greeting or series", "Social", house, "KeyY"),
    decline: action("Decline greeting or series", "Social", house, "KeyN"),
    ...Object.fromEntries([1, 2, 3, 4].map(n => ["choice" + n, action(n === 4 ? "More replies / fourth choice" : "Choice " + n, "Social", house, "Digit" + n)])),
    expression: action("Expression menu", "Expressions", house, "KeyX"),
    ...Object.fromEntries(facePresets.map(p => ["face" + p.key, action(p.label, "Expressions", house, "Numpad" + p.key)]))
};
var keyGroups = [...new Set(Object.values(actions).map(a => a.group))];
var names = {
    Space: "Space",
    ShiftLeft: "Left Shift",
    ShiftRight: "Right Shift",
    ControlLeft: "Left Ctrl",
    ControlRight: "Right Ctrl",
    ArrowLeft: "\u2190",
    ArrowRight: "\u2192",
    ArrowUp: "\u2191",
    ArrowDown: "\u2193",
    Comma: ",",
    Period: ".",
    Slash: "/",
    Backslash: "\\",
    BracketLeft: "[",
    BracketRight: "]",
    Minus: "\u2212",
    Equal: "=",
    Semicolon: ";",
    Quote: "'",
    Backquote: String.fromCharCode(96),
    PageUp: "PgUp",
    PageDown: "PgDn"
};
var keyLabel = code => !code ? "Unbound" : names[code] ? ? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Num ");
var usableKey = code => typeof code === "string" && (/^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Enter)|F([1-4]|[6-9]|10)|Enter|Home|End|Insert)$/.test(code) || Object.hasOwn(names, code));
var reservedChord = e => e.metaKey || e.altKey || e.ctrlKey && !["ControlLeft", "ControlRight"].includes(e.code) && !(e.defaultPrevented && /^Key[WASD]$/.test(e.code));
var defaultBindings = () => Object.fromEntries(Object.entries(actions).map(([id, a]) => [id, [...a.codes]]));

function conflict(bindings, id, code) {
    return Object.keys(actions).find(other => other !== id && actions[other].scope & actions[id].scope && bindings[other] ? .includes(code))
}

function readBindings(saved = {}) {
    const bindings = Object.fromEntries(Object.keys(actions).map(id => [id, []]));
    const current = saved.bindingsVersion >= 4 && saved.bindings && typeof saved.bindings === "object";
    const legacy = { ...saved.keys
    };
    if (current && saved.bindingsVersion < 7 && !Object.hasOwn(saved.bindings, "backpack") && Array.isArray(saved.bindings.greet) && saved.bindings.greet.join(",") === "KeyQ") {
        saved = { ...saved,
            bindings: { ...saved.bindings,
                greet: void 0
            }
        }
    }
    if (!current) {
        if (legacy.greet === "KeyQ") delete legacy.greet;
        if (!(saved.bindingsVersion >= 2)) {
            if (legacy.camera === "KeyC") delete legacy.camera;
            if (legacy.voice === "KeyV") delete legacy.voice
        }
    }

    function add(id, code) {
        if (usableKey(code) && !bindings[id].includes(code) && !conflict(bindings, id, code)) bindings[id].push(code)
    }
    for (const id of Object.keys(actions)) {
        if (current && id === "brake" && !Object.hasOwn(saved.bindings, "handbrake") && Array.isArray(saved.bindings.brake) && saved.bindings.brake.join(",") === "Space,KeyE,ShiftLeft,ShiftRight") {
            for (const code of actions.brake.codes) add(id, code)
        } else if (current && Array.isArray(saved.bindings[id]))
            for (const code of saved.bindings[id]) add(id, code);
        else if (!current) add(id, legacy[id])
    }
    for (const [id, {
            codes
        }] of Object.entries(actions)) {
        if (current && Array.isArray(saved.bindings[id])) continue;
        for (const code of !current && bindings[id].length ? codes.slice(1) : codes) add(id, code)
    }
    const spare = [..."789056ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(c => /\d/.test(c) ? "Digit" + c : "Key" + c);
    for (const [id, {
            codes
        }] of Object.entries(actions)) {
        if (bindings[id].length || !codes.length || current && Array.isArray(saved.bindings[id])) continue;
        const code = spare.find(code2 => !conflict(bindings, id, code2));
        if (code) bindings[id].push(code)
    }
    if (current && saved.bindingsVersion < 5 && !bindings.follow.length) add("follow", "KeyN");
    if (!(saved.bindingsVersion >= 6) && bindings.voice.length === 1 && bindings.voice[0] === "KeyB" && !conflict(bindings, "voice", "KeyT")) {
        bindings.voice = ["KeyT"]
    }
    return bindings
}

function mountMicrophonePicker(body) {
    const picker = document.createElement("div");
    picker.className = "mic-picker";
    picker.innerHTML = `
    <label for="mic-input">Microphone</label>
    <div class="mic-input-row">
      <div class="mic-device">
        <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg>
        <select id="mic-input" aria-describedby="mic-note"><option value="">System default</option></select>
      </div>
      <button type="button" id="mic-test"><span>Test mic</span></button>
    </div>
    <div class="mic-feedback">
      <div class="mic-meter" hidden aria-hidden="true"><i></i></div>
      <span id="mic-note" role="status"></span>
    </div>`;
    body.prepend(picker);
    const list = picker.querySelector("select"),
        button = picker.querySelector("button"),
        label = button.querySelector("span"),
        note = picker.querySelector("#mic-note"),
        meter = picker.querySelector(".mic-meter"),
        fill = meter.firstElementChild;
    const devices = navigator.mediaDevices;
    if (!devices ? .getUserMedia) {
        list.disabled = button.disabled = true;
        note.textContent = window.isSecureContext ? "Microphone access is unavailable in this browser." : "Open the game over HTTPS to use a mic.";
        return
    }
    let disposed = false,
        revision = 0,
        run = 0,
        stream, context, frame, timeout;
    let granted = false,
        unlocked = !devices.enumerateDevices,
        missing = false,
        busy = false,
        testing = false;

    function show(message) {
        label.textContent = testing ? "Stop test" : busy ? "Cancel" : !unlocked ? "Allow access" : "Test mic";
        button.disabled = missing && !busy;
        button.classList.toggle("testing", testing);
        note.textContent = message || (missing ? "Saved mic disconnected. Pick another input." : !unlocked ? "Allow mic access to see available inputs." : "Used for voice chat and AI conversations.")
    }

    function stop(message) {
        run++;
        clearTimeout(timeout);
        cancelAnimationFrame(frame);
        stream ? .getTracks().forEach(track => track.stop());
        stream = null;
        if (context && context.state !== "closed") context.close().catch(() => {});
        context = null;
        busy = testing = false;
        meter.hidden = true;
        show(message)
    }
    async function refresh() {
        const ticket = ++revision;
        let inputs = [];
        try {
            if (devices.enumerateDevices) inputs = (await devices.enumerateDevices()).filter(d => d.kind === "audioinput")
        } catch {
            if (!disposed && revision === ticket && !busy) show("Couldn\u2019t list microphones. Check your browser permissions.");
            return
        }
        if (disposed || ticket !== revision) return;
        const id = microphoneId(),
            defaultInput = inputs.find(d => d.deviceId === "default");
        const available = inputs.filter(d => d.deviceId && d.deviceId !== "default" && d.deviceId !== "communications");
        unlocked = granted || !devices.enumerateDevices || inputs.some(d => d.deviceId && d.label);
        const options = [new Option("System default", "")];
        if (defaultInput ? .label) options[0].title = defaultInput.label;
        available.forEach((d, i) => options.push(new Option(d.label || "Microphone " + (i + 1), d.deviceId)));
        const absent = id && !available.some(d => d.deviceId === id);
        missing = !!(absent && unlocked);
        if (absent) {
            const option = new Option(missing ? "Saved mic (unavailable)" : "Saved microphone", id);
            option.disabled = true;
            options.push(option)
        }
        list.replaceChildren(...options);
        list.value = id;
        list.title = list.selectedOptions[0] ? .title || list.selectedOptions[0] ? .textContent || "";
        if (!busy) show()
    }
    list.onchange = () => {
        selectMicrophone(list.value);
        missing = false;
        stop();
        void refresh()
    };
    async function check() {
        if (busy) {
            stop();
            return
        }
        const token = ++run,
            grantOnly = !unlocked;
        busy = true;
        show("Waiting for microphone access\u2026");
        window.dispatchEvent(new Event("microphone-change"));
        try {
            let measure = function() {
                if (token !== run) return;
                analyser.getFloatTimeDomainData(samples);
                let energy = 0;
                for (const value of samples) energy += value * value;
                const rms = Math.sqrt(energy / samples.length);
                if (rms > .009) heard = true;
                level = Math.max(level * .87, Math.min(1, Math.max(0, (20 * Math.log10(rms + 1e-6) + 55) / 50)));
                fill.style.transform = "scaleX(" + level + ")";
                frame = requestAnimationFrame(measure)
            };
            if (!grantOnly) {
                const Audio = window.AudioContext ? ? window.webkitAudioContext;
                context = new Audio;
                if (context.state === "suspended") void context.resume().catch(() => {})
            }
            const capture = await openMicrophone({}, grantOnly ? "" : list.value);
            if (token !== run || disposed || document.hidden) {
                capture.getTracks().forEach(track => track.stop());
                return
            }
            stream = capture;
            granted = true;
            await refresh();
            if (token !== run || disposed) return;
            if (grantOnly) {
                stop(list.options.length > 1 ? void 0 : "Your browser manages the microphone input.");
                return
            }
            const analyser = context.createAnalyser();
            analyser.fftSize = 1024;
            context.createMediaStreamSource(stream).connect(analyser);
            const samples = new Float32Array(analyser.fftSize);
            testing = true;
            meter.hidden = false;
            show("Speak now \xB7 Private test");
            stream.getAudioTracks()[0].onended = () => {
                if (token === run) stop("Mic disconnected. Choose another input.")
            };
            let level = 0,
                heard = false;
            measure();
            timeout = setTimeout(() => stop(heard ? "Mic check complete. Signal detected." : "No sound detected. Check mute or choose another mic."), 1e4)
        } catch (error) {
            if (token !== run) return;
            if (error.name === "NotAllowedError") granted = false;
            stop(error.name === "NotAllowedError" ? "Allow microphone access in your browser\u2019s site settings." : error.name === "NotFoundError" ? "No microphone found. Connect one and try again." : "Can\u2019t use this mic. Check the connection or pick another input.")
        }
    }
    const hide = () => {
        if (document.hidden && busy) stop()
    };
    const leave = () => {
        if (busy) stop()
    };
    button.onclick = check;
    show();
    void refresh();
    devices.addEventListener ? .("devicechange", refresh);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
        disposed = true;
        stop();
        devices.removeEventListener ? .("devicechange", refresh);
        document.removeEventListener("visibilitychange", hide);
        window.removeEventListener("pagehide", leave)
    }
}
var storageKey = "bb20-settings-v1";
var defaults = () => ({
    bindingsVersion: 7,
    camera: "third",
    sensitivity: 1,
    invert: false,
    fov: 50,
    firstFov: 58,
    lavaFov: 50,
    renderMode: "auto",
    houseHints: true,
    autoFullscreen: true,
    orientation: "auto",
    voiceMode: "hold",
    dialogue: true,
    castVoice: true,
    tagShake: 1,
    ...mixDefaults,
    bindings: defaultBindings()
});

function readSettings() {
    const s = defaults();
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
        s.camera = saved.camera === "first" ? "first" : "third";
        s.invert = saved.invert === true;
        if (Number.isFinite(saved.tagShake)) s.tagShake = Math.max(0, Math.min(1, saved.tagShake));
        if (Number.isFinite(saved.sensitivity)) s.sensitivity = Math.max(.25, Math.min(2.5, saved.sensitivity));
        const clampFov = value => Math.max(50, Math.min(95, value));
        if (Number.isFinite(saved.lavaFov)) s.lavaFov = clampFov(saved.lavaFov);
        if (Number.isFinite(saved.firstFov)) s.firstFov = clampFov(saved.firstFov);
        else if (Number.isFinite(saved.fov)) s.firstFov = clampFov(saved.fov);
        if (Number.isFinite(saved.fov) && (Number.isFinite(saved.firstFov) || saved.fov !== 58)) s.fov = clampFov(saved.fov);
        s.autoFullscreen = saved.autoFullscreen !== false;
        s.voiceMode = ["hold", "toggle", "off"].includes(saved.voiceMode) ? saved.voiceMode : "hold";
        s.houseHints = saved.houseHints !== false;
        s.dialogue = saved.dialogue !== false;
        s.castVoice = saved.castVoice !== false;
        s.orientation = saved.orientation === "landscape" ? "landscape" : "auto";
        const renderMode = saved.renderMode ? ? localStorage.getItem("bb20-render-mode");
        s.renderMode = graphicsMode(renderMode);
        for (const k in mixDefaults)
            if (Number.isFinite(saved[k])) s[k] = Math.max(0, Math.min(100, saved[k]));
        s.bindings = readBindings(saved)
    } catch {}
    return s
}
var settings = readSettings();
applyMix(settings);
var tagCamera = {
    mode: "tag",
    camera: "first",
    get defaultPerspective() {
        return this.mode === "tag" || this.mode === "duel" ? "first" : "third"
    },
    get firstFov() {
        return settings.firstFov
    },
    set firstFov(v) {
        settings.firstFov = v
    },
    get fov() {
        if (["stones", "duel"].includes(this.mode)) return settings.fov;
        return this.mode === "lava" ? settings.lavaFov : settings.fov - 5
    },
    set fov(v) {
        if (["stones", "duel"].includes(this.mode)) settings.fov = v;
        else if (this.mode === "lava") settings.lavaFov = v;
        else settings.fov = v + 5
    }
};
var activeFov = () => settings.camera === "first" ? settings.firstFov : settings.fov;
var matchesKey = (id, code) => settings.bindings[id].includes(code);
var keyHeld = (held, id) => settings.bindings[id].some(code => held.has(code));
var shortcut = id => keyLabel(settings.bindings[id][0]);
var choiceForKey = code => ["choice1", "choice2", "choice3", "choice4"].findIndex(id => matchesKey(id, code));
var faceForKey = code => facePresets.find(p => matchesKey("face" + p.key, code)) ? .id;

function saveSettings() {
    applyMix(settings);
    try {
        localStorage.setItem(storageKey, JSON.stringify(settings))
    } catch {}
}

function switchCamera() {
    settings.camera = settings.camera === "first" ? "third" : "first";
    saveSettings()
}
var graphicsHints = {
    auto: "Uses your GPU and adjusts quality as you play.",
    low: "Lighter shadows and lower resolution for smoother play.",
    medium: "Balanced detail and power use.",
    high: "Sharper textures, reflections and shadows.",
    "extra-high": "Maximum detail and resolution for this device. Uses more power."
};

function graphicsPicker(body, apply) {
    const field = document.createElement("fieldset");
    field.id = "render-mode";
    field.setAttribute("aria-describedby", "quality-hint");
    const option = ([id2, label], i) => {
        const icon = i ? Array.from({
            length: 4
        }, (_, n) => '<rect x="' + (1 + 5 * n) + '" y="' + (13 - n * 3) + '" width="3" height="' + (4 + n * 3) + '" rx=".8" opacity="' + (n >= i ? .24 : 1) + '"/>').join("") : '<path d="M8 2 10.1 8 16 10 10.1 12 8 18 5.9 12 0 10 5.9 8ZM16 0 17 3 20 4 17 5 16 8 15 5 12 4 15 3Z"/>';
        return '<label><input name="graphics" type="radio" value="' + id2 + '"' + (settings.renderMode === id2 ? " checked" : "") + '><svg aria-hidden="true" viewBox="0 0 20 20">' + icon + "</svg>" + label + "</label>"
    };
    field.innerHTML = '<legend>Graphics quality</legend><div class="quality-options">' + Object.entries(qualityNames).map(option).join("") + '</div><div class="quality-detail"><output></output><p class="input-hint" id="quality-hint"></p></div>';
    body.prepend(field);
    const hint = field.querySelector("p"),
        status = field.querySelector("output");

    function refresh() {
        const canvas = document.querySelector("#viewport canvas[data-graphics-tier]");
        const mode = settings.renderMode;
        let reading = "";
        if (canvas && canvas.dataset.graphicsMode === mode) {
            if (mode === "auto") reading = qualityNames[canvas.dataset.graphicsTier] + " \xB7 ";
            reading += canvas.width + " \xD7 " + canvas.height
        } else if (mode === "auto") {
            const tier = previewGraphics();
            if (tier) reading = "Detected \xB7 " + qualityNames[tier]
        }
        const changed2 = canvas && canvas.dataset.graphicsEntry !== canvas.dataset.graphicsTarget;
        const text = graphicsHints[mode] + (changed2 ? " Textures and anti-aliasing update on next entry." : "");
        if (hint.textContent !== text) hint.textContent = text;
        if (status.textContent !== reading) status.textContent = reading
    }
    field.onchange = e => {
        settings.renderMode = graphicsMode(e.target.value);
        apply();
        refresh()
    };
    refresh();
    const id = setInterval(refresh, 1e3);
    return () => clearInterval(id)
}

function showSettings(modal, changed2, solo, session) {
    const round = session ? .round,
        view = round ? .tag ? tagCamera : settings;
    modal(`<div class="settings${round?" round-settings":""}"><header class="settings-head"><h2>Settings</h2></header>
    <div class="settings-layout"><nav class="settings-nav" data-menu-nav aria-label="Settings sections">
      ${round?'<button data-section="match">Match</button>':""}${session&&!round?.practice?'<button data-section="house">'+(round&&!session.leaderboard?"Session":"House")+"</button>":""}${session?.leaderboard?'<button data-section="leaderboard">Leaderboard</button>':""}<button data-section="camera">Camera</button><button data-section="bindings">Controls</button><button data-section="display">Display</button><button data-section="audio">Audio</button>
    </nav><section class="settings-page" aria-labelledby="settings-heading"><h3 id="settings-heading">Camera</h3>
    <div class="settings-body"></div>
    <button type="button" id="character-dialogue" class="dialogue-setting" role="switch" aria-labelledby="dialogue-label" aria-describedby="dialogue-help">
      <span><strong id="dialogue-label">Character dialogue</strong><small id="dialogue-help">Voices, subtitles and reply prompts</small></span><span class="dialogue-state" aria-hidden="true"></span>
    </button>
    </section></div><footer class="settings-foot"><button type="button" class="textbtn" id="restore-settings">Restore defaults</button><button type="button" id="settings-back"><kbd>Esc</kbd> ${session?.backLabel??"Back"}</button></footer></div>`);
    const panel = document.querySelector(".settings"),
        body = panel.querySelector(".settings-body");
    if (round) {
        const head = panel.querySelector(".settings-head"),
            title = head.querySelector("h2");
        title.textContent = round.title;
        const eyebrow = document.createElement("span"),
            status = document.createElement("div");
        eyebrow.className = "match-eyebrow";
        eyebrow.textContent = "Bigg Boss 20  /  " + round.mode;
        status.className = "match-clock";
        status.append("Live ", round.time);
        head.prepend(eyebrow);
        head.append(status);
        dialogTrigger(true)
    }

    function dialogTrigger(open) {
        document.querySelector("#circuit-hud [data-c=guide]") ? .setAttribute("aria-expanded", String(open))
    }
    let group = "Movement";
    let section = session ? .initial ? ? "camera",
        listening = null,
        unmountPage;
    const dialog = panel.closest("dialog");

    function cleanup() {
        if (round) dialogTrigger(false);
        unmountPage ? .();
        window.removeEventListener("keydown", capture, true);
        dialog.removeEventListener("close", cleanup);
        window.removeEventListener("game-menu-open", cleanup)
    }
    dialog.addEventListener("close", cleanup);
    window.addEventListener("game-menu-open", cleanup);
    const apply = () => {
        saveSettings();
        changed2()
    };
    const dialogue = panel.querySelector("#character-dialogue");

    function updateDialogueSwitch() {
        dialogue.setAttribute("aria-checked", String(settings.dialogue));
        dialogue.querySelector(".dialogue-state").textContent = settings.dialogue ? "On" : "Off"
    }
    dialogue.onclick = () => {
        settings.dialogue = !settings.dialogue;
        updateDialogueSwitch();
        apply()
    };

    function bindRow(id) {
        const row = document.createElement("div"),
            name = document.createElement("span"),
            keys = document.createElement("div");
        row.className = "setting-row key-row";
        name.textContent = actions[id].label;
        keys.className = "binding-buttons";
        row.append(name, keys);

        function paint() {
            keys.replaceChildren();
            const codes = settings.bindings[id];
            for (let i = 0; i <= codes.length; i++) {
                const code = codes[i],
                    b = document.createElement("button");
                b.type = "button";
                b.dataset.action = id;
                b.dataset.slot = i;
                b.textContent = code ? keyLabel(code) : codes.length ? "+" : "Set key";
                b.setAttribute("aria-label", (code ? "Change " + keyLabel(code) + " for " : "Add key for ") + name.textContent);
                b.onclick = () => {
                    stopListening();
                    b.focus({
                        preventScroll: true
                    });
                    listening = {
                        id,
                        i,
                        b,
                        paint
                    };
                    b.dataset.listening = "true";
                    b.textContent = "Press key";
                    b.setAttribute("aria-pressed", "true");
                    setStatus("Press a key. Backspace clears it. Esc cancels.")
                };
                b.onblur = () => {
                    if (listening ? .b === b) stopListening()
                };
                keys.append(b)
            }
        }
        paint();
        return row
    }

    function setStatus(text) {
        const node = body.querySelector(".binding-status");
        if (node) node.textContent = text
    }

    function stopListening() {
        if (!listening) return;
        const {
            id,
            i,
            b
        } = listening;
        listening = null;
        b.textContent = settings.bindings[id][i] ? keyLabel(settings.bindings[id][i]) : settings.bindings[id].length ? "+" : "Set key";
        delete b.dataset.listening;
        b.removeAttribute("aria-pressed");
        setStatus("")
    }

    function capture(e) {
        if (!listening || !dialog.open || e.code === "Tab") return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (e.code === "Escape") {
            stopListening();
            setStatus("Binding cancelled.");
            return
        }
        const {
            id,
            i,
            b,
            paint
        } = listening, codes = settings.bindings[id];
        if (e.code === "Backspace" && !reservedChord(e)) {
            if (i < codes.length) codes.splice(i, 1)
        } else {
            if (reservedChord(e) || !usableKey(e.code)) {
                setStatus("Choose a single gameplay key. Browser shortcuts are reserved.");
                return
            }
            const other = conflict(settings.bindings, id, e.code);
            if (other) {
                setStatus(keyLabel(e.code) + " is assigned to " + actions[other].label + ". Clear or change that binding first.");
                return
            }
            if (codes.includes(e.code) && codes[i] !== e.code) {
                setStatus("This action already uses " + keyLabel(e.code) + ".");
                return
            }
            codes[i] = e.code
        }
        const container = b.parentElement;
        listening = null;
        paint();
        container.children[Math.min(i, container.children.length - 1)] ? .focus({
            preventScroll: true
        });
        setStatus(actions[id].label + " \xB7 " + (codes.map(keyLabel).join(" / ") || "Unbound"));
        apply();
        window.dispatchEvent(new Event("bindings-change"))
    }
    window.addEventListener("keydown", capture, true);

    function render() {
        updateDialogueSwitch();
        unmountPage ? .();
        unmountPage = null;
        listening = null;
        for (const tab of panel.querySelectorAll("[data-section]")) {
            const active2 = tab.dataset.section === section;
            tab.setAttribute("aria-pressed", String(active2));
            if (active2) panel.querySelector("#settings-heading").textContent = tab.textContent
        }
        panel.querySelector(".settings-page").scrollTop = 0;
        panel.dataset.sectionName = section;
        dialogue.hidden = section !== "audio";
        panel.querySelector("#restore-settings").textContent = section === "bindings" ? "Restore default keys" : "Restore defaults";
        panel.querySelector("#restore-settings").hidden = section === "house" || section === "leaderboard" || section === "match";
        if (section === "match") {
            body.replaceChildren(round.overview)
        } else if (section === "house") {
            session.mount(body)
        } else if (section === "leaderboard") {
            session.leaderboard(body)
        } else if (section === "camera") {
            body.innerHTML = `<fieldset><legend>Perspective</legend><div class="perspectives">
        <label><input type="radio" name="perspective" value="third">Third person</label><label><input type="radio" name="perspective" value="first">First person</label></div></fieldset>
        <label class="slider-label" for="look-speed">Look sensitivity <output id="speed-value"></output></label><input id="look-speed" type="range" min="25" max="250" step="5">
        <label class="slider-label" for="view-angle">Field of view <output id="angle-value"></output></label><input id="view-angle" type="range" min="50" max="95">
        ${round?.tag?'<label class="slider-label" for="tag-shake">Camera shake <output id="shake-value"></output></label><input id="tag-shake" type="range" min="0" max="100" step="5">':""}
        <label class="setting-row">Invert vertical look <input type="checkbox" id="invert-look"></label>`;
            for (const input of body.querySelectorAll("[name=perspective]")) {
                input.disabled = !!round ? .firstOnly;
                input.checked = input.value === (round ? .firstOnly ? "first" : view.camera);
                input.onchange = () => {
                    view.camera = input.value;
                    apply();
                    render();
                    body.querySelector('input[value="' + view.camera + '"]') ? .focus()
                }
            }
            const range = (id, out, value, suffix, onInput) => {
                const input = body.querySelector(id),
                    output = body.querySelector(out);
                input.value = value;
                output.textContent = value + suffix;
                input.oninput = () => {
                    const v = Number(input.value);
                    output.textContent = v + suffix;
                    onInput(v);
                    apply()
                }
            };
            range("#look-speed", "#speed-value", Math.round(settings.sensitivity * 100), "%", v => settings.sensitivity = v / 100);
            if (round ? .tag) range("#tag-shake", "#shake-value", Math.round(settings.tagShake * 100), "%", v => settings.tagShake = v / 100);
            const lens = round ? .firstOnly || view.camera === "first" ? "firstFov" : "fov";
            if (view === tagCamera && !["lava", "stones", "duel"].includes(view.mode) && lens === "fov") {
                const slider = body.querySelector("#view-angle");
                slider.min = 45;
                slider.max = 90
            }
            range("#view-angle", "#angle-value", view[lens], "\xB0", v => {
                view[lens] = v
            });
            const invert = body.querySelector("#invert-look");
            invert.checked = settings.invert;
            invert.onchange = () => {
                settings.invert = invert.checked;
                apply()
            }
        } else if (section === "bindings") {
            let rows = function() {
                list.replaceChildren(...Object.keys(actions).filter(id => actions[id].group === group).map(bindRow));
                if (group === "Voice & menus") setStatus("Esc always opens the menu. You can add another key.")
            };
            body.innerHTML = '<label class="binding-group-label" for="binding-group">Control group</label><select id="binding-group"></select><p class="binding-status" role="status">Select a key to change it, or + to add another.</p><div class="binding-list"></div>';
            const picker = body.querySelector("select"),
                list = body.querySelector(".binding-list");
            for (const name of keyGroups) picker.add(new Option(name, name));
            picker.value = group;
            picker.onchange = () => {
                group = picker.value;
                setStatus("");
                rows()
            };
            rows()
        } else if (section === "display") {
            body.innerHTML = `<div class="credits"><a href="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/cast/credits.txt" target="_blank" rel="noopener">Cast credits</a></div>`;
            const viewport = document.getElementById("viewport");
            if (viewport ? .dataset.rigReady) {
                const sample = document.createElement("p");
                sample.className = "input-hint";
                sample.textContent = viewport.dataset.walkSample ? "Last walk \xB7 " + viewport.dataset.walkSample : "Walk for a second to measure frame rate and frame timing.";
                body.querySelector(".credits").before(sample)
            }
            if (!round) {
                const option = document.createElement("label");
                option.className = "setting-row";
                option.innerHTML = 'Activity markers on minimap <input type="checkbox">';
                const check = option.querySelector("input");
                check.checked = settings.houseHints;
                check.onchange = () => {
                    settings.houseHints = check.checked;
                    apply()
                };
                body.insertBefore(option, body.querySelector(".credits"))
            }
            const screenOptions = document.createElement("div");
            body.prepend(screenOptions);
            const removeScreen = mountScreenSettings(screenOptions, settings, saveSettings);
            const removeGraphics = graphicsPicker(body, apply);
            unmountPage = () => {
                removeScreen ? .();
                removeGraphics()
            }
        } else if (section === "audio") {
            body.innerHTML = '<label for="voice-mode">Voice chat</label><select id="voice-mode"><option value="hold">Hold to speak</option><option value="toggle">Press to toggle</option><option value="off">Microphone off</option></select><div class="binding-list"></div><p class="binding-status" role="status"></p>';
            const controls = document.createElement("div");
            controls.className = "mix-sliders";
            for (const [key, title] of [
                    ["music", "Music"],
                    ["effects", "Sound effects"],
                    ["ambience", "House ambience"]
                ]) {
                const label = document.createElement("label"),
                    value = document.createElement("output"),
                    input2 = document.createElement("input");
                label.className = "slider-label";
                label.htmlFor = input2.id = "mix-" + key;
                input2.type = "range";
                input2.min = 0;
                input2.max = 100;
                input2.step = 1;
                input2.value = settings[key];
                label.append(title, value);
                value.textContent = input2.value + "%";
                input2.oninput = () => {
                    settings[key] = input2.valueAsNumber;
                    value.textContent = input2.value + "%";
                    applyMix(settings)
                };
                input2.onchange = () => saveSettings();
                controls.append(label, input2)
            }
            body.prepend(controls);
            body.querySelector(".binding-list").append(bindRow("voice"));
            const row = document.createElement("label"),
                input = document.createElement("input");
            row.className = "setting-row";
            input.type = "checkbox";
            input.id = "castVoice";
            input.checked = settings.castVoice;
            input.onchange = () => {
                settings.castVoice = input.checked;
                apply()
            };
            row.append("Live AI conversations", input);
            body.append(row);
            const hint = document.createElement("p");
            hint.className = "binding-status";
            hint.textContent = matchMedia("(pointer:coarse)").matches ? solo ? "Tap Talk to start an AI conversation. Only you can hear the reply." : "Tap Talk for AI chat. Nearby players hear you and the character\u2019s reply. Use the bottom mic to speak directly." : shortcut("interact") + " opens your mic for AI chat. Nearby players hear you and the character\u2019s reply. Use " + shortcut("voice") + " to talk directly.";
            body.append(hint);
            unmountPage = mountMicrophonePicker(body);
            const mode = body.querySelector("#voice-mode");
            mode.value = settings.voiceMode;
            mode.onchange = () => {
                settings.voiceMode = mode.value;
                apply();
                window.dispatchEvent(new Event("voice-mode-change"))
            }
        } else body.replaceChildren()
    }
    for (const button of panel.querySelectorAll("[data-section]")) button.onclick = () => {
        section = button.dataset.section;
        render()
    };
    panel.querySelector("#settings-back").onclick = () => document.getElementById("close").click();
    panel.querySelector("#restore-settings").onclick = () => {
        if (section === "bindings") settings.bindings = defaultBindings();
        else {
            Object.assign(settings, defaults());
            selectMicrophone("");
            if (round ? .tag) view.camera = view.defaultPerspective
        }
        apply();
        window.dispatchEvent(new Event("bindings-change"));
        window.dispatchEvent(new Event("voice-mode-change"));
        void setPhoneOrientation(settings.orientation);
        render()
    };
    render();
    panel.querySelector("[data-section][aria-pressed=true]") ? .focus({
        preventScroll: true
    })
}
export {
    setPhoneOrientation,
    enterFullscreen,
    touchDisplay,
    immersiveDisplay,
    mountGameplayDisplay,
    reservedChord,
    settings,
    tagCamera,
    activeFov,
    matchesKey,
    keyHeld,
    shortcut,
    choiceForKey,
    faceForKey,
    saveSettings,
    switchCamera,
    showSettings
};