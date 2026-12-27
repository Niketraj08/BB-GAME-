import {
    courtyardFloor,
    courtyardSolid,
    dockFloor,
    dockSolid,
    nazarDistance,
    nazarLimit,
    seriesLength,
    seriesPool,
    validPool,
    villageFloor,
    villageSolid
} from "./shared-W3OZNMCW.js";
import {
    bankFloor,
    bankSolid,
    doorBlocksMove
} from "./shared-LIYWMWTJ.js";
import {
    deviceStore
} from "./shared-IP4JDAJU.js";
import {
    cast
} from "./shared-B3HP46EI.js";
async function activeGames() {
    try {
        const res = await fetch("/api/match-games", {
            cache: "no-store",
            signal: AbortSignal.timeout(3e3)
        });
        if (res.ok) {
            const {
                games
            } = await res.json();
            if (validPool(games)) return games
        }
    } catch {}
    return seriesPool
}
var quickPortrait = c => c.id === "scout" ? "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/cast/scout-quick-match.jpg" : c.portrait;
var briefs = {
    stones: {
        name: "Stepping Stones",
        art: "stones",
        tag: "Sheesh Mahal  /  70 seconds",
        goal: "Cross the glass bridge before time runs out.",
        detail: "Choose left or right and jump. One pane in each pair will break. Watch for a gold glint on the strong side or follow the trail."
    },
    standoff: {
        name: "Standoff",
        art: "standoff",
        tag: "Sunset Plaza  /  6 signals",
        goal: "One shot per signal. Finish with the fewest marks.",
        detail: "Move freely and aim at a rival. Fire on DRAW. Every hit gives them a mark. A miss or an unused shot gives you a mark. Hits break ties."
    },
    lightsout: {
        name: "Lights Out",
        art: "lightsout",
        tag: "Midnight Studio  /  75 seconds",
        goal: "Survive the blackout with a random loadout.",
        detail: "Everyone gets a random stick, knife or blaster. Look for glowing trails and listen for footsteps. Dodge behind the set when the lights return. Last one standing wins."
    },
    "hot-seat": {
        name: "The Hot Seat",
        art: "hot-seat",
        poster: "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/title/house-night.webp",
        tag: "Studio showdown",
        goal: "Win the buzzer. Defend your answer.",
        detail: "Buzz when the floor opens. Use your microphone or choose a written defence."
    },
    royale: {
        name: "Bakchod Royale",
        art: "royale",
        tag: "5 rounds  /  Highest total wins",
        goal: "Five games. One scoreboard.",
        detail: "Play Nazar, Bomb Tag, Aankh Micholi, Hat King and Floor Is Lava in a random order to earn points. Out this round? You return for the next one."
    },
    seek: {
        name: "Aankh Micholi",
        art: "seek",
        tag: "Blackout Maze  /  2 \xD7 90 seconds",
        goal: "Reach the lit helipad before the signal cuts out.",
        detail: "Three signals per round. Get inside the marked pad in 30 seconds or you are out. Each player has 100 health, a flashlight and six shots. A hit briefly slows a hunter, then it chases harder. Survive to bank your points."
    },
    lava: {
        name: "Floor Is Lava",
        art: "lava",
        tag: "Basalt Basin  /  Survival",
        goal: "Stay on the rocks until time runs out.",
        detail: "Listen for cracking stone. Jump before the rock sinks. Push a nearby rival off balance. Each survivor earns 100 points."
    },
    hatking: {
        name: "Hat King",
        art: "hatking",
        tag: "Taj Chowk  /  100 seconds",
        goal: "Keep the crown for as long as you can.",
        detail: "Claim the crown in the plaza. Use the palace balconies to escape or touch the wearer to steal it. Each second with the crown earns a point."
    },
    bombtag: {
        name: "Bomb Tag",
        art: "bombtag",
        tag: "Fuse Yard  /  90 seconds",
        goal: "Pass it before it blows.",
        detail: "You run faster with the bomb. Press E or click near a rival to pass. The fuse keeps ticking. Run into orange ladders to climb. Jump when a bridge turns red. Survive for 100 points."
    },
    nazar: {
        name: "Nazar",
        art: "nazar",
        tag: `Red Light, Green Light  /  ${nazarLimit}`,
        goal: `Cross ${nazarDistance} metres before time runs out.`,
        detail: "Run on green. Release movement when the lights turn amber. Move on red and you\u2019re out. You can still look around."
    },
    mitti: {
        name: "DirtRush",
        art: "dirtrush-select",
        tag: "2 laps  /  4 min",
        goal: "Race two laps. Finish within 40 seconds of the leader.",
        detail: "Pass each checkpoint in order. Steer and tap the handbrake to slide, then ease off and countersteer to straighten up."
    },
    summit: {
        name: "BopBop",
        art: "bopbop-select",
        tag: "3 heats  /  Knockout",
        goal: "Beat the cut in every heat.",
        detail: "Race to the finish before the qualifying spots fill up. Time your jumps and dives around moving obstacles. Win the final heat for the crown."
    },
    village: {
        name: "Gully Clash",
        art: "bank",
        tag: "2 min rounds  /  First to 3",
        goal: "Capture the marked rival or protect your teammate.",
        detail: "At zero health the target is down for 5 seconds. Hold the interaction key to lift or rescue them. Deliver at home to score. Teams swap roles each round and maps every two rounds."
    }
};
var mainBriefs = (pool = seriesPool) => pool.map(key => [key, briefs[key]]);

