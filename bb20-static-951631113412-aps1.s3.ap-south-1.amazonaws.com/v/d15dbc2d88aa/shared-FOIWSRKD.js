import {
    briefs,
    busy,
    captureAction,
    carrySeconds,
    holdSeconds,
    inZone,
    kits,
    maxTurns,
    stunTime,
    teamNames
} from "./shared-F732SKIS.js";
import {
    beginLoad,
    endLoad
} from "./shared-3TUI4JOU.js";
import {
    cell,
    clashPoster,
    courtyardGrid,
    docks,
    gridOrigin,
    gridSize,
    mapNames,
    yard
} from "./shared-W3OZNMCW.js";
import {
    bankGrid,
    doorMotion,
    hingeAngle,
    nearbyDoor,
    panelsFor
} from "./shared-LIYWMWTJ.js";
import {
    keyHeld,
    matchesKey,
    reservedChord,
    settings,
    shortcut,
    switchCamera,
    tagCamera
} from "./shared-GUQHMXAD.js";
import {
    cast
} from "./shared-B3HP46EI.js";

function stickAxes(rect, clientX, clientY) {
    const radius = Math.max(1, Math.min(rect.width, rect.height) * .38);
    const dx = clientX - rect.left - rect.width / 2,
        dy = clientY - rect.top - rect.height / 2;
    const distance = Math.hypot(dx, dy),
        dead = Math.min(4, radius * .12);
    if (distance <= dead) return {
        x: 0,
        y: 0
    };
    const factor = Math.min(1, (distance - dead) / (radius - dead)) / distance;
    return {
        x: dx * factor,
        y: dy * factor
    }
}
var leadIn = 2.3;
var tail = 1.35;

function moment(key, before, after) {
    if (key === "stones") {
        if (after.finish != null && before.finish == null) return [10, "Clears the bridge"];
        if (after.outAt != null && before.outAt == null) return [8, "Breaks the glass"];
        if (after.progress > before.progress) return [5, "Lands on safe glass"]
    }
    if (key === "lightsout") {
        if (after.progress > before.progress) return [10, "Scores a knockout"];
        if (after.outAt != null && before.outAt == null) return [8, "Knocked out"];
        if (after.hits > before.hits) return [6, "Lands a hit"]
    }
    if (key === "standoff") {
        if (after.hits > before.hits) return [9, "Hits on the signal"];
        if (after.marks > before.marks) return [5, "Picks up a mark"]
    }
    if (key === "seek") {
        if (after.outAt != null && before.outAt == null) return [8, after.reason === "Caught" ? "Caught by a hunter" : "Misses the signal"];
        if (after.stamped > before.stamped) return [9, "Reaches the helipad"];
        if (after.hitAt > before.hitAt) return [7, "Staggers a hunter"]
    }
    if (key === "nazar" && after.outAt != null && before.outAt == null) return [8, "Caught moving"];
    if (key === "nazar" && !after.done) return;
    if (after.done && !before.done) return [9, "Crosses the finish"];
    if (after.signature > before.signature) return [7, "Uses a signature"];
    if (after.rope && !before.rope) return [8, "Grabs a rival"];
    if (after.hit && !before.hit) return [6, "Takes a hit"];
    if (after.score > before.score && ["vault", "dive", "paint", "village"].includes(key)) return [key === "paint" ? 5 : 7, {
        vault: "Banks a core",
        dive: "Banks a haul",
        paint: "Scores a hit",
        village: "Scores a hit"
    }[key]];
    if (after.progress > before.progress) return [5, {
        summit: "Clears a checkpoint",
        rally: "Clears a gate",
        beacon: "Tunes a transmitter"
    }[key] ? ? "Clears a crossing"];
    if (after.act === "jump" && before.act !== "jump") return [3, "Takes the jump"];
    if (after.speed > 1 && before.speed <= 1) return [1, "Leaves the line"];
    return null
}

function createReplay() {
    let round = "",
        window2 = [],
        clip = null,
        playback = null,
        last = null;

    function reset() {
        round = "";
        window2 = [];
        clip = null;
        playback = null;
        last = null
    }

    function record(state) {
        if (!state || state.kind === "house") {
            reset();
            return
        }
        if (state.kind !== "round") return;
        const view = state.circuit,
            identity = [state.epoch, view.key, view.index, view.seed, view.seek ? .heat ? ? 0].join("/");
        if (identity !== round) {
            reset();
            round = identity
        }
        if (!view.time || last && view.time <= last.time) return;
        if (last && view.time - last.time > .75) {
            window2 = [];
            last = null
        }
        window2.push(view);
        while (window2.length > 1 && window2[0].time < view.time - leadIn) window2.shift();
        if (clip && view.time <= clip.until && clip.frames.at(-1) !== view) clip.frames.push(view);
        if (last && window2.length >= 3) {
            for (const [id, body] of Object.entries(view.bodies)) {
                const before = last.bodies[id],
                    event = before && moment(view.key, before, body);
                if (!event) continue;
                const weight = event[0] + (id === state.me ? .id ? .35 : 0);
                if (clip && weight <= clip.weight) continue;
                clip = {
                    id,
                    title: event[1],
                    frames: window2.slice(),
                    until: view.time + tail,
                    weight
                }
            }
        }
        last = view
    }
    const usable = () => clip && clip.frames.length > 2 && clip.frames.at(-1).time - clip.frames[0].time >= .35;

    function start(now) {
        if (!usable()) return false;
        playback = {
            at: now,
            cursor: 0
        };
        return true
    }

    function sample(state, now) {
        if (!playback || !clip || state.kind !== "results") return state;
        const frames = clip.frames,
            desired = frames[0].time + (now - playback.at) / 1e3 * .84;
        if (desired > frames.at(-1).time + .2) {
            playback = null;
            return state
        }
        while (playback.cursor + 1 < frames.length && frames[playback.cursor + 1].time <= desired) playback.cursor++;
        return { ...state,
            kind: "round",
            replay: true,
            circuit: frames[playback.cursor]
        }
    }
    return {
        record,
        reset,
        start,
        sample,
        stop() {
            playback = null
        },
        get playing() {
            return !!playback
        },
        get highlight() {
            return usable() ? {
                id: clip.id,
                title: clip.title
            } : null
        }
    }
}
var circuitReplay = createReplay();
var stages = {
    session: "Opening session",
    cast: "Loading character assets",
    rig: "Preparing housemates",
    rooms: "Building rooms",
    lighting: "Preparing lighting",
    arena: "Building the course",
    frame: "Rendering first frame",
    studio: "Opening game board"
};
var routes = {
    house: ["session", "cast", "rig", "rooms", "lighting", "frame"],
    summit: ["session", "cast", "rig", "arena", "frame"],
    arcade: ["session", "studio"]
};

function yieldDuringLoad() {
    if (globalThis.scheduler ? .yield) return globalThis.scheduler.yield();
    return new Promise(resolve => setTimeout(resolve, 0))
}

