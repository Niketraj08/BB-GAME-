var loadLimits = [2, 5, 10, 15, 20, 30, 45, 60, 90, 120];
var loads = ["house", "match", "ascent"];
var frameViews = ["house", "match", "ascent"];
var milestones = [10, 30, 60, 100, 200, 400, 600, 800, 1e3];
var inputKinds = ["touch", "pointer"];
var frameBands = ["under20", "under30", "under45", "under60", "fast"];
var actionLabels = {
    jump: "Jump",
    station: "Use station",
    buzz: "Buzzer",
    sit: "Sit",
    hug: "Hug",
    kiss: "Kiss",
    "bed-five": "High five",
    spar: "Spar",
    door: "Door",
    expression: "Expression",
    "closet-open": "Open closet",
    "closet-wear": "Change outfit"
};
var houseActions = Object.keys(actionLabels);
var micSignals = ["attempt", "ready", "denied", "missing", "lost", "error"];
var faultTypes = {
    network: "Network request",
    permission: "Permission denied",
    storage: "Browser storage",
    cancel: "Cancelled",
    graphics: "Graphics",
    decode: "Data or media decoding",
    type: "Type error",
    missing: "Null or undefined access",
    method: "Unsupported method",
    module: "Module import",
    reference: "Missing reference",
    range: "Out of range",
    other: "Other"
};
var faultViews = {
    houseLoad: "Entering house",
    matchLoad: "Entering match",
    ascentLoad: "Entering Chained Together",
    house: "House",
    match: "Match",
    ascent: "Chained Together",
    dialogue: "House conversation",
    menu: "Menus / other"
};
var signals = new Set([...Object.keys(faultTypes).map(k => "fault." + k), ...Object.keys(faultViews).map(k => "affected." + k), "error.script", "error.promise", "error.gpu", "error.restored", "error.asset", "login.inviteError", "ai.script", "ai.announced", "ai.scheduled", "ai.gap", "ai.suspended", "voice.rtc", "voice.failed", "voice.relay", "voice.ms", "voice.relayDrop", "climb.solo", "climb.squad", "climb.reset", "climb.reconnect", "climb.finish", "climb.error", "climb.fall", "climb.invite", "climb.leave", ...milestones.map(n => "climb.m" + n), ...["ai", "voice", "defence"].flatMap(k => micSignals.map(m => k + "." + m)), ...houseActions.map(k => "act." + k), ...loads.flatMap(k => ["start", "fail", "abandon", "slow", ...loadLimits].map(n => "load." + k + "." + n)), ...inputKinds.flatMap(i => frameViews.flatMap(v => [...frameBands, "stall"].map(n => "fps." + i + "." + v + "." + n)))]);
var pending = new Map;

function playbackSignals() {
    let active = false,
        until = null,
        gap = false;
    return {
        start(running) {
            active = true;
            until = null;
            gap = false;
            countSignal("ai.announced");
            if (!running) countSignal("ai.suspended")
        },
        chunk(now, next) {
            if (!active) return;
            if (until === null) countSignal("ai.scheduled");
            else if (!gap && now - until > .08) {
                countSignal("ai.gap");
                gap = true
            }
            until = next
        },
        stop() {
            active = false
        }
    }
}
var micAt = null;

function transmitting(enabled, now = performance.now()) {
    if (micAt !== null) countSignal("voice.ms", Math.round(now - micAt));
    micAt = enabled ? now : null
}

function countSignal(name, value = 1) {
    if (!signals.has(name) || !Number.isSafeInteger(value) || value <= 0) return;
    pending.set(name, Math.min(name === "voice.ms" ? 12e4 : 99, (pending.get(name) || 0) + value))
}

function takeSignals() {
    if (micAt !== null) transmitting(true);
    const parts = [];
    for (const [name, n] of pending) {
        parts.push(name + "=" + n);
        pending.delete(name);
        if (parts.length >= 32) break
    }
    return parts.join(",")
}
var scene;
var screen = "away";
var device = "pointer";
var last = 0;
var since = 0;
var frames = 0;
var inDialogue = false;
var affected = new Set;