function quickMenu({
    modal,
    close,
    start,
    send,
    cancel,
    account = () => null
}) {
    const el = id => document.getElementById(id);
    const byId = new Map(cast.map(c => [c.id, c]));
    let active = false,
        ending = false,
        lobby = null,
        selected = null,
        pending = false,
        clock, deadline;

    function open(nameError) {
        modal(`<section class="room-screen quick-screen">
      <div class="room-head"><span class="room-brand">BIGG BOSS <b>20</b></span><span class="qm-caption">ONLINE &nbsp; / &nbsp; QUICK MATCH</span></div>
      <div class="qm-layout"><form id="qm-form" class="qm-panel">
        <h2>Quick Match</h2><p>Find a lobby, then lock in your contestant. Play a random lineup from the catalogue. Highest score takes the Bigg Boss trophy.</p>
        <label for="qm-name">Player name</label><input id="qm-name" maxlength="28" placeholder="Your name" autocomplete="nickname" required>
        <p id="qm-name-error" class="room-error" role="alert" hidden></p>
        <button type="submit" class="room-primary">Find match <span>\u2192</span></button>
      </form>
      <section id="qm-search" class="qm-panel" hidden><span class="qm-caption">PUBLIC MATCH &nbsp; / &nbsp; UP TO 6 PLAYERS</span>
        <h2>Finding players<span class="qm-pulse">\u2026</span></h2>
        <p id="qm-playing"></p><p id="qm-status" role="status">Checking connection\u2026</p>
        <div class="qm-stats"><div>Players<b id="qm-count">\u2014</b></div><div>Search time<b id="qm-time">0:00</b></div><div>Ping<b id="qm-ping">\u2014</b></div></div>
        <p>Under five players? AI fills the field to six.</p>
        <button id="qm-cancel" type="button" class="room-primary">Cancel search</button></section>
      <div class="qm-pool"><span class="qm-caption">Trophy series</span>` + mainBriefs().map(([key, g]) => `<div data-key="${key}" data-art="${g.art}" style="--poster:url('${g.poster??"https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/"+g.art+".webp"}')"><b>${g.name}</b><small>${g.tag}</small></div>`).join("") + `</div></div>
      <section id="qm-lobby" hidden aria-label="Match lobby">
        <div class="qm-draft-head">
          <div><div class="qm-caption" id="qm-game"></div><h2 id="qm-pick-title">Choose your contestant</h2></div>
          <div class="qm-timer"><span>Lock in</span><time id="qm-seconds" role="timer"></time></div>
        </div>
        <div class="qm-draft-main">
          <figure class="qm-hero"><img id="qm-portrait" alt=""><figcaption><small id="qm-role"></small><strong id="qm-selected"></strong></figcaption></figure>
          <section class="qm-choose">
            <div id="qm-cast" role="group" aria-label="Contestants"></div>
            <button type="button" id="qm-lock"></button>
            <p id="qm-hint" role="status"></p>
          </section>
          <section class="qm-team"><div class="qm-caption">Lobby <b id="qm-ready"></b></div><ol id="qm-roster"></ol></section>
        </div>
      </section>
      <div class="room-foot"><button id="room-back" type="button">\u2190 Back <kbd>Esc</kbd></button></div></section>`);
        el("dialog").dataset.screen = "quick";
        const list = document.querySelector(".qm-pool");
        activeGames().then(pool => {
            if (!list.isConnected) return;
            list.firstElementChild.textContent = pool.length > 5 ? "Trophy series \xB7 5 of " + pool.length + " games" : "Trophy series \xB7 " + seriesLength(pool) + (pool.length === 1 ? " game" : " games");
            for (const tile of list.querySelectorAll("[data-key]"))
                if (!pool.includes(tile.dataset.key)) tile.remove()
        });
        const input = el("qm-name");
        input.value = account() ? .name ? ? deviceStore.getItem("bb20-name") ? ? "";
        input.readOnly = !!account();
        const issue = el("qm-name-error");
        input.oninput = () => {
            input.setCustomValidity("");
            issue.hidden = true
        };
        if (typeof nameError === "string" && nameError) {
            issue.hidden = false;
            issue.textContent = nameError;
            input.focus();
            input.select()
        }
        el("room-back").onclick = back;
        el("qm-cancel").onclick = back;
        el("qm-form").onsubmit = e => {
            e.preventDefault();
            const name = input.value.trim();
            if (!name) {
                input.setCustomValidity("Enter your player name.");
                input.reportValidity();
                return
            }
            if (active) return;
            if (!account()) deviceStore.setItem("bb20-name", name);
            active = true;
            ending = false;
            el("qm-form").hidden = true;
            el("qm-search").hidden = false;
            el("qm-playing").textContent = name;
            el("qm-cancel").focus();
            start({
                t: "hello",
                quick: true,
                selection: 2,
                name
            })
        }
    }

    function stopClock() {
        clearInterval(clock);
        clock = null
    }

    function countdown() {
        const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1e3));
        el("qm-seconds").textContent = "0:" + String(left).padStart(2, "0");
        el("qm-seconds").classList.toggle("urgent", left <= 5);
        if (!left) {
            stopClock();
            el("qm-lock").disabled = true;
            el("qm-hint").textContent = "Finalising the lineup\u2026"
        }
    }

    function showLobby(visible) {
        const d = el("dialog");
        d.querySelector(".quick-screen").classList.toggle("picking", visible);
        d.querySelector(".qm-layout").hidden = visible;
        el("qm-lobby").hidden = !visible;
        el("room-back").firstChild.textContent = visible ? "\u2190 Leave lobby " : "\u2190 Back ";
        d.setAttribute("aria-labelledby", visible ? "qm-pick-title" : "dialog-title");
        if (!visible) {
            stopClock();
            lobby = null;
            selected = null;
            pending = false;
            el("qm-cancel").focus()
        }
    }

    function beginLobby() {
        showLobby(true);
        const list = el("qm-cast");
        el("qm-game").textContent = lobby.count + (lobby.count === 1 ? " game" : " games") + "   /   Draw after lock-in" + (lobby.bots ? "   \xB7   " + lobby.bots + " AI" : "");
        el("qm-lobby").style.setProperty("--scene", "url('https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/title/house-night.webp')");
        list.replaceChildren();
        for (const c of cast) {
            const b = document.createElement("button");
            b.type = "button";
            b.dataset.id = c.id;
            b.title = c.name;
            const img = new Image;
            img.src = quickPortrait(c);
            img.alt = c.name;
            b.append(img);
            b.onclick = () => choose(c);
            list.append(b)
        }
        list.onkeydown = e => {
            if (e.key === "Enter" && selected ? .id === e.target.dataset.id) {
                e.preventDefault();
                if (!e.repeat) el("qm-lock").click();
                return
            }
            const step = {
                ArrowLeft: -1,
                ArrowRight: 1,
                ArrowUp: -6,
                ArrowDown: 6
            }[e.key];
            if (!step) return;
            e.preventDefault();
            let i = [...list.children].indexOf(e.target);
            for (let n = 0; n < cast.length; n++) {
                i = (i + step + cast.length) % cast.length;
                if (!list.children[i].disabled) {
                    list.children[i].focus();
                    choose(cast[i]);
                    break
                }
            }
        };
        el("qm-roster").replaceChildren(...lobby.players.map((p, i) => {
            const li = document.createElement("li");
            li.innerHTML = '<div class="qm-slot"><img hidden alt=""></div><div><strong></strong><small></small></div><span aria-hidden="true"></span>';
            li.querySelector("strong").textContent = p.name + (i === lobby.self ? " \xB7 You" : "");
            if (i === lobby.self) li.className = "mine";
            return li
        }));
        el("qm-lock").onclick = () => {
            if (!lobby || pending || !selected || ending || lobby.players[lobby.self].locked || performance.now() >= deadline) return;
            pending = true;
            el("qm-lock").disabled = true;
            el("qm-lock").textContent = "Locking in\u2026";
            send({
                t: "matchPick",
                id: lobby.id,
                actor: selected.id,
                lock: true
            })
        };
        stopClock();
        clock = setInterval(countdown, 180)
    }

    function choose(c) {
        if (!lobby || pending || ending || lobby.players[lobby.self].locked || performance.now() >= deadline) return;
        if (lobby.players.some(p => p.locked && p.actor === c.id)) return;
        selected = c;
        drawChoice();
        send({
            t: "matchPick",
            id: lobby.id,
            actor: c.id,
            lock: false
        })
    }

    function drawChoice(message) {
        const mine = lobby.players[lobby.self],
            list = el("qm-cast");
        const taken = new Set(lobby.players.filter((p, i) => i !== lobby.self && p.locked).map(p => p.actor));
        if (mine.locked) {
            pending = false;
            selected = byId.get(mine.actor)
        }
        if (selected && taken.has(selected.id)) {
            selected = null;
            message = "That contestant was locked. Pick another."
        }
        el("qm-portrait").hidden = !selected;
        if (selected && el("qm-portrait").getAttribute("src") !== quickPortrait(selected)) el("qm-portrait").src = quickPortrait(selected);
        el("qm-selected").textContent = selected ? .name ? ? "Pick a contestant";
        el("qm-role").textContent = selected ? .role ? ? "Available picks";
        for (const b of list.children) {
            const id = b.dataset.id,
                claimed = taken.has(id);
            b.disabled = mine.locked || claimed;
            b.classList.toggle("claimed", claimed);
            b.setAttribute("aria-pressed", String(selected ? .id === id));
            b.setAttribute("aria-label", byId.get(id).name + (claimed ? " \xB7 Taken" : ""))
        }
        el("qm-lock").disabled = mine.locked || !selected || pending || performance.now() >= deadline;
        el("qm-lock").textContent = mine.locked ? "\u2713 Locked in" : pending ? "Locking in\u2026" : selected ? "Lock in " + selected.name : "Lock in";
        el("qm-hint").textContent = mine.locked ? "Waiting for the other players\u2026" : message ? ? "At zero, an available contestant is assigned automatically."
    }

    function updateLobby(m) {
        const fresh = lobby ? .id !== m.id;
        lobby = m;
        deadline = performance.now() + m.remaining;
        if (fresh) {
            beginLobby();
            const saved = deviceStore.getItem("bb20-quick-actor");
            selected = byId.get(saved) ? ? byId.get("scout")
        }
        countdown();
        drawChoice();
        el("qm-ready").textContent = m.players.filter(p => p.locked).length + " / " + m.players.length + " locked";
        m.players.forEach((p, i) => {
            const li = el("qm-roster").children[i],
                img = li.querySelector("img"),
                person = byId.get(p.actor);
            li.classList.toggle("locked", p.locked);
            img.hidden = !person;
            if (person && img.getAttribute("src") !== quickPortrait(person)) img.src = quickPortrait(person);
            li.querySelector("small").textContent = person ? person.name + (p.locked ? " \xB7 Locked" : " \xB7 Preview") : "Choosing\u2026";
            li.lastElementChild.textContent = p.locked ? "\u2713" : ""
        });
        if (fresh) el("qm-cast").querySelector("[aria-pressed=true]") ? .focus({
            preventScroll: true
        });
        else if (!selected && !pending) el("qm-hint").textContent = "That contestant was locked. Pick another."
    }

    function update(m) {
        if (!active || ending) return;
        if (m.t === "matchLobby") {
            updateLobby(m);
            return
        }
        if (m.t === "pickDenied") {
            if (lobby ? .id === m.id) {
                pending = false;
                drawChoice(m.message)
            }
            return
        }
        if (lobby) showLobby(false);
        if (m.requeued) el("qm-playing").textContent = "A player left. Finding a new group\u2026";
        el("qm-count").textContent = m.checking ? "\u2014" : m.players + " / 6";
        el("qm-ping").textContent = m.ping == null ? "\u2014" : m.ping + " ms";
        el("qm-time").textContent = Math.floor(m.elapsed / 60) + ":" + String(m.elapsed % 60).padStart(2, "0");
        el("qm-status").textContent = m.checking ? "Checking connection\u2026" : m.slow ? "High ping \xB7 checking again" : m.players < 2 ? "AI joins in " + Math.max(0, 30 - m.elapsed) + "s" : "Putting your group together"
    }

    function finish(actor) {
        if (actor && selected ? .id === actor) deviceStore.setItem("bb20-quick-actor", actor);
        stopClock();
        lobby = null;
        selected = null;
        pending = false;
        active = false;
        ending = false;
        if (el("dialog").dataset.screen === "quick") close()
    }

    function back() {
        if (!active) {
            finish();
            return
        }
        if (ending) return;
        ending = true;
        stopClock();
        el("qm-cancel").disabled = true;
        el(lobby ? "qm-hint" : "qm-status").textContent = lobby ? "Leaving lobby\u2026" : "Cancelling\u2026";
        cancel()
    }
    return {
        open,
        back,
        update,
        finish,
        get active() {
            return active
        }
    }
}
var captureLimit = 3;
var turnSeconds = 120;
var maxTurns = 6;
var holdSeconds = .55;
var captureSeconds = turnSeconds * maxTurns + 1.65 * (maxTurns - 1);
var stunTime = 5;
var liftTime = .42;
var dropTime = .32;
var carrySeconds = map => map === "bank" ? 35 : map === "docks" ? 22 : map === "canal" ? 21 : 10;
var teamNames = ["Red", "Blue"];
var inZone = (b, zone) => !b.airborne && Math.abs(b.y - zone.y) < .64 && Math.hypot(b.x - zone.x, b.z - zone.z) <= zone.radius;
var busy = (b, t) => !!(b.respawnAt || b.captive || b.carrier || b.stun > t || b.dropAt);

