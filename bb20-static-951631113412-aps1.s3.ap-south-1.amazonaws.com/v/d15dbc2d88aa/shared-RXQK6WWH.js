import {
    deviceStore
} from "./shared-IP4JDAJU.js";
var qualityNames = {
    auto: "Auto",
    low: "Low",
    medium: "Medium",
    high: "High",
    "extra-high": "Extra High"
};
var tiers = ["low", "medium", "high", "extra-high"];

function graphicsMode(value) {
    if (value === "native") return "high";
    if (value === "extreme") return "extra-high";
    return typeof value === "string" && Object.hasOwn(qualityNames, value) ? value : "auto"
}
var settingKey = "bb20-settings-v1";

function savedGraphics() {
    const saved = deviceStore.json(settingKey, {});
    return graphicsMode(saved ? .renderMode ? ? deviceStore.getItem("bb20-render-mode"))
}

function saveGraphics(mode) {
    const saved = deviceStore.json(settingKey, {});
    deviceStore.setItem(settingKey, JSON.stringify({ ...saved,
        renderMode: graphicsMode(mode)
    }))
}

function startingTier({
    touch = false,
    gpu = "",
    memory = 0,
    cores = 0,
    maxSide = 8192
}) {
    if (/swiftshader|llvmpipe|software rasterizer|microsoft basic render|softpipe/i.test(gpu) || maxSide < 4096 || memory > 0 && memory <= 2 || cores > 0 && cores <= 2) return "low";
    if (/adreno\D*(?:[345]\d\d|6[01]\d)\b|mali[- ]?(?:t\d+|g(?:3[12]|5[12]))\b|powervr ge/i.test(gpu)) return "low";
    if (maxSide < 8192 || cores > 0 && cores <= 4 || memory > 0 && memory <= 4) return touch && cores > 0 && cores <= 4 && memory > 0 && memory < 4 ? "low" : "medium";
    if (!touch && /rtx\s*[345]0[789]0|radeon.*rx\s*[679][89]\d0|apple m[2-9] (?:max|ultra)/i.test(gpu)) return "extra-high";
    if (/adreno\D*[78]\d\d\b|immortalis|mali[- ]?g[789]\d\d\b|apple (?:m[1-9]|a1[6-9])|geforce (?:rtx|gtx 1[06])|radeon.*rx\s*\d|intel.*arc/i.test(gpu)) return "high";
    return "medium"
}
var detected;

function inspectGraphics(gl, touch, nav, capabilities) {
    let gpu = "",
        maxSide = 4096,
        filter = 1;
    try {
        maxSide = capabilities ? .maxTextureSize || gl.getParameter(gl.MAX_TEXTURE_SIZE) || maxSide;
        maxSide = Math.min(maxSide, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || maxSide);
        const dims = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
        if (dims ? .[0] && dims[1]) maxSide = Math.min(maxSide, dims[0], dims[1]);
        filter = capabilities ? .getMaxAnisotropy ? .() || 1;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        gpu = gl.getParameter(ext ? .UNMASKED_RENDERER_WEBGL ? ? gl.RENDERER) || ""
    } catch {}
    const tier = startingTier({
        touch,
        gpu,
        maxSide,
        memory: nav ? .deviceMemory,
        cores: nav ? .hardwareConcurrency
    });
    return {
        tier,
        maxSide,
        filter
    }
}

function detectGraphics(renderer, touch, nav = globalThis.navigator) {
    const result = inspectGraphics(renderer.getContext(), touch, nav, renderer.capabilities);
    detected = result.tier;
    return result
}

function previewGraphics() {
    if (detected) return detected;
    let gl;
    try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        gl = canvas.getContext("webgl2", {
            powerPreference: "high-performance",
            antialias: false
        });
        if (gl) detected = inspectGraphics(gl, matchMedia("(pointer:coarse)").matches, navigator).tier
    } catch {} finally {
        try {
            gl ? .getExtension("WEBGL_lose_context") ? .loseContext()
        } catch {}
    }
    return detected
}

function requestedTier(mode, device) {
    const key2 = graphicsMode(mode);
    return key2 === "auto" ? device.tier : key2
}

function compactGraphics(touch, tier) {
    return tier === "low" || touch && tier === "medium"
}

function antialiasGraphics(touch, mode) {
    return mode !== "low" && (!touch || mode === "high" || mode === "extra-high")
}

function graphicsProfile(touch, tier, house, device) {
    const i = Math.max(0, tiers.indexOf(tier));
    const pixels = touch ? [49e4, house ? 85e4 : 125e4, 178e4, 322e4] : [104e4, 2304e3, 38e5, 84e5];
    const ratio = touch ? [1, house ? 1.5 : 1.75, 2.15, 3] : [1, 1.5, 2, 3];
    return {
        tier,
        pixels: pixels[i],
        ratio: ratio[i],
        scale: [.78, 1, 1.25, 2][i],
        shadow: Math.min(device.maxSide, (touch ? [512, 1024, 1536, 2048] : [768, 1536, 2048, 4096])[i]),
        shadowMs: [1e3 / 12, touch ? 1e3 / 24 : 1e3 / 32, 1e3 / 45, 0][i],
        mirror: Math.min(device.maxSide, (touch ? [256, 512, 768, 1024] : [384, 768, 1024, 1536])[i]),
        filter: Math.min(device.filter, [1, 4, 8, 16][i])
    }
}

