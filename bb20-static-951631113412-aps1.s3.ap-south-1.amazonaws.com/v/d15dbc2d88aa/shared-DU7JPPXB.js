import {
    countSignal,
    endLoad,
    micError,
    reportFault,
    sampleScreen,
    takeSignals,
    transmitting
} from "./shared-3TUI4JOU.js";
import {
    lavaRocks,
    lavaWarning,
    roomAt,
    roomTransmission
} from "./shared-W3OZNMCW.js";
import {
    effectsBus,
    missingMic,
    openMicrophone
} from "./shared-RXQK6WWH.js";
var editIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="m15 5 4 4M4 20l4.6-1.1L21 6.5a1.6 1.6 0 0 0 0-2.2L19.7 3a1.6 1.6 0 0 0-2.2 0L5.1 15.4Z"/></svg>';

function editName(kind, value, save) {
    if (document.querySelector(".name-editor")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "name-editor";
    dialog.setAttribute("aria-labelledby", "edit-name-title");
    dialog.innerHTML = '<form><h2 id="edit-name-title"></h2><label><span></span><input required autocomplete="off" autofocus></label><p role="alert"></p><footer><button type="button">Cancel</button><button type="submit">Save</button></footer></form>';
    const form = dialog.firstChild,
        field = form.querySelector("input"),
        error = form.querySelector("p");
    form.querySelector("h2").textContent = "Rename " + kind;
    form.querySelector("span").textContent = kind[0].toUpperCase() + kind.slice(1) + " name";
    field.maxLength = kind === "group" ? 40 : 28;
    field.value = value;
    field.oninput = () => {
        error.textContent = ""
    };
    const cancel = form.querySelector("[type=button]"),
        submit = form.querySelector("[type=submit]");
    cancel.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.onkeydown = e => e.stopPropagation();
    dialog.oncancel = e => {
        if (submit.disabled) e.preventDefault()
    };
    form.onsubmit = async event => {
        event.preventDefault();
        if (submit.disabled) return;
        const name = field.value.trim();
        if (!name) {
            error.textContent = "Enter a name.";
            field.focus();
            return
        }
        if (name === value) {
            dialog.close();
            return
        }
        field.readOnly = cancel.disabled = submit.disabled = true;
        submit.textContent = "Saving\u2026";
        try {
            await save(name);
            dialog.close()
        } catch (e) {
            field.readOnly = cancel.disabled = submit.disabled = false;
            submit.textContent = "Save";
            error.textContent = e.message;
            field.focus()
        }
    };
    document.body.append(dialog);
    dialog.showModal();
    field.select()
}

function editRoom(kind, value, socket) {
    editName(kind, value, name => new Promise((resolve, reject) => {
        if (socket ? .readyState !== WebSocket.OPEN) return reject(Error("Reconnect to the room and try again."));
        const finish = error => {
            clearTimeout(timer);
            socket.removeEventListener("close", lost);
            socket.removeEventListener("message", receive);
            if (error) reject(Error(error));
            else resolve()
        };
        const lost = () => finish("Couldn\u2019t confirm the change. Check the room and try again.");
        const receive = event => {
            if (typeof event.data !== "string" || !event.data.includes('"renameResult"')) return;
            const reply = JSON.parse(event.data);
            if (reply.t === "renameResult") finish(reply.error)
        };
        const timer = setTimeout(lost, 8e3);
        socket.addEventListener("close", lost);
        socket.addEventListener("message", receive);
        socket.send(JSON.stringify({
            t: "renameRoom",
            name
        }))
    }))
}

function observeActivity(category, maintenance = "/updating") {
    const tab = Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(16).padStart(2, "0")).join("");
    let lastInput = performance.now(),
        lastSent = -Infinity,
        previous = "away",
        closed = false;
    const held = new Set;
    const touch = window.matchMedia ? .("(pointer:coarse)") ? .matches === true;
    window.addEventListener("error", e => {
        if (e.target === window) reportFault("script", e.error);
        else if (["SCRIPT", "IMG", "AUDIO", "VIDEO"].includes(e.target ? .tagName)) countSignal("error.asset")
    }, true);
    window.addEventListener("unhandledrejection", e => reportFault("promise", e.reason));
    document.addEventListener("webglcontextlost", () => countSignal("error.gpu"), true);
    document.addEventListener("webglcontextrestored", () => countSignal("error.restored"), true);

    function active(e) {
        lastInput = performance.now();
        if (e.type === "keydown") held.add(e.code);
        if (e.type === "keyup") held.delete(e.code);
        if (e.type === "pointerdown") held.add(e.pointerId);
        if (e.type === "pointerup" || e.type === "pointercancel") held.delete(e.pointerId)
    }
    for (const type of ["pointerdown", "pointerup", "pointercancel", "pointermove", "wheel", "keydown", "keyup", "focus"]) window.addEventListener(type, active, {
        passive: true,
        capture: true
    });

    function update(away = false) {
        const now = performance.now();
        const idle = !held.size && now - lastInput >= 6e4;
        const key = away || closed || document.hidden || !document.hasFocus() || idle ? "away" : category() || "away";
        sampleScreen(key, touch);
        if (!closed && key === previous && (key === "away" || now - lastSent < 1e4)) return;
        const counts = takeSignals();
        if (key === "away" && previous === "away" && !counts) return;
        previous = key;
        lastSent = now;
        const headers = {
            "X-Game-Tab": tab,
            "X-Game-Input": touch ? "touch" : "pointer"
        };
        if (counts) headers["X-Game-Counts"] = counts;
        fetch("/api/activity/" + key, {
            method: "POST",
            headers,
            keepalive: true,
            cache: "no-store",
            referrerPolicy: "no-referrer"
        }).then(r => {
            if (r.status === 503 && r.headers.get("X-Game-Updating") === "1") location.replace(maintenance)
        }).catch(() => {})
    }

    function leave() {
        held.clear();
        update(true)
    }
    window.addEventListener("blur", leave);
    window.addEventListener("pagehide", e => {
        if (!e.persisted) endLoad("abandon");
        closed = true;
        leave()
    });
    window.addEventListener("pageshow", () => {
        closed = false;
        update()
    });
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) leave();
        else update()
    });
    setInterval(() => update(), 1e3);
    update()
}