function deal(s) {
    const c = s.capture,
        team = c.attack;
    const choices = Object.keys(s.runs).filter(id => s.runs[id].team !== team && !s.runs[id].away);
    const pool = choices.length > 1 ? choices.filter(id => id !== c.last[team]) : choices;
    c.targets = [null, null];
    c.targets[team] = pool[Math.floor(c.random() * pool.length)] ? ? null;
    if (c.targets[team]) c.last[team] = c.targets[team];
    c.deadline = c.resume + turnSeconds
}

function startCapture(s, random) {
    const zones = [0, 1].map(team => {
        const {
            x,
            y,
            z
        } = Object.values(s.runs).find(b => b.team === team).home;
        return {
            x,
            y,
            z,
            radius: s.course.map === "bank" ? 1.03 : s.course.map === "canal" ? 2.85 : 1.85
        }
    });
    s.capture = {
        attack: 1,
        last: [null, null],
        round: 1,
        limit: captureLimit,
        zones,
        random,
        targets: [],
        resume: 0,
        sequence: 0,
        event: null,
        over: false
    };
    deal(s);
    s.until = s.go + captureSeconds * 1e3
}

function event(s, type, id, other) {
    const c = s.capture;
    c.event = {
        seq: ++c.sequence,
        type,
        id,
        other,
        at: s.roundTime,
        team: s.runs[id].team
    }
}