function mountLoadingScreen() {
    const element = id => document.getElementById(id);
    const screen = element("scene-wait"),
        bar = element("load-bar"),
        stage = element("load-stage");
    const count = element("load-count"),
        detail = element("load-detail"),
        actions = element("load-actions");
    let steps, lastValue = 0,
        failed = false;

    function progress(key, done = 0, total = 1, message = "") {
        if (screen.hidden || failed) return;
        const i = steps.indexOf(key);
        if (i < 0) return;
        const value = 100 * (i + Math.min(1, Math.max(0, done / Math.max(1, total)))) / steps.length;
        if (value < lastValue) return;
        lastValue = value;
        const percent = Math.floor(value);
        bar.value = value;
        const position = "Stage " + (i + 1) + " / " + steps.length;
        if (stage.textContent !== stages[key]) stage.textContent = stages[key];
        const meter = position + " \xB7 " + percent + "%";
        if (count.textContent !== meter) count.textContent = meter;
        if (detail.textContent !== message) detail.textContent = message;
        bar.setAttribute("aria-valuetext", stages[key] + ", " + position + ", " + percent + "%")
    }

    function begin(title, mode, route = "house", returnLink) {
        beginLoad(route === "house" ? "house" : "match");
        steps = routes[route];
        delete screen.dataset.brief;
        element("load-brief").hidden = element("load-ranks").hidden = true;
        screen.dataset.art = returnLink ? "practice" : "house";
        lastValue = 0;
        failed = false;
        element("load-mode").textContent = mode;
        element("load-title").textContent = title;
        const link = element("load-return");
        link.href = returnLink ? .href || "/";
        link.textContent = returnLink ? .textContent || "Return to title";
        element("load-retry").hidden = false;
        actions.hidden = true;
        bar.hidden = false;
        screen.hidden = false;
        element("playarea").inert = true;
        document.documentElement.classList.remove("entering-game", "entering-practice");
        progress("session", 0, 1, mode === "Free roam" ? "Starting your local house" : "Joining the session")
    }

    function brief(key, detail2, solo = false) {
        const entry = briefs[key];
        if (!entry) return;
        const block = element("load-brief");
        screen.dataset.brief = key;
        screen.style.setProperty("--poster", "url('https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/" + (key === "village" ? clashPoster(detail2 ? .map) : entry.art) + ".webp')");
        block.hidden = false;
        block.querySelector("b").textContent = solo ? "Hit the practice targets before time runs out." : entry.goal;
        block.querySelector("p").textContent = solo ? "Explore the arena and look for the marked targets. Switch views with " + shortcut("camera") + "." : entry.detail.replace("the interaction key", shortcut("arenaDoor")).replace("the handbrake", matchMedia("(pointer:coarse)").matches ? "Handbrake" : shortcut("handbrake") + " for the handbrake");
        if (detail2 ? .actor) element("load-mode").textContent = "Quick Match  /  " + detail2.actor + "  /  " + (key === "village" && mapNames[detail2.map] || entry.tag)
    }

    function waiting(q) {
        if (screen.hidden || failed) return;
        endLoad();
        stage.textContent = "Waiting for players";
        count.textContent = q.ready + " / " + q.total + " ready";
        detail.textContent = "Everyone starts together. Waiting up to " + Math.max(0, Math.ceil((q.deadline - q.now) / 1e3)) + "s for the group.";
        actions.hidden = false;
        element("load-retry").hidden = true
    }

    function standings(board, id) {
        const el = element("load-ranks");
        if (!board ? .rows ? .length) return;
        el.hidden = false;
        let rank = 0;
        el.replaceChildren(...board.rows.map((p, i) => {
            const row = document.createElement("div"),
                who = document.createElement("span"),
                pts = document.createElement("b");
            const prev = board.rows[i - 1];
            if (!prev || prev.points !== p.points || prev.wins !== p.wins) rank = i + 1;
            who.textContent = rank + "   " + p.name + (p.id === id ? " \xB7 You" : "");
            pts.textContent = p.points + " pts";
            row.classList.toggle("own", p.id === id);
            row.append(who, pts);
            return row
        }))
    }

    function finish() {
        endLoad();
        screen.hidden = true;
        element("playarea").inert = false;
        document.documentElement.classList.remove("entering-game", "entering-practice")
    }

    function fail(message, retry) {
        endLoad("fail");
        failed = true;
        stage.textContent = "Loading interrupted";
        detail.textContent = message;
        actions.hidden = false;
        element("load-retry").hidden = false;
        element("load-retry").onclick = retry;
        element("load-retry").focus({
            preventScroll: true
        })
    }
    return {
        begin,
        brief,
        waiting,
        standings,
        progress,
        finish,
        fail,
        get active() {
            return !screen.hidden
        },
        get failed() {
            return failed
        }
    }
}
var arenaLook = {
    angle: 0,
    pitch: 0,
    zoom: false,
    impulse: 0,
    first: false,
    panel: "",
    aim: null,
    pointer: null,
    follow: null
};