function playoutTime(p, now) {
    if (p.lastAudio != null) {
        const gap = now - p.lastAudio;
        if (gap >= 0 && gap < .35) p.variation = .85 * (p.variation ? ? 0) + .15 * Math.abs(gap - .05)
    }
    p.lastAudio = now;
    if (p.next > now + .22) return null;
    if (p.next >= now + .002) return p.next;
    return now + Math.min(.105, .045 + 2 * (p.variation ? ? 0))
}
var HouseVoice = class {
    constructor(send, notice) {
        this.send = send;
        this.notice = notice;
        this.peers = new Map;
        this.muted = new Set;
        this.enabled = false;
        this.pressed = false;
        this.gains = new Map;
        this.inputVersion = 0
    }
    configure(id, ice) {
        if (this.id != null && this.id !== id) {
            for (const peer of this.peers.keys()) this.drop(peer)
        }
        this.id = id;
        this.ice = ice
    }
    async unlock() {
        if (!this.context) this.context = new AudioContext;
        if (this.context.state !== "running") await this.context.resume()
    }
    async press() {
        if (this.pressed) return;
        this.pressed = true;
        countSignal("voice.attempt");
        const version = this.inputVersion;
        try {
            await this.unlock();
            if (version !== this.inputVersion || !this.pressed) return;
            if (!navigator.mediaDevices ? .getUserMedia) throw Error("Microphone needs HTTPS or localhost.");
            if (!this.acquire && !this.stream) {
                const pending = this.setup(version).finally(() => {
                    if (this.acquire === pending) this.acquire = null
                });
                this.acquire = pending
            }
            if (this.acquire) await this.acquire;
            if (!this.pressed || version !== this.inputVersion || !this.stream || this.enabled) return;
            this.stream.getAudioTracks().forEach(t => t.enabled = true);
            this.enabled = true;
            transmitting(true);
            this.relayUsed = false;
            countSignal("voice.ready");
            this.send({
                t: "speak",
                on: true
            });
            this.onChange ? .(true)
        } catch (err) {
            if (version !== this.inputVersion) return;
            if (err.message === missingMic) countSignal("voice.missing");
            else micError("voice", err);
            this.resetMicrophone();
            this.notice(err.name === "NotAllowedError" ? "Microphone permission was declined. You can still play and listen." : err.message)
        }
    }
    async setup(version = this.inputVersion) {
        const owner = this.context;
        const stream = await openMicrophone();
        if (version !== this.inputVersion || owner !== this.context) {
            stream.getTracks().forEach(t => t.stop());
            return
        }
        this.stream = stream;
        const track = stream.getAudioTracks()[0];
        track.enabled = false;
        track.onended = () => {
            if (this.stream !== stream) return;
            countSignal("voice.lost");
            this.resetMicrophone();
            this.notice("Mic disconnected. Choose another in Settings \u2192 Audio.")
        };
        for (const peer of this.peers.values()) this.updateSender(peer);
        if (owner.audioWorklet) {
            this.workletReady ? ? = owner.audioWorklet.addModule("/mic-worklet.js").catch(error => {
                if (owner === this.context) this.workletReady = null;
                throw error
            });
            await this.workletReady;
            if (this.stream !== stream || version !== this.inputVersion) return;
            this.worklet = new AudioWorkletNode(owner, "house-microphone");
            this.source = this.context.createMediaStreamSource(stream);
            this.source.connect(this.worklet);
            this.worklet.connect(this.context.destination);
            this.worklet.port.onmessage = e => {
                if (!this.enabled) return;
                const to = [...this.peers].filter(([, p]) => !p.ready && (p.reach ? ? 0) > .005).map(([id]) => id);
                if (!to.length) return;
                if (!this.relayUsed) {
                    countSignal("voice.relay");
                    this.relayUsed = true
                }
                const bytes = new Uint8Array(e.data);
                this.send({
                    t: "audio",
                    to,
                    pcm: btoa(String.fromCharCode(...bytes))
                })
            }
        }
    }
    resetMicrophone() {
        this.release();
        this.inputVersion++;
        this.acquire = null;
        if (this.worklet) this.worklet.port.onmessage = null;
        this.source ? .disconnect();
        this.worklet ? .disconnect();
        this.source = this.worklet = null;
        this.stream ? .getTracks().forEach(track => {
            track.onended = null;
            track.stop()
        });
        this.stream = null;
        for (const peer of this.peers.values()) this.updateSender(peer)
    }
    release() {
        if (!this.pressed && !this.enabled) return;
        if (this.enabled) transmitting(false);
        this.pressed = false;
        this.enabled = false;
        this.stream ? .getTracks().forEach(t => t.enabled = false);
        this.send({
            t: "speak",
            on: false
        });
        this.onChange ? .(false)
    }
    roster(players, self) {
        if (!players.find(p => p.id === self) ? .actor) return;
        const others = new Set(players.filter(p => p.id !== self && p.online && p.actor).map(p => p.id));
        for (const id of this.peers.keys())
            if (!others.has(id)) this.drop(id);
        for (const id of others)
            if (!this.peers.has(id)) this.add(id)
    }
    add(id) {
        const p = {
            ready: false,
            candidates: [],
            gain: 0,
            next: 0
        };
        this.peers.set(id, p);
        if (!window.RTCPeerConnection) return p;
        try {
            this.connectPeer(id, p)
        } catch {
            this.useRelay(p)
        }
        return p
    }
    useRelay(p) {
        if (p.retired || p.relayOnly) return;
        p.ready = false;
        p.relayOnly = true;
        countSignal("voice.failed");
        p.pc ? .close();
        p.pc = null;
        p.candidates.length = 0;
        if (p.volume) p.volume.gain.value = 0;
        p.source ? .disconnect()
    }
    connectPeer(id, p) {
        const pc = new window.RTCPeerConnection({
            iceServers: this.ice || []
        });
        p.pc = pc;
        pc.onicecandidate = e => {
            if (p.pc === pc && e.candidate) this.send({
                t: "signal",
                to: id,
                data: {
                    candidate: e.candidate
                }
            })
        };
        pc.onconnectionstatechange = () => {
            if (p.pc !== pc) return;
            if (pc.connectionState === "failed") countSignal("voice.failed");
            if (pc.connectionState === "connected") countSignal("voice.rtc");
            if (pc.connectionState !== "connected") p.ready = false;
            else if (p.control ? .readyState === "open") p.ready = true
        };
        const bind = dc => {
            p.control = dc;
            dc.onopen = () => {
                if (p.pc === pc) p.ready = true
            };
            dc.onclose = () => p.ready = false
        };
        pc.ondatachannel = e => bind(e.channel);
        pc.ontrack = e => {
            if (p.pc !== pc) return;
            try {
                const stream = new MediaStream([e.track]);
                p.stream = stream;
                const el = new Audio;
                el.autoplay = true;
                el.srcObject = stream;
                el.muted = true;
                el.playsInline = true;
                p.el = el;
                el.play() ? .catch(() => {});
                this.connectAudio(p)
            } catch {
                this.useRelay(p)
            }
        };
        if (this.id < id) {
            bind(pc.createDataChannel("voice-ready"));
            const tx = pc.addTransceiver("audio", {
                direction: "sendrecv"
            });
            Promise.resolve(this.stream && p.reach > .005 && tx.sender.replaceTrack(this.stream.getAudioTracks()[0])).then(async () => {
                await pc.setLocalDescription(await pc.createOffer());
                if (p.pc !== pc) return;
                this.send({
                    t: "signal",
                    to: id,
                    data: {
                        description: pc.localDescription
                    }
                })
            }).catch(() => this.useRelay(p))
        }
        return p
    }
    async signal(from, data) {
        const p = this.peers.get(from) || this.add(from),
            pc = p.pc;
        if (!pc) return;
        try {
            if (data.description) {
                await pc.setRemoteDescription(data.description);
                if (data.description.type === "offer") {
                    const tx = pc.getTransceivers()[0];
                    tx.direction = "sendrecv";
                    if (this.stream && p.reach > .005) await tx.sender.replaceTrack(this.stream.getAudioTracks()[0]);
                    await pc.setLocalDescription(await pc.createAnswer());
                    if (p.pc !== pc) return;
                    this.send({
                        t: "signal",
                        to: from,
                        data: {
                            description: pc.localDescription
                        }
                    })
                }
                for (const c of p.candidates.splice(0)) await pc.addIceCandidate(c)
            } else if (data.candidate) {
                if (pc.remoteDescription) await pc.addIceCandidate(data.candidate);
                else if (p.candidates.length < 64) p.candidates.push(data.candidate)
            }
        } catch {
            p.ready = false
        }
    }
    updateSender(peer) {
        const tx = peer.pc ? .getTransceivers ? .()[0];
        if (!tx) return;
        const wanted = peer.reach > .005 ? this.stream ? .getAudioTracks()[0] ? ? null : null;
        if (tx.sender.track === wanted || peer.replacing) return;
        peer.replacing = true;
        tx.sender.replaceTrack(wanted).catch(() => {
            peer.ready = false
        }).finally(() => {
            peer.replacing = false;
            const latest = peer.reach > .005 ? this.stream ? .getAudioTracks()[0] ? ? null : null;
            if (latest !== wanted) this.updateSender(peer)
        })
    }
    connectAudio(p) {
        const ctx = this.context;
        if (!ctx || !p.stream || p.source || p.relayOnly || ctx.state === "closed") return;
        try {
            p.source = ctx.createMediaStreamSource(p.stream);
            p.filter = ctx.createBiquadFilter();
            p.filter.type = "lowpass";
            p.volume = ctx.createGain();
            p.volume.gain.value = p.gain || 0;
            p.source.connect(p.filter).connect(p.volume).connect(ctx.destination)
        } catch {
            this.useRelay(p)
        }
    }
    spatial(players, actors, selfId, doors, race = null, away = []) {
        const me = actors.get(players.find(p => p.id === selfId) ? .actor);
        for (const user of players) {
            const p = this.peers.get(user.id),
                other = actors.get(user.actor);
            if (!p) continue;
            const dist = me && other ? Math.hypot(me.x - other.x, me.z - other.z) : Infinity;
            const walls = doors && me && other ? roomTransmission(roomAt(me.x, me.z), roomAt(other.x, other.z), doors) : 1;
            p.reach = race ? Number(race.includes(user.actor)) : away.includes(user.actor) ? 0 : walls * Math.max(0, 1 - Math.max(0, dist - 1.8) / 12) ** 1.35;
            p.gain = this.muted.has(user.id) ? 0 : p.reach;
            this.updateSender(p);
            p.cutoff = 800 + walls * 16e3;
            this.connectAudio(p);
            if (p.relay) {
                p.relay.volume.gain.setTargetAtTime(p.gain, this.context.currentTime, .018);
                p.relay.filter.frequency.setTargetAtTime(p.cutoff, this.context.currentTime, .08)
            }
            if (p.volume) {
                p.volume.gain.setTargetAtTime(p.gain, this.context.currentTime, .07);
                p.filter.frequency.setTargetAtTime(p.cutoff, this.context.currentTime, .1)
            }
        }
    }
    pcm(from, str) {
        const ctx = this.context,
            p = this.peers.get(from);
        if (!ctx || !p || !p.gain || ctx.state !== "running") return;
        try {
            const text = atob(str);
            if (text.length !== 1600) return;
            const at = playoutTime(p, ctx.currentTime);
            if (at === null) {
                countSignal("voice.relayDrop");
                return
            }
            const bytes = Uint8Array.from(text, ch => ch.charCodeAt(0)),
                samples = new Int16Array(bytes.buffer);
            const buffer = ctx.createBuffer(1, samples.length, 16e3),
                channel = buffer.getChannelData(0);
            for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
            const src = ctx.createBufferSource();
            if (!p.relay) {
                const filter = ctx.createBiquadFilter(),
                    volume = ctx.createGain();
                filter.type = "lowpass";
                filter.frequency.value = p.cutoff || 16e3;
                volume.gain.value = p.gain;
                filter.connect(volume).connect(ctx.destination);
                p.relay = {
                    filter,
                    volume
                }
            }
            src.buffer = buffer;
            src.connect(p.relay.filter);
            src.start(at);
            p.next = at + buffer.duration;
            src.onended = () => {
                src.disconnect()
            }
        } catch {}
    }
    drop(id) {
        const p = this.peers.get(id);
        if (!p) return;
        p.retired = true;
        p.pc ? .close();
        p.pc = null;
        p.source ? .disconnect();
        p.filter ? .disconnect();
        p.volume ? .disconnect();
        p.relay ? .volume.disconnect();
        p.relay ? .filter.disconnect();
        if (p.el) {
            p.el.pause();
            p.el.srcObject = null
        }
        this.peers.delete(id)
    }
    close() {
        this.resetMicrophone();
        this.workletReady = null;
        for (const id of [...this.peers.keys()]) this.drop(id);
        if (this.context && this.context.state !== "closed") this.context.close() ? .catch(() => {});
        this.context = null
    }
};
var files = {
    step1: "footstep_concrete_000",
    step2: "footstep_concrete_003",
    crack: "impactMining_002",
    rubble: "impactMining_004",
    rock: "impactMining_000",
    land: "impactSoft_medium_002",
    fall: "impactSoft_heavy_001",
    push: "impactPunch_medium_000",
    metal: "impactMetal_light_002",
    bell: "impactBell_heavy_000",
    glass: "impactGlass_light_001",
    wood: "impactWood_light_002",
    point: "confirmation_002",
    latch: "switch_002",
    tick: "tick_002"
};
var waterFiles = {
    bubbles: "loop_bubbles_1",
    splash: "splash_03"
};
var packs = {
    ascent: ["step1", "step2", "hall", "wood", "metal", "latch", "land", "fall", "glass"],
    stones: ["land", "fall", "glass", "rubble", "splash"],
    standoff: ["step1", "step2", "latch", "bell", "metal", "land", "push"],
    lightsout: ["step1", "step2", "latch", "metal", "wood", "push", "land", "fall"],
    lava: ["step1", "step2", "crack", "rubble", "rock", "fall", "push", "bubbles", "splash"],
    summit: ["land", "wood", "point"],
    bombtag: ["latch", "land"],
    hatking: ["metal", "land"],
    seek: ["point"],
    nazar: ["point"],
    village: ["latch"],
    mitti: ["point"],
    broadcast: ["latch", "bell", "point", "tick"]
};