function stop(b) {
    b.hold = null;
    b.vx = b.vz = b.speed = 0;
    b.input.use = false;
    b.queuedTap = null;
    b.input.x = b.input.z = 0;
    b.input.crouch = b.crouched = false;
    b.jumpUntil = -1
}

function recover(b, t) {
    b.hp = Math.max(50, b.hp);
    b.stun = 0;
    b.inv = t + 1.25;
    b.activity = "idle";
    b.input.use = false
}

function landing(s, b, peer) {
    if (b.airborne) return null;
    const map = s.course.map,
        t = s.roundTime;
    for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
        const angle = b.heading + offset * Math.PI / 4;
        const x = b.x + .7 * Math.sin(angle),
            z = b.z + .7 * Math.cos(angle);
        const y = map === "bank" ? bankFloor(x, z, b.ground) : map === "house" ? courtyardFloor(x, z) : map === "docks" ? dockFloor(x, z, .23) : villageFloor(x, z);
        if (y == null || Math.abs(y - b.y) > .32) continue;
        if (s.doors && doorBlocksMove(s.doors, t, x, y, z)) continue;
        if (!nearby(b, {
                x,
                y,
                z
            }, map, s.doors, t)) continue;
        if (Object.values(s.runs).some(p => p !== peer && p !== b && !p.away && Math.abs(y - p.y) < 1.5 && Math.hypot(x - p.x, z - p.z) < .56)) continue;
        return {
            x,
            y,
            z,
            ground: y,
            vy: 0,
            airborne: false
        }
    }
    return null
}