function circuitControls(viewport, pad, state, send) {
    const held = new Set,
        touch = {
            x: 0,
            z: 0,
            use: false,
            grab: false,
            handbrake: false
        };
    let crouched = false,
        orbit = null,
        stick = null,
        lastSent = "",
        lastAt = 0,
        lastAim = {
            x: 0,
            z: -1
        },
        aimRound = "";
    const live = () => {
        const s = state();
        return s ? .kind === "round" && !s.quick ? .waiting && !s.quick ? .reveal && s.circuit.bodies[s.me ? .id] && !s.circuit.bodies[s.me.id].done && !s.circuit.bodies[s.me.id].respawnAt && !document.querySelector("dialog[open],.dirt-race .race-card:not([hidden]),.village-round .race-card:not([hidden])")
    };

    function move(force = false) {
        const now = performance.now();
        if (!live() || !force && now - lastAt < (state().circuit.key === "village" || state().circuit.showdown ? 35 : 65)) return;
        const s = state(),
            k = s.circuit.key;
        const token = s.epoch + "/" + s.serial + "/" + (s.circuit.capture ? .round ? ? 0);
        if (k === "seek" && aimRound !== token) {
            crouched = false;
            aimRound = token
        }
        if (k === "village" && aimRound !== token) {
            const yaw = s.circuit.bodies[s.me.id].yaw;
            lastAim = {
                x: Math.sin(yaw),
                z: Math.cos(yaw)
            };
            arenaLook.aim = null;
            crouched = false;
            aimRound = token
        }
        const down = id => Number(keyHeld(held, id));
        const driver = k === "mitti";
        const x = touch.x + down(driver ? "steerRight" : "right") - down(driver ? "steerLeft" : "left");
        const z = touch.z + down(driver ? "reverse" : "back") - down(driver ? "accelerate" : "forward");
        const a = k === "rally" || k === "mitti" || k === "stones" ? 0 : arenaLook.angle,
            c = Math.cos(a),
            v = Math.sin(a),
            wx = x * c + z * v,
            wz = z * c - x * v,
            l = k === "mitti" ? 1 : Math.max(1, Math.hypot(wx, wz));
        if (Math.hypot(wx, wz) > .03) lastAim = {
            x: wx / l,
            z: wz / l
        };
        if (k === "village") arenaLook.aimNow ? .();
        const aim = k === "village" ? arenaLook.aim ? ? lastAim : arenaLook.pointer && arenaLook.aim ? arenaLook.aim : lastAim,
            cmd = {
                cmd: "move",
                x: +(wx / l).toFixed(3),
                z: +(wz / l).toFixed(3),
                ax: +aim.x.toFixed(3),
                az: +aim.z.toFixed(3),
                use: touch.use || Boolean(k === "mitti" ? down("brake") : down("arenaUse") || k !== "summit" && down("dive"))
            };
        if (s.circuit.showdown) {
            cmd.ax = -v;
            cmd.az = -c;
            cmd.ay = +Math.tan(arenaLook.pitch).toFixed(4);
            if (k === "stones") cmd.z = 0
        }
        if (k === "lava") {
            cmd.ax = -v;
            cmd.az = -c
        }
        if (k === "seek") {
            cmd.ax = -v;
            cmd.az = -c;
            cmd.ay = +Math.tan(arenaLook.pitch).toFixed(4);
            cmd.crouch = crouched
        }
        if (k === "bombtag" || k === "hatking" || k === "lava" || k === "seek" || s.circuit.showdown) {
            cmd.sprint = !!down("run") || Math.hypot(touch.x, touch.z) > .78;
            cmd.use = false
        }
        if (driver) cmd.handbrake = touch.handbrake || !!down("handbrake");
        if (k === "village") {
            cmd.ay = +(aim.y ? ? 0).toFixed(4);
            cmd.crouch = crouched;
            cmd.use = !arenaLook.panel && (touch.use || !!down("pistolFire"))
        }
        if (s.circuit.knockout ? .edition >= 4) cmd.grab = Boolean(down("grab") || touch.grab);
        const signature = JSON.stringify(cmd);
        if (!force && signature === lastSent && now - lastAt < 225) return;
        send(cmd);
        lastSent = signature;
        lastAt = now
    }

    function action(cmd) {
        if (!live() || arenaLook.panel) return;
        if (cmd === "mazeFire") {
            const s = state(),
                v = s.circuit,
                b = v.bodies[s.me.id],
                now = performance.now(),
                p = arenaLook.mazeShot;
            if (!b.ammo || s.now < v.go || v.time - b.shotAt < .42 || p ? .go === v.go && now - p.at < 420) return;
            arenaLook.mazeShot = {
                go: v.go,
                at: now,
                count: b.shotsFired + 1
            }
        }
        move(true);
        send({
            cmd
        })
    }
    let press = null;

    function holdCapture(on, code = "touch") {
        if (!on) {
            if (!press || press.code !== code) return;
            const current = press;
            press = null;
            if (current.started) send({
                cmd: "releaseCapture"
            });
            else if (current.door && live() && !arenaLook.panel && performance.now() - current.at < 350) action("door");
            return
        }
        if (!live() || arenaLook.panel || press) return;
        const s = state(),
            v = s.circuit;
        const what = captureAction(v.capture, v.bodies, s.me.id, v.time, v.map, v.doors);
        const door = code !== "touch" && matchesKey("arenaDoor", code);
        if (!what) {
            if (door) action("door");
            return
        }
        const delayed = door && what.kind === "drop" && !!v.doors;
        press = {
            code,
            door,
            started: !delayed,
            at: performance.now()
        };
        if (!delayed) action("capture");
        else {
            const pending = press;
            setTimeout(() => {
                if (press === pending && live() && !arenaLook.panel) {
                    press.started = true;
                    action("capture")
                }
            }, 190)
        }
    }

    function cancelHold() {
        if (press ? .started) send({
            cmd: "releaseCapture"
        });
        press = null
    }

    function clear() {
        cancelHold();
        arenaLook.zoom = false;
        lastPointer = null;
        held.clear();
        touch.x = touch.z = 0;
        touch.handbrake = touch.grab = touch.use = false;
        orbit = stick = null;
        lastSent = "";
        pad.firstElementChild.style.transform = "";
        if (live()) move(true)
    }
    window.addEventListener("keydown", e => {
        if (!live() || reservedChord(e) || e.target.closest ? .("input, select, textarea, [contenteditable=true]") || e.target.closest ? .("button,a[href],summary") && ["Space", "Enter"].includes(e.code)) return;
        const k = state().circuit.key;
        const id = (k === "stones" ? ["left", "right", "jump", "camera", "interact"] : state().circuit.showdown ? ["forward", "back", "left", "right", "run", "jump", "camera", "pistolFire", "interact"] : k === "lava" ? ["forward", "back", "left", "right", "run", "jump", "camera", "interact"] : k === "hatking" ? ["forward", "back", "left", "right", "run", "jump", "crouch", "camera"] : k === "seek" ? ["forward", "back", "left", "right", "run", "crouch", "pistolFire", "seekVision"] : k === "bombtag" ? ["forward", "back", "left", "right", "run", "jump", "crouch", "camera", "interact"] : k === "nazar" ? ["forward", "back", "left", "right"] : k === "village" ? ["forward", "back", "left", "right", "crouch", "pistolFire", "reload", "jump", "arenaDoor", "capture", "camera"] : k === "mitti" ? ["accelerate", "reverse", "steerLeft", "steerRight", "camera", "brake", "handbrake"] : ["forward", "back", "left", "right", "arenaUse", "dive", "jump", "grab", "fire", "signature"]).find(id2 => matchesKey(id2, e.code));
        if (!id || arenaLook.panel && ["pistolFire", "jump", "reload", "crouch"].includes(id)) return;
        e.preventDefault();
        if (e.repeat || held.has(e.code)) return;
        if ((state().circuit.showdown || k === "seek" || k === "bombtag" || k === "hatking" || k === "lava" || k === "nazar" || k === "village" && ["forward", "left", "right", "back", "pistolFire"].includes(id)) && matchMedia("(pointer:fine)").matches) lockLook();
        const alreadyDown = keyHeld(held, id);
        held.add(e.code);
        if (alreadyDown) return;
        if (id === "interact" && state().circuit.showdown) {
            action(k === "stones" ? "jump" : "fire");
            return
        }
        if (k === "seek" && id === "seekVision") {
            action("flashlight");
            return
        }
        if (k === "seek" && id === "pistolFire") {
            action("mazeFire");
            return
        }
        if (k === "lava" && id === "interact") {
            action("push");
            return
        }
        if (k === "bombtag" && id === "interact") {
            action("pass");
            return
        }
        if ((k === "bombtag" || k === "hatking") && id === "crouch") {
            action("slide");
            return
        }
        if (id === "capture" || id === "arenaDoor") {
            holdCapture(true, e.code);
            return
        }
        if (id === "crouch") {
            toggleCrouch();
            return
        }
        if (id === "reload" || id === "pistolFire") {
            action(id === "reload" ? "reload" : "fire");
            return
        }
        if (id === "camera") {
            changeView();
            return
        }
        if (id === "grab") {
            action(state().circuit.knockout ? .edition >= 4 ? "grab" : "rope");
            return
        }
        if (["jump", "fire", "signature"].includes(id) || id === "dive" && k === "summit") action(id);
        else move(true)
    });
    window.addEventListener("keyup", e => {
        if (!held.delete(e.code)) return;
        holdCapture(false, e.code);
        if (matchesKey("grab", e.code) && !keyHeld(held, "grab") && state() ? .circuit.knockout ? .edition >= 4) action("releaseGrab");
        else move(true)
    });
    window.addEventListener("bindings-change", clear);
    window.addEventListener("game-menu-open", clear);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) clear()
    });

    function changeView() {
        if (state() ? .circuit.showdown || state() ? .circuit.tag || state() ? .circuit.crown || state() ? .circuit.lava) {
            tagCamera.camera = tagCamera.camera === "first" ? "third" : "first";
            return
        }
        if (state() ? .circuit.key !== "village") {
            switchCamera();
            return
        }
        if (!live() || arenaLook.panel) return;
        arenaLook.first = !arenaLook.first
    }

    function toggleCrouch() {
        if (!live() || !["seek", "village"].includes(state().circuit.key)) return;
        crouched = !crouched;
        move(true)
    }

    function villageLook(dx, dy) {
        if (arenaLook.panel || !Number.isFinite(dx + dy)) return;
        const s = state(),
            scale = .003 * settings.sensitivity * (arenaLook.zoom ? s.circuit.bodies[s.me.id].slot === 2 ? .46 : .76 : 1);
        arenaLook.angle -= dx * scale;
        arenaLook.pitch = Math.max(-.9, Math.min(.95, arenaLook.pitch - dy * scale * (settings.invert ? -1 : 1)))
    }

    function freeLookEnabled() {
        const s = state();
        return (s ? .circuit.showdown || s ? .circuit.key === "seek" || s ? .circuit.key === "nazar" || s ? .circuit.key === "bombtag" || s ? .circuit.key === "hatking" || s ? .circuit.key === "lava") && s.kind === "round" && !s.quick ? .waiting && !s.quick ? .reveal && !document.hidden && !document.querySelector("dialog[open]")
    }

    function look(dx, dy) {
        if (state() ? .circuit.key !== "nazar") {
            villageLook(dx, dy);
            return
        }
        if (!Number.isFinite(dx + dy)) return;
        arenaLook.angle -= dx * .006 * settings.sensitivity;
        arenaLook.pitch = Math.max(-1.55, Math.min(3.7, arenaLook.pitch + dy * .018 * settings.sensitivity * (settings.invert ? -1 : 1)))
    }
    let lastPointer = null,
        locking = false,
        edgeFrame = 0,
        edgeTime = 0,
        lookCaptured = false;

    function lockLook() {
        if (locking || document.pointerLockElement || arenaLook.panel || !viewport.requestPointerLock) return;
        locking = true;
        try {
            Promise.resolve(viewport.requestPointerLock()).catch(() => {}).finally(() => {
                locking = false
            })
        } catch {
            locking = false
        }
    }

    function edgeLook(now) {
        edgeFrame = 0;
        if (!lastPointer ? .edge || document.pointerLockElement || arenaLook.panel || document.hidden) return;
        const nazar = freeLookEnabled();
        if (!nazar && (!live() || state().circuit.key !== "village")) return;
        look(lastPointer.edge * Math.min(45, now - edgeTime) * (nazar ? .63 : 1.26), 0);
        edgeTime = now;
        edgeFrame = requestAnimationFrame(edgeLook)
    }
    document.addEventListener("mousemove", e => {
        if (document.pointerLockElement !== viewport) return;
        if (freeLookEnabled() || state() ? .circuit.key === "village" && live()) look(e.movementX, e.movementY)
    });

    function releaseMouse(e) {
        if (state() ? .circuit.key !== "village") return;
        if (!e || e.button === 2) arenaLook.zoom = false;
        if ((!e || e.button === 0) && touch.use) {
            touch.use = false;
            move(true)
        }
    }
    document.addEventListener("pointerlockchange", () => {
        lastPointer = null;
        const playableLook = () => freeLookEnabled() || state() ? .circuit.key === "village" && state() ? .kind === "round" && !document.querySelector("dialog[open]");
        const lost = lookCaptured && !document.pointerLockElement;
        lookCaptured = document.pointerLockElement === viewport && playableLook();
        if (!document.pointerLockElement) releaseMouse();
        if (lost && playableLook() && !document.hidden && document.hasFocus()) document.dispatchEvent(new Event("race-menu-toggle"))
    });
    window.addEventListener("mouseup", e => {
        if (!e.sourceCapabilities ? .firesTouchEvents) releaseMouse(e)
    });
    viewport.addEventListener("mousedown", e => {
        if (e.sourceCapabilities ? .firesTouchEvents || !live() || arenaLook.panel || state().circuit.key !== "village") return;
        if (e.button !== 0 && e.button !== 2) return;
        lockLook();
        if (e.button === 2) {
            arenaLook.zoom = true;
            return
        }
        touch.use = true;
        action("fire")
    });
    window.addEventListener("pointercancel", e => {
        if (e.pointerType === "mouse") releaseMouse()
    });
    const pointer = e => {
        const rect = viewport.getBoundingClientRect();
        arenaLook.pointer = {
            x: (e.clientX - rect.left) / rect.width * 2 - 1,
            y: 1 - (e.clientY - rect.top) / rect.height * 2
        }
    };
    viewport.addEventListener("contextmenu", e => {
        if (state() ? .mode === "circuit") e.preventDefault()
    });
    viewport.addEventListener("pointerdown", e => {
        if (e.pointerType === "touch" && orbit !== null) return;
        if (freeLookEnabled()) {
            if (e.pointerType === "mouse") {
                if (e.button === 0 || e.button === 2) lockLook();
                if (e.button === 0 && state().circuit.showdown) action(state().circuit.key === "stones" ? "jump" : "fire");
                if (e.button === 0 && state().circuit.lava) action("push");
                if (e.button === 0 && state().circuit.tag) action("pass");
                if (e.button === 0 && state().circuit.seek) action("mazeFire")
            } else {
                orbit = {
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY
                };
                viewport.setPointerCapture(e.pointerId)
            }
            return
        }
        if (!live()) return;
        if (arenaLook.panel) return;
        if (state().circuit.key === "village" && e.pointerType === "mouse") return;
        if (e.button === 2 || e.pointerType === "touch") {
            orbit = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                moved: false
            };
            viewport.setPointerCapture(e.pointerId)
        } else if (e.button === 0) {
            pointer(e);
            arenaLook.aimNow ? .(arenaLook.pointer);
            const k = state().circuit.key;
            if (["paint", "vault", "summit", "village"].includes(k)) action("fire")
        }
    });
    viewport.addEventListener("pointermove", e => {
        const nazar = freeLookEnabled();
        if (!nazar && !live()) {
            lastPointer = null;
            return
        }
        if (nazar || state().circuit.key === "village") {
            if (arenaLook.panel) {
                lastPointer = null;
                return
            }
            if (document.pointerLockElement === viewport) return;
            if (orbit ? .id === e.pointerId) {
                look(e.clientX - orbit.x, e.clientY - orbit.y);
                orbit.x = e.clientX;
                orbit.y = e.clientY;
                return
            }
            if (e.pointerType === "mouse") {
                if (lastPointer) look(e.clientX - lastPointer.x, e.clientY - lastPointer.y);
                const rect = viewport.getBoundingClientRect();
                const edge = e.clientX < rect.left + 14 ? -1 : e.clientX > rect.right - 14 ? 1 : 0;
                lastPointer = {
                    x: e.clientX,
                    y: e.clientY,
                    edge
                };
                if (edge && !edgeFrame) {
                    edgeTime = performance.now();
                    edgeFrame = requestAnimationFrame(edgeLook)
                }
            }
            return
        }
        if (orbit ? .id === e.pointerId) {
            const dx = e.clientX - orbit.x,
                dy = e.clientY - orbit.y;
            arenaLook.angle -= dx * .006;
            arenaLook.pitch = Math.min(4.8, Math.max(-2.2, arenaLook.pitch + dy * .025));
            orbit.x = e.clientX;
            orbit.y = e.clientY;
            arenaLook.pointer = null;
            return
        }
        if (e.pointerType === "mouse") pointer(e)
    });
    const release = e => {
        if (orbit ? .id === e.pointerId) orbit = null
    };
    viewport.addEventListener("pointerup", release);
    viewport.addEventListener("pointercancel", release);
    viewport.addEventListener("lostpointercapture", release);
    viewport.addEventListener("pointerleave", () => {
        arenaLook.pointer = null;
        lastPointer = null
    });
    let padRect;
    const shift = e => {
        const {
            x,
            y
        } = stickAxes(padRect, e.clientX, e.clientY), travel = padRect.width * .29;
        touch.x = x;
        touch.z = y;
        pad.firstElementChild.style.transform = "translate(" + x * travel + "px," + y * travel + "px)"
    };
    pad.onpointerdown = e => {
        if (!live() || stick !== null) return;
        stick = e.pointerId;
        padRect = pad.getBoundingClientRect();
        pad.setPointerCapture(stick);
        shift(e);
        move(true)
    };
    pad.onpointermove = e => {
        if (stick === e.pointerId) {
            shift(e);
            move()
        }
    };
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
        if (stick !== e.pointerId) return;
        stick = null;
        touch.x = touch.z = 0;
        pad.firstElementChild.style.transform = "";
        move(true)
    };
    return {
        clear,
        move,
        action,
        holdCapture,
        cancelHold,
        changeView,
        toggleCrouch,
        choose(slot) {
            if (live() && state().circuit.key === "village") send({
                cmd: "kit",
                slot
            })
        },
        handbrake(on) {
            touch.handbrake = on;
            move(true)
        },
        use(on) {
            touch.use = on;
            move(true)
        },
        holdGrab(on) {
            touch.grab = on;
            action(on ? "grab" : "releaseGrab")
        }
    }
}