function sampleBank(context, permitted, destination) {
    let owner, epoch = 0,
        loop = null;
    const buffers = new Map,
        pending = new Map,
        sources = new Set;

    function stop() {
        epoch++;
        loop = null;
        for (const source of sources) source.stop();
        sources.clear()
    }

    function prepare(ctx, key) {
        if (owner !== ctx) {
            stop();
            owner = ctx;
            buffers.clear();
            pending.clear()
        }
        if (!buffers.has(key) && !pending.has(key)) {
            const job = fetch(key === "hall" ? "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/mix/ascent-steps.mp3" : waterFiles[key] ? "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/rubberduck/" + waterFiles[key] + ".ogg" : "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/kenney/" + files[key] + ".ogg").then(r => {
                if (!r.ok) throw Error(r.status);
                return r.arrayBuffer()
            }).then(data => ctx.decodeAudioData(data)).then(buf => {
                if (owner === ctx) buffers.set(key, buf)
            }).catch(() => {}).finally(() => {
                if (pending.get(key) === job) pending.delete(key)
            });
            pending.set(key, job)
        }
    }

    function warm(mode) {
        const ctx = context();
        if (!ctx || ctx.state === "closed" || !permitted()) return false;
        for (const key of packs[mode] ? ? ["land", "point", "glass"]) prepare(ctx, key);
        return true
    }

    function play(key, volume = .22, pan = 0, rate = 1) {
        const ctx = context();
        if (!ctx || ctx.state !== "running" || document.hidden || !permitted() || !(files[key] || waterFiles[key] || key === "hall")) return;
        prepare(ctx, key);
        const ticket = epoch,
            at = ctx.currentTime;

        function start() {
            const buffer = buffers.get(key);
            if (!buffer || ticket !== epoch || ctx.currentTime - at > .14 || ctx.state !== "running" || document.hidden || !permitted() || sources.size >= 10) return;
            const source = ctx.createBufferSource(),
                gain = ctx.createGain(),
                stereo = ctx.createStereoPanner();
            source.buffer = buffer;
            source.playbackRate.value = rate;
            gain.gain.value = volume;
            stereo.pan.value = Math.max(-1, Math.min(1, pan));
            source.connect(gain).connect(stereo).connect(destination ? .() ? ? effectsBus(ctx));
            sources.add(source);
            source.onended = () => {
                sources.delete(source);
                source.disconnect();
                gain.disconnect();
                stereo.disconnect()
            };
            source.start()
        }
        if (buffers.has(key)) start();
        else pending.get(key) ? .then(start)
    }

    function ambience() {
        const key = "bubbles",
            ctx = context(),
            buffer = buffers.get(key);
        if (loop || !buffer || !ctx || ctx.state !== "running" || !permitted() || document.hidden) return;
        const source = ctx.createBufferSource(),
            gain = ctx.createGain(),
            filter = ctx.createBiquadFilter();
        source.buffer = buffer;
        source.loop = true;
        source.playbackRate.value = .78;
        filter.type = "lowpass";
        filter.frequency.value = 900;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(.09, ctx.currentTime + .45);
        source.connect(filter).connect(gain).connect(effectsBus(ctx));
        sources.add(source);
        loop = source;
        source.onended = () => {
            sources.delete(source);
            source.disconnect();
            filter.disconnect();
            gain.disconnect()
        };
        source.start()
    }
    return {
        play,
        warm,
        stop,
        ambience
    }
}