function release(s, carrier) {
    const b = s.runs[carrier],
        id = b ? .captive,
        peer = s.runs[id];
    if (!id) return;
    b.captive = null;
    b.dropAt = b.escapeAt = b.liftAt = 0;
    if (!peer) return;
    peer.hold = null;
    peer.carrier = null;
    peer.dropAt = peer.escapeAt = peer.liftAt = 0;
    Object.assign(peer, landing(s, b, peer) ? ? {
        x: b.x,
        y: b.y,
        z: b.z,
        ground: b.ground,
        vy: b.vy,
        airborne: b.airborne
    });
    recover(peer, s.roundTime)
}

function stunPlayer(s, by, id) {
    const b = s.runs[id],
        t = s.roundTime;
    if (!b || b.respawnAt || b.carrier || b.away || b.stun > t || b.inv > t) return false;
    const freed = b.captive;
    if (freed) {
        release(s, id);
        event(s, "rescue", by, freed);
        s.runs[by].rescues = (s.runs[by].rescues ? ? 0) + 1
    }
    stop(b);
    b.lastHitAt = t;
    b.stun = t + stunTime;
    b.inv = b.stun + 1.1;
    b.falls++;
    b.activity = "stunned";
    return true
}

function damageContestant(s, by, id, damage) {
    const b = s.runs[id],
        r = s.runs[by],
        t = s.roundTime,
        c = s.capture;
    if (!b || !r || r.team === b.team || b.carrier || b.away || b.respawnAt || b.inv > t || b.stun > t || !b.hp) return;
    b.hp = Math.max(0, b.hp - damage);
    b.lastHitAt = t;
    if (b.hp) return;
    r.eliminations = (r.eliminations ? ? 0) + 1;
    stunPlayer(s, by, id);
    b.reloadAt = 0;
    b.queuedTap = null;
    if (id !== c.targets[c.attack]) {
        b.stun = 0;
        b.inv = 0;
        b.respawnAt = t + 3;
        b.activity = "down"
    }
}

function nearby(a, b, map, doors, t) {
    if (!b || b.away || Math.abs(a.y - b.y) > .82 || Math.hypot(a.x - b.x, a.z - b.z) > 1.55) return false;
    for (let i = 1; i < 20; i++) {
        const u = i / 20,
            x = a.x + (b.x - a.x) * u,
            y = a.y + .91 + (b.y - a.y) * u,
            z = a.z + (b.z - a.z) * u;
        if (map === "bank" ? bankSolid(x, y, z, doors, t) : map === "house" ? courtyardSolid(x, y, z, doors, t) : map === "docks" ? dockSolid(x, y, z) : villageSolid(x, y, z)) return false
    }
    return true
}