function sizeShadow(shadow, size) {
    if (shadow.mapSize.x === size && shadow.mapSize.y === size) return;
    shadow.map ? .dispose();
    shadow.map = null;
    shadow.mapPass ? .dispose();
    shadow.mapPass = null;
    shadow.mapSize.set(size, size);
    shadow.needsUpdate = true
}

function installShadowQuality(renderer, budget) {
    const map = renderer.shadowMap;
    const draw = map.render;
    map.render = function(lights, world, view) {
        for (const light of lights) {
            if (light.isDirectionalLight && light.shadow) sizeShadow(light.shadow, budget.profile.shadow)
        }
        return draw.call(this, lights, world, view)
    }
}
var key = "bb20-microphone";
var selected;

function microphoneId() {
    if (selected === void 0) {
        try {
            selected = localStorage.getItem(key) || ""
        } catch {
            selected = ""
        }
    }
    return selected
}

function selectMicrophone(id) {
    selected = id;
    try {
        if (id) localStorage.setItem(key, id);
        else localStorage.removeItem(key)
    } catch {}
    window.dispatchEvent(new Event("microphone-change"))
}
var missingMic = "Selected mic unavailable. Choose another in Settings \u2192 Audio.";
async function openMicrophone(extra = {}, id = microphoneId()) {
    const audio = {
        echoCancellation: true,
        noiseSuppression: true,
        ...extra
    };
    if (id) audio.deviceId = {
        exact: id
    };
    try {
        return await navigator.mediaDevices.getUserMedia({
            audio,
            video: false
        })
    } catch (error) {
        if (id && ["OverconstrainedError", "NotFoundError"].includes(error.name)) throw Error(missingMic);
        throw error
    }
}
var mixDefaults = {
    music: 58,
    effects: 85,
    ambience: 65
};
var levels = { ...mixDefaults
};
var mixers = new WeakMap;

function applyMix(values) {
    for (const key2 in mixDefaults) {
        const value = values[key2];
        levels[key2] = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : mixDefaults[key2]
    }
    globalThis.window ? .dispatchEvent(new Event("game-mix-change"))
}
var slices = {
    count: [.08, .42],
    go: [.58, 1.18],
    mark: [1.84, .68],
    hit: [2.6, .54],
    power: [3.22, .8],
    vote: [4.1, .36],
    coronation: [4.54, 1.26],
    finish: [5.88, 2.98],
    buzz: [8.94, 1.56],
    vault: [10.58, .38],
    drift: [11.04, .74],
    pass: [11.86, .43],
    blast: [12.37, 1.59]
};
for (let i = 0; i < 5; i++) {
    slices["wood" + i] = [14.04 + 1.08 * i, .46];
    slices["tile" + i] = [14.58 + 1.08 * i, .46];
    slices["grass" + i] = [19.44 + 1.08 * i, .46];
    slices["carpet" + i] = [19.98 + 1.08 * i, .46]
}

function effectsBus(ctx) {
    return mixers.get(ctx) ? .effects ? ? ctx.destination
}