function wheelGlass(prefix) {
    return `<svg viewBox="0 0 320 320" aria-hidden="true">
          <defs>
          <radialGradient id="${prefix}-glass" gradientUnits="userSpaceOnUse" cx="160" cy="160" r="157"><stop offset="0" stop-color="#0f131b" stop-opacity=".65"/><stop offset=".58" stop-color="#13151d" stop-opacity=".63"/><stop offset="1" stop-color="#d0bcad" stop-opacity=".25"/></radialGradient>
          <radialGradient id="${prefix}-lime" gradientUnits="userSpaceOnUse" cx="160" cy="160" r="157"><stop offset=".5" stop-color="#1a2c34" stop-opacity=".72"/><stop offset=".91" stop-color="#54cfc0" stop-opacity=".27"/><stop offset="1" stop-color="#62efde" stop-opacity=".82"/></radialGradient>
          <radialGradient id="${prefix}-rose" gradientUnits="userSpaceOnUse" cx="160" cy="160" r="157"><stop offset=".48" stop-color="#471d33" stop-opacity=".56"/><stop offset=".87" stop-color="#ffe1da" stop-opacity=".6"/><stop offset="1" stop-color="#f56896" stop-opacity=".9"/></radialGradient>
          </defs></svg>`
}

function wheelSectors(dial, buttons, hover, activate) {
    const turn = 2 * Math.PI / buttons.length,
        half = turn / 2 - .019;
    const pt = (t, r) => [160 + Math.sin(t) * r, 160 - Math.cos(t) * r].join(" ");
    const face = dial.querySelector("svg");
    return buttons.map((button, i) => {
        const a = i * turn,
            lo = a - half,
            hi = a + half;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M" + pt(lo, 157) + " A157 157 0 0 1 " + pt(hi, 157) + " L" + pt(hi, 81) + " A81 81 0 0 0 " + pt(lo, 81) + "Z");
        face.append(path);
        button.style.left = 50 + Math.sin(a) * 37.4 + "%";
        button.style.top = 50 - Math.cos(a) * 37.4 + "%";
        button.onclick = path.onclick = () => activate(i);
        button.onpointerenter = path.onpointerenter = () => hover(i);
        return path
    })
}