function captureAction(c, bodies, id, t, map, doors) {
    const b = bodies[id];
    if (!b || !c || c.over || c.resume > t || b.respawnAt || b.away || b.stun > t || b.carrier || b.dropAt || b.airborne || b.act === "jump") return null;
    if (b.captive) {
        if (t < b.liftAt + liftTime) return null;
        return {
            kind: inZone(b, c.zones[b.team]) ? "deliver" : "drop",
            id: b.captive
        }
    }
    for (const [other, peer2] of Object.entries(bodies)) {
        if (other !== id && peer2.team === b.team && (peer2.carrier || peer2.stun > t) && nearby(b, peer2, map, doors, t)) return {
            kind: "rescue",
            id: other
        }
    }
    if (b.team !== c.attack) return null;
    const target = c.targets[b.team],
        peer = bodies[target];
    if (peer ? .stun > t && !peer.carrier && !peer.airborne && peer.act !== "jump" && nearby(b, peer, map, doors, t)) return {
        kind: "lift",
        id: target
    };
    return null
}

function beginHold(s, id) {
    const b = s.runs[id],
        what = captureAction(s.capture, s.runs, id, s.roundTime, b.map, s.doors);
    if (!what || b.hold) return false;
    b.hold = { ...what,
        start: s.roundTime
    };
    b.input.use = false;
    b.queuedTap = null;
    return true
}

function advanceHolds(s) {
    for (const [id, b] of Object.entries(s.runs)) {
        const hold = b.hold;
        if (!hold) continue;
        const what = captureAction(s.capture, s.runs, id, s.roundTime, b.map, s.doors);
        if (what ? .kind !== hold.kind || what.id !== hold.id) {
            b.hold = null;
            continue
        }
        if (s.roundTime >= hold.start + holdSeconds) {
            b.hold = null;
            useCapture(s, id)
        }
    }
}

function useCapture(s, id) {
    const c = s.capture,
        t = s.roundTime,
        b = s.runs[id];
    const action = captureAction(c, s.runs, id, t, s.course.map, s.doors);
    if (!action) return false;
    const peer = s.runs[action.id];
    if (action.kind === "rescue") {
        if (peer.carrier) release(s, peer.carrier);
        else recover(peer, t);
        b.rescues = (b.rescues ? ? 0) + 1;
        event(s, "rescue", id, action.id)
    } else if (action.kind === "lift") {
        stop(peer);
        stop(b);
        b.captive = action.id;
        peer.carrier = id;
        peer.stun = peer.inv = b.inv = 0;
        peer.activity = "carried";
        b.activity = "carry";
        b.liftAt = peer.liftAt = t;
        b.escapeAt = peer.escapeAt = t + carrySeconds(s.course.map);
        b.active = true
    } else {
        stop(b);
        b.dropAt = peer.dropAt = t + dropTime
    }
    return true
}

function resetRound(s) {
    const c = s.capture;
    if (c.round >= maxTurns) {
        c.over = true;
        return
    }
    c.attack = 1 - c.attack;
    c.round++;
    c.resume = s.roundTime + 1.65;
    deal(s);
    for (const b of Object.values(s.runs)) {
        stop(b);
        Object.assign(b, b.home, {
            ground: b.home.y,
            airborne: false,
            vy: 0,
            inv: 0,
            stun: 0,
            hp: 100,
            respawnAt: 0,
            lastHitAt: -10,
            activity: "idle",
            captive: null,
            carrier: null,
            escapeAt: 0,
            liftAt: 0,
            dropAt: 0,
            reloadAt: 0,
            ammo: b.reserveMax[b.slot],
            reserve: b.reserveMax.slice(),
            pitch: 0
        });
        b.cool.fire = b.swapAt = 0;
        b.input.ax = Math.sin(b.heading);
        b.input.az = Math.cos(b.heading);
        b.input.ay = 0
    }
    s.traces = []
}

function updateCapture(s) {
    const c = s.capture,
        t = s.roundTime;
    if (c.over || c.resume > t) return;
    const target = c.targets[c.attack],
        peer = s.runs[target];
    if (t >= c.deadline) {
        if (peer) event(s, "held", target, null);
        resetRound(s);
        return
    }
    if (!peer) return;
    advanceHolds(s);
    const id = peer.carrier,
        b = s.runs[id];
    if (!b) return;
    if (b.away || b.stun > t || t >= b.escapeAt) {
        event(s, "escape", target, id);
        release(s, id);
        return
    }
    Object.assign(peer, {
        x: b.x,
        y: b.y,
        z: b.z,
        heading: b.heading,
        ground: b.ground,
        airborne: b.airborne
    });
    if (!b.dropAt || t < b.dropAt) return;
    const scored = b.team === c.attack && b.captive === target && inZone(b, c.zones[b.team]);
    release(s, id);
    if (!scored) return;
    b.points++;
    s.teamScores[b.team]++;
    event(s, "delivery", id, target);
    if (s.teamScores[b.team] >= c.limit) c.over = true;
    else resetRound(s)
}