function gameplaySamples(context, permitted, getMix = () => null) {
    const bank = sampleBank(context, permitted);
    let token = "",
        last, rocks = [],
        stride = 0,
        foot = 0,
        prepared = false;

    function stop() {
        token = "";
        last = null;
        prepared = false;
        bank.stop()
    }

    function update(s, follow, angle = 0) {
        const v = s ? .circuit;
        if (!v || s.kind !== "round" || s.quick ? .waiting || document.hidden || !permitted()) {
            if (token) stop();
            return
        }
        const id = follow ? ? s.me ? .id,
            b = v.bodies[id],
            next = [s.epoch, v.go, v.key, id].join("/");
        if (token !== next) {
            stop();
            token = next;
            rocks = v.lava ? lavaRocks(v.seed) : [];
            stride = 0;
            foot = 0
        }
        if (!prepared) prepared = bank.warm(v.key);
        if (v.lava) bank.ambience();
        if (!b) return;
        const before = last;
        last = {
            body: b,
            time: v.time,
            go: s.now >= v.go,
            pass: v.tag ? .passes,
            crown: v.crown ? .changes
        };
        if (!before ? .go || s.now < v.go || v.time <= before.time || v.time - before.time > .6) return;
        const p = before.body,
            t = v.time,
            dt = t - before.time;
        if (v.lava) {
            for (const rock of rocks) {
                const dx = rock.x - b.x,
                    dz = rock.z - b.z,
                    d = Math.hypot(dx, dz);
                if (d > 13) continue;
                const pan = (dx * Math.cos(angle) - dz * Math.sin(angle)) / Math.max(2, d);
                const level = .59 / (1 + d * .27);
                if (before.time < rock.drop - lavaWarning && t >= rock.drop - lavaWarning) bank.play("crack", level, pan, .9);
                if (before.time < rock.drop && t >= rock.drop) bank.play("rubble", level * .89, pan, .7)
            }
            if (!p.done && b.done) {
                bank.play("fall", .26, 0, .74);
                bank.play("splash", .48, 0, .83)
            }
            if (b.pushedAt !== p.pushedAt) bank.play("push", .26);
            if (b.act === "run" && !b.done) {
                stride += b.speed * dt;
                if (stride >= 1.76) {
                    stride %= 1.76;
                    bank.play(++foot % 2 ? "step1" : "step2", .18, foot % 2 ? .07 : -.07)
                }
            } else stride = 0;
            if (p.act === "jump" && b.act !== "jump" && !b.done) bank.play("rock", .32, 0, .88);
            return
        }
        const mix = getMix(),
            liveCues = mix ? .ready;
        if (v.key === "mitti") {
            if (!liveCues && (b.lap > p.lap || b.done && !p.done && !b.away)) bank.play("point", .26);
            return
        }
        if (liveCues && (v.tag || v.crown || v.key === "summit")) {
            if (!b.done && b.speed > .4 && (b.act === "run" || b.act === "walk")) {
                stride += b.speed * dt;
                const stepLength = Math.max(.78, Math.min(2.28, b.speed * .29));
                if (stride >= stepLength) {
                    stride %= stepLength;
                    const material = v.key === "summit" ? "wood" : b.y > .3 ? "tile" : "grass";
                    mix.cue(material + foot % 5, .115, foot % 2 ? .05 : -.05, .96 + Math.random() * .085);
                    foot++
                }
            } else stride = 0
        }
        if (v.seek) {
            if (b.stamped > p.stamped) bank.play("point", .26);
            return
        }
        if (v.signal) {
            if (!liveCues && b.finish != null && p.finish == null) bank.play("point", .29);
            return
        }
        if (v.key === "village") {
            if (b.slot !== p.slot || b.reloadAt > p.reloadAt) bank.play("latch", .2);
            return
        }
        if (!liveCues && v.crown && v.crown.changes !== before.crown && v.crown.carrier === id) bank.play("metal", .27);
        if (!liveCues && v.tag && v.tag.passes !== before.pass && (v.tag.carrier === id || v.tag.last === id)) bank.play("latch", .21);
        if (p.act === "jump" && ["idle", "run", "walk", "slide"].includes(b.act) && !b.done) bank.play(v.key === "summit" ? "wood" : "land", .23);
        if (v.key === "glass" && b.falls > p.falls) bank.play("glass", .35);
        else if (!liveCues && !v.tag && !v.crown && (b.done && !p.done || b.progress > p.progress && v.key === "summit")) bank.play("point", .19)
    }
    return {
        update,
        stop
    }
}
export {
    editIcon,
    editName,
    editRoom,
    observeActivity,
    sampleBank,
    gameplaySamples,
    HouseVoice
};