function wheelIndex(x, y, count, deadZone = 14) {
    return Math.hypot(x, y) < deadZone ? -1 : (Math.round(Math.atan2(x, -y) * count / (2 * Math.PI)) + count) % count
}

function wheelMotion(count) {
    let x = 0,
        y = 0;
    return {
        reset() {
            x = y = 0
        },
        move(dx, dy) {
            x += dx;
            y += dy;
            const len = Math.hypot(x, y);
            if (len > 105) {
                x *= 105 / len;
                y *= 105 / len
            }
            return wheelIndex(x, y, count)
        }
    }
}
var people = new Map(cast.map(p => [p.id, p]));
var label = id => people.get(id) ? .name ? ? "Waiting";
var set = (el, value) => {
    if (el.textContent !== value) el.textContent = value
};
var colors = ["#ff756b", "#63c2ff"];

function captureRadar(ctx, v, focus, ox, oz, k, w, h, large) {
    const c = v.capture;
    if (!c) return;
    const me = v.bodies[focus];
    if (!me) return;
    ctx.save();
    c.zones.forEach((zone, team) => {
        let x = ox + zone.x * k,
            y = oz + zone.z * k;
        const edge = x < 9 || y < 9 || x > w - 9 || y > h - 9;
        if (edge) {
            const px = ox + me.x * k,
                py = oz + me.z * k;
            const d = Math.max(1, Math.abs(x - px) / (w / 2 - 12), Math.abs(y - py) / (h / 2 - 12));
            x = px + (x - px) / d;
            y = py + (y - py) / d
        }
        ctx.beginPath();
        ctx.arc(x, y, edge ? 9 : zone.radius * k, 0, Math.PI * 2);
        ctx.strokeStyle = colors[team];
        ctx.lineWidth = large ? 4 : 2;
        ctx.fillStyle = colors[team] + (edge ? "ee" : "52");
        ctx.fill();
        ctx.stroke();
        ctx.font = "800 " + (large ? 21 : 14) + "px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const letter = (team ? "B" : "A") + (v.map === "bank" && Math.abs(me.y - zone.y) > 1.9 ? zone.y > me.y ? " \u2191" : " \u2193" : "");
        ctx.fillStyle = "#101923";
        ctx.fillText(letter, x, y + 1);
        ctx.fillStyle = "#fff";
        ctx.fillText(letter, x, y)
    });
    for (const b of Object.values(v.bodies))
        if (b.captive) {
            const x = ox + b.x * k,
                y = oz + b.z * k;
            ctx.lineWidth = 3;
            ctx.strokeStyle = "#ffdc82";
            ctx.strokeRect(x - 7, y - 7, 14, 14)
        }
    ctx.restore()
}

function mountCapture(hud, controls) {
    const root = document.createElement("div");
    root.className = "cap";
    root.hidden = true;
    root.innerHTML = `<section class="cap-card">
    <div class="cap-role"></div>
    <div class="cap-photo"><img alt="Assigned target"><div><small></small><strong></strong><span></span></div></div>
    <div class="cap-progress"><i></i></div>
  </section>
  <div class="cap-round"></div>
  <div class="cap-event" role="status"></div>
  <button class="cap-interact" type="button"><kbd></kbd><b></b></button>
  <div class="cap-status"></div>`;
    hud.append(root);
    const el = q => root.querySelector(q),
        img = el("img"),
        role = el(".cap-role"),
        tag = el("small"),
        who = el("strong"),
        tip = el("span");
    const action = el("button"),
        hint = el("b"),
        key = el("kbd"),
        round = el(".cap-round"),
        notice = el(".cap-event"),
        bar = el("i"),
        status = el(".cap-status");
    action.onpointerdown = e => {
        e.preventDefault();
        action.setPointerCapture(e.pointerId);
        controls.holdCapture(true)
    };
    action.onpointercancel = action.onlostpointercapture = action.onpointerup = () => controls.holdCapture(false);
    action.onkeydown = e => {
        if (["Space", "Enter"].includes(e.code) && !e.repeat) controls.holdCapture(true)
    };
    action.onkeyup = () => controls.holdCapture(false);
    action.onblur = controls.cancelHold;
    let lastEvent = "",
        lastRound = "";
    return s => {
        const v = s ? .circuit,
            c = v ? .capture;
        root.hidden = !c || s.kind !== "round" || !!arenaLook.panel;
        hud.classList.toggle("capture-mode", !!c);
        if (root.hidden) return;
        const t = v.time,
            id = s.me ? .id,
            me = v.bodies[id],
            team = me ? .team ? ? v.bodies[arenaLook.follow] ? .team ? ? 0;
        const target = c.targets[c.attack],
            rival = v.bodies[target],
            attacking = c.attack === team,
            zone = c.zones[team];
        const defending = !!me && target === id,
            home = me && inZone(me, zone),
            returning = me ? .captive;
        const lock = c.resume > t || s.now < v.go;
        const token = s.epoch + "/" + s.serial + "/" + c.round;
        root.style.setProperty("--team", colors[team]);
        set(role, me ? (team ? "B  /  BLUE" : "A  /  RED") + (attacking ? "    \u2022    ATTACK" : "    \u2022    DEFEND") : "SPECTATING");
        set(round, (mapNames[v.map] ? ? "Gully Clash").toUpperCase() + "   \xB7   " + (c.resume > t ? "START IN " + Math.ceil(c.resume - t) : "ROUND " + c.round + " / " + maxTurns));
        if (img.dataset.actor !== (target ? ? "")) {
            img.dataset.actor = target ? ? "";
            img.hidden = !target;
            if (target) img.src = people.get(target).portrait;
            else img.removeAttribute("src")
        }
        set(tag, !attacking ? defending ? "YOU\u2019RE MARKED" : rival ? .carrier ? "RESCUE" : "PROTECT" : returning ? "CARRYING" : rival ? .carrier ? "ESCORT" : "CAPTURE");
        set(who, label(target));
        const dist = me ? Math.round(Math.hypot(me.x - zone.x, me.z - zone.z)) : 0;
        const soloDefense = defending && !Object.entries(v.bodies).some(([other, b]) => other !== id && b.team === team && !b.away);
        const level = v.map === "bank" ? (zone.y > 2 ? "Upper" : "Ground") + " floor" : "Home";
        const task = !rival ? "Waiting for opponent" : me ? .carrier ? soloDefense ? "Hang on until escape" : "Teammates can free you" : returning ? home ? "Hold to deliver" : level + " \xB7 " + dist + " m" : !attacking ? defending ? me.stun > t ? soloDefense ? "Waiting to respawn" : "Teammates can revive you" : "Stay out of reach" : rival.carrier ? "Stop the carrier" : rival.stun > t ? "Get close to rescue" : "Keep them safe" : rival.carrier ? "Protect your carrier" : rival.stun > t ? "Down \xB7 get close" : "Down the target, then lift";
        set(tip, task);
        const stun = me ? .stun > t,
            held = me ? .carrier,
            down = stun || held,
            carrier = v.bodies[held];
        const remaining = Math.max(0, (held ? carrier ? .escapeAt : returning ? me.escapeAt : me ? .stun) - t);
        const time = held || returning ? carrySeconds(v.map) : stunTime;
        bar.style.transform = "scaleX(" + (down || returning ? Math.min(1, remaining / time) : 1) + ")";
        const option = lock ? null : captureAction(c, v.bodies, id, t, v.map, v.doors);
        action.hidden = !option;
        if (option) {
            set(key, shortcut("arenaDoor") || shortcut("capture"));
            action.style.setProperty("--held", (me.hold ? Math.min(1, Math.max(0, (t - me.hold.start) / holdSeconds)) * 100 : 0) + "%");
            set(hint, "Hold  \xB7  " + {
                lift: "Pick up",
                rescue: "Rescue",
                deliver: "Deliver  +1",
                drop: "Drop"
            }[option.kind]);
            action.classList.toggle("inside", option.kind === "deliver")
        }
        set(status, held ? "Captured  \xB7  Free in " + Math.ceil(remaining) + "s" : stun ? "Down  \xB7  Respawn in " + remaining.toFixed(1) + "s" : me ? .dropAt ? "Dropping\u2026" : returning && !home ? "Return to " + teamNames[team] + "  \xB7  " + Math.ceil(remaining) + "s" : attacking && !option && rival ? .stun > t ? "Move closer to pick up" : "");
        const e = c.event,
            eventKey = token + "/" + (e ? .seq ? ? 0);
        if (lastEvent !== eventKey) {
            lastEvent = eventKey;
            notice.hidden = true;
            const fresh = e && t - e.at < 1.75;
            const text = fresh ? e.type === "held" ? teamNames[e.team] + " held  \xB7  Switch sides" : e.type === "delivery" ? teamNames[e.team] + " scored  +1  \xB7  Switch sides" : e.type === "escape" ? label(e.id) + " escaped" : label(e.id) + " rescued " + label(e.other) : lastRound !== token && t < 1 ? attacking ? "Capture the target" : "Protect the target" : "";
            if (text) {
                set(notice, text);
                notice.hidden = false;
                notice.animate([{
                    opacity: 0,
                    transform: "translate(-50%,6px)"
                }, {
                    opacity: 1,
                    offset: .1
                }, {
                    opacity: 1,
                    offset: .78
                }, {
                    opacity: 0,
                    transform: "translate(-50%,-3px)"
                }], {
                    duration: 1600,
                    fill: "both"
                })
            }
        }
        if (lastRound !== token) {
            lastRound = token;
            el(".cap-card").animate([{
                opacity: .2,
                transform: "translateX(-12px)"
            }, {
                opacity: 1,
                transform: "none"
            }], {
                duration: 245,
                easing: "ease-out"
            })
        }
    }
}
var housePlan;
var radar;
var atlas;
var previous = -100;
var village;
var dockPlan;
var bankPlans = [];