function captureAvailability(s, id, away) {
    const b = s.runs[id],
        c = s.capture;
    if (!c || !b || !!b.away === away) return;
    if (b.carrier) release(s, b.carrier);
    if (b.captive) release(s, id);
    stop(b);
    b.away = away;
    const side = 1 - b.team;
    if (side !== c.attack) return;
    if (away && c.targets[side] === id || !away && !c.targets[side]) {
        const options = Object.keys(s.runs).filter(key => s.runs[key].team === b.team && !s.runs[key].away);
        c.targets[side] = options[Math.floor(c.random() * options.length)] ? ? null;
        if (c.targets[side]) c.last[side] = c.targets[side]
    }
}

function captureView(c) {
    const {
        round,
        attack,
        deadline,
        limit,
        zones,
        targets,
        resume,
        event: event2,
        over
    } = c;
    return {
        round,
        attack,
        deadline,
        limit,
        zones,
        targets: targets.slice(),
        resume,
        event: event2,
        over
    }
}
var kits = [{
    name: "Sidearm",
    capacity: 12,
    delay: .22,
    refill: 1.25,
    points: 34
}, {
    name: "Rush",
    capacity: 24,
    delay: .115,
    refill: 1.8,
    points: 21
}, {
    name: "Longshot",
    capacity: 5,
    delay: 1.1,
    refill: 2.15,
    points: 85
}];
var magazineSize = kits[0].capacity;

function switchKit(r, slot, t) {
    if (r.respawnAt || !Number.isInteger(slot) || !kits[slot] || slot === r.slot || t < (r.swapAt ? ? 0)) return false;
    r.queuedTap = null;
    r.reserve[r.slot] = r.ammo;
    r.slot = slot;
    r.ammo = r.reserve[slot];
    r.reloadAt = 0;
    r.swapAt = t + .18;
    r.cool.fire = Math.max(r.cool.fire ? ? 0, r.swapAt);
    if (!r.ammo) reloadVillage(r, t);
    return true
}
var fireOrigin = (b, yaw) => ({
    x: b.x + .08 * Math.cos(yaw) + .12 * Math.sin(yaw),
    y: b.y + (b.crouched ? .96 : 1.3),
    z: b.z - .08 * Math.sin(yaw) + .12 * Math.cos(yaw)
});

function traceVillage(start, direction, bodies, marks, owner, team, time, map, doors) {
    const solid = map === "house" ? (x, y, z) => courtyardSolid(x, y, z, doors, time) : map === "bank" ? (x, y, z) => bankSolid(x, y, z, doors, time) : map === "docks" ? dockSolid : villageSolid;
    let limit = 64,
        victim = null,
        target = -1;
    const {
        x: dx,
        y: dy,
        z: dz
    } = direction;
    for (const [id, b] of Object.entries(bodies)) {
        if (b.carrier || b.away || b.hp === 0 || id === owner || b.team === team || b.respawnAt > time || b.inv > time) continue;
        const u = b.x - start.x,
            v = b.z - start.z,
            den = dx * dx + dz * dz;
        if (den < .001) continue;
        const t = (u * dx + v * dz) / den,
            side = (u * dz - v * dx) ** 2 / den;
        if (t <= 0 || side > .38 ** 2) continue;
        const entry = Math.max(0, t - Math.sqrt((.38 ** 2 - side) / den));
        const y = start.y + dy * entry - b.y;
        if (entry < limit && y >= .05 && y <= (b.crouched ? 1.18 : 1.76)) {
            limit = entry;
            victim = id
        }
    }
    for (let i = 0; i < (marks ? .length ? ? 0); i++) {
        const m = marks[i];
        if (m.backAt > time) continue;
        const x = m.x - start.x,
            y = m.y - start.y,
            z = m.z - start.z,
            t = x * dx + y * dy + z * dz;
        if (t <= 0 || t >= limit) continue;
        if ((x - t * dx) ** 2 + (y - t * dy) ** 2 + (z - t * dz) ** 2 <= .49 ** 2) {
            limit = t;
            target = i;
            victim = null
        }
    }
    for (let t = .06; t < limit; t += .1) {
        if (solid(start.x + t * dx, start.y + t * dy, start.z + t * dz)) {
            limit = t;
            target = -1;
            victim = null;
            break
        }
    }
    return {
        x: start.x + dx * limit,
        y: start.y + dy * limit,
        z: start.z + dz * limit,
        victim,
        target
    }
}

function equipVillage(r, map = "canal") {
    Object.assign(r, {
        map,
        ground: r.y,
        slot: map === "house" ? 1 : 0,
        reserveMax: kits.map(k => k.capacity),
        reserve: kits.map(k => k.capacity),
        hp: 100,
        ammo: map === "house" ? kits[1].capacity : magazineSize,
        reloadAt: 0,
        respawnAt: 0,
        crouched: false,
        pitch: 0,
        shotsFired: 0,
        lastHitAt: -10
    })
}