function gameMix(ctx) {
    if (!ctx) return null;
    if (mixers.has(ctx)) return mixers.get(ctx);
    const gain = (parent, value = 1) => {
        const node = ctx.createGain();
        node.gain.value = value;
        node.connect(parent);
        return node
    };
    const out = gain(ctx.destination, document.hidden ? 0 : 1);
    const effects = gain(out),
        music = gain(out),
        ambience = gain(out);
    const buses = {
        music,
        effects,
        ambience
    };
    const tracks = new Map,
        playing = new Set,
        abort = new AbortController;
    let duck = false,
        disposed = false,
        sprite, loading, retryAt = 0;
    const adjust = (node, value, sec) => {
        const now = ctx.currentTime;
        node.gain.cancelScheduledValues(now);
        node.gain.setTargetAtTime(value, now, sec)
    };

    function sync() {
        for (const k in buses) {
            const speech2 = duck ? {
                music: .18,
                ambience: .36,
                effects: .62
            }[k] : 1;
            adjust(buses[k], speech2 * levels[k] / 100, duck ? .035 : .14)
        }
    }

    function visibility() {
        adjust(out, document.hidden ? 0 : 1, .025);
        if (document.hidden) clearCues()
    }
    for (const k in buses) buses[k].gain.value = levels[k] / 100;
    window.addEventListener("game-mix-change", sync, {
        signal: abort.signal
    });
    document.addEventListener("visibilitychange", visibility, {
        signal: abort.signal
    });
    async function decode(name, signal) {
        const r = await fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/mix/" + name + ".mp3", {
            signal
        });
        if (!r.ok) throw Error("Sound unavailable");
        const bytes = await r.arrayBuffer();
        if (!signal.aborted) return ctx.decodeAudioData(bytes)
    }

    function warm() {
        if (!sprite && !loading && !disposed && levels.effects && ctx.currentTime >= retryAt) {
            loading = decode("cues", abort.signal).then(b => {
                if (!disposed) sprite = b
            }).catch(() => {
                retryAt = ctx.currentTime + 25
            }).finally(() => {
                loading = null
            })
        }
        return loading
    }

    function clearCues() {
        for (const source of playing) source.stop();
        playing.clear()
    }

    function cue(name, volume = .36, pan = 0, rate = 1) {
        const slice = slices[name];
        if (disposed || document.hidden || ctx.state !== "running" || !slice) return false;
        if (!levels.effects || playing.size >= 12) return true;
        if (!sprite) {
            warm();
            return false
        }
        if (slice[0] + slice[1] > sprite.duration + .02) return false;
        return sample(sprite, volume, pan, rate, slice)
    }

    function sample(buffer, volume, pan, rate, slice) {
        if (disposed || document.hidden || ctx.state !== "running" || !buffer) return false;
        if (!levels.effects || playing.size >= 12) return true;
        const source = ctx.createBufferSource(),
            p = ctx.createStereoPanner(),
            env = gain(effects, volume);
        source.buffer = buffer;
        source.playbackRate.value = rate;
        p.pan.value = Math.max(-1, Math.min(1, pan));
        source.connect(p).connect(env);
        playing.add(source);
        source.onended = () => {
            playing.delete(source);
            source.disconnect();
            p.disconnect();
            env.disconnect()
        };
        if (slice) source.start(0, slice[0], slice[1]);
        else source.start();
        return true
    }

    function stop(slot) {
        const old = tracks.get(slot);
        if (!old) return;
        tracks.delete(slot);
        old.request.abort();
        if (old.source) {
            adjust(old.env, 0, .052);
            old.source.stop(ctx.currentTime + .27)
        }
    }

    function loop(slot, name, level, bus = "music") {
        if (disposed) return;
        const old = tracks.get(slot);
        if (!name || !levels[bus]) {
            stop(slot);
            return
        }
        if (old ? .name === name && (!old.retry || old.retry > ctx.currentTime)) {
            if (Math.abs(old.level - level) > .003 || level === 0 && old.level !== 0) {
                old.level = level;
                if (old.source) adjust(old.env, level, .11)
            }
            return
        }
        stop(slot);
        if (document.hidden || ctx.state !== "running") return;
        const track = {
            name,
            level,
            request: new AbortController
        };
        tracks.set(slot, track);
        decode(name, track.request.signal).then(buffer => {
            if (disposed || tracks.get(slot) !== track || !buffer) return;
            const source = track.source = ctx.createBufferSource(),
                env = track.env = gain(buses[bus], 0);
            source.buffer = buffer;
            source.loop = true;
            if (track.cutoff && ctx.createBiquadFilter) {
                const filter = track.filter = ctx.createBiquadFilter();
                filter.type = "lowpass";
                filter.frequency.value = track.cutoff;
                filter.Q.value = .45;
                source.playbackRate.value = track.rate;
                source.connect(filter).connect(env)
            } else source.connect(env);
            source.onended = () => {
                source.disconnect();
                track.filter ? .disconnect();
                env.disconnect()
            };
            adjust(env, track.level, .24);
            source.start()
        }).catch(() => {
            track.retry = ctx.currentTime + 25
        })
    }

    function shade(slot, cutoff, rate = 1) {
        const track = tracks.get(slot);
        if (!track) return;
        if (cutoff !== track.cutoff && track.filter) track.filter.frequency.setTargetAtTime(cutoff, ctx.currentTime, .086);
        if (rate !== track.rate && track.source) track.source.playbackRate.setTargetAtTime(rate, ctx.currentTime, .34);
        track.cutoff = cutoff;
        track.rate = rate
    }

    function speech(active = false) {
        const talking = !!(active || document.getElementById("talking") ? .textContent || document.getElementById("speak") ? .classList.contains("active"));
        if (talking !== duck) {
            duck = talking;
            sync()
        }
    }

    function stopAll() {
        for (const slot of tracks.keys()) stop(slot);
        clearCues()
    }

    function dispose() {
        disposed = true;
        abort.abort();
        stopAll();
        sprite = null;
        mixers.delete(ctx);
        out.disconnect()
    }
    const mix = {
        effects,
        ambience,
        music,
        get ready() {
            return !!sprite
        },
        warm,
        cue,
        sample,
        loop,
        shade,
        stop,
        stopAll,
        dispose,
        speech
    };
    mixers.set(ctx, mix);
    return mix
}
export {
    qualityNames,
    tiers,
    graphicsMode,
    savedGraphics,
    saveGraphics,
    detectGraphics,
    previewGraphics,
    requestedTier,
    compactGraphics,
    antialiasGraphics,
    graphicsProfile,
    sizeShadow,
    installShadowQuality,
    microphoneId,
    selectMicrophone,
    missingMic,
    openMicrophone,
    mixDefaults,
    applyMix,
    effectsBus,
    gameMix
};