function plan(map, level) {
    if (map === "house") {
        if (housePlan) return housePlan;
        const c = document.createElement("canvas");
        c.width = 320;
        c.height = 210;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#768e8c";
        courtyardGrid().forEach((n, i) => {
            if (n) ctx.fillRect(i % 320, Math.floor(i / 320), 1, 1)
        });
        return housePlan = c
    }
    if (map === "bank") {
        if (bankPlans[level]) return bankPlans[level];
        const c = document.createElement("canvas");
        c.width = 301;
        c.height = 241;
        const ctx = c.getContext("2d"),
            {
                walk,
                stairs
            } = bankGrid();
        ctx.fillStyle = "#172326";
        ctx.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < walk.length; i++) {
            if (stairs[i]) ctx.fillStyle = "#c09661";
            else if (walk[i] & 1 << level) ctx.fillStyle = "#748685";
            else continue;
            ctx.fillRect(i % 301, Math.floor(i / 301), 1, 1)
        }
        return bankPlans[level] = c
    }
    if (map !== "docks") {
        if (!village) {
            village = Object.assign(new Image, {
                crossOrigin: "anonymous"
            });
            village.src = "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/village-map.png"
        }
        return village.complete && village.naturalWidth ? village : null
    }
    if (!dockPlan) {
        dockPlan = document.createElement("canvas");
        dockPlan.width = yard.x * 20;
        dockPlan.height = yard.z * 20;
        const c = dockPlan.getContext("2d");
        c.scale(10, 10);
        c.translate(yard.x, yard.z);
        c.fillStyle = "#485658";
        c.fillRect(-yard.x, -yard.z, 2 * yard.x, 2 * yard.z);
        for (const s of [-1, 1]) {
            c.fillStyle = s === 1 ? "#356c80" : "#975a40";
            c.fillRect(-yard.x, 23 * s, 44, 7 * s)
        }
        for (const b of docks) {
            c.fillStyle = b.dir ? "#d8bc84" : b.h < 1 ? "#95aca4" : "#1b292e";
            c.fillRect(b.l, b.n, b.w, b.d);
            c.strokeStyle = "#ddd5bb99";
            c.lineWidth = .11;
            c.strokeRect(b.l, b.n, b.w, b.d);
            if (b.dir) {
                c.beginPath();
                c.moveTo(b.x - 1, b.z - b.dir);
                c.lineTo(b.x, b.z + b.dir);
                c.lineTo(b.x + 1, b.z - b.dir);
                c.stroke()
            }
        }
    }
    return dockPlan
}

function drawVillageMap(v, focus, pose, angle, now) {
    if (now - previous < 40 || !pose || !radar ? .isConnected) return;
    previous = now;
    const bank = v.map === "bank",
        level = pose.y >= 2.1 ? 1 : 0;
    const image = plan(v.map, level),
        port = v.map === "docks",
        origin = gridOrigin - cell / 2;
    const [left, top, width, height] = v.map === "house" ? [-7.05, -10.05, 32, 21] : bank ? [-15.05, -12.05, 30.1, 24.1] : port ? [-yard.x, -yard.z, 2 * yard.x, 2 * yard.z] : [origin, origin, gridSize * cell, gridSize * cell];
    const large = arenaLook.panel === "map",
        canvas = large ? atlas : radar;
    const c = canvas.getContext("2d"),
        w = canvas.width,
        h = canvas.height,
        k = large ? Math.min((w - 48) / width, (h - 48) / height) : w / (bank || v.map === "house" ? 17 : 31);
    const ox = w / 2 - (large ? left + width / 2 : pose.x) * k,
        oz = h / 2 - (large ? top + height / 2 : pose.z) * k;
    c.fillStyle = "#172326";
    c.fillRect(0, 0, w, h);
    if (image) c.drawImage(image, ox + left * k, oz + top * k, width * k, height * k);
    if (v.doors) {
        c.lineCap = "round";
        c.lineWidth = large ? 6 : 3;
        for (const d of panelsFor(v.doors)) {
            if (Number(d.y > 2) !== level) continue;
            const a = hingeAngle(d, v.doors, v.time),
                u = Math.cos(a),
                w2 = Math.sin(a);
            c.strokeStyle = a ? "#7ce4ca" : "#ffcd8b";
            c.beginPath();
            c.moveTo(ox + d.x * k, oz + d.z * k);
            c.lineTo(ox + (d.x + d.dx * u + d.dz * w2) * k, oz + (d.z + d.dz * u - d.dx * w2) * k);
            c.stroke()
        }
        if (large && bank) {
            c.fillStyle = "#ede6d4";
            c.font = "700 24px system-ui";
            c.textAlign = "center";
            c.fillText(level ? "UPPER GALLERY" : "GROUND FLOOR", 384, 52)
        }
    }
    captureRadar(c, v, focus, ox, oz, k, w, h, large);
    const dot = (x, z, r, fill) => {
        c.beginPath();
        c.arc(ox + x * k, oz + z * k, r, 0, Math.PI * 2);
        c.fillStyle = fill;
        c.fill();
        c.strokeStyle = "#141b1c";
        c.lineWidth = 2;
        c.stroke()
    };
    for (const m of v.practiceMarks ? ? [])
        if (m.backAt <= v.time && (!bank || Number(m.y > 3) === level)) dot(m.x, m.z, large ? 7 : 4, "#f4c482");
    const team = v.bodies[focus] ? .team;
    for (const [id, b] of Object.entries(v.bodies))
        if (id !== focus && !b.away && b.team === team && !b.respawnAt && (!bank || Number(b.y >= 2.1) === level)) dot(b.x, b.z, large ? 8 : 5, "#8cddd7");
    c.save();
    c.translate(ox + pose.x * k, oz + pose.z * k);
    c.rotate(-angle);
    if (large) c.scale(1.55, 1.55);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 45, -Math.PI * .65, -Math.PI * .35);
    c.closePath();
    c.fillStyle = "#faf6e237";
    c.fill();
    c.beginPath();
    c.moveTo(0, -10);
    c.lineTo(6.5, 7);
    c.lineTo(0, 4);
    c.lineTo(-6.5, 7);
    c.closePath();
    c.fillStyle = "#fff5df";
    c.fill();
    c.strokeStyle = "#182020";
    c.lineWidth = 2;
    c.stroke();
    c.restore()
}