function reportFault(channel, reason) {
    if (channel !== "script" && channel !== "promise") return;
    countSignal("error." + channel);
    const view = scene ? scene.kind + "Load" : inDialogue ? "dialogue" : screen === "away" ? "menu" : screen;
    if (!affected.has(view)) {
        affected.add(view);
        countSignal("affected." + view)
    }
    let type = "other";
    try {
        const {
            name,
            message
        } = reason ? ? {};
        const text = typeof message === "string" ? message.slice(0, 300) : "";
        if (name === "AbortError") type = "cancel";
        else if (["NetworkError", "TimeoutError"].includes(name) || /failed to fetch|load failed|networkerror|network request failed|failed to load module/i.test(text)) type = "network";
        else if (/webgl|graphics context|shader|framebuffer/i.test(text)) type = "graphics";
        else if (name === "QuotaExceededError" || /localStorage|sessionStorage|indexedDB/i.test(text)) type = "storage";
        else if (["SecurityError", "NotAllowedError"].includes(name)) type = "permission";
        else if (["SyntaxError", "EncodingError", "DataError"].includes(name)) type = "decode";
        else if (name === "TypeError") {
            type = /dynamic.*import|module script|importing a module/i.test(text) ? "module" : /not a function|not callable|is not a constructor/i.test(text) ? "method" : /null|undefined|cannot read propert/i.test(text) ? "missing" : "type"
        } else if (name === "ReferenceError") type = "reference";
        else if (name === "RangeError") type = "range"
    } catch {}
    countSignal("fault." + type)
}

function sampleScreen(key, touch) {
    inDialogue = key === "dialogue";
    device = touch ? "touch" : "pointer";
    const view = ["solo", "house"].includes(key) ? "house" : ["ascent", "squad"].includes(key) ? "ascent" : ["home", "rooms", "queue", "chat", "results", "settings", "leaderboard", "social", "wardrobe", "ascentmenu", "dialogue", "loading", "away", "spectate", "ascentload"].includes(key) ? "away" : "match";
    if (view !== screen) {
        screen = view;
        last = 0
    }
}

function sampleFrame(t) {
    if (screen === "away") return;
    if (!last || t <= last || t - last > 5e3) {
        since = last = t;
        frames = 0;
        return
    }
    if (t - last >= 200) countSignal("fps." + device + "." + screen + ".stall");
    last = t;
    frames++;
    if (t - since < 5e3) return;
    const fps = 1e3 * frames / (t - since);
    countSignal("fps." + device + "." + screen + "." + frameBands[fps < 20 ? 0 : fps < 30 ? 1 : fps < 45 ? 2 : fps < 59 ? 3 : 4]);
    since = t;
    frames = 0
}

function beginLoad(kind, now = performance.now()) {
    if (!loads.includes(kind)) return;
    if (scene ? .kind === kind) return;
    endLoad("abandon");
    scene = {
        kind,
        now
    };
    countSignal("load." + kind + ".start")
}

function endLoad(outcome = "ready", now = performance.now()) {
    if (!scene) return;
    const bucket = outcome === "ready" ? loadLimits.find(n => now - scene.now <= n * 1e3) ? ? "slow" : outcome;
    countSignal("load." + scene.kind + "." + bucket);
    scene = null
}

function micIssue(error) {
    const code = error ? .name;
    return code === "NotAllowedError" || code === "SecurityError" ? "denied" : code === "NotFoundError" || code === "OverconstrainedError" ? "missing" : "error"
}

function micError(prefix, error) {
    countSignal(prefix + "." + micIssue(error))
}
export {
    milestones,
    houseActions,
    micSignals,
    playbackSignals,
    transmitting,
    countSignal,
    takeSignals,
    reportFault,
    sampleScreen,
    sampleFrame,
    beginLoad,
    endLoad,
    micError
};