function reloadVillage(r, t) {
    if (r.respawnAt || r.reloadAt || r.ammo === kits[r.slot].capacity) return false;
    r.queuedTap = null;
    r.reloadAt = t + kits[r.slot].refill;
    return true
}

function tickVillageLife(r, t) {
    if (!r.hp && !r.carrier && !r.respawnAt && r.stun > 0 && t >= r.stun) r.respawnAt = t;
    if (r.respawnAt && t >= r.respawnAt) {
        r.input = {
            x: 0,
            z: 0,
            use: false,
            crouch: false,
            ax: Math.sin(r.home.heading),
            az: Math.cos(r.home.heading),
            ay: 0
        };
        Object.assign(r, r.home, {
            hp: 100,
            queuedTap: null,
            brain: null,
            crouched: false,
            pitch: 0,
            ammo: kits[r.slot].capacity,
            reserve: kits.map(k => k.capacity),
            airborne: false,
            vy: 0,
            ground: r.home.y,
            jumpUntil: -1,
            respawnAt: 0,
            reloadAt: 0,
            inv: t + 1.25,
            vx: 0,
            vz: 0,
            speed: 0,
            stun: 0,
            activity: "idle"
        })
    }
    if (r.reloadAt && t >= r.reloadAt) {
        r.ammo = kits[r.slot].capacity;
        r.reloadAt = 0
    }
}

function tapVillage(s, id, r) {
    const wait = (r.cool.fire ? ? 0) - s.roundTime;
    if (wait > 0 && wait <= .060001 && !r.queuedTap && !r.reloadAt && !r.respawnAt && r.ammo > 0) {
        r.queuedTap = { ...r.input,
            expires: s.roundTime + .105
        };
        return true
    }
    return shootVillage(s, id, r)
}

function advanceVillageFire(s, id, r) {
    if (r.queuedTap && s.roundTime > r.queuedTap.expires) r.queuedTap = null;
    if (r.input.use || r.queuedTap) shootVillage(s, id, r)
}

function shootVillage(s, id, r) {
    const t = s.roundTime,
        kit = kits[r.slot];
    if (s.capture && (s.capture.over || s.capture.resume > t || r.away || busy(r, t))) return false;
    if (r.respawnAt || r.reloadAt || r.ammo < 1 || t < (r.cool.fire ? ? 0)) return false;
    const {
        ax,
        az,
        ay = 0
    } = r.queuedTap ? ? r.input;
    r.queuedTap = null;
    const len = Math.hypot(ax, ay, az);
    if (len < .01) return false;
    r.heading = Math.atan2(ax, az);
    r.pitch = Math.atan(ay);
    r.flash = t + .12;
    r.cool.fire = t + kit.delay;
    r.active = true;
    r.inv = 0;
    r.ammo--;
    r.shotsFired++;
    const from = fireOrigin(r, r.heading),
        hit = traceVillage(from, {
            x: ax / len,
            y: ay / len,
            z: az / len
        }, s.runs, s.practiceMarks, id, r.team, t, r.map, s.doors);
    if (hit.victim && s.capture) damageContestant(s, id, hit.victim, kit.points);
    else if (hit.victim) {
        const peer = s.runs[hit.victim];
        peer.hp = Math.max(0, peer.hp - kit.points);
        peer.lastHitAt = t;
        if (!peer.hp) {
            peer.queuedTap = null;
            peer.falls++;
            peer.respawnAt = t + 2.5;
            peer.reloadAt = 0;
            peer.speed = peer.vx = peer.vz = 0;
            peer.activity = "down";
            r.points++;
            s.teamScores[r.team]++
        }
    } else if (hit.target >= 0) {
        s.practiceMarks[hit.target].backAt = t + 2.5;
        r.points++;
        s.teamScores[r.team]++
    }
    s.traces = s.traces.filter(v => t - v.at < (v.floor ? .38 : .16));
    const impacted = s.runs[hit.victim];
    const floor = impacted ? {
        x: impacted.x,
        z: impacted.z,
        y: impacted.ground ? ? impacted.y
    } : null;
    s.traces.push({
        id: ++s.shotId,
        by: id,
        slot: r.slot,
        at: t,
        from,
        ...floor ? {
            floor
        } : {},
        to: {
            x: hit.x,
            y: hit.y,
            z: hit.z
        },
        hit: !!hit.victim || hit.target >= 0,
        scored: hit.target >= 0 || !!hit.victim && !s.runs[hit.victim].hp
    });
    if (!r.ammo) reloadVillage(r, t);
    return true
}
export {
    activeGames,
    briefs,
    mainBriefs,
    quickMenu,
    maxTurns,
    holdSeconds,
    stunTime,
    liftTime,
    dropTime,
    carrySeconds,
    teamNames,
    inZone,
    busy,
    startCapture,
    captureAction,
    beginHold,
    useCapture,
    updateCapture,
    captureAvailability,
    captureView,
    kits,
    switchKit,
    fireOrigin,
    traceVillage,
    equipVillage,
    reloadVillage,
    tickVillageLife,
    tapVillage,
    advanceVillageFire
};