function mountVillageHud(root, controls, name) {
    const hud = document.createElement("div");
    hud.className = "village-hud";
    hud.hidden = true;
    hud.innerHTML = `<div class="village-strip"><strong class="v-blue"></strong><time></time><strong class="v-amber"></strong></div>
    <button class="bank-door-hint" hidden><kbd></kbd><span></span></button>
    <div class="clash-scope" hidden aria-hidden="true"><div><i></i></div></div>
    <div class="village-sight" aria-hidden="true"><div class="v-reticle"><i></i><i></i><i></i><i></i></div>
      <svg class="v-confirm" viewBox="0 0 40 40"><path d="M7 7l7 7m12 12 7 7M7 33l7-7m12-12 7-7"/></svg>
      <span class="v-point"></span></div>
    <div class="village-radar"><button aria-label="Open arena map"><canvas width="300" height="186"></canvas><span class="v-north">N</span></button>
      <div class="v-life" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <div class="v-vitals"><span>\u271A <b></b></span><small></small></div></div>
    <button class="village-ammo" aria-label="Choose loadout"><small></small><b></b><span class="v-charge"><i></i></span></button><span class="village-status" role="status"></span>
    <div class="v-pane" hidden>
      <section class="v-panel" hidden><header><span>GULLY CLASH</span><h2></h2><button aria-label="Close overlay">\xD7</button></header>
      <div class="v-ranks"></div><div class="v-chart"><canvas width="768" height="768" aria-label="Full map"></canvas><small></small></div></section>
      <div class="v-dial" hidden>${wheelGlass("clash")}<div class="dial-caption">LOADOUT</div>
        <div class="v-center"><span></span><b></b><small></small></div><div class="dial-pointer"></div>
        ${kits.map((k,i)=>'<button aria-label="'+k.name+'" data-slot="'+i+'"><img alt="" loading="lazy" decoding="async" src="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/clash-kit-'+i+'.png" draggable="false"><span></span></button>').join("")}
      </div></div>`;
    root.append(hud);
    const capture = mountCapture(hud, controls);
    const el = selector => hud.querySelector(selector),
        blue = el(".v-blue"),
        amber = el(".v-amber"),
        clock = el("time"),
        ammo = el(".village-ammo b"),
        type = el(".village-ammo small"),
        status = el(".village-status"),
        life = el(".v-life"),
        fill = el(".v-life i"),
        sight = el(".village-sight");
    const pane = el(".v-pane"),
        panel = el(".v-panel"),
        chart = el(".v-chart"),
        ranks = el(".v-ranks"),
        dial = el(".v-dial"),
        buttons = [...dial.querySelectorAll("button")];
    const doorHint = el(".bank-door-hint");
    doorHint.onclick = () => {
        doorHint.blur();
        controls.action("door")
    };
    const scores = root.querySelector("[data-c=scores]");
    radar = el(".village-radar canvas");
    atlas = el(".v-chart canvas");
    let state, tab = false,
        key = "",
        choice = -1,
        lastRows = "",
        token = "";
    const cursor = wheelMotion(buttons.length);
    const sectors = wheelSectors(dial, buttons, i => {
        if (!key) highlight(i)
    }, i => {
        highlight(i);
        close(true)
    });

    function highlight(i) {
        choice = i;
        const slot = state ? .circuit.bodies[state.me ? .id] ? .slot ? ? 0;
        for (let j = 0; j < 3; j++) {
            sectors[j].classList.toggle("lit", i === j);
            buttons[j].classList.toggle("lit", i === j);
            sectors[j].classList.toggle("current", j === slot);
            buttons[j].setAttribute("aria-pressed", String(j === slot));
            const b = state.circuit.bodies[state.me.id],
                remaining = j === slot ? b.ammo : b.reserve ? .[j] ? ? kits[j].capacity;
            buttons[j].querySelector("span").textContent = remaining + " / " + kits[j].capacity
        }
        const selected = i < 0 ? slot : i;
        el(".v-center span").textContent = "0" + (selected + 1) + "   /   03";
        el(".v-center b").textContent = kits[selected].name;
        el(".v-center small").textContent = selected === slot ? "Equipped" : key ? "Release to equip" : "Tap to equip";
        el(".dial-pointer").hidden = i < 0;
        el(".dial-pointer").style.transform = "rotate(" + selected * 120 + "deg)"
    }

    function close(commit = false) {
        if (!arenaLook.panel) return false;
        const slot = choice,
            apply = commit && arenaLook.panel === "wheel" && slot >= 0;
        arenaLook.panel = "";
        pane.hidden = true;
        tab = false;
        key = "";
        choice = -1;
        scores.setAttribute("aria-expanded", "false");
        if (apply) controls.choose(slot);
        return true
    }

    function rows() {
        const v = state.circuit,
            entries = Object.entries(v.bodies).sort((a, b) => a[1].team - b[1].team || b[1].score - a[1].score || a[1].falls - b[1].falls);
        const id = entries.map(([id2, b]) => [id2, b.team, b.score, b.falls, b.rescues, b.eliminations, b.carrier, b.captive].join("/")).join("|");
        if (lastRows === id) return;
        lastRows = id;
        ranks.replaceChildren();

        function row(title, a, b, style, elims) {
            const r = document.createElement("div");
            r.className = style;
            for (const val of v.capture ? [title, a, elims, b] : [title, a, b]) {
                const label2 = document.createElement("span");
                label2.textContent = val;
                r.append(label2)
            }
            ranks.append(r)
        }
        let team = -1;
        for (const [id2, b] of entries) {
            if (team !== b.team) {
                team = b.team;
                row(v.capture ? teamNames[team] + "  \xB7  " + v.teamScores[team] : v.practiceMarks ? "Solo practice" : team ? "Amber" : "Blue", v.capture ? "Caps" : v.practiceMarks ? "Hits" : "Score", v.capture ? "Saves" : "Falls", "v-team t" + team, "KOs")
            }
            row(name(id2) + (id2 === state.me ? .id ? "  \xB7  You" : v.capture && state.roster ? .some(p => p.id === id2 && p.bot) ? "  \xB7  AI" : ""), b.score, v.capture ? b.rescues : b.falls, id2 === state.me ? .id ? "me" : "", b.eliminations ? ? 0)
        }
    }

    function show(mode, code = "") {
        if (hud.hidden || document.querySelector("dialog[open]")) return;
        const current = arenaLook.panel;
        close();
        if (current === mode) return;
        const v = state.circuit;
        if (mode === "wheel" && (!v.bodies[state.me ? .id] || v.bodies[state.me.id].respawnAt || v.capture && busy(v.bodies[state.me.id], v.time))) return;
        controls.cancelHold();
        arenaLook.panel = mode;
        pane.hidden = false;
        key = code;
        cursor.reset();
        panel.hidden = mode === "wheel";
        dial.hidden = !panel.hidden;
        chart.hidden = mode !== "map";
        ranks.hidden = mode !== "scores";
        scores.setAttribute("aria-expanded", String(mode === "scores"));
        arenaLook.zoom = false;
        if (mode === "wheel") {
            controls.use(false);
            highlight(-1)
        } else {
            el(".v-panel h2").textContent = (v.map === "house" ? "The Workshop" : v.map === "bank" ? "Rotunda Bank" : v.map === "docks" ? "Dockyard" : "Canal Village") + (mode === "scores" ? "  /  Standings" : "");
            el(".v-chart small").textContent = v.practiceMarks ? "\u25B2  You      \u2022  Practice targets" : "\u25B2  You      \u2022  Teammates";
            if (mode === "scores") {
                lastRows = "";
                rows()
            }
            controls.use(false)
        }
    }
    el(".v-panel button").onclick = () => close();
    el(".village-radar button").onclick = e => {
        e.currentTarget.blur();
        show("map")
    };
    el(".village-ammo").onclick = e => {
        e.currentTarget.blur();
        show("wheel")
    };
    pane.onclick = e => {
        if (e.target === pane || e.target === atlas || e.target.closest(".v-center")) close()
    };
    window.addEventListener("keydown", e => {
        if (hud.hidden || reservedChord(e) || document.querySelector("dialog[open]") || e.target.closest ? .("input,select,textarea,[contenteditable=true]")) return;
        const mode = e.code === "Tab" ? "scores" : matchesKey("arenaMap", e.code) ? "map" : matchesKey("kitWheel", e.code) ? "wheel" : "";
        if (!mode) return;
        e.preventDefault();
        if (e.repeat) return;
        show(mode, mode === "wheel" ? e.code : "");
        tab = mode === "scores" && arenaLook.panel === "scores"
    });
    window.addEventListener("keyup", e => {
        if (tab && e.code === "Tab") close();
        if (key && e.code === key) close(true)
    });
    document.addEventListener("mousemove", e => {
        if (arenaLook.panel !== "wheel") return;
        let i;
        if (key) i = cursor.move(e.movementX, e.movementY);
        else {
            const rect = dial.getBoundingClientRect();
            i = wheelIndex(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2, buttons.length)
        }
        if (i !== choice) highlight(i)
    });
    window.addEventListener("blur", () => close());
    window.addEventListener("game-menu-open", () => close());
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) close()
    });
    const ticks = el(".v-reticle"),
        cross = el(".v-confirm"),
        point = el(".v-point"),
        charge = el(".v-charge i");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    function effect(event, b) {
        if (event === "fire") {
            if (!reduced.matches) ticks.animate([{
                transform: "scale(" + (b.slot === 2 ? 1.9 : b.slot === 1 ? 1.38 : 1.58) + ")"
            }, {
                transform: "scale(1)"
            }], {
                duration: b.slot === 1 ? 114 : 200,
                easing: "ease-out"
            })
        } else if (event === "score" || event === "delivery" || event === "hit") {
            const score = event !== "hit";
            cross.style.color = score ? "#ffce7e" : "#fff";
            cross.animate([{
                opacity: 1,
                transform: reduced.matches ? "none" : "scale(1.24)"
            }, {
                opacity: 1,
                transform: "scale(.86)",
                offset: .39
            }, {
                opacity: 0,
                transform: "scale(.91)"
            }], {
                duration: score ? 340 : 210
            });
            if (score) {
                point.textContent = event === "delivery" ? "Delivered" : state.circuit.capture ? "Knockout" : state.circuit.practiceMarks ? "+1" : "Elimination";
                point.animate([{
                    opacity: 1
                }, {
                    opacity: 1,
                    offset: .57
                }, {
                    opacity: 0,
                    transform: reduced.matches ? "none" : "translateY(-5px)"
                }], {
                    duration: 660
                })
            }
        }
    }

    function update(s) {
        state = s;
        const v = s ? .circuit;
        hud.hidden = v ? .key !== "village" || s.kind !== "round";
        capture(s);
        if (hud.hidden) {
            close();
            token = "";
            return
        }
        const round = s.epoch + "/" + s.serial;
        if (token !== round) {
            close();
            token = round;
            arenaLook.impulse = 0;
            for (const fx of sight.getAnimations({
                    subtree: true
                })) fx.cancel()
        }
        const b = v.bodies[s.me ? .id],
            solo = !!v.practiceMarks,
            t = v.time;
        const door = v.doors && s.now >= v.go ? nearbyDoor(b, v.doors, t) : null;
        doorHint.hidden = !door || !!arenaLook.panel || !!(b ? .respawnAt || b ? .carrier || b ? .stun > t || b ? .dropAt);
        if (door) {
            const clear = !!doorMotion(door, b, v.doors, v.bodies);
            doorHint.disabled = !clear;
            doorHint.firstElementChild.textContent = shortcut("arenaDoor");
            doorHint.lastElementChild.textContent = clear ? v.doors ? .[door.group] ? .to ? "Close door" : "Open door" : "Clear the doorway"
        }
        if (arenaLook.panel === "scores") rows();
        if (arenaLook.panel === "wheel" && (!b || b.respawnAt || v.capture && busy(b, t))) close();
        blue.textContent = solo ? "Solo" : v.teamScores[0];
        amber.textContent = solo ? String(b ? .score ? ? 0) : v.teamScores[1];
        blue.setAttribute("aria-label", solo ? "Solo practice" : (v.capture ? "Red team " : "Blue team ") + v.teamScores[0]);
        amber.setAttribute("aria-label", solo ? "Targets hit" : (v.capture ? "Blue team " : "Amber team ") + v.teamScores[1]);
        hud.classList.toggle("range", solo);
        blue.classList.toggle("your-team", !solo && b ? .team === 0);
        amber.classList.toggle("your-team", !solo && b ? .team === 1);
        const left = Math.max(0, Math.ceil(v.capture ? v.capture.deadline - Math.max(v.time, v.capture.resume) : (s.until - Math.max(s.now, v.go)) / 1e3));
        clock.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
        const down = (b ? .respawnAt ? ? 0) > t,
            reloading = (b ? .reloadAt ? ? 0) > t,
            kit = kits[b ? .slot ? ? 0];
        status.textContent = down ? "Eliminated  \xB7  Respawn in " + Math.ceil(b.respawnAt - t) + "s" : reloading ? "Reloading" : "";
        const blocked = !!(b && v.capture && (busy(b, t) || v.capture.resume > t));
        el(".village-ammo").hidden = !b || blocked;
        el(".v-vitals").hidden = !b;
        type.textContent = b ? shortcut("kitWheel") + "   /   " + kit.name.toUpperCase() : "";
        ammo.textContent = b ? String(b.ammo).padStart(2, "0") + " / " + kit.capacity : "";
        el(".v-vitals b").textContent = b ? .hp ? ? 0;
        el(".v-vitals small").textContent = shortcut("arenaMap") + "  MAP";
        life.hidden = !b;
        life.setAttribute("aria-valuenow", b ? .hp ? ? 0);
        fill.style.width = (b ? .hp ? ? 0) + "%";
        const scope = !!(b && b.slot === 2 && arenaLook.zoom && !reloading && !down && !blocked && !arenaLook.panel && s.now >= v.go);
        el(".clash-scope").hidden = !scope;
        sight.classList.toggle("scoped", scope);
        sight.hidden = !b || down || blocked || v.go > s.now || !!arenaLook.panel;
        if (b) {
            const gap = arenaLook.zoom ? 3 : b.act === "jump" ? 10 : (b.crouched ? 4 : 5) + Math.min(4, Math.round(b.speed * .85));
            ticks.style.setProperty("--gap", gap + "px");
            ticks.style.opacity = reloading ? ".25" : "1";
            const amount = reloading ? Math.max(0, 1 - (b.reloadAt - t) / kit.refill) : b.ammo / kit.capacity;
            charge.style.transform = "scaleX(" + amount + ")";
            charge.style.background = reloading ? "#91e7cc" : amount <= .25 ? "#ff9076" : "#ffcf8a"
        }
        hud.classList.toggle("hurt", !!b && t - b.lastHitAt < .22);
        hud.classList.toggle("v-low", !!b && b.hp <= 30)
    }
    return Object.assign(update, {
        close,
        effect,
        scores: () => show("scores")
    })
}
export {
    stickAxes,
    arenaLook,
    circuitControls,
    wheelGlass,
    wheelSectors,
    wheelMotion,
    drawVillageMap,
    mountVillageHud,
    circuitReplay,
    yieldDuringLoad,
    mountLoadingScreen
};