import {
    bankFloor,
    bankSolid,
    bankSpawn,
    doorBlocksMove,
    doorSolid
} from "./shared-LIYWMWTJ.js";
import {
    cast
} from "./shared-B3HP46EI.js";
var toiletStation = Object.freeze({
    id: "toilet",
    label: "Use toilet",
    place: "WC",
    room: "wc",
    clip: "toilet",
    x: -23.46,
    z: -12.68,
    yaw: Math.PI / 2,
    standX: -22.55,
    standZ: -12.68
});
var toiletRiseSeconds = 1.45;
var toiletDropAt = 2.15;
var toiletFlushAt = .41;
var smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t)
};

function toiletPose(age, remaining = null) {
    const exit = remaining === null ? 0 : toiletRiseSeconds - remaining;
    const sit = smooth(.05, .95, age) * (1 - smooth(.59, 1.4, exit));
    const reach = smooth(.04, toiletFlushAt, exit) * (1 - smooth(.45, .91, exit));
    return {
        sit,
        reach,
        lean: sit * (.095 + .019 * Math.sin(age * 1.78) + .11 * smooth(1.25, 1.94, age) * (1 - smooth(2.2, 2.75, age)))
    }
}

function toiletSoundCue(previous, age, remaining) {
    const exit = remaining === null ? 0 : toiletRiseSeconds - remaining;
    let cue = null;
    if (remaining === null && previous.age < toiletDropAt && age >= toiletDropAt && age - toiletDropAt < .4) cue = "wc-splash";
    if (previous.exit < toiletFlushAt && exit >= toiletFlushAt && exit - toiletFlushAt < .4) cue = "wc-flush";
    previous.age = age;
    previous.exit = exit;
    return cue
}
var closets = [{
    id: "garden",
    x: -10.25,
    z: -21.85,
    yaw: Math.PI / 2
}, {
    id: "living",
    x: 6.8,
    z: 14.3,
    yaw: Math.PI
}, {
    id: "bath",
    x: -20.3,
    z: -6.4,
    yaw: Math.PI / 2
}, {
    id: "bedroom",
    x: 3.3,
    z: 15.6,
    yaw: 0
}].map(c => {
    const side = Math.abs(Math.sin(c.yaw)) > .5;
    return { ...c,
        w: side ? .65 : 1.82,
        d: side ? 1.82 : .65,
        standX: c.x + 1.4 * Math.sin(c.yaw),
        standZ: c.z + 1.4 * Math.cos(c.yaw)
    }
});

function withinClosetReach(a, c) {
    const dx = a.x - c.x,
        dz = a.z - c.z;
    const forward = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
    return forward >= .58 && forward <= 2.18 && Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) <= 1.15
}
var looks = [{
    id: "signature",
    name: "Signature",
    type: "House entry"
}, {
    id: "warmup",
    name: "Warm-up",
    type: "Track top",
    outfit: "track",
    color: "#4c9989",
    accent: "#eff1cb",
    trousers: "#283837"
}, {
    id: "offduty",
    name: "Off Duty",
    type: "Lounge wear",
    outfit: "vest",
    female: "halter",
    color: "#bf7864",
    accent: "#eedbc9",
    trousers: "#584c55"
}, {
    id: "afterhours",
    name: "After Hours",
    type: "Evening wear",
    outfit: "jacket",
    female: "blouse",
    color: "#444e73",
    accent: "#e9d9bd",
    trousers: "#292934"
}, {
    id: "linen",
    name: "Golden Hour",
    type: "Linen shirt",
    outfit: "shirt",
    female: "kurta",
    color: "#dec295",
    accent: "#935637",
    trousers: "#695e51"
}];
var lookById = new Map(looks.map(look => [look.id, look]));

function closetAvailable(a) {
    return !a.seat && !a.station && !a.greeting && !a.sparOpponent && !a.moveTime
}
var buzzerDayMs = 4 * 60 * 1e3;
var seasonDays = 5;

function newBuzzerSeason() {
    return {
        start: null,
        day: 1,
        closed: false,
        rev: 0,
        scores: new Map
    }
}

function seasonCutoff(board) {
    return board.start === null ? Infinity : board.start + seasonDays * buzzerDayMs
}

function remember(board, player) {
    if (!board.scores.has(player.id)) board.scores.set(player.id, {
        id: player.id,
        name: player.name,
        points: 0,
        wins: 0
    });
    return board.scores.get(player.id)
}

function openRankedCall(h, now) {
    const board = h.buzzerSeason;
    if (!board || now >= seasonCutoff(board)) return false;
    if (board.start === null) {
        board.start = now;
        h.dayOrigin = now;
        board.rev++
    }
    for (const p of h.players.values()) remember(board, p);
    return true
}

function scoreBuzzerCall(h, call) {
    const board = h.buzzerSeason,
        race = call.arena.season;
    if (!call.ranked || call.scored || race.kind !== "results") return;
    const results = new Map(race.results.map(row => [row.id, row]));
    for (const player of call.arena.players.values()) {
        const actor = call.entries.get(player.id),
            row = results.get(actor);
        if (!row ? .played) continue;
        const score = remember(board, player);
        score.points += row.award;
        score.wins += race.cast[actor].wins
    }
    call.scored = true;
    board.rev++
}

function tickBuzzerSeason(h, now) {
    const board = h.buzzerSeason;
    if (!board || board.start === null || board.closed) return;
    const day = Math.min(seasonDays, 1 + Math.floor(Math.max(0, now - board.start) / buzzerDayMs));
    if (day !== board.day) {
        board.day = day;
        board.rev++
    }
    if (now >= seasonCutoff(board) && (!h.gardenCall ? .ranked || h.gardenCall.scored)) {
        for (const p of h.players.values()) remember(board, p);
        board.closed = true;
        board.rev++
    }
}

function buzzerStandings(h) {
    const board = h.buzzerSeason;
    if (!board) return null;
    const rows2 = new Map(board.scores);
    if (!board.closed) {
        for (const p of h.players.values())
            if (!rows2.has(p.id)) rows2.set(p.id, {
                id: p.id,
                name: p.name,
                points: 0,
                wins: 0
            })
    }
    const ranked = [...rows2.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const winners = board.closed ? ranked.filter(p => p.points > 0 && p.points === ranked[0].points && p.wins === ranked[0].wins).map(p => p.id) : [];
    return {
        day: board.day,
        started: board.start !== null,
        final: board.closed,
        rows: ranked,
        winners
    }
}
var seriesPool = Object.freeze(["nazar", "bombtag", "mitti", "hatking", "summit", "stones", "standoff", "lightsout"]);
var seriesNames = Object.freeze({
    nazar: "Nazar",
    bombtag: "Bomb Tag",
    mitti: "DirtRush",
    hatking: "Hat King",
    summit: "BopBop",
    stones: "Stepping Stones",
    standoff: "Standoff",
    lightsout: "Lights Out"
});
var seriesGuide = Object.freeze({
    nazar: "nazar",
    bombtag: "bomb-tag",
    mitti: "dirtrush",
    hatking: "hat-king",
    summit: "bopbop",
    stones: "stepping-stones",
    standoff: "standoff",
    lightsout: "lights-out"
});
var fieldSize = n2 => n2 > 0 && n2 < 5 ? 6 : n2;
var briefingMs = 5e3;
var drawMs = 8800;
var seriesLength = pool => Math.min(5, pool.length);

function drawLineup(pool, draw, first) {
    return shuffledSeries(pool, draw, first).slice(0, seriesLength(pool))
}

function seriesLead(q, now) {
    if (q.index > 0 || q.deck.length < 2 || !q.pool) return briefingMs;
    q.reveal = {
        pool: q.pool,
        deck: q.deck,
        start: now,
        end: now + drawMs
    };
    return drawMs + briefingMs
}

function validPool(list) {
    return Array.isArray(list) && list.length > 0 && list.length <= seriesPool.length && new Set(list).size === list.length && list.every(k => seriesPool.includes(k))
}

function shuffledSeries(pool, draw, first) {
    const bag = pool.filter(id => id !== first),
        deck = first ? [first] : [];
    while (bag.length) deck.push(bag.splice(draw(bag.length), 1)[0]);
    return deck
}

function seriesField(q, players, excluded, random) {
    const humans = [...players.values()],
        taken = new Set(humans.map(p => p.actor));
    const candidates = shuffledSeries(cast.map(c => c.id).filter(id => !taken.has(id)), n2 => Math.floor(random() * n2)).sort((a, b) => Number(excluded.has(a)) - Number(excluded.has(b)));
    const count2 = fieldSize(humans.length) - humans.length;
    const bots = [...new Set([...q.bots ? ? [], ...candidates])].filter(id => !taken.has(id)).slice(0, count2);
    q.bots = bots;
    for (const player of humans)
        if (!q.scores.has(player.id)) {
            const {
                id,
                name,
                actor
            } = player;
            q.scores.set(id, {
                id,
                name,
                actor,
                points: 0,
                wins: 0
            })
        }
    for (const actor of bots) {
        const id = "bot-" + actor;
        if (!q.scores.has(id)) q.scores.set(id, {
            id,
            name: cast.find(c => c.id === actor).name + " \xB7 AI",
            actor,
            bot: true,
            points: 0,
            wins: 0
        })
    }
    return bots
}

function scoreLeg(q, call) {
    if (call.seriesScored || call.arena.season.kind !== "results") return;
    call.seriesScored = true;
    const entrants = [...q.scores.values()].filter(p => p.bot ? q.bots.includes(p.actor) : call.arena.players.has(p.id));
    const awards = new Map(call.arena.season.results.filter(r => r.played).map(r => [r.id, r.award]));
    for (const row of entrants) {
        if (!awards.has(row.actor)) continue;
        const ahead = entrants.filter(p => awards.get(p.actor) > awards.get(row.actor)).length;
        row.points += Math.round(100 * (entrants.length - ahead) / entrants.length);
        if (!ahead) row.wins++
    }
}

function ceremony(q, players, now, forfeit = false) {
    const rows2 = [...q.scores.values()].filter(p => p.bot ? !forfeit && q.bots.includes(p.actor) : players.has(p.id)).sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
    const first = rows2[0];
    return {
        rows: rows2,
        winners: rows2.filter(r => r.points === first.points && r.wins === first.wins).map(r => r.id),
        reason: forfeit ? "forfeit" : "score",
        started: now,
        until: now + 18e3
    }
}
var clashMaps = Object.freeze(["bank", "canal", "docks"]);
var mapNames = {
    bank: "Rotunda Bank",
    canal: "Canal Village",
    docks: "Dockyard",
    house: "Workshop"
};
var clashPoster = map => map === "docks" ? "docks" : map === "canal" ? "village" : "bank";

function openingMap(h, random) {
    const choices = clashMaps.filter(map => map !== h.lastClash && map !== h.lastClashStart);
    return choices[Math.floor(random() * choices.length)]
}

function nextClashMap(map) {
    const i = clashMaps.indexOf(map);
    return i < 0 ? null : clashMaps[(i + 1) % clashMaps.length]
}
var summitEdition = 6;
var summitName = "BopBop";
var finishOffset = .35;

function summitFrameTime(previous, current, lastDrawn, intervalMs, packetAgeMs) {
    const delayed = current + (packetAgeMs - intervalMs) / 1e3;
    return Math.min(current, Math.max(previous ? ? current, lastDrawn, delayed))
}
var summitLevels = [{
    name: "Ration Ki Race",
    seconds: 54,
    main: 3635048,
    trim: 14267768,
    sky: 11044721,
    gates: 8,
    goal: "Dodge the ration trolleys. Cross the kitchen before the cut."
}, {
    name: "Nomination Chowk",
    seconds: 52,
    main: 7815258,
    trim: 14660985,
    sky: 10058896,
    gates: 9,
    goal: "Jump the buzzer arms and slip through the nomination shutters."
}, {
    name: "Captain Ki Kursi",
    seconds: 58,
    main: 3369081,
    trim: 14792031,
    sky: 9995887,
    gates: 9,
    goal: "Grip the brass steps. Reach the captain\u2019s chair first."
}];
var summitMaps = [{
    id: "backlot-switchback",
    name: "Backlot Switchback",
    tip: "Take the outside lane around a trolley, then jump the sweeping arm.",
    line: [0, -2.4, -3.6, -1.5, 1.6, 3.4, 1.8, 0, 0],
    width: 0,
    gap: 0,
    rise: .08,
    obstacles: ["drum", "sweep", "drum"],
    wall: 3494731,
    panel: 8691337,
    accent: 9986884
}, {
    id: "velvet-gallery",
    name: "Velvet Gallery",
    tip: "Wait for the shutters to open before crossing the gallery.",
    line: [0, 1.5, 3.5, 3.5, 1, 0, -2.8, -2.8, 0],
    width: -.45,
    gap: -.18,
    rise: .03,
    obstacles: ["shutter", "drum", "sweep"],
    wall: 5385794,
    panel: 11434126,
    accent: 10051639
}, {
    id: "clockwork-court",
    name: "Clockwork Court",
    tip: "Jump the rotating arms and follow the staggered landings.",
    line: [0, 0, -1.8, 1.8, 0, -1.8, 1.8, 0, 0],
    width: .3,
    gap: .16,
    rise: .14,
    obstacles: ["sweep", "drum", "sweep"],
    wall: 5327675,
    panel: 11904376,
    accent: 5401710
}, {
    id: "neon-causeway",
    name: "Neon Causeway",
    tip: "Line up with the shutter opening before your next jump.",
    line: [0, -2, -3, -3.5, -1, 1.5, 3, 2, 0],
    width: -.2,
    gap: .08,
    rise: .02,
    obstacles: ["shutter", "sweep", "shutter"],
    wall: 2835286,
    panel: 6716830,
    accent: 9130622
}, {
    id: "monsoon-terrace",
    name: "Monsoon Terrace",
    tip: "On the curved decks, cross behind a moving drum.",
    line: [0, 2.5, .5, -2.3, -3.4, -1.4, 1.4, 3, 0],
    width: .55,
    gap: -.1,
    rise: .18,
    obstacles: ["drum", "shutter", "drum"],
    wall: 2970969,
    panel: 7904151,
    accent: 10579284
}];

function summitQuota(count2, level) {
    return level === 2 || count2 <= 1 ? 1 : Math.min(count2 - 1, Math.ceil(count2 * (level === 0 ? .7 : .5)))
}
var productions = ["D B C F P G C D S M C F P G", "G B F P G C M G D C F P G S", "S B C M S F P G C S M S C D S", "G B M C F P G C M G S F P G C", "M B C F P G M C D M C F P G M D"];

function longCourse(seed, level, mapIndex, edition) {
    const index2 = mapIndex ? ? (seed - level * 1013 >>> 0) % summitMaps.length,
        map = summitMaps[index2];
    const tokens = ["start", ...productions[index2].split(" ")];
    if (level === 1) tokens.splice(tokens.indexOf("C") + 1, 0, "M", "S");
    if (level === 2) tokens.push("C", "S", "M");
    if (edition >= 6) tokens.splice(1, 0, "V");
    tokens.push("finish");
    const spawn = {
            x: 0,
            y: 0,
            z: 4
        },
        surfaces = [{ ...spawn,
            id: 0,
            w: 14,
            d: 6.2,
            style: "pad",
            camp: true
        }],
        goals = [],
        hazards = [],
        switches = [];
    let z = 4,
        y = 0,
        previousDepth = 6.2,
        switchId = null;
    const mirror = seed % 2 ? -1 : 1;
    const add = (x, w, d, step, extra = {}) => {
        const b = {
            id: surfaces.length,
            step,
            x,
            z,
            y,
            w,
            d,
            style: "pad",
            ...extra
        };
        surfaces.push(b);
        return b
    };
    for (const [step, kind] of tokens.entries()) {
        const fork = kind === "F" || kind === "P",
            first = step === 0,
            last = kind === "finish";
        const d = first ? 5.1 : fork ? 6.4 : kind === "V" ? 9.4 : kind === "C" ? 7.2 : 5.85;
        z -= first ? 6.2 : (previousDepth + d) / 2 + (kind === "M" ? 1.05 : .75) + map.gap;
        previousDepth = d;
        y += level === 2 ? step % 3 === 1 ? .35 : 1.04 : level === 0 && step < 2 ? .98 : 0;
        if (!first) y += step % 2 * map.rise;
        const path = map.line[step % (map.line.length - 1)] * mirror;
        const x = last ? 0 : path * .72;
        const branch = kind === "F" ? switches.length : kind === "P" ? switchId : 0;
        const sign = (index2 + level + branch) % 2 ? 1 : -1;
        let b;
        if (fork) {
            b = add(sign * 3.1, 4.7, d, step, {
                lane: "outer"
            });
            const inner = add(-sign * 2.05, 2.65, d, step, {
                lane: "inner"
            });
            inner.belt = {
                x: inner.x,
                z,
                w: 2.05,
                d: d - .4,
                speed: 3.25
            };
            if (kind === "F") {
                switchId = switches.length;
                switches.push({
                    id: switchId,
                    surface: b.id,
                    x: b.x,
                    z: b.z,
                    y,
                    radius: .9,
                    seconds: 4
                })
            } else {
                hazards.push({
                    kind: "shutter",
                    x: inner.x,
                    z,
                    y,
                    span: inner.w / 2,
                    radius: .19,
                    phase: step * .86,
                    rate: 1.45,
                    switchId
                });
                inner.switchId = switchId
            }
            b.alternative = inner.id
        } else {
            b = add(kind === "V" ? 0 : x, last ? 11 : kind === "C" ? 12 : kind === "V" ? 10.8 : 8.5 + map.width, d, step, {
                camp: kind === "C" || last
            });
            if (kind === "M") Object.assign(b, {
                w: 5.8,
                swing: 1.42,
                rate: .83 + .11 * level,
                phase: step + .6 * index2
            });
            if (kind === "B") {
                b.belt = {
                    x: x + sign * 1.6,
                    z,
                    w: 2.05,
                    d: d - .4,
                    speed: 2.9 + level * .35
                };
                hazards.push({
                    kind: "mic",
                    x: b.belt.x,
                    z: z - .32,
                    y,
                    length: 3.05,
                    radius: .72,
                    span: 2.35,
                    rate: 1.6 + level * .18,
                    phase: seed % 17 * .4
                })
            }
            if (["D", "S", "G"].includes(kind)) {
                const type = {
                    D: "drum",
                    S: "sweep",
                    G: "shutter"
                }[kind];
                hazards.push({
                    kind: type,
                    x,
                    z,
                    y,
                    span: b.w * (kind === "D" ? .31 : kind === "S" ? .42 : .5),
                    radius: kind === "D" ? .82 : .19,
                    phase: seed % 19 * .28 + step * 1.3,
                    rate: (kind === "S" && step % 2 ? -1 : 1) * (1.12 + .12 * level),
                    trolley: level === 0
                })
            }
        }
        goals.push({
            x: b.x,
            z,
            y,
            surface: b.id
        })
    }
    const vaarDeck = tokens.indexOf("V") >= 0 ? surfaces[goals[tokens.indexOf("V")].surface] : null;
    const host = vaarDeck ? {
        surface: vaarDeck.id,
        x: (index2 + level) % 2 ? 9.45 : -9.45,
        y: vaarDeck.y + 1.1,
        z: vaarDeck.z - 2
    } : null;
    return {
        key: "summit",
        edition,
        seed,
        level,
        mapIndex: index2,
        seconds: [79, 83, 89][level] + (host ? 4 : 0),
        ...host ? {
            host
        } : {},
        surfaces,
        goals,
        hazards,
        switches,
        walls: [],
        spawn,
        size: 18
    }
}

function summitCourse(seed, level = 0, edition = 2, mapIndex = null) {
    if (edition >= 5) return longCourse(seed, level, mapIndex, edition);
    const spec = summitLevels[level],
        surfaces = [],
        goals = [],
        hazards = [];
    const mirror = seed % 2 ? -1 : 1;
    const bend = [
        [0, -1, -2, -1, 1, 3, 1, 0],
        [0, 1, 3, 1, -2, -3, -1, 1, 0],
        [0, -1, -2, 0, 2, 1, -1, 0, 0]
    ][level];
    const map = edition >= 3 ? summitMaps[mapIndex] : null;
    const spawn = {
        x: 0,
        z: 4,
        y: 0
    };
    surfaces.push({ ...spawn,
        id: 0,
        w: 14,
        d: 6.2,
        style: "pad",
        camp: true
    });
    let z = 4,
        y = 0;
    for (let i = 0; i < spec.gates; i++) {
        z -= i === 0 ? 6.2 : level === 1 ? 5.7 : 5.35;
        y += level === 0 ? i < 2 ? .98 : 0 : level === 1 ? 0 : i % 3 === 1 ? .35 : 1.32;
        if (map && i > 0) {
            z -= map.gap;
            y += map.rise * (i % 2)
        }
        const last = i === spec.gates - 1;
        const b = {
            id: i + 1,
            step: i,
            x: bend[i] * mirror,
            z,
            y,
            w: last ? 11 : level === 0 ? 9 : level === 1 ? 7.9 : 7.6,
            d: i === 0 ? 5.1 : 4.7,
            style: "pad",
            camp: i % 3 === 2 || last
        };
        if (map) {
            b.x = map.line[i] * mirror;
            b.w += map.width
        }
        if (level === 1 && [2, 5].includes(i)) {
            b.swing = 1.45;
            b.rate = .75;
            b.phase = seed % 7 + i
        }
        surfaces.push(b);
        goals.push({
            x: b.x,
            z,
            y,
            surface: b.id
        });
        if (edition >= 4 && i === [1, 3, 4][level]) {
            const side = seed % 2 ? 1 : -1,
                width3 = 2.05;
            b.belt = {
                x: b.x + side * b.w * .19,
                z: b.z,
                w: width3,
                d: b.d - .4,
                speed: 2.9 + level * .35
            };
            hazards.push({
                kind: "mic",
                x: b.belt.x,
                z: b.z - .32,
                y,
                phase: seed % 17 * .4,
                length: 3.05,
                radius: .72,
                span: 2.35,
                rate: 1.6 + level * .18
            });
            continue
        }
        if (i === 0 || last || b.swing) continue;
        const phase = seed % 19 * .28 + i * 1.3;
        if (map) {
            const kind = map.obstacles[(i + level) % map.obstacles.length];
            hazards.push({
                kind,
                x: b.x,
                z: b.z,
                y,
                phase,
                span: b.w * (kind === "drum" ? .31 : kind === "sweep" ? .43 : .5),
                radius: kind === "drum" ? .82 : .19,
                rate: (kind === "sweep" && i % 2 ? -1 : 1) * (1.12 + .12 * level)
            })
        } else if (edition >= 2 && level === 1 && i === 4) {
            hazards.push({
                kind: "shutter",
                x: b.x,
                z: b.z,
                y,
                span: b.w / 2,
                radius: .19,
                phase,
                rate: 1.45
            })
        } else if (level === 0 && i % 2 === 1 || level === 2 && i % 3 === 1) {
            hazards.push({
                kind: "drum",
                x: b.x,
                z: b.z,
                y,
                span: b.w * .32,
                radius: .87,
                phase,
                rate: level === 2 ? 1.7 : 1.3
            })
        } else if (level === 1 && i % 2 === 1 || level === 2 && i === 5) {
            hazards.push({
                kind: "sweep",
                x: b.x,
                z: b.z,
                y,
                span: b.w * .43,
                radius: .2,
                phase,
                rate: (i % 4 === 1 ? 1 : -1) * (level === 2 ? 1.55 : 1.18)
            })
        }
    }
    return {
        key: "summit",
        edition,
        seed,
        level,
        mapIndex,
        surfaces,
        goals,
        hazards,
        walls: [],
        spawn,
        size: 18
    }
}

function obstaclePose(h, t, switchTimes) {
    const angle2 = h.phase + t * h.rate;
    if (h.kind === "mic") {
        const swing = Math.sin(angle2) * Math.asin(h.span / h.length);
        return {
            angle: swing,
            x: h.x + Math.sin(swing) * h.length,
            y: h.y + .82 + h.length * (1 - Math.cos(swing)),
            z: h.z
        }
    }
    let aperture = h.kind === "shutter" ? Math.min(h.span, .36 + (1 + Math.sin(angle2)) * .88) : 0;
    if (h.switchId != null) {
        const pressed = switchTimes ? .[h.switchId],
            age = t - (pressed ? .start ? ? -Infinity),
            remaining = (pressed ? .until ? ? -Infinity) - t;
        const open = Math.max(0, Math.min(1, age / .18, remaining / .24));
        aperture = .03 + (h.span - .03) * open
    }
    return {
        x: h.x + (h.kind === "drum" ? Math.sin(angle2) * h.span : 0),
        z: h.z,
        angle: angle2,
        aperture
    }
}

function obstacleContact(h, body, t) {
    if (h.kind === "mic") {
        const p2 = obstaclePose(h, t),
            dx2 = body.x - p2.x,
            dz2 = body.z - p2.z;
        const top3 = body.y + (body.diving ? .6 : 1.45);
        const dy = Math.max(body.y + .3 - p2.y, p2.y - top3, 0);
        if (dx2 * dx2 + dy * dy + dz2 * dz2 > (h.radius + .3) ** 2) return null;
        const side = Math.cos(h.phase + t * h.rate) >= 0 ? 1 : -1;
        const pushX = dx2 + side * .75,
            d2 = Math.hypot(pushX, dz2) || 1;
        return {
            x: pushX / d2,
            z: dz2 / d2
        }
    }
    if (body.y < h.y - .35 || body.y > h.y + (h.kind === "shutter" ? 2.05 : h.kind === "drum" ? 1.25 : .53)) return null;
    const p = obstaclePose(h, t),
        dx = body.x - p.x,
        dz = body.z - p.z;
    if (Math.abs(dz) > h.span + 1 || Math.abs(dx) > h.span + 1) return null;
    let x = dx,
        z = dz;
    if (h.kind === "shutter") {
        if (Math.abs(dx) > h.span + .34 || Math.abs(dx) < p.aperture - .32 || Math.abs(dz) > h.radius + .32) return null;
        return {
            x: 0,
            z: dz >= 0 ? 1 : -1
        }
    }
    if (h.kind === "sweep") {
        const ux = Math.cos(p.angle),
            uz = Math.sin(p.angle);
        const along = Math.max(-h.span, Math.min(h.span, dx * ux + dz * uz));
        x -= along * ux;
        z -= along * uz
    }
    const d = Math.hypot(x, z);
    if (d > h.radius + .34) return null;
    return d > .001 ? {
        x: x / d,
        z: z / d
    } : {
        x: Math.cos(p.angle),
        z: Math.sin(p.angle)
    }
}
var showdownKeys = Object.freeze(["stones", "standoff", "lightsout"]);
var bridge = Object.freeze({
    rows: 9,
    step: 3.22,
    x: 1.45,
    w: 2.48,
    d: 2.28
});
var draws = 6;
var signalDuration = 2.45;
var blackoutGrace = 2.5;

function showingOwnResult(body, time) {
    const at = body ? .finish ? ? body ? .outAt;
    return at != null && body.done && !body.away && time - at < .87
}
var plazaRadius = 10.6;
var studio = {
    x: 12,
    z: 15
};
var cover = [{
    x: 0,
    z: 0,
    w: 4.6,
    d: 1.88,
    h: 2.08,
    type: "deck"
}, ...[-1, 1].flatMap(i => [{
    x: i * 7.38,
    z: 0,
    w: 1.3,
    d: 4.5,
    h: 2.65,
    type: "speaker"
}, {
    x: 0,
    z: i * 9.48,
    w: 5,
    d: 1.18,
    h: 1.97,
    type: "screen"
}, ...[-1, 1].map(j => ({
    x: i * 5.4,
    z: j * 6.25,
    w: 2.33,
    d: 2.33,
    h: 3.08,
    type: "stack"
}))])];
var props = Object.freeze({
    revolver: {
        name: "Revolver",
        reach: 23,
        delay: .45
    },
    baton: {
        name: "Glow stick",
        reach: 2.76,
        delay: .78,
        impact: 25,
        push: 8.2
    },
    blade: {
        name: "Neon knife",
        reach: 2.16,
        delay: .49,
        impact: 25,
        push: 3.5
    },
    pulse: {
        name: "Pulse pistol",
        reach: 12.6,
        delay: 1.21,
        impact: 16,
        push: 2.9
    }
});
var heldClose = key => key === "baton" || key === "blade";

function spawnShowdown(key, i, n2) {
    if (key === "stones") {
        const width3 = Math.min(n2, 4);
        return {
            x: (i % width3 - (width3 - 1) * .5) * 1.17,
            y: 0,
            z: .15 + Math.floor(i / width3) * 1.08
        }
    }
    const a = i * Math.PI * 2 / n2;
    const x = Math.sin(a) * (key === "standoff" ? 8.65 : 10.32),
        z = Math.cos(a) * (key === "standoff" ? 8.65 : 12.9);
    const face = Math.atan2(-x, -z);
    if (key === "standoff") return {
        x,
        y: 0,
        z,
        heading: face
    };
    let heading = face,
        best = -Infinity;
    for (let i2 = -12; i2 <= 12; i2++) {
        const a2 = face + i2 * .09,
            dx = Math.sin(a2),
            dz = Math.cos(a2);
        const range = Math.min(16, dx ? (Math.sign(dx) * studio.x - x) / dx : 16, dz ? (Math.sign(dz) * studio.z - z) / dz : 16);
        const distance3 = range * clearFraction({
            x,
            z
        }, {
            x: x + range * dx,
            z: z + range * dz
        }, .58);
        const score = distance3 - Math.abs(i2) * .34;
        if (score > best) {
            heading = a2;
            best = score
        }
    }
    return {
        x,
        y: 0,
        z,
        heading
    }
}

function clearFraction(a, b, pad = 0, eyeFloor = 0) {
    const dx = b.x - a.x,
        dz = b.z - a.z;
    let hit = 1;
    for (const c of cover) {
        if (c.h < eyeFloor) continue;
        const w = c.w * .5 + pad,
            d = c.d * .5 + pad,
            ox = c.x - a.x,
            oz = c.z - a.z;
        if (!dx && Math.abs(ox) > w || !dz && Math.abs(oz) > d) continue;
        const l = dx ? (ox - w) / dx : -Infinity,
            r = dx ? (ox + w) / dx : Infinity;
        const u = dz ? (oz - d) / dz : -Infinity,
            v = dz ? (oz + d) / dz : Infinity;
        const lo = Math.max(0, Math.min(l, r), Math.min(u, v)),
            hi = Math.min(hit, Math.max(l, r), Math.max(u, v));
        if (hi >= lo) hit = lo
    }
    return hit
}

function nightCycle(t) {
    const phase = t % 9.4;
    return phase < 2.75 ? "live" : phase < 3.55 ? "warning" : "dark"
}

function stoneSpot(row, side) {
    return {
        x: side * bridge.x,
        z: -row * bridge.step
    }
}
var raftProfiles = [
    [
        [-.9904, -.2029],
        [-.8108, -.479],
        [-.3663, -.7823],
        [.1206, -.9814],
        [.2874, -1.0095],
        [.7278, -.8351],
        [.8594, -.7433],
        [.954, -.4369],
        [.9904, .2605],
        [.725, .538],
        [-.0354, 1.0004],
        [-.2328, 1.0044],
        [-.7367, .5037],
        [-.8233, .3834]
    ],
    [
        [-.94, .7241],
        [-.7692, .0096],
        [-.5302, -.3771],
        [-.0784, -.985],
        [.1466, -1.0638],
        [.4198, -.9217],
        [.6022, -.7468],
        [.7911, -.1907],
        [.9264, .5688],
        [.9251, .9419],
        [.8152, 1.0638],
        [.5577, 1.0544],
        [-.3729, .9279],
        [-.7808, .8431]
    ]
];
var lavaSeconds = 60;
var lavaWarning = 2;
var lavaLevel = -.44;
var tau = Math.PI * 2;

function lavaRocks(seed) {
    let state = seed >>> 0;
    const random = () => {
        state = Math.imul(state, 1664525) + 1013904223 >>> 0;
        return state / 4294967296
    };
    const rocks = Array.from({
        length: 25
    }, (_, i) => ({
        x: (i % 5 - 2) * 3.55 + (random() - .5) * .38,
        z: (Math.floor(i / 5) - 2) * 3.55 + (random() - .5) * .38,
        radius: 1.25 + random() * .18,
        angle: random() * tau,
        drop: Infinity
    }));
    for (const [i, r] of rocks.entries()) {
        r.x += .42 * Math.sin(Math.floor(i / 5) * 1.72);
        r.z += .24 * Math.cos(i % 5 * 1.49);
        r.profile = i % raftProfiles.length;
        r.scaleX = r.radius * (1 + .16 * Math.cos(r.angle * 2.1));
        r.scaleZ = r.radius * r.radius / r.scaleX;
        const cos = Math.cos(r.angle),
            sin = Math.sin(r.angle);
        r.outline = raftProfiles[r.profile].map(([u, v]) => {
            const x = u * r.scaleX,
                z = v * r.scaleZ;
            return {
                x: x * cos + z * sin,
                z: z * cos - x * sin
            }
        });
        r.edges = r.outline.map((p, j) => {
            const q = r.outline[(j + 1) % r.outline.length],
                dx = q.x - p.x,
                dz = q.z - p.z,
                length = Math.hypot(dx, dz);
            const nx = dz / length,
                nz = -dx / length;
            return {
                nx,
                nz,
                limit: p.x * nx + p.z * nz
            }
        })
    }
    const order = rocks.slice();
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]]
    }
    order.slice(0, -2).forEach((rock, i) => {
        rock.drop = 6 + i * (lavaSeconds - 8) / (order.length - 3)
    });
    return rocks
}

function rockHeight(rock, time) {
    if (time >= rock.drop) return lavaLevel - 2;
    return -.22 * Math.max(0, 1 - (rock.drop - time) / lavaWarning) ** 2
}

function surfaceHeight(rock, x, z, t) {
    const dx = x - rock.x,
        dz = z - rock.z,
        cos = Math.cos(rock.angle),
        sin = Math.sin(rock.angle);
    const u = (cos * dx - sin * dz) / rock.scaleX,
        v = (sin * dx + cos * dz) / rock.scaleZ;
    return rockHeight(rock, t) + .052 - .13 * (u * u + v * v) + .022 * Math.sin(4 * u + v) * Math.sin(3 * v - u)
}

function footing(rocks, x, z, t) {
    return rocks.find(rock => {
        if (t >= rock.drop) return false;
        const dx = x - rock.x,
            dz = z - rock.z;
        if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4) return false;
        return rock.edges.every(edge => dx * edge.nx + dz * edge.nz <= edge.limit + .055)
    })
}

function startLava(s) {
    const rocks = lavaRocks(s.course.seed),
        runners = Object.values(s.runs);
    s.lava = {
        rocks,
        entrants: runners.length,
        alive: runners.length
    };
    runners.forEach((r, i) => {
        const rock = rocks[(s.course.seed % 25 + i * 11) % 25];
        r.home = {
            x: rock.x,
            y: surfaceHeight(rock, rock.x, rock.z, 0),
            z: rock.z,
            heading: Math.atan2(-rock.x, -rock.z)
        };
        Object.assign(r, r.home, {
            grounded: true,
            edgeUntil: .1,
            jumpUntil: -1,
            pushX: 0,
            pushZ: 0
        })
    })
}

function lavaAction(s, id, cmd, t) {
    const r = s.runs[id];
    if (!r || r.outAt != null || r.away || s.resolvedAt != null || t < 0 || t >= lavaSeconds) return false;
    if (cmd === "jump" && t >= (r.cool.jump ? ? 0)) {
        r.jumpUntil = t + .12;
        return true
    }
    if (cmd !== "push" || t < (r.cool.push ? ? 0)) return false;
    r.cool.push = t + .8;
    r.pushedAt = t;
    const ax = r.input.ax,
        az = r.input.az;
    let target, distance3 = 1.75;
    for (const other of Object.values(s.runs)) {
        if (other === r || other.away || other.outAt != null || Math.abs(other.y - r.y) > 1.15) continue;
        const dx = other.x - r.x,
            dz = other.z - r.z,
            d = Math.hypot(dx, dz);
        if (d < distance3 && (d < .15 || dx * ax + dz * az > d * .4)) {
            target = other;
            distance3 = d
        }
    }
    if (target) {
        target.pushX = ax * 8.4;
        target.pushZ = az * 8.4;
        target.vy = Math.max(2.2, target.vy);
        target.grounded = false;
        target.edgeUntil = -1
    }
    return true
}

function botInput(s, id, r, t) {
    const rocks = s.lava.rocks,
        under = footing(rocks, r.x, r.z, t);
    if (r.goal === under) r.goal = null;
    if (!r.goal && under && under.drop - t < 1.9) {
        let best = -Infinity;
        for (const rock of rocks) {
            const d2 = Math.hypot(rock.x - r.x, rock.z - r.z);
            if (rock === under || rock.drop - t < 1 || d2 > 5.6) continue;
            const value = Math.min(8, rock.drop - t) - d2;
            if (value > best) {
                best = value;
                r.goal = rock
            }
        }
    }
    const dx = (r.goal ? .x ? ? r.x) - r.x,
        dz = (r.goal ? .z ? ? r.z) - r.z,
        d = Math.hypot(dx, dz);
    r.input = {
        x: d > .22 ? dx / d : 0,
        z: d > .22 ? dz / d : 0,
        ax: d ? dx / d : Math.sin(r.heading),
        az: d ? dz / d : Math.cos(r.heading),
        sprint: true
    };
    if (r.goal && r.grounded && under && Math.hypot(r.x - under.x, r.z - under.z) > .62) lavaAction(s, id, "jump", t)
}

function stepLava(s, dt, now) {
    if (s.resolvedAt != null) return;
    const t = s.roundTime,
        rocks = s.lava.rocks;
    let alive = 0;
    for (const [id, r] of Object.entries(s.runs)) {
        if (r.outAt != null) continue;
        if (r.away) {
            r.outAt = t;
            r.activity = "out";
            continue
        }
        const bot = s.cast[id].bot;
        if (bot) botInput(s, id, r, t);
        const input = r.input,
            pace = bot || now - input.at < 600 ? input.sprint ? 6.3 : 4.45 : 0;
        const blend = 1 - Math.exp(-dt * (r.grounded ? 18 : 6));
        r.vx += (input.x * pace - r.vx) * blend;
        r.vz += (input.z * pace - r.vz) * blend;
        r.speed = Math.hypot(r.vx, r.vz);
        if (r.speed > .12) r.heading = Math.atan2(r.vx, r.vz);
        if (r.jumpUntil >= t && r.edgeUntil >= t) {
            r.vy = 6.4;
            r.grounded = false;
            r.edgeUntil = r.jumpUntil = -1;
            r.cool.jump = t + .29
        }
        r.x += (r.vx + r.pushX) * dt;
        r.z += (r.vz + r.pushZ) * dt;
        const damp = Math.exp(-dt * 4);
        r.pushX *= damp;
        r.pushZ *= damp;
        const rock = footing(rocks, r.x, r.z, t),
            top3 = rock ? surfaceHeight(rock, r.x, r.z, t) : -Infinity;
        const before = r.y;
        r.vy -= 17 * dt;
        r.y += r.vy * dt;
        const followsSlope = r.grounded && Math.abs(before - top3) < .11;
        if (r.vy <= 0 && (followsSlope || before >= top3 - .035 && r.y <= top3)) {
            r.y = top3;
            r.vy = 0;
            r.grounded = true;
            r.edgeUntil = t + .095
        } else r.grounded = false;
        r.activity = r.grounded ? r.speed > .18 ? "run" : "idle" : "jump";
        if (r.y <= lavaLevel) {
            r.y = lavaLevel;
            r.outAt = t;
            r.falls++;
            r.activity = "out";
            r.vx = r.vy = r.vz = r.speed = 0
        } else alive++
    }
    s.lava.alive = alive;
    if (!alive || alive === 1 && s.lava.entrants > 1) s.resolvedAt = t
}
var mazeLayout = {
    "x": -22,
    "z": -23.75,
    "scale": 1.2,
    "cell": .125,
    "rows": ["################################################################################################################################################################################################################################################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "#####...................##...................##...................##..................###..................##...................##............#########.######............##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##.###........#########.######........######...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................#######.......#########.######.......#######...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................#########.....#########.######......########...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................########.......#####.##.######......########...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##.###...............##...............######...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##...................##...................##...................##...................##...................##............#......#.........................................#...................##...................###############", "#########################################################################################################################################......##############.......#######################################################################............#......#.........................................########################################################", "#########################################################################################################################################......##############.......###########################################################################################.........................................########################################################", "#####...................##...................##...................##......#...........##...#############...#.....................#......#.............................##...#...................##...................##...................##............#......#...................###########...............................##...................###############", "#####...................##...................##...................##......#...........##...#############...#.....................#......#..............................##..#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##...#############...#.....................#......#................................###...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##...#############...#.....................#......#.................................##...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##...#############...#.....................#......##.................................#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##....############...#######################......##.................................#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##..................##.............................#.................................#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##..................#................................................................#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##.................#.................................................................#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................##......#...........##................##.................................................................#...................##...................##...................##............#......#...................#.........#...............................##...................###############", "#####...................##...................##...................######################...............##..................................................................#...................##...................##...................##............#......#...................###########...............................##...................###############", "#####...................##...................##...................######################..............##...................................................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................######################...................................................................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................######################...................#######################.........................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................######################...................##....................#.........................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................######################....................#....................#.........................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................######################....................#....................#.........................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................##############......##....................#....................#.........................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "#####...................##...................##...................##......#...........##....................#....................#.........................................#...................##...................##...................##............#......#.............................#...............................##...................###############", "###########################################################################...........##....................#....###......##.....#.........................................################################################################............#......#.............................#...........#...................####################################", "###################################################################....................#....................###########################################....................#..........#####################################################............########.............................#############...................####################################", "#####...................##...................##...................#....................#.................................##......#..................#......................#..........#................................................................................................................#.....................#...................###############", "#####...................##...................##...................#....................#.................................#.......#..................#......................#..........#................................................................................................................#.....................#...................###############", "#####...................##...................##...................#....................#................................##.......#..................#......................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#................................#........#..................#......................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#...............................##........#..................#......................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#...............................#.........#..................#......................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.........................................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#................###......................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.........................................#.............###..#......................#..........#...........................................................................................................######.....................#...................###############", "#####...................##...................##...................#....................#.............####################........#...........##.....#......................#..........#.................#..............................................................................................#.....................#...................###############", "#####...................##...................##...................#....................#.............####################........#..................#......................#..........#.................##.............................................................................................#.....................#...................###############", "#####...................##...................##...................#....................#..............###################........#..................#......................#..........#..................##............................................................................................#.....................#...................###############", "#####...................##...................##...................#....................###########################################..................#......................#..........#....................##..........................................................................................#.....................#...................###############", "###################################################################.............................................................#####################......................#..........##########............##......######################.........................................#####################.....................###################################", "##############################################....................#.................................................................................#......................############........########......#############################.....................#####################........................................................................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#...............................................................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#...............................................................#..........................................#........#...................................................................................####", "#####...................##...................#....................#.................................................................................#...............................................................#..........................................#........#.........##........##################################..............................####", "#####...................##...................#....................#.................................................................................#....................................##.........................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#.....................................##........................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#.......................................##......................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#........................................##.....................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#.........##........#...........#....................#..............................####", "#####...................##...................#....................#.................................................................................#..........................................##...................#..........................................#........#.........##........#...........#....................#..............................####", "###################################################################....................###########################################..................#########.......#############################...................######################.....................##########.........##........#...........########################################################", "########################...............................................................######################...................##..................................#......######################...................#....................#........................................##........#...........########################################################", "########################...............................................................##..................##...................##..................................#......#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##..................................##.....#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##..................................##.....#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##...................................#.....#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##...................................#.....#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##..................###...................................#.....#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##...................##.................#.....................................#.....#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##....................#.................#...........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##....................##................##..........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##.....................##................#..........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##.....................##................#..........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##......................##...............#..........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##.......................#...............##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "########################...............................................................##..................##...................##.........................................#...................##...................#....................#........................................##........#...........#...................##...................###############", "##################################################################################################################################....................###########################################...................###########################################...................##############################################################################", "##################################################################################################################################....................######################...................##...................#...........#.....#########################...................##....................########################################################", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#.####......#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#######.....#......####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................########....#......####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................########....#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#.####......#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#...........#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##.........................................#....................##..................##...................#############.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##.........................................#.....................##.................##...................#...........#......####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##.........................................#......................##................##...................#.####......#......####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##.........................##..............#.......................##...............##...................#######.....#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##.......................###...............#........................#...............##...................########....#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##.....................###.................#.........................#..............##...................########....#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................###...................#...................##...................##...................#.####......#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#...........#......####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#############.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#...........#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#.####......#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................#######.....#.....#####...................#...................##....................#...................##...................###############", "#####...................##...................##...................##..................###..................##...................##....................#...................##...................##...................########....#......####...................#...................##....................#...................##...................###############", "##################################################################################################################################....................######################...................##...................########....#......########################...................##....................########################################################", "#############################################################################################################...................##....................#....................#...............................##########.####......#.....#########################.........................................########################################################", "#####...................##...................##...................##..................###..................##...................##....................#....................#...............................#........#...........#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##....................#....................#...............................#........#############.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##....................#....................#...............................#........#...........#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##....................#....................#...............................#........#.####......#......####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##....................#....................#...............................#........#######.....#......####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##....................#....................#...............................#........########....#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................#.....................#....................#...............................#........########....#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##..................##.....................#....................#...............................#........#.####......#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##..................#......................#....................#...............................#........#...........#......####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##..................#......................#....................#...............................#........#############......####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##.................##......................#....................#...............................#........#...........#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##.................#.......................#....................#...............................#........#.####......#.....#####...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##.................#.##....................#....................#...............................#........#######.....#........##...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##.........##.........#....................#...............................#........########....#........##...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##..........#.........#....................#...............................#........########....#........##...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##..........##........#....................#...............................#........#.####......#........##...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##...........#........#....................#...............................#........#...........#........##...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##...........##.......#....................#...............................#........#############........##...................#..................................................................................###############", "#####...................##...................##...................##..................###..................##...................##............#.......#....................#...............................#........#...........#........##...................#..................................................................................###############", "#############################################################################################################...................##............##......#...................##############......##############........#....................#######################...................########......#############################.........#########################", "########################################################################################...................##....................#######.......#############################..................#............##########..............................................................########......#############################....................##############", "#####...................##...................##...................##..................##...................##..........................................########......#.......................#.....................................................................................##.....#............##...................##....................##############", "#####...................##...................##...................##..................##...................##........................................................#.......................#.....................................................................................##.....##...........##...................##....................##############", "#####...................##...................##...................##..................##...................##........................................................#......................#......................................................................................##......#...........##...................##....................##############", "#####...................##...................##...................##..................##...................##........................................................#......................#......................................................................................##......#...........##...................##....................##############", "#####...................##...................##...................##..................##...................##........................................................#.....................##......................................................................................##......#...........##...................##....................##############", "#####...................##...................##...................##..................##...................##........................................................#.....................#.......................................................................................##......##..........##...................##....................##############", "#####...................##...................##...................##..................##.............................................................................#.............................................................................................................##..................##...................##....................##############", "#####...................##...................##...................##..................##..............................................................#..............#.............................................................................................................##..................##...................##....................##############", "#####...................##...................##...................##..................##..............................................................#..............#.............................................................................................................##..................##...................##....................##############", "#####...................##...................##...................##..................##.............#...............................................................#.............................................................................................................##..................##...................##....................##############", "#####...................##...................##...................##..................##..............##.........................................#####################....................................................................................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##................##.......................................#.........##........#....................................................................................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##.................###.....................................#.........##........#....................................................................................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##.#.................##....................................#.........##........#....................................................................................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##.##................##....................................#.........##........#..................................................######....######..................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##..##...............##....................................#.........##........#..................................................######....#######.................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##...#...............##....................................#.........##........#..................................................######....#######.................................#........##..................##...................##....................##############", "#####...................##...................##...................##..................##...##..............##...........................##########...######################.............................................######....#######.................................#........##..................##...................##....................##############", "########################################################################################....##.............##....................#####################################....#######################..........###############################................................#........#############################......########....................##############", "###############################################################################################......########....................######################.........................................###############################################################...........#........#############################......##########################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#........#..........................#.............####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#........#.........................##.............####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#.................................##..............####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#.................................#...............####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#................................##...............####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#................................#................####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#...............#.....................##..........####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#............###.......................##.........####################################", "#####...................##...................##...................##..................###..................##.......................................................................................................#....................##...................#...........#........####............................##.......####################################", "#####...................##...................##...................##..................###............########.......................................................................................................#....................##...................#...........#........#................................##......####################################", "#####...................##...................##...................##..................###...........###################################################.............................................................#....................##...................#...........#........#############################......##########################################", "#####...................##...................##...................##..................###...........#########.........................................#.............................................................#....................##...................#...........#.............................########......##########################################", "#####...................##...................##...................##..................###...........#########.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#####...................##...................##...................##..................###..................##.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#####...................##...................##...................##..................###...#####..........##.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#####...................##...................##...................##..................###..#######.........##.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#####...................##...................##...................##..................###..#######.........##.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#####...................##...................##...................##..................###..#######.........##.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#####...................##...................##...................##..................###..#######.........##.........................................#.............................................................#....................##...................#...........#.............................#...................####################################", "#############################################################################################################.....................##########################################........................................#....................######################...........#.............................#...................####################################", "###################################################################################################################################...................######################........................................#....................######################...........#.............................########......##########################################", "#####...................##...................##...................##..................###..................##...................#.#...................#..................................................................................##...................#...........#....................................##...........##...................###############", "#####...................##...................##...................##..................###..................##...................#.#...................#..................................................................................##...................#...........#......................................##.........##...................###############", "#####...................##...................##...................##..................###..................##...................#.#...................#..................................................................................##...................#...........#.......................................##........##...................###############", "#####...................##...................##...................##..................###..................##...................#.#...................#..................................................................................##...................#...........#.........................................##......##...................###############", "#####...................##...................##...................##..................###..................##...................#.#...................#..................................................................................##...................#...........#.................................................##...................###############", "#####...................##...................##...................##..................###..................##...................###...................#..................................................................................##...................#...........#.................................................##...................###############", "#####...................##...................##...................##..................###..................##........................#................#..................................................................................##...................#...........#.................................................##...................###############", "#####...................##...................##...................##..................###..................##.......................##................#..................................................................................##...................#...........#.................................................##...................###############", "#####...................##...................##...................##..................###..................##.......................#.................#..................................................................................##...................#...........###########.......................................##...................###############", "#####...................##...................##...................##..................###..................##......................##.................#..................................................................................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##......................#..................#..................................................................................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##.....................##..................#..................................................................................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##.....................#.......#...........#..................................................................................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##...................###......#............#..................................................................................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##...................#.#......#............#...................................................##.............................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##...................#.#......#............#..................................................##..............................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##...................#.#.....##............#..................................................#...............................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##...................#.#.....#.............#.................................................#................................##...................#.....................#.......................................##...................###############", "#####...................##...................##...................##..................###..................##...................#.#.....#.............#................................................##................................##...................#.....................#.......................................##...................###############", "#########################################################################################################################################......#################################################......##.................................######################.....................#.......................................####################################", "#########################################################################################################################################......########################################################.......#######....................######################.............................................................####################################", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##....................##............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##.....................#............................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##.....................##...........................................................#....................##...................#..............................................................#...................###############", "#####...................##...................#######################........................................#...................##......................#...........................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##......................##..........................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##.......................#..........................................................#....................##...................#..............................................................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#............................................#.................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#............................................##................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#.............................................#................#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#.............................................##...............#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................#...............#...................###############", "#####...................##...................##...................##........................................#...................##...................##.............................................................#....................##...................#..............................................##..............#...................###############", "########################################################################################....................######################...................##.............................................................#....................######################...............................................#..............###################################", "#########################################################################################...................######################...................######.............###########......#######....................##...................######################...................##############################......##########################################", "#####..........#........#....................#....................#...................###...................#...................##.........................................#......##...........#....................##...................##.....#.............#...................#...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#........##.........#....................##...................##.....#.............#...................#...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................######....###.......#....................##...................##.....#.............#...................#...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................######......##......#....................##...................##.....#.............#...................#...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#######.............#....................##...................##.....#.............#...................#...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#######.............#....................##...................##.....#.............#...................#...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#######.............#....................##...................##.....#.............#...................................................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................######..............#....................##...................##.....#.............#...............##..................................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#####...............#....................##...................##.....#.............#................#..................................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#...................#....................##...................##.....#.............#................##.................................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#...................#....................##...................##.....#.............#.................##................................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#...................#....................##...................##.....#.............#..................#................................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#...................#....................##...................##.....#.............#..................##...............................................................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#...................#....................##...................##.....#.............#...................#................................#..............................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#..####.............#....................##...................##.....#.............#...................#................................##.............................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#######.............#....................##...................##.....#.............#...................#.................................#.............................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#######.............#....................##...................##.....#.............#...................#.................................##............................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#######.............#....................##...................##.....#.............#...................#..................................#............................##############", "#####..........#........#....................#....................#...................###...................#...................##.........................................#.#####.............#....................##...................##.....#.............#...................#..................................##...........................##############", "#########################....................#....................#...................###...................######################.........................................#####################....................##...................################################################################.............#...........................##############", "###################################################################...................###...................######################.........................................#####################....................##...................######################...................##############################......##########################################", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##...................##...................#....................##..........#............................##....................##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................#############............................###########...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "#####...................##...................#..........................................#.......................................#..............................................................#....................##..........#........##...................#....................##.................................................#...........##############", "##############################################..........................................#..................######################.....................##########################################....................##..........#........######################....................######################....................###################################", "#########################.............................................................................................................................##########################################.....................############..................................................######################....................##########..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................#..........###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##.............................##########################", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "#####..........#........#.............................................................................................................................#...................##...................#.....................#.............................................................##..................##........................................###############", "########################################################################################....................#####################################################################################....................############........######################....................######################........................................###############", "###################################################################....................#....................#####################################################################################...............................#........######################..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##...............................#........##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "#####...................##...................##...................#....................#....................#...................##...................##...................##...................##........................................##...................#..................................................................................###############", "###################################################################....................#....................#####################################################################################...................###########################################....................###########################################...................###############", "################################################################################################################################################################################################....................###########################################....................###########################################...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................###########################################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "#####...................##...................##...................##..................#######################...................##...................##...................##...................#....................##...................##...................#....................##..................##...................##...................###############", "################################################################################################################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "##################################################################.#..................##########################################################################################################....................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "#################################################################################################################################################################################################...................############################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################", "################################################################################################################################################################################################################################################################################################################################################################"]
};
var {
    x: left,
    z: top,
    rows,
    cell
} = mazeLayout;
var spacing = .25;
var cols = Math.ceil(rows[0].length * cell / spacing);
var count = cols * Math.ceil(rows.length * cell / spacing);
var points = [];
var edges = [];
var main = new Set;
var padCells = [];
var built = false;

function openFloor(x, z, r = .23) {
    if (!Number.isFinite(x + z)) return false;
    const gx = (x - left) / cell,
        gz = (z - top) / cell,
        rr = r / cell;
    for (let j = Math.floor(gz - rr); j <= Math.floor(gz + rr); j++)
        for (let i = Math.floor(gx - rr); i <= Math.floor(gx + rr); i++) {
            if (rows[j] ? .[i] === ".") continue;
            const dx = Math.max(i - gx, 0, gx - i - 1),
                dz = Math.max(j - gz, 0, gz - j - 1);
            if (dx * dx + dz * dz <= rr * rr) return false
        }
    return true
}

function clearLine(a, b, radius = .03) {
    const dx = b.x - a.x,
        dz = b.z - a.z,
        n2 = Math.ceil(Math.hypot(dx, dz) / .16);
    for (let i = 1; i <= n2; i++)
        if (!openFloor(a.x + dx * i / n2, a.z + dz * i / n2, radius)) return false;
    return true
}

function build() {
    if (built) return;
    built = true;
    for (let i = 0; i < count; i++) {
        const x = left + (i % cols + .5) * spacing,
            z = top + (Math.floor(i / cols) + .5) * spacing;
        points[i] = openFloor(x, z, .235) ? {
            x,
            z
        } : null
    }
    for (let i = 0; i < count; i++) edges[i] = points[i] ? [i - 1, i + 1, i - cols, i + cols].filter(j => points[j] && Math.abs(points[j].x - points[i].x) <= spacing && clearLine(points[i], points[j], .233)) : [];
    const seen = new Set;
    let largest = [];
    for (let i = 0; i < count; i++)
        if (points[i] && !seen.has(i)) {
            const group = [i];
            seen.add(i);
            for (let k = 0; k < group.length; k++)
                for (const j of edges[group[k]])
                    if (!seen.has(j)) {
                        seen.add(j);
                        group.push(j)
                    }
            if (group.length > largest.length) largest = group
        }
    for (const i of largest) {
        main.add(i);
        if (openFloor(points[i].x, points[i].z, 1.14)) padCells.push(i)
    }
}

function nearestCell(p) {
    build();
    const col = Math.floor((p.x - left) / spacing),
        row = Math.floor((p.z - top) / spacing),
        guess = col + row * cols;
    if (main.has(guess) && clearLine(p, points[guess], .23)) return guess;
    let best = -1,
        distance3 = Infinity;
    for (let dz = -3; dz <= 3; dz++)
        for (let dx = -3; dx <= 3; dx++) {
            const i = guess + dz * cols + dx;
            if (!main.has(i)) continue;
            const d = (points[i].x - p.x) ** 2 + (points[i].z - p.z) ** 2;
            if (d < distance3 && clearLine(p, points[i], .23)) {
                best = i;
                distance3 = d
            }
        }
    if (best >= 0) return best;
    for (const i of main) {
        const d = (points[i].x - p.x) ** 2 + (points[i].z - p.z) ** 2;
        if (d < distance3) {
            best = i;
            distance3 = d
        }
    }
    return best
}

function flowFrom(p) {
    build();
    const origin = nearestCell(p),
        steps2 = new Int16Array(count).fill(-1),
        queue = [origin];
    steps2[origin] = 0;
    for (let i = 0; i < queue.length; i++)
        for (const j of edges[queue[i]])
            if (steps2[j] === -1) {
                steps2[j] = steps2[queue[i]] + 1;
                queue.push(j)
            }
    return steps2
}

function pathTo(a, b, field = flowFrom(b)) {
    let i = nearestCell(a);
    const path = [points[i]];
    while (field[i] > 0) {
        const next = edges[i].find(n2 => field[n2] === field[i] - 1);
        if (next === void 0) break;
        const prev = path.at(-2),
            corner = path.at(-1),
            p = points[next];
        if (prev && (prev.x === corner.x && corner.x === p.x || prev.z === corner.z && corner.z === p.z)) path.pop();
        path.push(p);
        i = next
    }
    if (clearLine(path.at(-1), b, .23)) path.push({
        x: b.x,
        z: b.z
    });
    if (path.length > 1 && clearLine(a, path[1], .25)) path.shift();
    return path
}

function padSite(random, from = null, used = []) {
    build();
    const field = from && flowFrom(from);
    let options = padCells.filter(i => !used.some(p => Math.hypot(p.x - points[i].x, p.z - points[i].z) < 5));
    if (!options.length) options = padCells;
    if (field) {
        const travel = options.filter(i => field[i] * spacing >= 16 && field[i] * spacing <= 32);
        if (travel.length) options = travel;
        else options = options.slice().sort((a, b) => Math.abs(field[a] * spacing - 23) - Math.abs(field[b] * spacing - 23)).slice(0, 4)
    }
    return { ...points[options[Math.min(options.length - 1, Math.floor(random() * options.length))]]
    }
}

function spawnGroup(center, n2, heading = 0) {
    const field = flowFrom(center),
        sn = Math.sin(heading),
        cs = Math.cos(heading);
    const rank = i => field[i] + Math.max(0, (points[i].x - center.x) * sn + (points[i].z - center.z) * cs) * 9;
    const sorted = [...main].filter(i => field[i] >= 0).sort((a, b) => rank(a) - rank(b));
    const spots = [];
    for (const i of sorted) {
        const p = points[i];
        if (spots.some(q => Math.hypot(q.x - p.x, q.z - p.z) < .96)) continue;
        spots.push({ ...p,
            y: 0,
            heading: 0
        });
        if (spots.length === n2) break
    }
    return spots
}

function roamSite(random) {
    build();
    return points[padCells[Math.floor(random() * padCells.length)]]
}

function moveBody(b, dx, dz) {
    for (const [key, delta] of [
            ["x", dx],
            ["z", dz]
        ]) {
        if (Math.abs(delta) < 1e-5) continue;
        const can = d => openFloor(b.x + (key === "x" ? d : 0), b.z + (key === "z" ? d : 0));
        if (can(delta)) {
            b[key] += delta;
            continue
        }
        let lo = 0,
            hi = 1;
        for (let i = 0; i < 5; i++) {
            const m = (lo + hi) * .5;
            if (can(delta * m)) lo = m;
            else hi = m
        }
        b[key] += delta * lo;
        if (key === "x") b.vx = 0;
        else b.vz = 0
    }
}
var huntSeconds = 90;
var signalSeconds = 30;
var safeRadius = 1.13;
var roundAmmo = 6;
var monsterTypes = ["wretch", "stalker", "smile", "siren", "keeper"];
var distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var playing = r => !r.away && r.outAt == null;
var round = value => Math.round(value * 100) / 100;

function shuffled(random, source) {
    const a = source.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]]
    }
    return a
}

function nextSignal(g, from) {
    g.leg++;
    g.deadline = g.leg * signalSeconds;
    g.pad = padSite(g.random, from, [...g.past, ...g.visited]);
    g.field = flowFrom(g.pad);
    g.visited.push(g.pad)
}

function startSeek(s, random, previous) {
    const g = s.seek = {
        random,
        heat: previous ? 2 : 1,
        leg: 0,
        previous: previous ? .scores ? ? {},
        visited: [],
        past: previous ? .visited ? ? [],
        monsters: [],
        order: previous ? .order ? ? shuffled(random, monsterTypes)
    };
    const ids = Object.keys(s.runs),
        home = padSite(random, null, previous ? .visited ? ? []);
    g.visited.push(home);
    nextSignal(g, home);
    g.entrants = ids.length;
    const firstRoute = pathTo(home, g.pad, g.field),
        turn = firstRoute.find(p => distance(p, home) > .65) ? ? g.pad;
    const spots = spawnGroup(home, ids.length, Math.atan2(turn.x - home.x, turn.z - home.z));
    ids.forEach((id, i) => {
        const r = s.runs[id],
            spot = spots[i],
            way = pathTo(spot, g.pad, g.field).find(p => distance(p, spot) > .5) ? ? g.pad;
        const heading = Math.atan2(way.x - spot.x, way.z - spot.z);
        Object.assign(r, spot, {
            heading,
            home: { ...spot,
                heading
            },
            hp: 100,
            ammo: roundAmmo,
            lamp: true,
            lampAt: -10,
            shotsFired: 0,
            shotAt: -10,
            hitAt: -10,
            hurtAt: -10,
            stamped: 0,
            bank: 0,
            stampAt: -10,
            away: !!previous ? .away.includes(id),
            path: [],
            planAt: 0,
            crouched: false,
            pitch: 0,
            formation: i,
            botDelay: .35 + random() * 1.1
        });
        r.input.ax = Math.sin(heading);
        r.input.az = Math.cos(heading)
    });
    const count2 = g.heat === 1 ? ids.length >= 10 ? 3 : 2 : 3;
    const types = g.heat === 1 ? g.order.slice(0, count2) : g.order.slice(-3);
    for (const [i, type] of types.entries()) {
        let nest = roamSite(random);
        if (i === 0) {
            const ambush = firstRoute.filter(p => distance(home, p) > 8 && distance(g.pad, p) > 4.5);
            if (ambush.length) nest = ambush[Math.floor(random() * ambush.length)]
        }
        for (let k = 0; k < 60 && (spots.some(p => distance(p, nest) < 6) || distance(g.pad, nest) < 3.5 || g.monsters.some(m => distance(m, nest) < 3)); k++) nest = roamSite(random);
        g.monsters.push({
            type,
            ...nest,
            yaw: 0,
            speed: 0,
            hitAt: -10,
            swipeAt: -10,
            slowUntil: 0,
            angryUntil: 0,
            attackReady: 5 + i,
            target: null,
            path: [],
            planAt: 4 + i,
            provoked: null
        })
    }
}

function insidePad(b, g) {
    return distance(b, g.pad) <= safeRadius && clearLine(b, g.pad)
}

function clearTarget(r, g) {
    return r.stamped === g.leg && insidePad(r, g)
}

function stamp(r, g, t) {
    if (r.stamped === g.leg || !insidePad(r, g)) return;
    r.stamped = g.leg;
    r.stampAt = t;
    r.progress = g.leg;
    r.active = true;
    r.bank += 25 + Math.min(5, Math.floor(Math.max(0, g.deadline - t) / 4));
    r.points = r.bank
}

function eliminate(r, t, why) {
    r.outAt = t;
    r.reason = why;
    r.vx = r.vz = r.speed = 0;
    r.activity = "out";
    r.lamp = false;
    r.points = 0
}

function seekAction(s, id, cmd, t) {
    const r = s.runs[id],
        g = s.seek;
    if (!r || !playing(r) || s.resolvedAt != null || t < 0 || t >= huntSeconds || t >= g.deadline) return false;
    if (cmd === "flashlight") {
        if (t - r.lampAt < .24) return false;
        r.lamp = !r.lamp;
        r.lampAt = t;
        return true
    }
    if (cmd !== "mazeFire" || r.ammo <= 0 || t - r.shotAt < .42) return false;
    r.ammo--;
    r.shotsFired++;
    r.shotAt = t;
    r.active = true;
    const dx = Math.sin(r.heading),
        dz = Math.cos(r.heading),
        slope = Math.tan(r.pitch);
    let hit = null,
        nearest2 = 23;
    for (const m of g.monsters) {
        const x = m.x - r.x,
            z = m.z - r.z,
            along = x * dx + z * dz,
            side = Math.abs(x * dz - z * dx);
        const height = (r.crouched ? 1.02 : 1.55) + along * slope;
        if (along < 0 || along >= nearest2 || side > .41 + along * .012 || height < .08 || height > 2.05 || !clearLine(r, m)) continue;
        hit = m;
        nearest2 = along
    }
    if (hit) {
        hit.hitAt = r.hitAt = t;
        hit.slowUntil = t + .63;
        hit.angryUntil = t + 3.15;
        hit.provoked = id;
        hit.planAt = 0
    }
    return true
}

function steer(b, path) {
    while (path.length && distance(b, path[0]) < .11) path.shift();
    const p = path[0];
    if (!p) return {
        x: 0,
        z: 0
    };
    const d = distance(b, p);
    return {
        x: (p.x - b.x) / d,
        z: (p.z - b.z) / d
    }
}

function planMonster(m, players, g, t) {
    let target = null,
        nearest2 = Infinity;
    for (const [id, r] of players) {
        if (clearTarget(r, g)) continue;
        const d = distance(m, r);
        if (id === m.provoked && t < m.angryUntil) {
            target = [id, r];
            break
        }
        if (d < nearest2) {
            nearest2 = d;
            target = [id, r]
        }
    }
    m.target = target ? .[0] ? ? null;
    const dest = target ? .[1] ? ? (!m.roam || distance(m, m.roam) < 1 ? m.roam = roamSite(g.random) : m.roam);
    m.path = pathTo(m, dest);
    m.planAt = t + (target ? .55 : 1.6)
}

function updateMonsters(s, g, players, t, dt) {
    for (const [i, m] of g.monsters.entries()) {
        if (t < 3 + i) continue;
        if (t >= m.planAt) planMonster(m, players, g, t);
        const target = s.runs[m.target],
            pursuing = target && playing(target) && !clearTarget(target, g);
        const speed = (g.heat === 1 ? 1.5 : 1.7) + i * .07 + .12 * (g.leg - 1);
        const drive = t < m.slowUntil ? .14 : t < m.angryUntil ? speed * 1.48 : speed;
        const dir = steer(m, m.path);
        const oldX = m.x,
            oldZ = m.z;
        if (t - m.swipeAt > .44) {
            moveBody(m, dir.x * drive * dt, dir.z * drive * dt);
            if (dir.x || dir.z) m.yaw = Math.atan2(dir.x, dir.z)
        }
        m.speed = distance(m, {
            x: oldX,
            z: oldZ
        }) / dt;
        if (pursuing && t >= m.attackReady && t >= m.slowUntil && t - target.hurtAt > 1.85 && distance(m, target) < .91 && clearLine(m, target)) {
            m.swipeAt = t;
            m.attackReady = t + 2.3;
            target.hurtAt = t;
            target.hp = Math.max(0, target.hp - (g.heat === 1 ? 21 : 24));
            if (!target.hp) eliminate(target, t, "Caught")
        }
    }
}

function planBot(s, id, r, g, t) {
    const registered = r.stamped === g.leg,
        angle2 = r.formation * 2.39996;
    if (r.planLeg !== g.leg) {
        r.planLeg = g.leg;
        r.path = pathTo(r, g.pad, g.field);
        r.park = {
            x: g.pad.x + .73 * Math.cos(angle2),
            z: g.pad.z + .73 * Math.sin(angle2)
        };
        r.planAt = t + 1.4
    }
    if (!registered && (t >= r.planAt || !r.path.length)) {
        r.path = pathTo(r, g.pad, g.field);
        r.planAt = t + 1.4
    }
    const dir = t < (g.leg - 1) * signalSeconds + r.botDelay ? {
        x: 0,
        z: 0
    } : registered ? steer(r, [r.park]) : steer(r, r.path);
    let ax = dir.x,
        az = dir.z,
        near = null;
    for (const m of g.monsters) {
        if (distance(m, r) < 4.8 && (!near || distance(m, r) < distance(near, r)) && clearLine(m, r)) near = m
    }
    if (near && !registered) {
        const d = Math.max(.01, distance(near, r));
        ax = (near.x - r.x) / d;
        az = (near.z - r.z) / d;
        if (d < 2.7 && r.ammo && t - r.shotAt > 3 && t > near.slowUntil) {
            r.heading = Math.atan2(ax, az);
            r.pitch = 0;
            seekAction(s, id, "mazeFire", t)
        }
    }
    r.input = { ...dir,
        ax,
        az,
        sprint: !registered && (g.deadline - t < 16 || !!near),
        crouch: false
    }
}

function stepSeek(s, dt, now) {
    if (s.resolvedAt != null) return;
    const g = s.seek,
        t = s.roundTime,
        players = Object.entries(s.runs).filter(([, r]) => playing(r));
    if (!players.length) {
        s.resolvedAt = t;
        return
    }
    while (t + 1e-7 >= g.deadline) {
        for (const [, r] of Object.entries(s.runs))
            if (r.outAt == null && r.stamped !== g.leg) eliminate(r, g.deadline, "Missed signal");
        if (g.leg === 3 || !players.some(([, r]) => playing(r))) {
            s.resolvedAt = g.deadline;
            return
        }
        nextSignal(g, g.pad)
    }
    for (const [id, r] of players) {
        if (!playing(r)) continue;
        const bot = s.cast[id].bot;
        if (bot) planBot(s, id, r, g, t);
        const inp = r.input,
            live = bot || now - inp.at < 420;
        if (live && (inp.ax || inp.az)) r.heading = Math.atan2(inp.ax, inp.az);
        r.crouched = live && !!inp.crouch;
        const speed = !live ? 0 : r.crouched ? 1.55 : inp.sprint ? 4.5 : 3.05;
        const blend = 1 - Math.exp(-dt * (bot ? 28 : 18));
        r.vx += ((inp.x || 0) * speed - r.vx) * blend;
        r.vz += ((inp.z || 0) * speed - r.vz) * blend;
        const ox = r.x,
            oz = r.z;
        moveBody(r, r.vx * dt, r.vz * dt);
        r.speed = Math.hypot(r.x - ox, r.z - oz) / dt;
        const act = r.speed > .17 ? "run" : "idle";
        if (act !== r.activity) {
            r.activity = act;
            r.actAt = t
        }
        stamp(r, g, t)
    }
    updateMonsters(s, g, players.filter(([, r]) => playing(r)), t, dt)
}

function huntScores(s) {
    return Object.fromEntries(Object.entries(s.runs).map(([id, r]) => [id, playing(r) ? r.bank + (r.stamped === 3 ? 10 : 0) : 0]))
}

function seekResults(s, entries) {
    const current = huntScores(s);
    for (const e of entries) {
        const both = (s.seek.previous[e.id] ? ? 0) + current[e.id];
        e.score = e.award = s.royale ? Math.round(both / 2) : both;
        e.played = e.award > 0;
        s.cast[e.id].total += e.award
    }
    entries.sort((a, b) => b.award - a.award);
    entries.forEach((e, i) => {
        e.rank = i && entries[i - 1].award === e.award ? entries[i - 1].rank : i + 1;
        if (e.rank === 1 && e.played) s.cast[e.id].wins++
    });
    return entries
}

function seekView(s, id) {
    const g = s.seek;
    return {
        heat: g.heat,
        leg: g.leg,
        deadline: g.deadline,
        pad: g.pad,
        radius: safeRadius,
        previous: g.previous[id] ? ? 0,
        monsters: g.monsters.map(m => ({
            type: m.type,
            x: round(m.x),
            z: round(m.z),
            yaw: round(m.yaw),
            speed: round(m.speed),
            swipeAt: round(m.swipeAt),
            hitAt: round(m.hitAt),
            angryUntil: round(m.angryUntil),
            slowUntil: round(m.slowUntil)
        }))
    }
}
var bounds = {
    x: 19,
    z: 16
};
var roofY = 3.25;
var roofs = [];
var ramps = [];
var bridges = [];
var pads = [];
var lanes = [];
var steps = [];
var tunnels = [];
var piers = [];
var ladders = [];
var slab = (x, z, w, d, h) => ({
    x,
    z,
    w,
    d,
    h
});
for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
        roofs.push(slab(side * 10, end * 9, 7, 6, roofY));
        tunnels.push(slab(side * 10, end * 9, 7, 3.2, roofY));
        for (const edge of [-1, 1]) piers.push(slab(side * 10, end * 9 + edge * 2.3, 7, 1.4, roofY));
        ladders.push(side === end ? {
            x: side * 13.5,
            z: end * 6.77,
            dx: side,
            dz: 0
        } : {
            x: side * 9.04,
            z: end * 6,
            dx: 0,
            dz: -end
        });
        ramps.push({ ...slab(side * 11.3, end * 3.25, 3, 5.5, roofY),
            end,
            ramp: true
        });
        pads.push(slab(side * 4.7, end * 12.25, 2.45, 2.45, 0));
        if (side !== end) steps.push(slab(side * 4.65, end * 3.33, 2.05, 2.05, 1.02), slab(side * 7.3, end * 4.84, 2.3, 2.32, 2.1));
        bridges.push({ ...slab(side * 4.05, end * 9, 4.9, 2.9, roofY),
            end
        })
    }
    bridges.push({ ...slab(0, side * 9, 3.2, 2.9, roofY),
        timed: true,
        end: side
    });
    lanes.push(slab(side * 16, 0, 2.5, 4.8, 0))
}
var solids = [...piers, ...ramps, ...steps];
var galleries = [-1, 1].map(side => slab(side * 8.08, 0, 2.38, 12, roofY));
var dais = [];
for (const side of [-1, 1])
    for (const end of [-1, 1]) {
        dais.push(slab(side * 4.15, end * 4.02, 1.96, 1.96, 1.04), slab(side * 5.52, end * 6.18, 1.94, 1.94, 2.1))
    }
var palaceSolids = [...piers, ...ramps, ...dais];
var inside = (p, x, z, margin = 0) => Math.abs(x - p.x) < p.w / 2 + margin && Math.abs(z - p.z) < p.d / 2 + margin;
var top2 = (p, z) => p.ramp ? p.h * Math.min(1, Math.max(0, (p.end * z - .5) / 5.5)) : p.h;

function bridgeState(p, t) {
    if (!p.timed) return "open";
    const phase = (t + (p.end > 0 ? 7 : 0)) % 14;
    return phase >= 11 ? "gap" : phase >= 8.6 ? "warning" : "open"
}

function bridgeAt(x, z, t, royal = false) {
    if (royal && galleries.some(p => inside(p, x, z, .001))) return true;
    return Math.abs(z) > 7.39 && Math.abs(z) < 10.61 && (tunnels.some(p => inside(p, x, z, .001)) || bridges.some(p => inside(p, x, z, .001) && bridgeState(p, t) !== "gap"))
}

function ground(x, z, royal = false) {
    let y = 0;
    for (const p of royal ? palaceSolids : solids)
        if (inside(p, x, z, .001)) y = Math.max(y, top2(p, z));
    return y
}

function floorAt(x, z, y, t, royal = false) {
    return y >= roofY - .07 && bridgeAt(x, z, t, royal) ? roofY : ground(x, z, royal)
}

function blocked(x, y, z, margin = .26, royal = false) {
    if (Math.abs(x) > bounds.x - margin || Math.abs(z) > bounds.z - margin) return true;
    for (const p of royal ? palaceSolids : solids)
        if (inside(p, x, z, margin) && top2(p, z) > y + .23) return true;
    return false
}

function ladderAt(r, input) {
    return ladders.find(p => {
        const x = r.x - p.x,
            z = r.z - p.z,
            dist3 = x * p.dx + z * p.dz;
        return dist3 >= .2 && dist3 < .52 && Math.abs(x * p.dz - z * p.dx) < .47 && input.x * p.dx + input.z * p.dz < -.56
    })
}

function clearPath(a, b, t, margin = 0, royal = false) {
    if (a.y >= roofY !== b.y >= roofY && bridgeAt((a.x + b.x) / 2, (a.z + b.z) / 2, t, royal)) return false;
    for (let i = 1; i < 9; i++) {
        const k = i / 9;
        if (blocked(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + .82, a.z + (b.z - a.z) * k, margin, royal)) return false
    }
    return true
}

function tagSpot(i, n2) {
    const a = 2 * Math.PI * i / n2;
    const x = 3.05 * Math.sin(a),
        z = 3.05 * Math.cos(a);
    return {
        x,
        y: 0,
        z,
        heading: Math.atan2(-x, -z)
    }
}
var stride = 75;
var size = stride * 63;
var cell2 = (x, z) => Math.round(x * 2) + 37 + (Math.round(z * 2) + 31) * stride;
var px = i => (i % stride - 37) * .5;
var pz = i => (Math.floor(i / stride) - 31) * .5;
var grids = [];

function navGrid(royal) {
    const ys = Float32Array.from({
        length: size
    }, (_, i) => ground(px(i), pz(i), royal));
    return Array.from(ys, (y, i) => {
        const x = px(i),
            z = pz(i);
        if (blocked(x, y, z, .34, royal) || pads.some(p => inside(p, x, z, .18))) return null;
        return [-stride, 1, stride, -1].map(d => i + d).filter(j => Math.abs(px(j) - x) <= .51 && Math.abs(ys[j] - y) < .36)
    })
}

function nearest(grid2, x, z) {
    const start2 = cell2(x, z);
    if (grid2[start2]) return start2;
    for (let d = 1; d <= 8; d++)
        for (let k = -d; k <= d; k++) {
            for (const j of [start2 + d + k * stride, start2 - d + k * stride, start2 + k + d * stride, start2 + k - d * stride])
                if (grid2[j]) return j
        }
    return cell2(0, 0)
}

function navigate(s, r, x, z) {
    const grid2 = grids[s.crown ? 1 : 0] ? ? = navGrid(!!s.crown);
    const a = nearest(grid2, r.x, r.z),
        goal = nearest(grid2, x, z);
    if (a === goal || Math.hypot(x - r.x, z - r.z) < 1) return {
        x,
        z
    };
    const memo = (s.tag ? ? s.crown).paths;
    let next = memo.get(goal);
    if (!next) {
        next = new Int16Array(size).fill(-1);
        const queue = new Int16Array(size);
        queue[0] = goal;
        next[goal] = goal;
        let tail = 1;
        for (let i = 0; i < tail; i++) {
            const at = queue[i];
            for (const j2 of grid2[at])
                if (next[j2] === -1 && grid2[j2]) {
                    next[j2] = at;
                    queue[tail++] = j2
                }
        }
        if (memo.size >= 40) memo.delete(memo.keys().next().value);
        memo.set(goal, next)
    }
    let j = a;
    for (let i = 0; i < 4 && next[j] >= 0; i++) {
        const k = next[j];
        if (i && px(k) !== px(a) && pz(k) !== pz(a)) break;
        j = k
    }
    return {
        x: px(j),
        z: pz(j)
    }
}
var dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function runnerAction(r, cmd, t) {
    if (cmd === "jump" && t >= (r.cool.jump ? ? 0)) {
        r.queued = t + .16;
        r.cool.jump = t + .26;
        return true
    }
    if (cmd === "slide" && r.grounded && r.speed > 2.6 && t >= (r.cool.slide ? ? 0)) {
        r.slide = t + .52;
        r.cool.slide = t + 1.8;
        r.active = true;
        r.vx = 7.35 * Math.sin(r.heading);
        r.vz = 7.35 * Math.cos(r.heading);
        return true
    }
    return false
}

function chaseRoute(s, r, goal, t) {
    const royal = !!s.crown,
        up = r.y >= roofY - .08,
        high = (goal.y ? ? ground(goal.x, goal.z, royal)) >= roofY - .08;
    const end = Math.sign(goal.z),
        side = Math.sign(goal.x) || Math.sign(r.x) || 1;
    if (royal && high) {
        const gallery = galleries.find(p => inside(p, goal.x, goal.z, .01));
        if (gallery) {
            const approach = Math.sign(r.z) || 1;
            if (!up) return navigate(s, r, side * 11, approach * 6.5);
            if (r.x * gallery.x < 0) {
                const z = approach * 9;
                if (Math.abs(r.z) < 8.1) return {
                    x: -gallery.x,
                    z
                };
                const bridge2 = bridges.find(p => p.timed && p.end === approach);
                if (Math.abs(r.x) > 1.6 && Math.abs(r.x) < 3.2 && bridgeState(bridge2, t) !== "open") {
                    return {
                        x: r.x,
                        z: r.z
                    }
                }
            }
            if (Math.abs(r.z) > 6.1 && Math.abs(r.x - gallery.x) > .68) return {
                x: gallery.x,
                z: approach * 9
            };
            return goal
        }
        if (up && Math.sign(r.z) !== end && Math.abs(goal.z) > 6) {
            const x = (Math.sign(r.x) || side) * galleries[1].x;
            return Math.abs(r.x - x) > .68 && Math.abs(r.z) > 6 ? {
                x,
                z: -end * 9
            } : {
                x,
                z: end * 9
            }
        }
    }
    if (high && Math.abs(goal.z) > 5.8 && Math.abs(goal.z) < 12.3 && Math.abs(goal.x) < 13.8) {
        if (up && Math.sign(r.z) === end) {
            if (r.x * goal.x < 0) {
                const bridge2 = bridges.find(p => p.timed && p.end === end);
                if (bridgeState(bridge2, t) !== "open" && Math.abs(r.x) > 1.6 && Math.abs(r.x) < 2.8 && r.grounded) {
                    return {
                        x: r.x,
                        z: r.z
                    }
                }
            }
            return Math.abs(goal.x - r.x) > 2.6 ? {
                x: goal.x,
                z: end * 9
            } : goal
        }
        return navigate(s, r, side * 11, end * 6.5)
    }
    if (up && Math.abs(r.z) > 7.35 && Math.abs(r.z) < 10.65) {
        return {
            x: r.x,
            z: Math.sign(r.z) * (Math.abs(goal.z) > 9 ? 13 : 5)
        }
    }
    return navigate(s, r, goal.x, goal.z)
}

function moveRunner(s, id, dt, t, now, runMultiplier = 1, laneMultiplier = 1) {
    const r = s.runs[id],
        bot = s.cast[id].bot,
        royal = !!s.crown;
    const inp = bot || now - r.input.at < 410 ? r.input : {
        x: 0,
        z: 0
    };
    const boosted = t < r.boost,
        sliding = t < r.slide && r.grounded;
    const runPace = (inp.sprint ? 5.35 : 3.85) * runMultiplier;
    const lanePace = 7.45 * laneMultiplier;
    const pace = (boosted ? lanePace : runPace) * (bot ? .94 : 1);
    const blend = t - r.launch < .79 ? 0 : 1 - Math.exp(-(sliding ? 1.65 : r.grounded ? 16 : 6.2) * dt);
    r.vx += (inp.x * pace - r.vx) * blend;
    r.vz += (inp.z * pace - r.vz) * blend;
    const ladder = ladderAt(r, inp);
    if (ladder && r.y < roofY && (r.vy <= 0 || r.climbing) && !(r.queued >= t)) {
        r.y = Math.min(roofY, r.y + 3.65 * dt);
        const snap = 1 - Math.exp(-dt * 13);
        r.x += (ladder.x + .3 * ladder.dx - r.x) * snap;
        r.z += (ladder.z + .3 * ladder.dz - r.z) * snap;
        r.vx = r.vz = r.vy = r.speed = 0;
        r.grace = t + .105;
        r.slide = 0;
        r.heading = Math.atan2(-ladder.dx, -ladder.dz);
        r.grounded = false;
        r.climbing = true;
        if (r.activity !== "climb") {
            r.activity = "climb";
            r.actAt = t
        }
        if (r.y === roofY) {
            r.x = ladder.x - ladder.dx * .31;
            r.z = ladder.z - ladder.dz * .31;
            r.grounded = true;
            r.climbing = false
        }
        return
    }
    r.climbing = false;
    if (r.grounded) r.grace = t + .105;
    if (r.queued >= t && r.grace >= t) {
        r.vy = 7.95;
        r.grounded = false;
        r.grace = r.queued = -1;
        r.slide = 0
    }
    const x = r.x + r.vx * dt,
        z = r.z + r.vz * dt;
    if (!blocked(x, r.y, r.z, .26, royal)) r.x = x;
    else r.vx = 0;
    if (!blocked(r.x, r.y, z, .26, royal)) r.z = z;
    else r.vz = 0;
    const floor = floorAt(r.x, r.z, r.y, t, royal);
    r.vy -= 20.2 * dt;
    let y = r.y + r.vy * dt;
    if (bridgeAt(r.x, r.z, t, royal) && r.y < roofY - .07 && y > roofY - 2.17) {
        y = roofY - 2.17;
        r.vy = 0
    }
    r.grounded = y <= floor + .002 && r.vy <= 0;
    if (r.grounded) {
        y = floor;
        r.vy = 0;
        const onPad = floor === 0 && pads.some(p => inside(p, r.x, r.z));
        if (onPad && !r.onPad) {
            r.vy = 13.65;
            r.grounded = false;
            r.grace = -1;
            r.launch = t;
            r.vx = Math.sign(r.x) * 4.85;
            r.vz = -Math.sign(r.z) * 1.36;
            r.slide = 0
        }
        r.onPad = onPad;
        if (floor === 0 && lanes.some(p => inside(p, r.x, r.z))) r.boost = t + .72
    }
    r.y = y;
    r.speed = Math.hypot(r.vx, r.vz);
    if (r.speed > .1) {
        r.heading = Math.atan2(r.vx, r.vz);
        r.active = true
    }
    const act = !r.grounded ? "jump" : sliding ? "slide" : r.speed > .2 ? "run" : "idle";
    if (act !== r.activity) {
        r.activity = act;
        r.actAt = t
    }
}

function separateRunners(s, ids, t) {
    for (let i = 0; i < ids.length; i++)
        for (let j = 0; j < i; j++) {
            const a = s.runs[ids[i]],
                b = s.runs[ids[j]],
                d = dist(a, b);
            if (d >= .64 || Math.abs(a.y - b.y) > 1.25) continue;
            const amount = Math.min(.043, (.64 - d) * .5);
            const dx = d ? (a.x - b.x) / d : 1,
                dz = d ? (a.z - b.z) / d : 0;
            for (const r of [a, b]) {
                const x = r.x + (r === a ? 1 : -1) * amount * dx,
                    z = r.z + (r === a ? 1 : -1) * amount * dz;
                if (!blocked(x, r.y, z, .26, !!s.crown) && (!r.grounded || floorAt(x, z, r.y, t, !!s.crown) > r.y - .18)) {
                    r.x = x;
                    r.z = z
                }
            }
        }
}
var tagSeconds = 90;
var carrierRunMultiplier = 1.22;
var dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var eligible = s => Object.keys(s.runs).filter(id => s.runs[id].outAt == null && !s.runs[id].away);
var pick = (list, random) => list[Math.floor(random() * list.length)];

function startTag(s, random) {
    const fuses = [];
    let budget = tagSeconds - 4 * 1.75;
    for (let n2 = 4; n2 >= 0; n2--) {
        const lo = Math.max(12, budget - 20 * n2),
            hi = Math.min(20, budget - 12 * n2);
        const seconds = lo + random() * (hi - lo);
        fuses.push(seconds);
        budget -= seconds
    }
    for (const r of Object.values(s.runs)) {
        r.heading = r.home.heading;
        r.grounded = true;
        r.grace = .12
    }
    s.tag = {
        random,
        fuses,
        paths: new Map,
        nextPlan: 0,
        turn: 0,
        carrier: null,
        until: 0,
        last: null,
        protect: 0,
        passes: 0,
        blast: null
    };
    give(s, 0)
}

function give(s, t) {
    const tag = s.tag,
        ids = eligible(s);
    if (ids.length < 2) return;
    tag.carrier = pick(ids, tag.random);
    tag.until = t + tag.fuses[tag.turn++];
    tag.last = null;
    tag.protect = 0
}

function tagTarget(s, id, t = s.roundTime) {
    const g = s.tag,
        r = s.runs[id];
    if (!r || r.outAt != null || r.away || g.carrier !== id || t >= g.until || g.passedAt != null && t - g.passedAt < .24) return null;
    let winner = null,
        best = 2.18;
    for (const [key, b] of Object.entries(s.runs)) {
        if (key === id || b.outAt != null || b.away || key === g.last && t < g.protect) continue;
        const d = dist2(r, b),
            dy = Math.abs(r.y - b.y);
        if (d >= best || dy > 1.4 || Math.hypot(d, dy) > 2.24 || !clearPath(r, b, t)) continue;
        winner = key;
        best = d
    }
    return winner
}

function tagAction(s, id, cmd, t = s.roundTime) {
    const r = s.runs[id],
        g = s.tag;
    if (!r || r.away || r.outAt != null || s.resolvedAt != null) return false;
    if (cmd === "pass") {
        const to = tagTarget(s, id, t);
        if (!to) return false;
        g.last = id;
        g.protect = t + 1.5;
        g.carrier = to;
        g.passes++;
        g.passedAt = t;
        r.active = true;
        r.points++;
        return true
    }
    return runnerAction(r, cmd, t)
}
var waypoints = [
    [-16, -12],
    [-16, 12],
    [16, -12],
    [16, 12],
    [0, 14],
    [0, -14],
    [-11, 6.75],
    [11, -6.75],
    [-11, -6.75],
    [11, 6.75],
    [0, 0],
    [-7, 0],
    [7, 0]
];

function planBots(s, t, ids) {
    const g = s.tag,
        c = s.runs[g.carrier];
    g.nextPlan = t + .17;
    for (const id of ids) {
        const p = s.cast[id];
        if (!p.bot) continue;
        const r = s.runs[id],
            it = g.carrier === id;
        let goal;
        if (it) {
            let best = Infinity;
            for (const key of ids) {
                if (key === id || g.last === key && g.protect > t && ids.length > 2) continue;
                const b = s.runs[key],
                    d = dist2(r, b) + 1.8 * Math.abs(r.y - b.y);
                if (d < best) {
                    best = d;
                    goal = b
                }
            }
            if (!goal) continue;
            if (tagTarget(s, id)) tagAction(s, id, "pass")
        } else {
            if (!r.route || dist2(r, r.route) < 1.5 || t >= r.planUntil || c && dist2(c, r.route) < 5) {
                const danger = c ? ? {
                    x: 0,
                    z: 0
                };
                let value = -Infinity;
                for (const [x, z] of waypoints) {
                    const point = {
                            x,
                            z
                        },
                        d = dist2(r, point);
                    if (d < 3) continue;
                    const score = dist2(danger, point) - d * .47 + g.random() * 13 + (Math.abs(x) === 11 ? 4 : 0);
                    if (score > value) {
                        value = score;
                        r.route = point
                    }
                }
                r.planUntil = t + 2.6 + g.random() * 3
            }
            goal = r.route
        }
        const dest = chaseRoute(s, r, goal, t);
        let dx = dest.x - r.x,
            dz = dest.z - r.z;
        if (it && Math.abs(goal.y - r.y) < 1.3 && dist2(r, goal) < 4 && clearPath(r, goal, t)) {
            dx = goal.x - r.x;
            dz = goal.z - r.z
        }
        const len = Math.hypot(dx, dz) || 1;
        r.input = {
            x: dx / len,
            z: dz / len,
            sprint: it || !!c && dist2(r, c) < 6
        };
        if (r.grounded && r.speed < 1.3 && t > 1 && Math.hypot(dx, dz) > .1) tagAction(s, id, "jump");
        if (r.input.sprint && r.y < 1 && g.random() < .05) tagAction(s, id, "slide")
    }
}

function stepTag(s, dt, now) {
    const g = s.tag,
        t = s.roundTime;
    if (s.resolvedAt != null) return;
    const ids = eligible(s);
    if (ids.length <= 1) {
        s.resolvedAt = t;
        g.carrier = null;
        return
    }
    if (g.carrier && !ids.includes(g.carrier)) {
        g.carrier = pick(ids, g.random);
        g.last = null;
        g.protect = 0
    }
    if (g.carrier && t >= g.until - 1e-7) {
        const id = g.carrier,
            r = s.runs[id];
        r.outAt = g.until;
        r.activity = "out";
        r.speed = r.vx = r.vy = r.vz = 0;
        g.blast = {
            at: g.until,
            id,
            x: r.x,
            y: r.y,
            z: r.z
        };
        g.carrier = null;
        g.next = g.until + 1.75;
        if (ids.length <= 2 || g.turn === g.fuses.length) s.resolvedAt = t;
        return
    }
    if (!g.carrier && t >= g.next) give(s, g.next);
    if (t >= g.nextPlan) planBots(s, t, ids);
    for (const id of ids) {
        const it = g.carrier === id;
        moveRunner(s, id, dt, t, now, it ? carrierRunMultiplier : 1, it ? 1.08 : 1)
    }
    separateRunners(s, ids, t)
}

function tagView(s, id) {
    const g = s.tag;
    return {
        carrier: g.carrier,
        last: g.last,
        protect: g.protect,
        until: g.until,
        next: g.next,
        turn: g.turn,
        passes: g.passes,
        passedAt: g.passedAt,
        blast: g.blast,
        alive: eligible(s).length,
        target: id === g.carrier ? tagTarget(s, id) : null
    }
}

function tagResults(s, entries) {
    for (const e of entries) {
        const r = s.runs[e.id];
        e.outAt = r.outAt ? ? null;
        e.played = !r.away && r.outAt == null;
        e.award = e.score = e.played ? 100 : 0;
        e.rank = e.played ? 1 : 1 + eligible(s).length;
        const p = s.cast[e.id];
        p.total += e.award;
        if (e.played) p.wins++
    }
    return entries.sort((a, b) => a.rank - b.rank)
}
var crownSeconds = 100;
var centre = Object.freeze({
    x: 0,
    y: 0,
    z: 0
});
var touchRadius = .88;
var pickupRadius = 1.05;
var releaseRadius = 1.12;
var exits = [
    [-15, -12],
    [15, -12],
    [-15, 12],
    [15, 12],
    [-11, -8.5],
    [11, 8.5],
    [0, -14],
    [0, 14]
];
var distance2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var points2 = r => Math.min(crownSeconds, Math.floor(r.heldSeconds + 1e-7));

function startCrown(s) {
    s.crown = {
        carrier: null,
        clock: 0,
        protectedUntil: 0,
        changes: 0,
        nextPlan: 0,
        paths: new Map,
        inContact: new Set
    };
    for (const r of Object.values(s.runs)) {
        r.heading = r.home.heading;
        r.grounded = true;
        r.grace = .12;
        r.heldSeconds = 0
    }
}

function settle(s, time) {
    const g = s.crown,
        t = Math.max(g.clock, Math.min(crownSeconds, time)),
        r = s.runs[g.carrier];
    if (r) {
        r.heldSeconds += t - g.clock;
        r.points = points2(r)
    }
    g.clock = t
}

function releaseCrown(s, id, t) {
    const g = s.crown;
    if (!g || g.carrier !== id) return;
    settle(s, t);
    g.carrier = null;
    g.inContact.clear();
    g.protectedUntil = 0;
    g.changes++;
    g.nextPlan = 0
}

function touches(r, target, radius, t) {
    return Math.abs(r.y - target.y) <= 1.15 && distance2(r, target) <= radius && clearPath(r, target, t, .08, true)
}

function transferOnContact(s, ids, t) {
    const g = s.crown,
        target = s.runs[g.carrier] ? ? centre;
    const radius = g.carrier ? touchRadius : pickupRadius;
    let winner = null,
        nearest2 = Infinity;
    for (const id of ids) {
        if (id === g.carrier) continue;
        const r = s.runs[id];
        if (g.inContact.has(id)) {
            if (touches(r, target, releaseRadius, t)) continue;
            g.inContact.delete(id)
        }
        if (t < g.protectedUntil || !touches(r, target, radius, t)) continue;
        const d = Math.hypot(r.x - target.x, r.y - target.y, r.z - target.z);
        if (d < nearest2 || d === nearest2 && id < winner) {
            winner = id;
            nearest2 = d
        }
    }
    if (winner === null) return;
    const wearer = s.runs[winner];
    g.carrier = winner;
    g.grabbedAt = t;
    g.changes++;
    g.protectedUntil = t + 1.05;
    g.nextPlan = t;
    wearer.active = true;
    g.inContact.clear();
    for (const id of ids)
        if (id !== winner && touches(s.runs[id], wearer, touchRadius, t)) g.inContact.add(id)
}

function crownAction(s, id, cmd, t) {
    const r = s.runs[id];
    if (!r || r.away || t < 0 || t >= crownSeconds) return false;
    return runnerAction(r, cmd, t)
}

function plan(s, ids, t) {
    const g = s.crown;
    g.nextPlan = t + .18;
    for (const id of ids) {
        if (!s.cast[id].bot) continue;
        const r = s.runs[id];
        let goal = g.carrier ? s.runs[g.carrier] : centre;
        if (id === g.carrier) {
            const rivals = ids.filter(k => k !== id).map(k => s.runs[k]);
            if (!r.escape || distance2(r, r.escape) < 1.7 || t >= r.rethink) {
                let best = -Infinity;
                for (const [x, z] of exits) {
                    const p = {
                            x,
                            z
                        },
                        dist3 = distance2(r, p);
                    if (dist3 < 4) continue;
                    const safety = rivals.reduce((d, b) => Math.min(d, distance2(p, b)), 50);
                    const value = safety - dist3 * .32;
                    if (value > best) {
                        best = value;
                        r.escape = p
                    }
                }
                r.rethink = t + 2.2
            }
            goal = r.escape ? ? centre
        } else if (g.inContact.has(id)) {
            const angle2 = Math.atan2(r.z - goal.z, r.x - goal.x);
            goal = {
                x: r.x + 2 * Math.cos(angle2),
                y: r.y,
                z: r.z + 2 * Math.sin(angle2)
            }
        }
        const dest = distance2(r, goal) < 4 && Math.abs((goal.y ? ? 0) - r.y) < 1.25 && clearPath(r, { ...goal,
            y: goal.y ? ? 0
        }, t, 0, true) ? goal : chaseRoute(s, r, goal, t);
        const dx = dest.x - r.x,
            dz = dest.z - r.z,
            len = Math.hypot(dx, dz);
        r.input = {
            x: len > .1 ? dx / len : 0,
            z: len > .1 ? dz / len : 0,
            sprint: true
        };
        if (len > .2 && r.grounded && r.speed < .85 && t > 1) runnerAction(r, "jump", t)
    }
}

function stepCrown(s, dt, now) {
    const g = s.crown,
        t = s.roundTime;
    if (g.carrier && (!s.runs[g.carrier] || s.runs[g.carrier].away)) releaseCrown(s, g.carrier, t);
    settle(s, t);
    const ids = Object.keys(s.runs).filter(id => !s.runs[id].away);
    if (t >= g.nextPlan) plan(s, ids, t);
    for (const id of ids) moveRunner(s, id, dt, t, now, id === g.carrier ? .94 : 1);
    if (t < crownSeconds) transferOnContact(s, ids, t);
    separateRunners(s, ids, t)
}

function crownView(s) {
    const g = s.crown;
    return {
        carrier: g.carrier,
        grabbedAt: g.grabbedAt ? ? null,
        changes: g.changes,
        protectedUntil: g.protectedUntil
    }
}

function crownResults(s, rows2, elapsed = crownSeconds) {
    settle(s, elapsed);
    for (const row of rows2) {
        row.award = row.score = points2(s.runs[row.id]);
        row.played = row.score > 0;
        s.cast[row.id].total += row.award
    }
    rows2.sort((a, b) => b.score - a.score);
    rows2.forEach((row, i) => {
        row.rank = i && row.score === rows2[i - 1].score ? rows2[i - 1].rank : i + 1;
        if (row.rank === 1 && row.played) s.cast[row.id].wins++
    });
    return rows2
}
var trialPool = Object.freeze(["red-green"]);
var nazarDistance = 125;
var nazarSeconds = 90;
var line = -20.5;
var start = line + nazarDistance;
var width = 30;
var nazarLimit = Math.floor(nazarSeconds / 60) + ":" + String(nazarSeconds % 60).padStart(2, "0");

function nazarCourse(seed, random) {
    const trial = trialPool[Math.floor(random() * trialPool.length)];
    const phases = [];
    let t = 0,
        cycle = 0;

    function add(light, duration, turnSeconds = 0) {
        const end = t + duration;
        const turnDir = turnSeconds ? random() < .5 ? -1 : 1 : 0;
        phases.push({
            light,
            start: t,
            end,
            cycle,
            turnDir,
            turnSeconds
        });
        t = end
    }
    while (t < nazarSeconds) {
        const run = cycle === 0 ? 1.95 + random() * 1.35 : 1.05 + random() * 2.25;
        add("green", run, .42 + random() * .31);
        add("amber", .78, .48 + random() * .27);
        add("red", 1.12 + random() * 1.8);
        cycle++
    }
    return {
        key: "nazar",
        trial,
        seed,
        phases,
        distance: nazarDistance,
        seconds: nazarSeconds,
        spawn: {
            x: 0,
            y: 0,
            z: start
        },
        goals: [],
        surfaces: [],
        walls: []
    }
}

function lightAt(course, t) {
    return course.phases.find(p => t < p.end) ? ? course.phases.at(-1)
}

function nazarTurnAngle(signal, time) {
    const {
        light,
        since,
        turnDir = 1,
        turnSeconds
    } = signal;
    if (light !== "green" && light !== "amber") return 0;
    const duration = turnSeconds ? ? (light === "amber" ? .74 : .64);
    const u = bound((time - since) / duration, 0, 1);
    const eased = u * u * (3 - 2 * u);
    return turnDir * Math.PI * (light === "green" ? eased : 1 - eased)
}

function nazarSpot(index2, total) {
    const lane = Math.ceil(index2 / 2) * (index2 % 2 ? 1 : -1);
    const gap = Math.min(1.92, 13 / Math.max(1, Math.floor(total / 2)));
    return {
        x: index2 === 0 ? 0 : lane * gap,
        y: 0,
        z: start
    }
}
var bound = (x, a, b) => Math.min(b, Math.max(a, x));

function ai(s, p, t, phase) {
    const salt = (Math.imul(p.index + 3, 1597334677) ^ s.course.seed ^ Math.imul(phase.cycle + 1, 1013904223)) >>> 0;
    const lag = .14 + salt % 400 / 1e3;
    const late = p.index !== 1 && (salt >>> 12) % 22 === 0;
    return phase.light === "green" ? t > phase.start + lag : phase.light === "amber" ? late || t < phase.start + lag : late && t < phase.start + .42
}

function advanceNazar(s, dt, now) {
    const t = s.roundTime,
        phase = lightAt(s.course, t);
    for (const [id, r] of Object.entries(s.runs)) {
        if (r.outAt != null || r.finish != null) continue;
        const p = s.cast[id],
            live = now - r.input.at <= 440;
        const x = p.bot || !live ? 0 : r.input.x,
            z = p.bot ? ai(s, p, t, phase) ? -1 : 0 : live ? r.input.z : 0;
        const length = Math.hypot(x, z),
            pressed = length > .13;
        const stop = phase.light === "red";
        if (stop) {
            r.speed = r.vx = r.vz = 0;
            r.activity = "idle";
            if (pressed && t - phase.start >= .18) {
                r.outAt = t;
                r.falls = 1;
                r.activity = "out";
                r.actAt = t
            }
            continue
        }
        const pace = p.bot ? 4.18 + p.index % 4 * .15 : 4.92;
        const scale = pressed ? pace / Math.max(1, length) : 0,
            blend = 1 - Math.exp(-dt * (pressed ? 17 : 32));
        r.vx += (x * scale - r.vx) * blend;
        r.vz += (z * scale - r.vz) * blend;
        r.speed = Math.hypot(r.vx, r.vz);
        if (r.speed < .05) r.vx = r.vz = r.speed = 0;
        r.x = bound(r.x + r.vx * dt, -14.32, 14.32);
        r.z = bound(r.z + r.vz * dt, line, start + 2);
        if (r.speed > .12) {
            r.heading = Math.atan2(r.vx, r.vz);
            r.activity = "run";
            r.active = true
        } else r.activity = "idle";
        r.progress = Math.max(0, Math.floor((start - r.z) * 10) / 10);
        if (r.z <= line) {
            r.finish = t;
            r.speed = r.vx = r.vz = 0;
            r.activity = "safe";
            r.actAt = t
        }
    }
    if (Object.values(s.runs).every(r => r.finish != null || r.outAt != null)) s.resolvedAt ? ? = t
}

function nazarView(s) {
    const p = lightAt(s.course, s.roundTime);
    return {
        trial: s.course.trial,
        light: p.light,
        since: p.start,
        until: p.end,
        cycle: p.cycle,
        turnDir: p.turnDir,
        turnSeconds: p.turnSeconds
    }
}

function nazarResults(s, rows2) {
    for (const e of rows2) {
        const r = s.runs[e.id];
        e.outAt = r.outAt ? ? null;
        e.played = r.finish != null
    }
    rows2.sort((a, b) => (a.finish ? ? Infinity) - (b.finish ? ? Infinity) || s.runs[b.id].progress - s.runs[a.id].progress);
    let rank = 1;
    rows2.forEach((e, i) => {
        if (i && (e.finish !== rows2[i - 1].finish || s.runs[e.id].progress !== s.runs[rows2[i - 1].id].progress)) rank = i + 1;
        e.rank = rank;
        e.award = e.played ? Math.round(100 * (rows2.length - rank + 1) / rows2.length) : 0;
        e.score = e.award;
        const p = s.cast[e.id];
        p.total += e.award;
        if (e.played && rank === 1) p.wins++
    });
    return rows2
}
var pathRuns = "/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAAdQAADAEA/wAANQAADAEA/wAANQAADAEA/wAANQAADAEA/wAANAAADgEA/wAACQAAAgEAIgAAGQEA8wAAEgEAIQAAGwEA8gAAEgEAGgAAKwEA6QAAEgEAGgAAKgEA6gAAEgEAGgAAKgEA6gAAEgEAGgAAHQEABwAABQEA6gAAEgEAGwAAGwEACwAAAwEA3wAAHAEAHAAAGgEADQAAAgEA3gAAHQEAHAAAGgEADgAAAQEA3gAAHQEAHAAAGQEA7gAAHQEAHAAAGAEA7gAAHgEAHAAAGAEA7gAAHgEAHAAAGAEA7QAAIAEAGwAAGAEA5QAAAQEABgAAIgEAGgAAGAEA5QAALwEAFAAAGAEA5QAALwEAFAAAGAEA5QAALwEAFAAAGAEA5QAALwEAFAAAGQEA5AAALwEAFAAAGgEA4wAALwEAFAAAGgEA4wAAMAEAEwAAGgEA4wAAMwEAEAAAGgEA4wAAMwEAEAAAGgEA4gAANAEAEAAAGgEA3QAAOQEAEAAAGwEA3AAAOQEAEAAAGwEA3AAAOQEAEAAAHAEA2wAAOQEAEAAAHgEA2QAAOQEAEAAAJAEA0gAAOgEAEAAAHwEA1gAAOwEAEAAAGwEA1gAAPwEAEAAAGAEAFgAAAgEAwQAAPwEADwAAGAEAFwAAAgEAwQAAQAEACQAAHAEAGAAAAgEAwAAAQgEACAAAHAEAGAAAAgEAvgAARAEACAAAHAEAGQAAAQEAvgAARAEACAAAHQEAGAAAAQEAvgAARQEABgAAHgEAGAAAAQEAvgAAaQEAGAAAAQEAvgAAaQEAGAAAAQEAvQAAagEAGAAAAQEAuwAAbQEAFwAAAQEAugAAbgEAFwAAAQEAugAAbgEAFgAAAgEAugAAbgEAEgAABwEAuQAABgEABQAACQEABAAAMQEABgAAIAEAEAAADAEAzgAAKwEADAAAIAEADAAADwEAzwAAKQEADQAAOwEA3gAAGAEADwAAOwEA3wAAFgEAEAAAOwEA4AAAFQEAEAAAPAEA3wAAFQEAGAAANAEA3wAADwEAAwAAAwEAGQAAMwEA3wAACwEACAAAAgEAGQAAMwEA/wAADgAAMwEA/wAADgAAMwEA/wAADgAAMwEA/wAAEwAALQEA/wAAFQAAKQEA/wAAGQAAJwEA2QAAAwEAPQAAJwEA2QAAAwEAPQAAJwEA2QAAAwEAPQAAJwEA2QAAAwEAPQAAJgEA2gAAAwEAPQAAJgEA2QAABAEAPQAAJgEAbAAAGgEAUgAABQEAPAAAJwEAbAAAGgEATwAACAEAOwAAKAEAbAAAGgEAUAAABwEAEgAAAQEAIwAALQEAbAAAGgEAUQAABgEAEgAAAwEAIQAALgEADAAACwEACgAACAEAGwAAAQEACwAAFgEABAAAHAEABAAABgEARwAABQEAEgAABQEABQAABAEABQAAAQEAEAAALgEADAAADAEACAAACgEAGgAAAgEACQAAQQEASAAABQEAEAAAFQEAEAAALgEADAAAJgEAEgAABAEABwAAQQEASAAAKgEAEAAALgEADAAAJgEAEgAABQEABQAAQgEASAAAKgEADwAAMAEACwAAJwEAEQAATAEASAAAEgEABgAAEQEACAAAOQEACgAAKAEAEQAASwEASAAAEQEACAAAEAEACAAAPAEABgAAKgEAEAAASwEASAAAEAEACgAADwEACAAAbQEADwAASwEASAAAEAEACgAADwEACAAAbwEADAAASwEASQAAEAEACgAAEAEABgAAcQEABwAATwEASQAAEAEACgAAiQEABAAAUAEASQAAEAEACgAA3QEASQAAEAEACgAA3QEASQAAEAEADQAA2gEASQAADwEADwAAFgEABQAANAEABgAAhAEASQAADgEAEQAAFAEABwAAMgEADwAAfAEASQAADQEAEwAAEgEACQAAMQEAEAAAewEASQAADQEAEwAAEgEACQAAMQEAEAAAewEASQAADQEAEwAACgEABgAAAgEACQAAMQEAEAAAewEASQAADgEAEQAACgEACAAAAgEABwAAMgEAEAAAKgEABgAATAEASAAADwEADwAACwEACAAAAwEABQAAGwEAKAAAKQEACAAAVQEAPgAAEAEABgAAAQEABgAADAEACAAAIgEAKQAAJAEADQAASwEASAAAKQEACAAABAEABAAAGgEAKQAAAwEABAAAHAEADgAASgEASQAAKgEABwAAAwEABgAAGQEAKQAAAQEACAAAGgEADgAASgEASQAAKgEABwAAAwEABwAAGAEAMwAAGQEADQAASwEASQAAKgEABwAAAgEACAAAGAEANAAAGAEAFQAAQwEASQAAAwEABwAAIAEABwAAAgEACAAAGAEANAAAGAEAFgAAQgEASAAAAwEACQAAHwEABwAAAgEACAAAGAEANAAAGAEAFwAAQQEARwAAAwEACwAAAQEAGAAABQEAEAAAGQEANAAAGAEAFwAAQQEARgAABAEAJQAABAEAEQAAGAEANAAAGAEAFwAAQQEARgAAAwEAOwAAGAEANAAAGAEAFwAAQQEARwAAAgEAOwAAGAEANAAAGAEAFwAAQQEARwAAAgEAOwAAGQEAMgAAGQEAFwAAQgEABQAABQEAPAAAAgEAOwAAJwEAIwAAGgEAFwAATAEAPAAAAgEAOgAAJwEAIQAAHQEAFwAATAEAdwAAKAEAIQAAHQEAFwAATAEAdwAAKAEAIgAAHAEAFgAATgEAdgAAKAEAIgAAHAEAFwAAVgEAbQAAKAEAIgAAHAEAFwAAVwEAbAAAJwEAIgAAHQEAFwAAWAEAagAAKAEAIQAADQEAKAAAWAEAagAAKAEAIAAADQEAKQAAWAEAagAAKAEAHwAADgEAKQAAWAEAIwAAEwEAHQAACQEADgAAKAEAHAAAEQEAKQAAWAEAIwAAEwEAHQAACQEADgAAKAEAHAAAEQEAKAAAWQEAIwAAEwEAHQAACQEADgAAKQEAGwAAEQEAKAAAWQEAIwAAEwEAHQAACAEADwAAKgEAGgAAEQEAKQAARAEANwAAEwEAHQAACAEADwAAKgEAGwAAEAEAKQAAQwEAOAAAFAEAGwAACQEADgAAKwEAGwAADwEAKgAAQwEAOAAAOAEACAAAMgEABwAAAgEAEQAADgEAKwAAQwEAOAAAOQEABgAANAEABAAAAwEAEgAADgEAKwAAQwEAOAAAegEAEgAADgEAKwAAQwEAOAAAegEAEgAADgEAKwAAQwEAOAAAVwEACwAAGAEAEgAADgEAKwAAQwEAOAAAMgEABAAAIAEADQAAFgEAEwAADgEAKwAAQwEAOAAAMQEABgAAHwEADQAAFgEAEwAADgEAKwAAQwEAOAAAMQEABgAAHwEADQAAFgEAEwAADgEAKwAAQwEAOAAAMQEABgAAHwEADQAAFgEAEwAADgEAKwAAQwEAOAAAMQEABgAAHwEADQAAFgEAEwAADgEAKwAAQwEAOAAAMgEABAAAAwEABgAAFwEADQAAFgEAEwAADgEAKwAAQwEAOAAAOAEACAAAFgEADQAAFgEAEwAADgEAKwAAQwEAOAAAAQEADwAAKAEACAAAFAEAEgAAFAEAEgAADgEAKwAAQwEASQAAJwEACAAAEwEAFAAAFAEAEQAADgEAKwAAQwEASQAAHwEAEAAAEwEAFAAAFQEAEAAADgEAKwAAQwEASQAAHgEAEgAAEgEAFAAAFQEAEAAADgEAKwAAQwEASQAAHgEAEgAADgEAHAAAEQEAEAAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAAEAEAEAAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAAEAEAEAAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAAEAEAEAAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAAEAEAEAAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAAEAEAEAAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAADwEAEQAADgEAKwAAQwEASQAAHgEAEgAADQEAHgAADgEAEgAADgEAKwAAQwEASAAAHwEAEQAADgEAHgAABgEAGgAADgEAKwAAQwEAQAAAJwEAEQAADgEAHgAABQEAGwAADgEAKwAAQwEAQQAAJgEAEQAADwEAHAAABgEAGwAABwEAMgAAEgEAJgAADAEAQQAAJQEAEQAAEwEAFAAACgEAGwAABgEAMwAAEQEAKAAAHwEALQAAJQEAEQAAEwEAFAAACgEAGwAABgEAMwAAEAEAKgAAHgEALQAAJQEAEQAAEwEAFAAACgEAGwAABgEAMwAAEAEAKgAAHgEALQAACQEAEAAADAEAEQAAFAEAEgAACwEAGwAABgEAMwAAEAEAKgAAHgEALAAACQEAEgAACwEAEQAAFwEADAAADgEAGwAABgEAMwAAEAEAKgAAHgEAKwAACQEAFAAACgEAEQAAFwEADAAADgEAGwAABgEAMgAAEQEAKgAAHQEAKgAACwEAFAAACgEAEQAAFwEADAAADgEAGwAABgEAKQAAGgEAKgAAHAEAKgAADAEAFAAACgEAEQAAFwEADAAADgEATwAAFQEAKgAAHAEAJQAAEAEAFQAACgEAEQAAGAEACgAADwEAUAAAFAEAKgAAHAEAMQAABAEAFQAACgEAEQAAMQEAUAAAFAEAKgAAHAEAMgAAAwEAFQAAAQEAGgAAMQEAUAAAFAEAKgAAHAEAMgAAAwEAMAAAMQEAUAAAFAEAKgAAHAEAMgAAAwEAMAAAMQEAUAAAFAEAKgAAGAEANgAAAwEAMAAAMQEAUAAAFAEAKgAAFgEAOAAABAEALwAAMQEAUQAAEwEAKgAAFQEAbAAAMAEAUgAAEwEAKgAAFQEAbAAAMAEAUgAAEwEAKgAAFAEAbQAAMAEAUgAAEwEAKgAAFAEAbQAAMAEAUQAAFAEAKgAAFAEAbgAALwEAUAAAFQEAKgAAFAEAbgAALwEATwAAFgEAKgAAFAEAbgAALwEASwAAGgEAKgAAFAEAbgAALwEATAAAGQEAKgAAFAEAbgAACwEABAAAIAEATQAAGAEAKgAAFQEAbQAACgEABgAAHwEATQAAGAEAKgAAFgEAawAACwEABgAAIAEATAAAGQEAKAAAGAEAagAACwEABgAAIAEATAAAGgEAJgAAGwEABAAAAQEAYwAACwEABgAAIAEASwAAYQEAYwAACwEABgAABAEAAwAAGQEATAAAWgEAaQAADAEAcQAAWQEA5wAAWAEA6AAAWAEA6AAAWAEA5wAAWQEA5gAAWgEA5gAAAwEABAAACAEAAwAASAEA5gAAAgEABgAABgEABQAARwEA5gAAAgEAEQAANAEADQAABgEA5gAAAgEAEQAAMwEADwAABQEA5gAAAgEAEQAAMwEAEAAABAEA5gAAAgEAEQAACgEAJgAAAwEAEQAAAwEA5gAAAgEAEQAACQEAKAAAAgEAEgAAAgEA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAAYAAA";
var wallRuns = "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rAAAAf//AQcAAQUAAwQAAwwACgQAAQcAAwAAAQYAAwcAAgYAIgAAAQQAAR4AARsAAR8AAQYAAgcAAQAAAwgAAkgAAlgAAf//AWAIAf//AggAAjgAAQgAAQ8AFgAAAQAgBQAAAQQAAQcgAQcABwQAAgcAAQQABQAAAQ8AAgoAAQgAAhgAATgAATwAAXgAAkAAAWAAAf//AQACAf//rAAAAf//AQcAAQUAAQQABQwACgQAAQcABAAAAQYAAQcAAgYAJAAAAR4AAh8AAgYAAgAAAwgABEgAAf//AWAIAf//AggAAhgAAQgAAQ8AFQAAAQAgAgBgAwAAAQAgAgRgAQcgBQQAAwwAAgQABQAAAQ8AAgoAAggAARgAATgAATwAAXwAA0AAAf//AQAAAf//rAAAAf//AQcAAQUACAwACAQAAQcAMwAABw8AAf//AWAIAf//AggAAjgAAQgAAQ8AFQAAAwBgAQAgAgAAAQAgAgRgAQQgBQQAAwwAAgQABQAAAQ8AAgoAAggAAhgAARwAAXwAA0AAAf//AQA4Af//rAAAAf//AQcAAQUACAwACAQAAQcAMwAAAQ8AAg0AAj0AAR0AAQ8GAf//AWAIAf//AggAAhgAAQgAAQ8AFQAAAQAgAgBgAQBAAgAAAQBgAgRgAQQgCgQABQAAAQ8AAgoABQgAAXwAA0AAAf//AQAoAf//rAAAAf//AQcAAQUACAwACAQAAQcAMwAAAQ8AAg0AAT0AAS0AAT0AAQ8OAf//AWAIAf//AggAAjgAAQ4AAQ8AGAAAAQBwAQDwAQBwAQBgDQQABQAAAQ8AAgoABQgAAXwAA0AAAf//AQAwAf//AQAYqwAAAf//AQcAAQUACAwACAQAAQcAMwAAAQ8AAg0AAT0AAS0AAT0AAQ8PAf//AWAIAf//AggAAjgAAQ4AAQ8AGAAAAQAwAQDgAQDwAQAgDQQABQAAAQ8AAgoABQgAAXwAA0AAAf//AQAcAf//AQAYqwAAAf//AQcAAQUABwwACQQAAQcAMwAAAQ8AAg0AAz0AAQ8PAf//AWAIAf//AggAAjgAAQ4AAQ8AGAAAAQBwAgDwAQBgAQAACwQABgAAAQ8AAgoABQgAAXwAA0AAAf//AQAAAf//AQAQqwAAAf//AQcAAQUABwwACQQAAQcAMwAAAQ8ABQ0AAQ8PAf//AWAIAf//AggAAjgAAQ4AAQ8AFQAAAQAgAgBgAQBAAgAgAwBgAgQAAgYAAgcAAgYAAgQABgAAAQ8AAgoABQgAAXwAA0AAAf//AQAYAf//rAAAAf//AYcPAQUABAQAAgwACQQAAQUAAQcAMwAABg8AAQ8OAf//AWAIAf//AQgAARgAAjgAAQgAAQ8AFQAAAwBgAQAgAgAAAQAgAgBgAQAgAgYAAQQAAgcAAQQAAgYABwAAAQ8AAgoABQgAAXwAA0AAAf//AQAQAf//rAAAAf//AYcPAgUADQQAAgUAAQcAOQAAAQAEAf//AWAIAf//AggAAjgAAQgAAQ8AFQAAAQAgAgBgAwAAAQAgAgBgAQYgAQYABgQAAQYABwAAAQ8AAgoABAgAAQwAAXwAA0AAAf//AQAAAf//rAAAAf//AYcPEQUAAQcAOgAAAf//AWAIAf//AggAARgAATgAAQgAAQ8AFQAAAwAgBAAAAgAgAQYABwQAAQYABwAAAQ8AAgoABAgAAQwAAXwAA0AAAf//AQAAAf//rAAAAf//AYcPEgcANwAAAQ8AAf8AAfAAAf//AWAIAf//AQgAAhgAATgAARgAAQ8AHgAAAQYABwQAAQYABwAAAQ8AAgoAAggAARgAATgAATwAAXgAAkAAAWAAAf//AQAAAf//rAAAAf//AYAPCAAAAwEAPgAAAQ8AAf8AAfABAf//AWAIAf//AggAARgAATgAAQgAAQ8AHgAAAQYAAgcABAQAAgcABwAAAQ8AAgoAAQgAARgAAjgAATwAAXgAAkAAAWAQAf//AQAAAf//rAAAAf//AYAPBgAAAgEAAwMAAQEAPQAAAQ8AAf8AAfABAf//AWAIAf//Ag8AAj8AAg8AHwAAAQYAAQcABAQAAQcAAQYABwAAAQ8AAgoAAQgAAjgAASgAATwAAWgAAUAAAUwAAXgYAf//AQAAAf//rAAAAf//AYAPBgAABAMAAQIAAQMAAQEAPAAAAQ8AAX8AAfABAf//AWAIAf//AQ8AAQ4AAj8AAQ8AAQ4AHwAAAgYAAwQAAgYACAAABB8ABD8AA38AAXAYAf//AQAAAf//rAAAAf//AYAPBgAAAQMAAQIAAgEAAQMAAQIAAQEAPAAAAQ8AAX8AAfABAf//AeAPAf//Ag8AAj8AAQ8AAQ4AIQAABAYACAAAAQ4AAR8AAxEAAzEAAxEAAR8AAQAQAf//AQAAAf//rAAAAf//AYAPBgAAAQMAAQIAAgEAAgMAAQEAPAAAAQ8AAX8AAfABAf//AQAAAf//AQ8AAT8AAw8AAQ4ALQAAAQ4AAR8ACREAAR8AAQAYAf//AQAAAf//rAAAAf//AYAPAgAAAR4AAQ8AAQMAAQEABgMAAQEAPAAAAQ8AAX8AAfABAf//AQAAAf//Az8AAQ8AAg4ALQAAAQgACx8AAQAwAf//AQAAAf//rAAAAf//AYAPAQAAASAAATwAAR8AAQcAAQAAAQEABAMAAgEAPAAAAQ8AAX8AAfABAf//AQAAAf//Az8AAQ8AAg4ALgAACxgAAQAwAf//AQAAAf//rAAAAf//AYAPAQAMAQAAARAAAR4AAQ4AAgAABAEAPgAAAQ8AAf8AAfABAf//AQAAAf//Bg8AKgAAAQ4AARgADgAAAf//AQAAAf//rAAAAf//AYAPAQAMAQ8AARwAARoAAQ4AAQIAQwAAAQ8AAf8AAfAAAf//AQAAAf//Bg8AJwAAAgMABB8ADQAAAf//AQAAAf//rAAAAf//AYAPAQEPAQcAAQwAARAAAR8AAQcAQwAAAQ8AAf8AAfAAAf//AQAAAf//KAAAAwMAAQcAAg8AAQ4AAR8AAhEAAR8ABwAAAR8AAf8AAr8AAv8AAf//AQAAAf//rAAAAf//AoAHAgAAATgAAT8AAQ8ARgAAAf//AQAAAf//JAAAAgMAAgcAAg8AAw4AAgoAAR8AAhEAAR8AARgABgAAAR8AAbkAATgAAfgAAvkAAf//AQAAAf//rAAAAf//AcAAAeAASgAAAf8/Af//Af8/Af//IQAABB8AAQ8AAg4ABwoAAR8AAhEAAR8AARgABgAAAR8AAbgAAXgAA/gAAf//AQAAAf//rAAAAf//AXoAAXsAAQoASQAAAf8/Af//AQAgAf//IAAAARgAAR8AAhEAAR8ABQoABQgAAR8AARsAAREAAh8ABgAAAR8AAbgAAXgAAfgAAbgQAbgAAf//AQAAAf//rAAAAf//AQ8AAR0AAQ8AAQMASAAAAf8/Af//Af8/Af//IQAAAR8AAhEAAR8AAQoACggAAR8AAhEAAR8ABgAAAR8AAbgAAXgAAfgAAfgQAbgYAf//AQAAAf//rAAAAf//AgwAAQ0AAQcASAAAAQAwAQDwAQAwAQDwIQAAAR8AAhEAAh8ACggAAR8AAhEAAR8AARgABQAAAR8AAbgAAXgAAvgAAbgYAf//AQAAAf//rAAAAf//AQYAAQQAAQYAAQcASAAAAQAwAQDwAQAwAQDwIQAAARgAAR8AAhEAAR8ACggAAR8AAhEAAR8AARgABQAAAR8AAbgAATgAArgAAfgcAf//AQAAAf//rAAAAf//AQcAAQYAAgMASAAAAQAwAQDwAQAwAQDwIQAAARgAAR8AAhEAAR8ACAgAARwAAXwAAX8AARMAAREAAR8AARsABQAAAR8AAbgAATgAAvgAAfgcAf//AQAAAf//rAAAAf//AQEAAQMAAQEASQAAAQAwAQDwAQAwAQDwIQAAAQgAAR8AAhEAAR8ABAgAAQwAAR4AAT4AAX4AAXoAAWoAAX4AAT8AAhEAAR8ABQAAAR8AAbgAATgAAvgAAfgYAf//AQAAAf//rAAAAf//TAAAAQAwAQDwAQAwAQDwIgAAAR8AAhEAAR8AAXwABH4AAXoAAXIAA0IAAUcAAX8AAREAAh8ABQAAAR8AAbkAATgAAfgAAfkAAfkYAf//AQAAAf//rAAAAf//TAAAAQAwAQDwAQAwAQDwIgAAAh8AAREAARsAAX8ABEIABEMAAU8AAn8AAh8AARgABQAAAR8AAfkAArgAAfkIAfkMAf//AQAAAf//rAAAAf//TAAAAQAwAQDwAQAwAQDwIgAAARgAAR8AAREAARMAAX8ABEMAAkcAAU4AAV4AAXwAAXgACQAABB8AAR8IAR8AAf//AQAAAf//rAAAAf//TAAAAQAwAQDwAQAwAQDwIgAAARgAAR8AAhEAAn8AAV8AAl4AA3wAAXgAAWAAEAAAAf//AQAAAf//rAAAAf//TAAAAQAwAQDwAQAwAQDwIwAAAR4AAh8AAQ4ABHAAAWAAAUAAEgAAAf8/Af//Af8/Af//rAAAAf//TAAAAQAwAQDwAQAwAQDwPwAAAf8/Af//Af8/Af//rAAAAf//TAAAAQAwAQDwAQAwAQDwPwAAAWAwAf//Af8/AWDwAWAAqwAAAf//CQAAASAAAQAAASAACwAAAgMAMwAAAf8/Af//Af8/Af//PwAAAWAwAf//Af8/AWDwAWAAqwAAAf//Af8DAf8HA/8PC/8fA/8PAf8HAf8DAQAABAMALQAAAwgAAgQAAf8/Af//Af8/Af//PwAAAWAwAXn4Af8/AWDwAWAAqwAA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AWQAAXwAAfQABPQBAfwAA2QAAWR/Af//BQAAAf//FgAAAf//AWwAAXwAAT4AAQ4AAQ8ABgcAAQ8AAQ4AAR4AARwAAQwALgAAAf//AQAAAf//PAAAAWAAASAAAQAAAf8/Af//AQAgAf//KwAAAgYAAwQAAQwAARwAARwBARwDATwDAT4DAv//AQDgTwAAA2QAAWwABOwBAewAAeQAAWQAAXwABfQAAfwAA2QAAWR/Af//BQAAAf//FgAAAf//AXgAAXwAAX4AAQ8AAQcABgMAAgcAAQ4AAhwALgAAAf//AQAAAf//PwAAAf8/Af//Af8/Af//LAAAAwYAAgQAAQwAAQwBARwDARgDAT4BAv//UAAAAn8AAmQAAWQBAuQBAWQBA2QAAXwABvwAAmQAAX8AAX9/Af//BQAAAf//FgAAAf//AXgAAXwAAS8AAQcACAMAAQcAAQ8AAhwALgAAAf//AQAAAf//PwAAAQAwAQDwAQAwAQDwLQAAAQQAAgYAAgQAAQYAAR8AARIAAR4AAv//UAAAAn8AC2AABeAAAmAAAX8AAX9/Af//BQAAAf//FgAAAf//ARAAAR4AAQ8AAQcACAMAAQcAAQ8AAR4AARwALQAAAf8/Af//Af8/Af//PwAAAQAwAQDwAQAwAQDwLwAAAgYAAQQAAR8AARsAAR4AAf8fAv//Af8fZAAAAQB/Af//BQAAAf//FgAAAf//ARAAARgAAQ8AAQcACAMAAQcAAQ8AAR4AARwAFQAABAcAFAAAAf8/Af//Af8/Af//PwAAAQAwAQDwAQAwAQDwMAAAAgYAAh8AAR4AAQAQAgDwAQAQZAAAAQB/Af//BQAAAf//FgAAAf//ARAAARgAAQ4AAQcACAMAAQcAAQ8AAR4AARwAFAAABgcAEwAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwMgAAAQ4AAR4AAQAAAQAQAgDwAQAQZAAAAQB/Af//BQAAAf//FgAAAf//ARAAARgAAQ4AAQcACAMAAQcAAQ8AAR4AARwAFAAAAgcAAgQAAgcAEwAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAAx8ACBgAAx8ABxgAARh/Af//BQAAAf//FgAAAf//ARACARgMAQ4MAQcACAMAAQcAAQ8AAR4AARwAFAAAAQ8AAQUAAgQAAQUAAQ8AEwAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAAx8ABxAAARgAAR8AARMAAR8ABxMAARN/Af//BQAAAf//FgAAAf//AfgPARgMAQ4MAQcACAMAAQcAAQ8AAR4AARwAFAAAAgcAAQUAAwcAEwAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAChAAARgAAx8AAhIAATIABHIAARJ/Af//BQAAAf//FgAAAf//AXgOATgMAQ4MAQcACAMAAQcAAQ8AAR4AARwAFQAABAcAFAAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAChAAARgAATMABBIAATIABHIAARJ/Af//BQAAAf//FgAAAf//AjgAAQ4AAQcACAMAAQcAAQ8AAR4AARgAFQAABAQAFAAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAChAAATgAATMAAzIAARIAATIABHIAARJ/Af//BQAAAf//FgAAAf//Afg/ARggAR4gARcAAQMAAwMwAQMQAwMAAQcAAQ8AAR4AARgAFAAABgQAEwAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAChAAATgAATMAAzIAARIAATIABHIAARJ/Af//BQAAAf//FgAAAf//AfA/ATggAR4gARcgBQMwAwMAAQcAAQ8AAR4AARgAEwAABAYAAwQABAYADwAAAQAwAQDwAQAwAQDwPwAAAQAwAQDwAQAwAQDwNQAAAQAQAgDwAQAQTgAAARgAAx8ABhAAATAAATgAATMABTIABHIAARJ/Af//BQAAAf//FgAAAf//ATAAATgAAQ4AAQcgBQMwAwMAAQcAAQ8AAR4AARwAEgAAAQQABAcAAwQAAQYAAwcAAQYADgAAAQAwAQDwAQAwAQDwBgAAAQYAAQcAAQYANgAAAf8/Af//Af8/Af//NQAAAQAQAgDwAQAQTgAAARgAAx8ABxAAATgAATMABTIABHIAARJ/Af//BQAAAf//FgAAAf//ARAAARgAAQ4AAQcABQMwAwMAAQcAAQ8AAR4AARwAEQAAAQYAAgcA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Af//FgAAAeD/Af8DPAAAAQAwAQDwAQAwAQDwPgAAAQDAAQBAAf//AQAAAf//CAAQAf8fEwAAAQ8AFx8AAQ8AAQAAAv//ARMAAT8AAT4AATgAAggAAQoAAQsAAQ8AAQ4ARwAAARgAERAAARgAAQAAAQAeAf//BQAAAf//FgAAAeD/Af8DPAAAAQAwAQDwAQAwAQDwPgAAAQDAAQDsAf//AQAAAf//CAAQAf8fEgAAAQ8AAR8AARcAFRAAARgAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgAARAAAR8AAj8AAjAABBAAAzAAAz8AARAAARgAAQAAAQAMAf//BQAAAf//FgAAAeD/Af8DPAAAAQAwAQDwAQAwAQDwPgAAAYCAAQDsAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFRAAARgAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgAARAAAz8AAjAABBAAAzAAAz8AARAAARgAAQAAAQAIAf//BQAAAf//FgAAAeD/Af8DPAAAAQAwAQDwAQAwAQDwPgAAAYAAAYDtAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFRAAARgAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgAARAAAzAAAhAABDAAAxAAAzAAARAAARgAAQAAAQAOAf//BQAAAf//FgAAAeD/AT8APAAAAQAwAQDwAQAwAQDwPwAAAYBxAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgAARAABDAAARAABDAAAxAAA3AAARAAARgAAQAAAQAOAf//BQAAAf//FgAAAeD/AT8APAAAAQAwAQDwAQAwAQDwPgAAAQYAAYZxAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAYATgAASgAATgABAgAAg4ARwAAARgAARAABDAACBAAA3AAARAAARgAAQAAAQAOAf//BQAAAf//FgAAAfj/AT8APAAAAQAwAQDwAQAwAQDwGgAAAQcAATcAASAAAWAAAXAAAWAAATAAATcAAQcAGAAAAgEAAgcAAYcxAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8ATgAASgAATgABAgAAg4ARwAAARgAARAAAjAAChAAA3AAARAAARgAAQAAAQAOAf//BQAAAf//FQAAAej/Afj/AQ8ANQAAAUEAAcEABQAAAQAwAQDwAQAwAQDwGgAAAR8AAT8AAToAA3oAAToAAT8AAR8AGAAAAgEAAgcAAQc3Af//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8ATgAASgAATgABAgAAg4ARwAAARgAARAAAjAABBAAAzAAAxAAA3AAARAAARgAAQAAAQAfAf//BQAAAf//FAAAASD4Afj/AQgAAQ8ANQAAAsEABQAAAQAwAQDwAQAwAQDwGgAAAhwABRgAAhwAGAAAAgEAAgcAAQc3Af//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8ATgAASgAATgABAgAAg4ARwAAARgAARAAAjAABBAAAXAAAzAAAhAAA3AAARAAARgAAQAAAQAfAf//BQAAAf//EwAAASAIAfj/ATgIAQgAAQ8APAAAAQAwAQDwAQAwAQDwGgAAARAABxgAARAAGAAAAgEAAQcAAQc0AQd3Af//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8AzgABAgAAg4ARwAAARgAARAAAjAAARAAATAAARAAAVAAA3AAAjAAARAAA3AAARAAARgAAQAAAQAfAf//BQAAAf//EwAAAfj/AfgPAggAAQ8APAAAAQAwAQDwAQAwAQDwGgAAARAABxgAARAAGAAAAgEAAQcAAQc0AQcAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8ATgAASgAATgABAgAAg4ARwAAARgAARAAAjAAARAAATAAARAABXAAAhAAA3AAARAAARgAAQAAAQAfAf//BQAAAf//EgAAAeD/Afj/AwgAAQ8AHAAAAgCAHgAAAQAwAQDwAQAwAQDwGgAAARAAAR8ABBoAAh8AARAAGwAAAQYwAQcAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8ATgAASgAATgABAgAAg4ARwAAARgAARAAAjAAAhAAATAAA3AAAlAAAhAAA3AAARAAARgAAQAAAQAfAf//BQAAAf//EQAAAeD/Afj/AXgIAwgAAQ8AFwAAAwCAAQAABQCAHAAAAf8/Af//Af8/Af//GgAAARAAAR8ABBoAAh8AARAAGgAAAQAQAgAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARA8ATgAASgAATgABAgAAg4ARwAAARgAARAAAjAAAhAAATAAA3AABBAAA3AAARAAARgAAQAAAQAfAf//BQAAAf//EQAAAfj/ATgAAxgAAQgAAQ8AFgAACgCAHAAAAf8/Af//Af8/Af//GgAAARAAAREABBAAAhEAARAAHQAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgAARAAAjAAAhAABDAABRAAAjAAARAAARgAAQAAAQAZAf//BQAAAf//EAAAAeAPAfj/BBgAAQgAAQ8ABAAADQIABQAACgCAHQAAAf//AQAAAf//FwAAARAAAh8AChAAAh8AARAAGQAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgAARAAAjAAAxAAATAABhAAAjAAAhAAARgAAQAAAQAfAf//BQAAAf//EAAAAeAPAfj/AhgAARgQARgwAQgAAQ8ABAAAAQIAAgMACAIAAgMABQAABQCAAwDABACAGwAAAf//AQAAAf//FwAAARAAAh8AChAAAh8AARAAGQAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgACBAAATAAAxAAAzAAAhAAARgAAQAAAQAfAf//BQAAAf//EAAAAaALAfj/ARgAAxgwAQgwAQ8ABAAADQIABQAABQCAAQBAAQDgAQBABQCAEAAABT8ABX8AAf//AYAHAf//AYAHFgAAEBAAGQAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgABRAAAVAABRAAAzAAAxAAARgAAQAAAQAfAf//BQAAAf//EAAAAeAPAfj/AQgAAQgwARgwARjgAQgwAQ8QBAAADQIABAAAAwCAAQCgAQBwAQAgAwBABQCAEAAABT8ABX8AAf//AYAEAf//AYAHFgAABhAAAxBAAhAAAzAAAhAAGQAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARAAATgAASgAATgABAgAAg4ARwAAARgABRAAAXAAARAAAVAAAXAAAhAAAjAABBAAARgAAQAAAQAfAf//BQAAAf//EAAAAaALAfj/ARgAARgwAwgwAQ8ABAAADQIAAwAABACAAQCgAQDwAQBwAQBgAQAgAQAABQCAEAAAAi8ABCoAA2oAAX8AAf//AYAEAf//AYAHEQAAAj8AAwQAAhcAAxAABRDAARBAAzAAARcAARQAAgQAAQwAAT8AATMAFAAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//ARMAAR8AAT4ABB4AAR8AAQ8AAQ4ARwAAARgABxAAA3AABxAAARgAAQAAAQAOAf//BQAAAf//EAAAAaALAfj/ATgAATgwARgwAggwAQ8ABAAADQIABAAABACAAQCgAgBgAgDgBACAEQAAAi8ABioAAWoAAX8AAf//AYAEAf//AYAHEQAAATwAARwAAwQAAhQAAjAAATBABRDAATDAAzAAAhQAAwQAATwAATgAFAAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//AR8AARMAARIAAxAAARIAARsAAQ8AAQIARwAAARgABxAAAnAACBAAARgAAQAAAQAIAf//BQAAAf//EAAAAeAPAfj/AjgAARgAAggAAQ8ABAAAAQIAAgMACAIAAgMABAAABQCAAQDAAwDgAwCAEgAAAi8ABioAAWoAAX8AAf//AYAEAf//AYAHEQAAATwAARwAAwQAARQAATQAATAAAXAAAnDAApDAAbDAAjDAAzAAATQAARQAAwQAATwAATgAFAAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//CB4AAQ4AAQIARwAAARgAERAAARgAAQAAAQAMAf//BQAAAf//EQAAAfj/AjgAARgAAggAAQ8ABAAAAQIAAgMACAIAAgMABQAABQCAAQDAAQDgAQDAAwCAEgAAAi8AAToABSoAAWoAAX8AAf//AYAEAf//AYAHEQAAATwAARwAAwQAARQAATQAATAAAXAAAnDAAZDAArDAAjDAAzAAATQAARQAAwQAATwAATgAFAAAAf//AQAAAf//CAAQAf8fEgAAAQ8AARkAARcAFhAAAQgAAQAAAv//UQAAARgAARAAAx8AAzAABhAAAx8AARAAARgAAQAAAQAeAf//BQAAAf//EQAAAfj/AfgPATgAARgAAggAAQ8ABAAADQIABgAACgCAEgAAAS8AAT8AAjoABCoAAWoAAX8AAf//AYAHAf//AYAHEQAAATwAARwAAwQAARQAATQAATAAAXAAAXBAAXDAA7DAAjDAAzAAAhQAAwQAATwAATgAFAAAAf//AQAAAf//CAAQAf8fEgAAAh8AARcAFRAAAhgAAQgAAv//CgwARwAAARgAARAAAR8AARAAAR8ACRAAAR8AAxAAARgAAQAAAQAcAf//BQAAAf//EgAAAfj/AbgLAwgAAQ8ABAAAAwMAEQAACQCAEgAAAi8AAToABSoAAWoAAX8AAf//AQAAAf//EgAAAjwAAwQAAhQAAzAAATDAArDAATDAAXDAAXBAA3AAAXQAARQAAwQAATwAATAAFAAAAf//AQAAAf//CAAQAf8fEgAAAR8AARAAARcAFxAAAQgAAv//AgwAAT8AATwAAhwAAQwAAg8AAQwARwAAARgAARAAAx8ACRAAAx8AARAAARgAAQAAAQAcAf//BQAAAf//EgAAASD4Afj/AwgAAQ8AAgAAAgMAAgIAAQMAAQEAEAAABACAFwAAAi8ABioAAWoAAX8AAf//AQAAAf//EgAAAj8AAwQAAhcAAhAAAjAAAzBABHAAAVAAAXcAARQAAgQAAQwAAT8AATMAEgAAAgMAAf//AQAAAf//CAAQAf8fEgAAAR8AARAAARcAFxAAAQgAAv//AQwAARwAAT8AATwAAhwAAQwAAg8AAQwARwAAExgAAQAAAQAUAf//BQAAAf//EwAAAeD/Afj/AggAAQ8AAgcAAQYABAIAAQMAKwAAAi8ABioAAWoAAX8AAf//AQAAAf//FwAAAxAABjAABnAAARAAFwAAAgMAAf//AQAAAf//CAAQAf8fEgAAAR8AARAAARcAFxAAARgAAv//AQwAASwAAjwAAhwAAQwAARwAAgwAXAAAAf//BQAAAf//FAAAAfj/AfgPAQgAAQ8AAQcAAw4AAwIAAQMAAQEAKgAAAi8ABioAAWoAAX8AAf//AQAAAf//FwAAARAAAhgAChAAAhgAARAADgAAARAACh8AAf//AQAAAf//CAAQAf8fEgAAAR8AARAAARcAFxAAARgAAv//AwwABhwAAQwAXAAAAf//BQAAAf//FAAAASD4Afj/ATgAAQ8AAQAAAQ8AAQwAAQ4ABAIAAQMAKgAAAi8ABioAAWoAAX8AAf//AQAAAf//FwAAARAAAh8AARAAAhcABBQAAhcAARAAAh8AARAADgAAAh8ACRAAAf//AQAAAf//CAAQAf8fEgAAAx8AAhgAERAAAhgAARwAARgAAQgAAv//BAwABRwAAQwAXAAAAf//BQAAAf//FQAAAeD/Afj/AQ8AAQAAAg8AAg4AAwIAAgMAKQAAAi8AAjoABCoAAWoAAX8AAf//AQAAAf//FwAABBAAAhcABBQAAhcABBAADgAAAR8ABhAAA3AAARAAAf//AQAAAf//CAAQAf8fCgAACR8AAQ8AAh8AAR4AAhwAERgAARwAAgAAAv//BAwAAhwAAQwAARwAAgwAFQAAATAAIjwAATgAIwAAAf//BQAAAf//FgAAAfj/AT8AAgAAAQ8AAQgAAQ4ABAIAAQMAKQAAAS8AAT8AAjoABCoAAWoAAX8AAf//AQAAAf//GwAACAQAEgAAAR8AARgAARAABBAfA3AfARAfAf//AQAAAf//CAAQAf8fCgAAAh8AAxUAAjUAAT8AAR8AAQwAAR8AFRAAARwAAgAAAv//AgwAAQ8AAQwAAhwAAQwAAg8AAQwAFAAAATgAAzwADSQABDwADSQAAzwAATgAIgAAAf//BQAAAf//FgAAAeD/AT8AAgAAAg8AAQ4AAQYAAQIAAgMAKgAAAi8ABioAAWoAAX8AAf//AQAAAf//GwAACAQAEgAAAR8AAhAAATAfBBARAXARAhARAf//AQAAAf//CAAQAf8fCgAAAh8AAhUAAzUAAT8AAR8AAQwAAR8AAhgABhAAARgAAhAAAhgABhAAARgAARAAARwAAgAAAv//BAwAAhwABAwAFAAAATgAATwAARgAATgAATAADCAAAjgAARgAATgADSAAATgAARgAATwAATgAIgAAAf//BQAAAf//FgAAAeD/AT8AAwAAAQ8AAQYAAQcAAQMALAAAAi8ABioAAWoAAX8AAf//AQAAAf//GwAACAQAEgAAAR8AARgAATAAATAfBxARAf//AQAAAf//CAAQAf8fCgAAAh8ABHcAAVUAAh8AAQwAAR8AATgABzAAATgAAhAAATgABzAAATgAATAAARwAAgAAAv//HgAAATgAATwAATgAAT8AAy8AAS4ACSAABDgACSAAASwAAy8AAT8AATkAATwAATgAIgAAAf//BQAAAf//FgAAAeD/AT8AAwAAAgcAAQMADwAAAQEAATMAATEACjMAATEAATMAAQEADgAAAi8AAmoABCoAAWoAAX8AAf//AQAAAf//GwAAAj8AARwAAgQAARQAAj8AEgAAAR8AARAAATAAATAfBxARAf//AQAAAf//CAAQAf8fCgAAAh8ABHcAAXUAAh8AAQwAAR8ACDAAATgAATAAARAACDAAATgAATAAARwAAgAAAv//HgAAATgAATwAATgAAT8AAy8AAS4AByAAAmAADSAAASwAAy8AAT8AATkAATwAATgAIgAAAf//BQAAAf//FgAAAeD/AT8AFQAAED8ADgAAAS8AAW8AAuoABCoAAWoAAX8AAf//AQAAAf//GwAAAj8ABDwAAj8AEgAAAh8AARAAARAfARARAVARAdARBPARAf//AQAAAf//CAAQAf8fCgAAAh8ABXUAAh8AAQwAAR8ACjAAARAACjAAARwAAgAAAv//HgAAATgAASwAAyAAAmAACCAAAWAAFCAAASwAATgAIgAAAf//BQAAAf//FgAAAeD/AT8AFQAAED8ADgAAAi8AAe8AAW8AAi8AA28AAX8AAf//AQAAAf//NQAAAh8AARAAARAfARARAdARBfARAf//AQAAAf//CAAQAf8fCgAAAh8AAnUAAVUAAnUAAh8AAQwAAT8ACjAAARAACjAAARwAAgAAAv//HgAAATgAASwACCAAAWAAGSAAASwAATgAIAAAAuA/Af//BQAAAf//FgAAAeD/AT8AFQAAAj8ACw8AAz8ADgAABT8ABX8AAf//AQAAAf//NQAAAR8AAhAAARAfARARBvARAf//AQAAAf//CAAQAf8fAgAAAQAYAgAcAgAYAQAAAgAGAh8HAR8CA38AAx8AAQwAAT8AAjgAAjh/BjhBARhBBjhBATh/AzgAARwAAgAAAv//AwAAAgEAGQAAATgAASwAFyAAAWAACiAAASwAATgAIAAAAWBgAeB/AX/rBQAAAf//FgAAAeD/AT8AFAAAATAAAj8AAc8AAu8ACQ8AAj8ADgAABT8ABX8AAf//AQAAAf//NQAAAR8AARgAARAAARAfARARBvARO///AgAAAQEAAwMAGAAAATgAASwACiAAASBgASAgBCAAASAgASBgBCAAASAgAWBgBiAAAWAAAyAAASwAATgAIAAAAWBgAeB/AX/rBQAAAf//FgAAAeD/AT8AFAAAATMAAT8AAf8AAY8AAW8AAe8AAY8AAg8AAY8ABQ8AAj8AGAAAAf//AQAAAf//NQAAAR8AAhAAAhAfAtARBPARAf//AQAAAf//NgAAAv//AgAAAQEAAgIAAQMAAQEAFwAAATgAASwACCAABSBgASAABSBgASAgASAABSBgASAAAWAABiAAASwAATgAIAAAAWBgAeB/AX/rBQAAAf//FgAAAeD/AT8ADR8ABwAAAT8AAv8AA+8AAc8AAg8BAo8BBA8AAj8AGAAAAf//AQAAAf//NQAAAR8AARgAARAAARAfARARAjARBBARAf//OAAAAv//AgAAAQEAAwMAAQEAFwAAATgAASwACCAAAiBgAiDgBCBgASDgAWDgAWBgBCBgASDgAmBgAmAABiAAASwAATgAIAAAAWBAAeB/AX/LBQAAAf//FgAAAeD/AT8AAh8AAREACBAAAREAAR8ABwAAATMAAT8AAX8AAu8AAc8AAe8AAc8BAg8AAQ8BBA8AAj8ABAAAAQgABgwADQAAAf//AQAAAf//NQAAAR8AARgAARAAARAfARARAjARBBARAf//OAAAAv//AgIAAQMAAQcAAQMAGQAAATgAASwABSAAAmAAAWBgASBgASDgASCgASDgBCBgAiCgASDgAiBgAWBgAWDgAWCgAWDgAmBgAWAABiAAASwAATgAIAAAAWBAAeB/AX/LBQAAAf//FgAAAeD/AT8AAh8AChAAAR8ACAAAAj8AAW8AAu8AAU8AAY8BAQ8BAo8BBA8AAj8ABAAAAQ4ABg8AAQwADAAAAf//AQAAAf//NQAAAR8AAhAAARAfBxARAf//OAAAAv//AwcAAQQAAQcAAQMAGAAAATgAASwABiAAAWAAASAAASBgASDgASCgAWDgBCBgASDgASCgASDgAyBgASDgAWCgAWDgAWBgAWAgAWAABiAAASwAATgAIAAAAWBAAeB/Af//BQAAAf//FgAAAeD/AT8AAh8AChAAAR8ACAAAAz8AAv8AAX8ABP8BA38AAz8AAgAAAgAMAg8MAgoAAooAAY8AAQwADAAAAf//AQAAAf//NQAAAh8AARAAARAfBxARAf//OAAAAv//AQcAAwQAAQYAAQcAGAAAATgAASwACCAAESBgAWBgAmAABiAAASwAATgAGwAAAQ4AAh4AAQ4AAQAAAWBAAeB/AX/LBQAAAf//FgAAAeD/AT8AAh8AAREACBAAAREAAR8ACAAAAT8AAT8QAX8AAv8AAX8AAf8AAr8BAf8ABH8AAj8AAgAAAgAMAQ8MAZ8MApoMApoAAY8AAYwADAAAAf//AQAAAf//NQAAARkAAR8AARcAARcfAjcRAxARATARARARAf//OAAAAv//AQcAAQQAAgwAAQQAAQcAAQMAFwAAATgAASwACSAABCBgAiAAAmBgAiBgAiAABCBgASAgASAAAWAABiAAASwAATgAGQAAAQYAAQ4AAR8AAhsAAR8AAR4AAWZAAeB/AX/LBQAAAf//FgAAAeD/AT8AAh8AAREACBAAAREAAR8ACAAAAT8AAT8QAT8YAf8YAf8QAz8AAT8cAT88AT8EAj8AAj9AAT8AAQAAAwAMAQ8MAZ8MA5oMAZoAAZ8AAYwAAYAACwAAAf//AQAAAf//NAAAAQwAAR0AAR8AARcAARcfAjcRATARARARAzARAf//OAAAAv//AQcAAQQAAgwAAQQAAQcAAQIAFwAAATgAASwAIiAAASwAATgAGQAAAR4AAR8ABBkAARsAAX9AAeR/AX/LBQAAAf//EAAAAQDgBQD8Qv//NAAAAQwAAR0AAR8AARcAATcfATcRAXcRAzARAXARATARAf//OAAAAv//AgcAAQYAAQQAAQcAAQMAGAAAATgAASwAIiAAASwAATgAGAAAAQYAAR8AARkAAgkAARkAAQkAARkAAX9gAe5/AX/rBQAAAf//FgAAAeD/AT8AGgAAAQAIBQAAAQAgBQAABAAMBIwMAYwAAYgAAYAADAAAAf//AQAAAf//NAAAAQwAAR0AAR8AARcAATcfAjcRAzARAXARATARAf//OAAAAv//AQAAAQMAAQcEAgcAGQAAATgAASwAByAAAmAABSAAAmAADSAAAWAABCAAASwAATgAGAAAAQ4AARsAARkABQkAAXtgAe5/AX/rBQAAAf//FgAAAQD4QAAAAf//NAAAAQwAAR0AAR8AARcAARcfAjcfAhAfAjAfARAfAf//OAAAAv//AQAAAgAMGwAAATgAASwAASAAASMAAy8AASwACCAAAWAACSAAAmAAAiAAASwAAW8AAi8AASMAASAAASwAATgAGAAAAQ4AARsAAQkAARkAAQgAARgAAhkAAfs/Af4/Af//BQAAAf//FgAAAQD4QAAAAf//AQADMwAAAQwAAR0AAR8AAhcAAjcfATAfARAdARAfAhAdAf//OAAAAv//AQAAAQAcHAAAATgAATwAATgAAT8AAS8AASEAAScAAS4ACSAABDgACSAAASwAAScAASEAAS8AAT8AATkAATwAATgAGAAAAQ4AAR8AAhkAAgkAAhkAAfs/Ae4/Af//BQAAAf//FgAAAQD4QAAAAf//AQADMwAAAQwAAR0AAT8AAjcAATcfATcdAjAfARAfAhAdAf//OAAAAv//AQAAAQAcHAAAATgAATwAATgAAT8AAy8AAS4ACSAABDgACSAAASwAAy8AAT8AARkAATwAATgAGAAAAQQAAR4AARsAARkAAgkAARkAARsAAR8AAQYAAf//BQAAAf//FgAAAQD4QAAAAf//AQADMwAAAQwAAR0AAT8AAjcAAjcfAjAfAhAfARAdAf//OAAAAv//AQAIAQAMHAAAATgAATwAAjgAATAADCAABDgADSAAAjgAATwAATgAGQAAAQ4AAR8ABBsAAR8AAQ4AAQAAAf//BQAAAf//FgAAAQD4QAAAAf//AQATMwAAAQwAAR0AAR8AARcAATcAAjcfATAfAxAfARAdAf//OAAAAv//AQAYAQAOHAAAATAAJDwAATgAGgAAAQYAAQ4AAh4AAQ4AAQYAAgAAAf//BQAAAf//FgAAAQD4QAAAAf//AQAYNAAAARkAAR8AAhAABhAfARAdAf//OAAAAv//AQAYAQADHQAAJCAAHQAAAggABAAAAf//BQAAAf//VwAAAf//AQAYDgAAAjAAJAAAAh8AAhAABxAfAf//OAAAAv//AQAfAQADZAAAAf//BQAAAf//VwAAAf//AQAcDgAAAbAAATAAJAAAAR8AAxAAARAfBDAfARAdATAfAf//OAAAAv//AYAfAQAyZAAAAf//BQAAAf//VwAAAf//AQAYDgAAAbAAATAAJAAAAR8AARgAAhAAARAfATAfAjAdATAfARAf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";
var paths;
var solids2;

function unpack(code) {
    const bytes2 = atob(code),
        out = new Uint16Array(320 * 210);
    let i = 0;
    for (let n2 = 0; n2 < bytes2.length; n2 += 3) {
        const end = i + bytes2.charCodeAt(n2);
        out.fill(bytes2.charCodeAt(n2 + 1) | bytes2.charCodeAt(n2 + 2) << 8, i, end);
        i = end
    }
    if (i !== out.length) throw Error("Courtyard grid size");
    return out
}

function index(x, z) {
    const u = Math.round((x + 7) * 10),
        v = Math.round((z + 10) * 10);
    return u < 0 || u >= 320 || v < 0 || v >= 210 ? -1 : u + v * 320
}
var courtyardGrid = () => paths ? ? = unpack(pathRuns);
var courtyardFloor = (x, z) => courtyardGrid()[index(x, z)] ? 0 : null;

function courtyardSolid(x, y, z, states, t) {
    const i = index(x, z);
    return i < 0 || y < 0 || y >= 3.2 || !!((solids2 ? ? = unpack(wallRuns))[i] & 1 << Math.floor(y * 5)) || !!states && doorSolid(states, t, x, y, z)
}
var spawns = [
    [3, -6],
    [19, 5],
    [4, -7],
    [20, 4],
    [-3, -6],
    [17, 4],
    [-1, -5],
    [21, 7],
    [3, -4],
    [16, 6]
];

function courtyardSpawn(i) {
    const [x, z] = spawns[i];
    return {
        x,
        y: 0,
        z,
        team: i % 2,
        heading: i % 2 ? Math.PI : 0
    }
}
var courtyardMarks = [
    [3, -1],
    [6, -3],
    [-3, -5],
    [6, 4],
    [11, 1],
    [18, 3],
    [21, 8]
];
var yard = {
    x: 22,
    z: 30
};
var docks = [];

function block(kind, x, z, w, d, h, tint, dir = 0) {
    docks.push({
        kind,
        x,
        z,
        w,
        d,
        h,
        tint,
        dir,
        l: x - w / 2,
        r: x + w / 2,
        n: z - d / 2,
        s: z + d / 2
    })
}
var blue = 2785685;
var amber = 13326647;
var green = 4227708;
var yellow = 14852418;
for (const sign of [1, -1]) {
    const team = sign === 1 ? blue : amber;
    const put = (kind, x, z, w, d, h, tint, dir = 0) => block(kind, sign * x, sign * z, w, d, h, tint, dir * sign);
    put("cargo", 0, 19, 8, 3, 2.75, team);
    put("cargo", -13, 21, 3, 7, 2.75, green);
    put("cargo", 15.5, 15, 8, 3, 2.75, team);
    put("cargo", -7.5, 10, 3, 8, 2.75, yellow);
    put("cargo", 7, 4.8, 3, 7, 2.75, green);
    put("cargo", -17.7, 4, 3, 8, 2.75, team);
    put("ramp", -17.7, 12, 3, 8, 2.75, yellow, -1);
    put("ramp", 0, 13.5, 3, 8, 2.75, yellow, 1);
    put("crate", 5.1, 19, 1.75, 2, .88, yellow);
    put("crate", 6.9, 19, 1.8, 2, 1.8, green);
    put("crate", -10.2, 12.3, 2, 2, .87, team);
    put("crate", -10.2, 10.2, 2, 2, 1.8, yellow);
    put("crate", 12.9, 11.7, 2, 2, .88, yellow);
    put("crate", 15, 11.7, 2, 2, 1.8, green);
    put("crate", 11, 1.9, 2, 2, .86, team);
    put("crate", -3, 3.6, 2.3, 2.3, .88, team);
    put("crate", -3, 1.15, 2.3, 2.3, 1.8, yellow);
    put("crate", 10.6, 24, 2.6, 2, .86, team);
    put("crate", -17.7, -2.5, 3, 3, 2.75, green)
}

function dockSpawn(i) {
    const team = i % 2,
        sign = team ? -1 : 1;
    return {
        team,
        x: [0, -2.5, 2.5, -5, 5][i >> 1] * sign,
        y: 0,
        z: 26 * sign,
        heading: team ? 0 : Math.PI
    }
}
var dockMarks = [
    [-5.8, 17],
    [6, 22],
    [9.9, 10],
    [-13, 20],
    [-17.7, 3],
    [0, 0]
];

function dockHeight(p, z) {
    return p.dir ? p.h * Math.min(1, Math.max(0, .5 + p.dir * (z - p.z) / p.d)) : p.h
}
var bins = Array.from({
    length: 12 * 16
}, () => []);
var bx = x => Math.floor((x + 24) / 4);
var bz = z => Math.floor((z + 32) / 4);
for (const p of docks)
    for (let j = bz(p.n - .4); j <= bz(p.s + .4); j++)
        for (let i = bx(p.l - .4); i <= bx(p.r + .4); i++) bins[j * 12 + i].push(p);

function dockFloor(x, z, radius = 0) {
    if (Math.abs(x) > yard.x - radius || Math.abs(z) > yard.z - radius) return null;
    let y = 0;
    for (const p of bins[bz(z) * 12 + bx(x)]) {
        if (x < p.l - radius || x > p.r + radius || z < p.n - radius || z > p.s + radius) continue;
        y = Math.max(y, dockHeight(p, z))
    }
    return y
}

function dockSolid(x, y, z) {
    const h = dockFloor(x, z);
    return h === null || y < h
}
var gridSize = 433;
var gridOrigin = -54;
var cell3 = .25;
var starts = [
    [20, .06, -1],
    [18.5, -0, -1],
    [21.5, .06, -1],
    [23, -0, -1],
    [17, 0, -1],
    [-3, 1, 39.75],
    [-4.5, 1.06, 39.75],
    [-1.5, 1, 39.75],
    [-6, 1, 39.75],
    [0, 1, 39.75]
];
var floorRuns = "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EUUWRgMAC0ULSRNGBwAVWQMADkYKAB1GFAAURgMAJkYKABZGD0QDAAlEC0UJRiEAQEQKABBFFkYDAAtFC0kTRgcAFVkDABRGAgAfRhQAFEYDAClGCwASRg9EAwAIRApFC0YhAEBECgAmRQMAC0ULSRNGBwAVWQMANUYTABVGAwAtRgoAHkYDAAZGAUQKRQ1GIABARAoAJkUDAAtFC0kTRgcAFVkDADZGDwAYRgMAMEYLABlGBAAGRglFD0YgAEBECgAmRQMAC0ULSRNGBwAVWQMABEYEADdGBQAZRgMAM0YLABZGAwAHRghFEEYfAEFECgAnRQEACkUCAAdJBgARRgcAFVkMAFRGAwA3RgoAE0YDAAdGBkUTRh4AQUQKACxFBUkEAAVJCAAQRgcAFVkMAFRGAwA6RgsADkYEAAdGBUUURh4AQUQKACxFBkkCAAdJBgARSAcAFVkMAFRGAwA+RgsACkYDAAhGNwBBRAoALEUSSQMAEUkHABVZDABTRgUAQEYLAAdGAwAHRjgAQUQKACxFEkkDABJLBgAVWQwAVEYDAEVGCgAERgMAB0YaAAFGHQBBRAoALEUSSQMAE00FABVZCwBVRgMASEYOAAdGFwABRwNGHQBBRAkAKEUBAARFEkkDABVOAwAVWQsAVUYDAExGCQAIRgMAEUkDAAFHA0YdAEFEBwApRQMAAkUBABJJAwAVUAMAFVkLAFVGAwBPRgYACEYDABFJAwABRwNGHQBBRAMALUUDAAFFAwARSQMAFVIDABVZCwBVRgMAUkYCAAlGAwARSQMAAUcDRh0AQUQDAC1FAwABRQMAEUkDABVTAwAVWQsAIkYEAC9GAwAWRgEARkYDABFJAwABRwNGHQBBRAMALUUDAAFFAwARSQMAFVUDABVZCwAhRgYAF0YCABVGBAAURgwAPEYDABFJAwABRwNGHABCRAMALUUDAAFFFwAVVwMAFVkLACFGBgAWRgQAFEYEABRGFQAzRgMAEUkDAAFHA0YcAEJEBwAIRTwADlgKABVZGwARRiQACEYMABNGIAAoRgQAEUkDAAFHA0YcAEJECAACRQJGAUcBSD0ADVoLABVZHAAPRiYABkUOABFGBAAJRB4AHUYFABFJAwABRwNGHABDRAYAAkUCRgJHAUgBSTwADVoLABVZHAAQRiQACEUMABFGBQATRBwAFkYBAAFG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AwAIVQQADEUBSgFJAUgCRwFGAUVURFoAAk0ETgVPBVADUQNSElQFACdUDwADWgMADFoDAAFWAlUnVAJVAVYDAAtaCVsZWgQAAVUHVAMACFQEAAxFAUoBSQFIAUcBRgJFUkRdAANOBE8FUARRAlIUVAQAJlQJAAFSAlMFAARaAwAMWgMAAVYCVQFUJVMBVAJVAVYDAAxaCVsYWgQAAVUBVAZTAwAIUwQAC0UCSgFJAUgBRwFGAUVQRGAABU8FUANRA1IUVAUAJVQIAAVSAVMBVQFWAgAFWgQAC1oDAAFWAlUBVAFTI1IBUwFUAlUBVgMADFoJWxhaBAABVQFUAVMFUgMACFIEAApFAUsBSgFJAUgCRwFGAUVORGMAAU8FUARRAlIWVAUAI1QIAAZRAlIBVAFVAVYIWgMAC1oDAAFWAlUBVAFTAVIhUQFSAVMBVAJVAVYDAA1aCFsYWgQAAVUBVAFTAVIEUQMACFEEAApFAkoBSQFIAUcBRgJFS0RnAANQA1EDUhZUBQAjVAgACVEBUwFUAVUBVghaBAAKWgMAAVYCVQFUAVMBUgFRH1ABUQFSAVMBVAJVAVYDAA1aB1sZWgQAAVUBVAFTAVIBUQNQAwAIUAQACUUBSwFKAUkCSAFHAUYBRUpEaQAEUQJSGFQFACFUCQADUQRQA1EBUgFTAVQBVQFWCVoDAApaAwABVgJVAVQBUwFSAVEBUB1PAVABUQFSAVMBVAJVAVYDAA5aBFsbWgQAAVUBVAFTAVIBUQFQAk8DAAhPBAAIRQFLAUoCSQFIAUcBRgJFSERsAANSGFQFACBUCQACUQpQAVEBUgFTAVQBVQFXCVoDAApaAwABVgJVAVQBUwFSAVEBUAFPG04BTwFQAVEBUgFTAVQCVQFWAwAOWgJbHVoEAAFVAVQBUwFSAVEBUAFPAU4DAAhOBAAIRQFKAkkBSAJHAUYBRUZEcAAZVAUAHlQJAAFRBlABTwJQA08CUAFRAVIBUwFVAVYBVwlaBAAJWgMAAVYCVQFUAVMBUgFRAVABTwFOGU0BTgFPAVABUQFSAVMBVAJVAVYDAC1aDwAITQQAB0UBSgJJAUgCRwFGAkVERHIAGFQEAB5UCAACUQZQCU8BUAFRAVIBVAFVAVYBVwpaAwAJWgMAAVYCVQFUAVMBUgFRAVABTwFOAU0XTAFNAU4BTwFQAVEBUgFTAVQCVQFWAwAtWg8ACEwEAAZFAUoCSQFIAkcBRgJFQkR2ABVUBQAcVAkAAVEFUAdPAU4FTwFQAVEBUwFUAVUBVgFXCloDAAlaAwABVgJVAVQBUwFSAVEBUAFPAU4BTQFMFUsBTAFNAU4BTwFQAVEBUgFTAVQCVQFWAwAtWg4ACUsEAAZFAkkBSAJHAkYBRUFEeQATVAQAHFQIAAJRBVAFTwlOAU8BUQFSAVMBVAFVAVYBVwpaBAAIWgMAAVYCVQFUAVMBUgFRAVABTwFOAU0BTBVLAUwBTQFOAU8BUAFRAVIBUwFUAlUBVgMALVoDAAJVAVQBUwFSAVEBUAFPAU4BTQFMCUsEAAVFAUkCSAJHAkYBRUBEfAAQVAUAG1QIAAFRBVAFTwdOAU0DTgFPAVABUQFSAVMBVAFVAVYBVwtaAwAIWgMAAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLEUoCSwFMAU0BTgFPAVABUQFSAVMBVAJVAVYDAC1aAwACVQFUAVMBUgFRAVABTwFOAU0BTAJLB0oEAARFA0gCRwFGAkU/RH4AD1QFABtUBgACUQVQBE8FTghNAU4BTwFQAVEBUgFTAVQBVQFWAVcLWgMACFoDAAFWAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKD0kBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUBVgMALVoDAAJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgZJBAAERQNHAkYCRT1EggAMVAUAHFQBUgQAAVEFUAVPBE4ITQJMAU0BTgFPAVABUQFSAVMBVAFVAVYBVwxaAwAHWgMAAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQ1IAUkBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUBVgMALVoDAAJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJBUgEAANFAkcCRgNFPESFAApUBQAaVANSAlEDAARQBE8ETgVNCEwBTQFOAU8BUAFRAVIBUwFUAVUBVgFXDFoDAAdaAwABVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgLRwFIAUkBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUBVgYAHVoBAAJaBQAFWgMAAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKAUkBSARHBAACRQNGA0U8RIMAAVQEAAdUBQAaVAJSBFEBUAMAAVAFTwROBE0JTAFLAUwBTQFOAU8BUAFRAVIBUwFUAVUBVgFXDFoEAAZaAwABVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwlGAUcBSAFJAUoCSwFMAU0BTgFPAVABUQFSAVMBVAJVAVYHABtaCgAEWgMAAlUBVAFTAVIBUQFQAU8BTgFNDgAGRTtEhgACVAMABlQFABhUA1IDUQRQBAACTwROBU0FTAdLAUwBTQFOAU8BUAFRAVIBUwFUAVUBVgFXDVoDAAZaAwABVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGB0UBRgFHAUgBSQFKAksBTAFNAU4BTwFQAVEBUgFTAVQCVQFWBwAbWgsAA1oDAAJVAVQBUwFSAVEBUAFPAU4PAANFPESJAAFUBAAEVAQAGFQCUgRRBVACTwMABE4ETQRMCUsBSgFLAUwBTQFOAU8BUQFSAVMCVAFVAVYBVw1aAwAGWgMAAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFBUQBRQFGAUcBSAFJAUoCSwFMAU0BTgFPAVABUQFSAVMBVAJVAVYHABtaCwADWgMAAlUBVAFTAVIBUQFQAU8BTgFNDgA8RIwAAlQEAAFUBQAWVANSA1EFUAVPAwABTgVNBEwFSwZKAksBTQFOAU8BUAFRAVIBUwJUAVUBVgFXDloBAAdaAwABVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUFRAFFAUYBRwFIAUkBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUBVgcAHFoKAANaAwACVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFAkQDADpEjgADVAcAFlQCUgRRBVAETwROAwACTQRMBUsHSgFJAUoBSwFMAU0BTgFPAVABUQFSAVMBVAJVAVYBVxZaAwABVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUFRAFFAUYBRwFIAUkBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUBVhYADVoQAAJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUCRAMAOESRAANUBQAUVANSA1EFUAVPBE4CTQMABEwESwVKBkkBSgFLAUwBTQFOAU8BUAFRAVIBUwJUAVUBVhdXAwABVgFVAlQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUFRAFFAUYBRwFIAUkBSgJLAUwBTQFOAU8BUAFRAVIBUwJUAVUBVhcAA1cJWhAAAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKAUkBSAFHAUYBRQJEAwA1RJUAAlQEABNUAlIEUQVQBE8ETgVNBAAFSwRKB0kBSAFJAUoBSwFMAU0BTgFPAVACUQFSAVMBVAFVGVYBAAJWAVUBVAFTAlIBUQFQAU8BTgFNAUwBSwJKAUkBSAFHAUYBRQVEAUUBRgFHAUgBSQJKAUsBTAFNAU4BTwFQAVECUgFTAVQBVQJWFgACVgFXCVoQAAJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUDRAEANESXAANUAQASVANSA1EFUAVPBE4ETQRMAwACSwRKBUkGSAFJAUoBSwFMAU0BTgJPAVABUQFSAVMCVBxVAlQBUwFSAVECUAFPAU4BTQFMAUsBSgJJAUgBRwFGAUUFRAFFAUYBRwFIAkkBSgFLAUwBTQFOAU8CUAFRAVIBUwJUDVUKAAJVAVYBVwlaEAACVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFNkSZABRUAlIEUQVQBE8ETgVNBEwCSwMABEoESQVIA0cBSAFJAUoCSwFMAU0BTgFPAVABUQJSAVMDVBhVA1QBUwJSAVEBUAFPAk4BTQFMAUsBSgFJAUgCRwFGAUUFRAFFAUYCRwFIAUkBSgFLAUwBTQJOAU8BUAFRAlIBUwNUC1UDAAlVAVYBVwpaDwACVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFMkSeABBUA1IDUQVQBU8ETgRNBEwFSwQABUkFSAVHAUgCSQFKAUsBTAFNAU4BTwJQAVECUgJTGlQCUwJSAVECUAFPAU4BTQJMAUsBSgFJAUgBRwFGAkUFRAJFAUYBRwFIAUkBSgFLAkwBTQFOAU8CUAFRAlICUwxUAwAHVAJVAVYBVwpaDwACVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFLkSjAA1UAlIEUQVQBE8ETgVNBEwESwRKAwACSQRIBkcCRgJHAUgBSQFKAUsBTAFNAk4BTwJQAVEDUhpTA1IBUQJQAU8CTgFNAUwBSwJKAUkBSAFHAUYBRQdEAUUBRgFHAUgBSQJKAUsBTAFNAk4BTwJQAVEDUgxTAwAGUwFUAlUBVgFXCloPAAJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUqRKcAClQDUgNRBVAFTwROBE0ETAVLBEoCSQMABEgERwdGAUcBSAFJAUoCSwFMAU0BTgJPAlACURxSAlECUAJPAU4BTQJMAUsBSgFJAUgCRwFGAUUHRAFFAUYCRwFIAUkBSgFLAkwBTQFOAk8CUAJRDVIDAAVSAVMBVAJVAVYBVwpaDwACVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFJ0SqAAhUAlIEUQVQBE8ETgVNBEwESwRKBUkBSAMABUcERgRFAUYBRwFIAkkBSgFLAUwCTQFOAk8DUBxRA1ACTwFOAk0BTAFLAkoBSQFIAUcBRgJFB0QCRQFGAUcBSAFJAkoBSwFMAk0BTgJPA1ANUQMABFEBUgFTAVQCVQFWAVcKWg8AAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKAUkBSAFHAUYBRSNErwAEVANSA1EFUAVPBE4ETQRMBUsESgRJBEgDAAJHBEYFRQFEAUUBRgJHAUgBSQJKAUsBTAJNAk4CTx5QAk8CTgJNAUwCSwFKAUkCSAFHAUYBRQlEAUUBRgFHAkgBSQFKAksBTAJNAk4CTw5QAwADUAFRAVIBUwFUAlUBVgFXCVoQAAJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUfRLkAAlEFUARPBE4FTQRMBEsESgVJBEgCRwQAA0YERQREAkUBRgFHAkgBSQFKAksBTAJNA04eTwNOAk0BTAJLAUoCSQFIAUcBRgJFCUQCRQFGAUcBSAJJAUoCSwFMAk0DTg5PAwACTwFQAVEBUgFTAVQCVQFWAVcGWhIAAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFHETEAAFPBE4ETQRMBUsESgRJBEgFRwFGAwAFRQdEAUUCRgFHAUgCSQFKAksCTAJNIE4CTQJMAksBSgJJAUgCRwFGAUULRAFFAUYCRwFIAkkBSgJLAkwCTQ9OAwABTgFPAVABUQFSAVMBVAJVAVYBVwJaEAAFWgFXAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFGETPAARMBEsESgVJBEgERwRGAwACRQpEAkUBRgJHAUgCSQFKAksDTCBNA0wCSwFKAkkBSAJHAUYCRQtEAkUBRgJHAUgCSQFKAksDTAhNAQAGTRoAC1oBVwFWAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKAUkBSAFHAUYBRRVE2gACSgRJBEgFRwRGA0UDAAxEAkUBRgJHAUgCSQJKAksiTAJLAkoCSQFIAkcBRgJFDUQCRQFGAkcBSAJJAkoCSwhMAwAFTBYAD1oBVwFWAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKAUkBSAFHAUYBRRFE5gAERwRGBEUCRAMADUQBRQJGAkcBSAJJA0oiSwNKAkkBSAJHAkYBRQ9EAUUCRgJHAUgCSQNKCEsDAAZLEAAUWgFXAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFDUTxAANFBEQEAA1EAUUCRgJHAkgCSQVKGksFSgJJAkgCRwJGAUURRAFFAkYCRwJIAkkFSgRLAwAGSwFMAU0BTgFPAVABUQFSAVMBVAJVAwAWWgFXAVYCVQFUAVMBUgFRAVABTwFOAU0BTAJLAUoBSQFIAUcBRgFFCUT/AA9EAkUBRgJHA0gESRxKBEkDSAJHAUYCRRNEAkUBRgJHA0gESQVKAwAESgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUDABZaAVcBVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUGRP8ADgAFRAJFAkYDRwNIHkkDSANHAkYCRRVEAkUCRgNHA0gGSQMAA0kBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUDABZaAVcBVgJVAVQBUwFSAVEBUAFPAU4BTQFMAksBSgFJAUgBRwFGAUUCRP8AHgADRx5IBEcCRgNFF0QDRQJGBEcGSAMAAkgBSQFKAksBTAFNAU4BTwFQAVEBUgFTAVQCVQMAFloBVwFWAlUBVAFTAVIBUQFQAU8BTgFNAUwCSwFKAUkBSAFH/wAuABZHA0YDRRtEA0UDRgdHAwABRwFIAUkBSgJLAUwBTQFOAU8BUAFRAVIBUwFUAlUDABZaAVcBVgJVAVQBUwFSAVEBUAFPAU4BTQFMAkv/AD8ACUYERR9EBEUHRgMAAUcBSAFJAUoCSwFMAU0BTgFPAVABUQFSAVMBVAJVAwAWWgFXAVYCVQFUAVMBUgFRAVABTwFO/wBPACNECEUDAAFHAUgBSQFKAksBTAFNAU4BTwFQAVEBUgFTAVQCVQMAFloBVwFWAlUBVAFTAVIBUf8AXwAeRAMAAUcBSAFJAUoCSwFMAU0BTgFPAVABUQFSAVMBVAJVAwAWWgFXAVYCVf8AbgACRAEAEEQXABZa/wCAAAJE/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AHYA";
var coverRuns = "/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8AEgA2Af8AegA5Af8AdgAFAQMAAQEvAAEBAgACAf8AcwAEAQYAAQEvAAEBAwACAf8AbwAFAQgAAQEvAAEBBAACAf8AbAAFAQoAAQEvAAEBBQACAf8AaAAFAQ0AAQEvAAEBBgACAf8AZAAFARAAAQEvAAEBBwACAf8AYQAFARIAAQEvAAEBCAACAf8AXgAEARUAAQEvAAEBCQACAf8AWgAEARgAAQEvAAEBCwABAf8AVgAEAUsAAQEMAAEB/wBTAAQBTQABAQ0AAQH/AFAABAFPAAEBDQACAf8ATAAEAVIAAQEPAAEB/wBJAAQBVAABARAAAQH/AEUABQFWAAEBEQABAf8AQgAEAVkAAQESAAEB/wA9AAUBXAABARIAAwH/ADsAAwEuAAEBLwABARQAAgH/ADkAAgEwAAEBLwABARUAAgH/ADYAAwExAAEBLwABARYAAgH/ADQAAwECAAEBLwABAS8AAQEXAAIB/wAyAAMBAwABAS8AAQEvAAEBGAACAf8AMAADAQQAAQEvAAEBLwABARkAAgH/AC4AAgEGAAEBLwABAS8AAQEaAAIB/wAsAAIBBwANASMAEQEHABkBGwACAf8AKgACAQgAAgF7AAIB/wAoAAIBCQACAXwAAgH/ACYAAgEKAAIBfQACAf8AJAACAQsAAgF+AAIB/wAiAAIBDAACAYAAAQH/ACAAAgENAAIBgQABAf8AHgACAQ4AAgGBAAIB/wAbAAMBDwACAQoADQFrAAIB/wAaAAIBEAACAQoAAQEKAAIBbAACAf8AFwADAREAAgEKAAEBCgACAW4AAQH/ABUAAwESAAIBCgABAQoAAgFvAAEB/wAUAAIBEwACAQoAAQEKAAIBcAABAf8AEgACARQAAgEKAAEBCgACAXEAAQH/AA8AAgEWAAIBCgABAQoAAgFyAAEB/wANAAIBFwACAQoAAQEKAAIBcwABAf8ACwADARcAAgEKAAEBCgACAXQAAQH/AAkAAwEYAAIBCgABAYEAAQH/AAcAAgEaAAIBCgABAYIAAQH/AAUAAgEbAAIBCgABAYMAAQH/AAMAAgEcAA0BJwAZAUQAAQH/AAEAAgEpAAEBJwABAV0AAQH+AAIBUgABAV4AAQH8AAIBUwABAV8AAQH5AAMBVAABAWAAAQH4AAIBVQABAf8AWQACAVYAAQFiAAIB8wACATsAGQEDAAEBYwACAfEAAgFYAAEBZAACAe4AAwFZAAEBZgABAewAAwFaAAEBZwABAeoAAwFbAAEBaAABAegAAwFcAAEBaQABAeYAAwFdAAEBaQACAeQAAgFfAAEBagACAeIAAgFgAAEBbAABAeAAAgFhAAEBbQABAd4AAgFGABkBAwABAW4AAQHcAAIBYwABAW8AAQHaAAIBZAABAXAAAQHXAAMBZQABAXEAAQHWAAIBZgABAXIAAQHVAAEBZwABAXMAAQHTAAIBZwABAXQAAQHSAAIBMwABATMAAQFbAAEBFwABAQEAAQHRAAEBNAABATMAAQFbAAEBFwABAdIAAgE0AAEBMwABAVsAAQEXAAEBAgABAc8AAQE1AAEBMwABAVsAAQEWAAIBAwABAc0AAgE1AAEBMwABAVsADQEKAAIBBAABAcwAAQE2AAEBMwABAVsAAgEVAAIB0QABATYAAQEzAAEBWwACARUAAgEFAAEBygACATYAAQEzAAEBWwACARUAAgEGAAEByQACATYAAQEzAAEBWwACARUAAgEHAAEBxwACATcAAQEzAAEBWwACARUAAgEHAAEBxwABATgAAQEzAAEBWwACARUAAgEIAAEBxQACATgAAQEzAAEBWwACARQAAwEJAAEBxAACATgAAQEzAAEBWwACAQoADQEKAAEBwgACATkAAQEzAAEBWwACAQoAAQEKAAIBCgABAcIAAgE5AAEBMwABAVsAAgEKAAEBCgACAQsAAQHBAAEBOgABATMAAQFbAAIBCgABAQoAAgEMAAEBvwACAToAAQEzAAEBWwACAQoAAQEKAAIBDQABAb4AAQE7AAEBMwABAVsAAgEKAAEBCgACAQ4AAQG8AAIBOwABATMAAQFbAAIBCgABAQoAAgEOAAEBvAACATsAAQEzAAEBWwACAQoAAQEKAAIBDwABAboAAgE8AAEBMwABAVsAAgEKAAEBCgACARAAAQG5AAIBPAABATMAAQFbAAIBCgABAQsAAQERAAEBuAABAT0AAQEzAAEBWwACAQoAAQELAAEBEQABAbcAAgE9AAEBMwABAVsAAgEKAAEBCwABARIAAQG2AAIBPQAJAQkABgEYAAEBAwAZASsAAQEXAA0BCwABARMAAQG0AAIBPgABAQIABQEoAAEBFwABAS8AAQEXAAEBCwABAQsAAQEUAAEBswACAT4AAQEvAAEBFwABAS8AAQEXAAEBFwABARQAAQGzAAEBPwABAS8AAQEXAAEBLwABARcAAQEWAAIBFQABAbEAAgE/AAgBKAANAQsAAQEvAAEBFwABARYAAgEVAAIBsAACAT8AAgEuAAIBFgABAS8AAQEXAAEBFgACARYAAgGuAAIBQAACAS4AAgEWAAEBLwABARcAAQEWAAIBFwABAa4AAgFAAAIBLgACARYAAQEvAAEBFwABARcAAQEYAAEBrAACAUEAAgEuAAIBFgABAS8AAQFJAAEBqwACAUEAAgEuAAIBFgABAS8AAQFJAAIBqgABAUIAAgEuAAIBFgABAS8AAQFKAAIBqAACAUIAAgEuAAIBFgABAS8AAQFLAAEBqAACAUIAAgEKAA0BFwACAQoADQEvAAEBTAABAaYAAgFDAAIBCgABAQoAAgEXAAIBCgABAQoAAgEvAAEBTQABAaUAAQFEAAIBCgABAQoAAgEXAAIBCgABAQoAAgEvAAEBTQACAaMAAgFEAAIBCgABAQoAAgEXAAIBCgABAQoAAgEvAAEBTgABAaMAAgFEAAIBCgABAQoAAgEXAAIBCgABAQoAAgEvAAEBTwABAaIAAQFFAAIBFQACARcAAgEKAAEBCgACAS8AAQEXAAEBFwABASAAAQGgAAIBRQACARUAAgEXAAIBCgABAQoAAgEvAAEBFwACARYAAQEgAAIBnwABAUYAAgEVAAIBFwACAQoAAQEKAAIBLwABARcAAgEWAAEBIQABAZ4AAgFGAAIBFQACARcAAgEKAAEBCgACAS8AAQEXAAIBFgABASIAAQGdAAIBRgACAS4AAgEKAAEBCwABAS8AAQEXAAIBFgABASMAAQGcAAEBRwACARQAAwEXAAIBCgABAQsAAQEvAAEBFwABARcAAQEjAAIBmgACAUcAAgETAAMBGAACAQoAAQELAAEBLwABARcAAQEXAAEBJAABAZoAAQFIAAcBCAACAQQAAgEZAA0BCwACAQgADQEZAAEBFwABAQUAAQELAAEBBQABASUAAQGYAAIBSAABARUAAQElAAEBCwABAS8AAgEcAAEBCwABAQUAAQElAAIBlwABAUkAAQEVAAIBMAABAS8AHwELAAUBAQABASYAAgGWAAEBSQABARQAAwEwAAEBFwAGARIAAQEBAAEBEQABAQcAAQERAAEBAQABAScAAgGUAAIBSQABAQQAAwENAAMBGQACARUAAgEJAAIBCwAFARMAAQEBAAEBEQABAQcAAQERAAEBAQABASgAAQGUAAEBSgABAQMABAENAAMBGQACARUAAgEWAAUBEwABAQEAAQERAAEBBwABAREAAQEBAAEBKAACAZIAAgFKAAEBAwACAQ4ABAEYAAIBFgACARYABQETAAMBEQABAQcAAQERAAEBAQABASkAAgGRAAEBSwABARMABAEYAAIBFgACARYAAQEBAAMBJwABAQcAAQERAAEBAQABASoAAgGPAAIBSwABARQAAwEZAAEBFgACARYAAQErAAEBBwABAREAAQEBAAEBKwABAY8AAQFMAAEBRAAFARYAAQErAAEBBwABAREAAQEBAAEBKwACAY4AAQGRAAEBAgACARYAAQErAAUBAwABAREAAQEBAAEBLAACAYwAAgGRAAEBAgACARYAAQEqAAMBAQACAQMAAQERAAEBAQABAS0AAgGLAAEBkgAFAQoAAwEHAAMBKgACAQIAAgEDAAEBEQABAQEAAQEuAAEBigACAZEABgEKAAEBCgACASoAAgECAAIBAwABAREAAQEBAAEBLwABAYkAAgGRAAEBAwACAQoAAQEKAAIBKgAKAREAAQEBAAEBLwACAYcAAgE5AA4BSwABAQMAAgEKAAEBCgACASoABAEXAAEBAQABATAAAgGGAAIBOQABAQwAAQFLAAYBCgABAQoAAgFFAAEBAQABATEAAQGFAAIBOgABAQwAAQFPAAIBCgABAQoAAgEPAAIBNAABAQEAAQEyAAEBhAACAToAAQEMAAEBTwACAQoAAQEKAAIBEAABAQUABAEnAAUBAQABATIAAgGDAAEBOwABAQwAAQEHAAEBRwACAQoAAQEKAAIBFwABAQEAAQEnAAUBAQABATMAAQGCAAIBOwABAQwAAQEHAAEBRwACAQoAAQEKAAIBFwABAQEAAQEnAAIBAQACAQEAAQEBAAEBLwABAQEAAgGBAAEBPAABAQwAAQEHAAEBRwACAQoAAQEjAAEBAQABAScAAgEBAAIBAQABAQEAAQEvAAEBAgABAYAAAgE8AAEBDAABAQcAAQFHAAIBCgABASMAAQEBAAEBJwAFAQEAAQEBAAEBLwABAQMAAQF/AAIBPAABAQwAAQEHAAEBRwACAQoAAQEjAAEBAQABAScABQEBAAEBAQABAS8AAQEDAAEBfgACASIAHgEIAAwBFgAZARcAAgEIAAMBIwABAQEADQEbAAUBAQABAQEAAQEvAAEBAwACAX0AAgEuAAkBAwACARUAAwEWAAEBBgABAQkAAQEGAAEBFwACAQoAAQEjAAEBAQABAQsAAQEbAAEBAwABAQEAAQEBAAEBLwABAQQAAQF9AAEBLwABASIAAgEXAAEBBgABAQkAAQEGAAEBRwABAQEAAQELAAEBGwAFAQEAAQEBAAEBLwABAQQAAgF7AAIBLwABATsAAQEGAAEBCQABAQYAAQFHAAEBAQABAQsAAQEbAAUBAQABAQEAAQEvAAEBBQABAXsAAgEvAAEBTAABAQYAAQFHAAEBAQABAQcABQEbAAEBAgACAQEAAQEBAAEBLwABAQUAAgF5AAIBMAABAUwAAQEGAAEBRwABAQEAAQEHAAUBGwABAQIAAgEBAAEBAQABAS8AAQEGAAEBeQACATAAAQFMAAEBBgABAUcAAQEBAAEBBwABAQMAAgEaAAEBAgACAQEAAQEBAAEBLwABAQYAAgF4AAEBMQABAUMACgEGAAEBRwABAQEAAQEHAAIBAgACARoABQEBAAEBAQABAS8AAQEGAAIBdwACATEAAQFTAAEBRwABAQEADgEeAAEBAQABAQEAAQEvAAEBBwABAXcAAQEyAAEBUwABAQUABAE+AAEBAQABAQgABQEeAAEBAQABAQEAAQEvAAEBCAABAXUAAgEyAAEBUwAKAT4AAQEBAAEBKwABAQEAAQEBAAEBLwABAQgAAQF1AAIBMgABATIABAEdAAEBAwACAQIAAgE+AAEBAQABASsAAQEBAAEBAQABAS8AAQEIAAIBcwACASsAAQEHAA4BJQAKARcAAQEDAAIBAgACAT4AAQEBAAEBKwABAQEAAQEBAAEBLwABAQkAAQFzAAIBKwABARMAAQEmAAIBAgACAQMAAQEXAAEBAwACAQEAAwE+AAEBAQABASsAAQEBAAEBAQABAS8AAQEJAAIBcgABASwAAQETAAEBJgACAQIAAgEDAAEBFwABAQMABQE/AAEBAQABASsAAQEBAAEBAQABARgAAgEVAAEBCgABAXEAAgEsAAEBEwABASYAAwEBAAIBAwABARcAAQEHAAEBMwAEAQgAAQEBAAEBBgAEASEAAQEBAAEBAQABARgAAwEUAAEBCgACAXAAAQEtAAEBEwABAScABQEDAAEBFwABAQcAAQEzAAQBCAABAQEAAQEGAAEBAgABASEAAQEBAAEBAQABARkAAgEUAAEBCwABAW8AAgEtAAEBEwABAScAAQEHAAEBFwABAQcAAQEzAAIBCgABAQEAAQEGAAEBAgABASEAAQEBAAEBAQABARkAAQEVAAEBCwACAW4AAQEuAAEBEwABAScAAQEHAAEBFwABAQcAAQEzAAIBCgABAQEAAQEGAAEBAgABASEAAQEBAAEBAQABAS8AAQEMAAEBbgABAS4AAQETAAEBJwABAQcAAQEXAAEBBwABATMABAEIAAEBAQABAQYABAEVAAUBBwABAQEAAQEBAAEBLwABAQwAAgFsAAIBLgABARMAAQEWAAIBDwABAQcAAQEXAAEBBwABASIAAwEOAAIBCgABAQEAAQEfAA8BAQAFAQsAIQENAAEBawACAS8AAQETAAEBAQAFARAAAgEPAAEBBwABARcAAQEHAAEBCwAEARIABAEPAAEBCgABAQEAAQEfAAIBAgACAQYAAwE/AAEBawACAS8AAQETAAgBDwACAQ8AAQEHAAEBFwAJAQsABAESAAEBAgABAQ8AAQEKAAEBAQABAR8AAgECAAIBBgADAQUAAgEJAAIBLQACAWoAAQEwABQBAQACAQMAAgEPAAUBCAABAQMAAQEFAAMBFwABAREABAECAAQBDgAHAQwAAwEIAAEBAQABAR8ABgEGAAMBQAABAWkAAgEoAB0BBAACAREABAEMAAkBFwAIAQkAFAEGAAIBAQADARAAAQEGAAEBAQABAQQABQEXAAUBBgAJAQsAHwERAAEBaAACAUAAAQEIAAMBCwABARsAAgEXAAEBFwABAQYAAQEgAAIBBgABAQEACgEXAAEBCgADAQIABAEKAAYBAQAVARUAAQFoAAEBQQABAQgAAQENAAEBGwACARcAAQEXAAEBBgABASgAAQEBAAEBAwABAQMAAgEXAAEBCgADARAACAETAAEBFQACAWYAAgFBAAEBCAABAQ0AAQEbAAIBFwABARcAAQEGAAEBKAABAQEAAQEDAAIBAgACARcAAQEKAAMBEAAIARMAAQEWAAEBZgABAUIAAQEIAAEBDQABAQQAAgEVAAIBFwABARcAAQEGAAEBKAABAQEAAQEDAAYBFwAOARAACAETAAEBFgACAWQAAgFCAAEBCAABAQ0AAQEEAAIBFQACARcAAQEXAAEBBgABASgAAQEBAAEBAwAFASMAAQEBAAEBEAAIARMAAQEXAAEBZAABAUMAAQEIAAEBDQABAQQAAgEVAAIBFwABARcAAQEGAAEBKAABAQEAAQEHAAEBIwADAREABwETAAEBFwACAWMAAQFDAAEBCAABAQ0AAQEEAAIBFQACARcAAQEXAAEBBgAGASMAAQEBAAIBBAADATgABgETAAEBGAABAWIAAgFDAAEBCAABAQ0AAQEEAAIBCgABAQoAAgEXAAEBFwABAS8AAQEBAAIBBAADATkABQETAAEBGAABAWIAAgFDAAEBCAABAQ0AAQEEAAIBCgABAQoAAgEXAAEBFwABARcAAQEBAA0BCQABAQEAAQEHAAEBOQACAQEAAgETAAEBGQABAWAAAgFEAAEBCAABAQ0AAQEEAAIBCgABAWIAAQEIAAEBAQABAQcAAQE5AAIBAgABARMAAQEZAAEBYAABAUUAAQEIAAEBDQABAQQAAgEKAAEBYgABAQgAAQEBAAEBBwABAToABAETAAEBGgABAV4AAgFFAAEBCAABAQ0AAQEEAA0BYgABAQgAAQEBAAEBBwABATwADgEHAAEBGgABAV4AAgFFAAEBCAABAQ0AAQEEAAEBbgABAQgAAQEBAAkBSQABASMAAQFcAAIBRgABAQgAAQENAAEBBAABAW4AAQEIAAEBAQABAVEAAQEjAAEBXAACAUYAAQEIAAEBDQABAQQAAQFuAAEBCAABAQEAAQFRAAEBIwACAVsAAQFHAAEBCAABAQ0AAQEEAAEBbgABAQgAAQEBAAEBUQABASQAAQFaAAIBRwABAQgAAQENAAEBBAABAW4AAQEIAAEBAQABAVEAAQEkAAIBWQABAUgAAQEIAAEBDQABAQQAAQEWAAIBFwABARcAAQEmAAEBCAABAQEAAQErAAMBIwABASUAAQFYAAIBSAABAQgAAQENAAEBBAABARYAAgEXAAEBFwABASYAAQEIAAEBAQABASsAAQEBAAEBIwABASUAAgFXAAIBSAABAQgAAQENAAEBBAABAQsADQEXAAEBFwABASYAAQEIAAEBAQABARkAEAECAAEBAQABASMAAQEmAAEBVgACAUkAAQEIAAEBDQABAQQAAQEXAAEBFwABARcAAQEmAAEBCAABAQEAAQEQABkBAgABAQEAAQEjAAEBJgABAVYAAgEUAAEBNAABAQgAAQENAAEBBAABARcAAQEXAAEBFwABASYAAQEIAAEBAQAFAQsAHQEBAAEBIwABAScAAQFVAAEBEgAEATQAAQEBAAEBBgABAQ0AAQEEAAEBFwABARcAAQEXAAEBJgABAQgAAQEFAAEBCwABAR0AAQEbAAkBJwABAVQAAgEQAAMBAgABATYAAQEZACABCAACAQYAAQEHAAMBCAAGASYAAQEIAAcBCwAgARYAGQEcAAEBUwABAQ4AAwEGAAEBhwADAQkAAQEDAAEBJgABATMAAQEDAAMBFgABATQAAQFSAAIBCwAEAQgAAQGTAAEBAwABASYAAQEzAAEBAwADARMAAgEBAAEBNQABAVEAAgEJAAMBCwACAZIAAQEDAAEBJgABATMABgEUAAQBNQABAVEAAQEHAAMBDwABAZIAAQEDAAEBJgABAU4AAwE2AAEBTwACAQUAAwERAAEBkgABAQMAAQEmAAEBTgADATYAAQFPAAIBAgADARQAAgGRAAEBAwABASYAAQFQAAEBNgACAU4AAQEBAAMBFwABAZEAAQEDAAEBJgABAVAAAQE3AAEBTgABARsAAgEyAAEBFQATAQ4AEgEVAAEBAwABASYAAQFQAAEBOAABAU0AAQEcAAEBMAABAQEAAQEGAAEBIgABAQoAAQEUAAEBEwABAQMAAQEmAAEBUAABATgAAQFMAAIBHAABATAAAQEIAAEBDQABARQAAQEKAAEBFAABARMAAQEDAAEBJgABAVAAAQE4AAEBTAACAR0AAQEvAAEBCAABAQ0AAQEUAAEBCgABARQAAQETAAEBAwABASYAAQFQAAEBOQABAUsAAgEdAAEBLwADAQYAAQENAAEBFAABAQoAAQEUAA0BCwABASYAAQFQAAEBOQABAUsAAgEdAAEBLwAEAQUAAQENAAEBFAABAQoAAQEUAAcBBQABATIAAQFQAAEBOgABAUoAAgEeAAEBLgABAQIAAQEFAAEBDQABARQAAQEKAAEBFQADAQIABwEyAAEBUAABAToAAQFKAAEBHwABAS4AAQEIAAEBDQABARQAAQEKAAEBFgACAQIAAgEDAAIBMgABAQcAAQEBAAwBBwAGAS4AAQE7AAEBSQABAR8AAgEtAAEBCAABAQ0AAQEUAAEBCgABARcAAwEBAAEBAwACATIAAQEHAAEBDAAJAQQAAQEuAAEBOwABAUkAAQEgAAEBLQABAQgAAQENAAEBFAABAQoAAQEbAAYBMgABAQcAAQEYAAIBLgABATsAAgFIAAEBIAABAS0AAQEIAAEBDQABARQAAQEKAAEBGwAGATIAAQEHAAEBGAACAS4AAQE8AAEBSAABASEAAQEsAAEBCAABAQ0AAQEUAAEBCgABARsAAQECAAEBAQABATIAAQEHAAEBGAACAS4AAQE9AAEBRgACASEAAQEsAAEBCAABAQ0AAQEUAAEBCgABARsAAQECAAEBAQABAQsAAQEmAAEBBwABARgAAgEuAAEBPQABAUYAAgEhAAIBKwABAQgAAQENAAEBFAABAQoAAQEbAAEBAQAEAQsAAQEmAAEBBwABARgAAQEvAAEBPQACAUUAAgEiAAEBJAABAQYAAQEIAAEBDQABARQAAQEKAAEBGwADAQIAAQELAAEBJgABAQcAAQEYAAEBLwABAT4AAQFFAAIBIgABAR8ADgEHAAEBDQABARQAAQEKAAEBGAAJAQsAAQEXAAEBDQACAQcAAgELAAEBBAAIAS8AAQE+AAEBRQACASIAAgESABwBBQABAQ0AAQEUAAEBCgABASwACQEHABgBBwAbARUAAgEXAAEBPwABAUQAAQEkAAEBMwABAQ0AFQESACgBDwACAQQAAgEvAAIBFQACARcAAQElABkBAQABAUQAAQEkAAEBMwABAXIAAQEvAAIBLgABASUAAQEZAAIBQwABASUAAQEyAAEBcgABAS8AAgEuAAEBJQABARoAAQFDAAEBJQABATIAAQFyAAEBLwABAS8AAQElAAEBGgABAUMAAQElAAIBMQABAXIAAQFfAAEBJQABARsAAQFBAAIBJgABATEAAQFyAAEBXwABASUAAQEbAAEBQQACASYAAQExAAEB0gABASUAAQEcAAEBQAACAScAAQEwAAEB0gABASUAAQEcAAEBQAACAScAAQEwAAEB0gABASUAAQEcAAIBPwACAScAAQEwAAEB0gABASUAAQEdAAEBPwABASkAAQEvAAEBQQAKAQMADgF2AAEBJQABAR0AAQE/AAEBKQABAS8AAQFBAA4BDAABAXYAAQElAAEBHgABAT4AAQEpAAIBLgABAQ4AKAFlAAEBBgABAS8AAQElAAEBHgABAT4AAQEqAAEBLgABATkAAQFhAAEBBgABAS8AAQElAAEBHgACAT0AAQEqAAIBLQABATkAAQE4AAEBKAABAQYAAQEXAAEBFwABASUAAQEfAAEBPQABASsAAQEtAAEBOQABATgAAQEoAAEBBgABARYAAgEXAAIBJAABAR8AAQE8AAIBKwABAS0AAQE5AAEBOAABASgACAEWAAIBFwACASQAAQEgAAEBOwACASsAAgEsAAEBOQABATgAAQEvAAEBFgACARcAAQElAAEBIAABATsAAgEsAAEBLAABATkAAQE4AAEBLwABAS8AAQElAAEBIQABAToAAgEpAAMBLQABATkAAQE4AAEBLwABAS8AAQElAAEBIQABAToAAgEmAAQBLwABATkAAQE4AAEBLwABAS8AAQElAAEBIQACATkAAQElAAMBMgABATkAAQE4AAEBLwACAS4AAQElAAEBIgABATkAAQEiAAMBNQABAQ8AJwEkAAQBEgADAS8AAgEuAAEBJQABASIAAQE5AAEBIAADATcAAQFCAAcBCwAnAQkAIgETAAEBGAAZAQ0AAQEjAAEBOAABAR0AAwE6AAEBQgABAQUAAQELAAEBJQABAQgAAgEFAAEBDgABAQsAAQEUABUBKQABASMAAQE4AAEBGgAEATwAAQFCAAEBAQAFAQsAJwEJAAUBAQABAQ4AAQELAAEBFAABARMAAQEpAAEBIwACATYAAgEYAAMBPwABAUIAAQEBAAEBFQABAQEAAgEEAAEBDQABAQMAAQEDAAEBDwABAQEAAQEOAAEBCwABARQAAQETAAEBKQABASQAAQE2AAIBFwABAUIAAQFCAAEBAQABARUAAQEHAAEBDQABAQcAAQEPAAEBAQABAQ4AAQEHAAUBFAABARMAAQEpAAEBJAABATYAAgFFAAkBDAABAUIAAQEBAAEBFQABAQcAAQENAAEBBwABAQ8AAQEBAAEBDgABAQcABQEUAAEBEwABASkAAQElAAEBNQACAUUAAQEHAAEBDAABAUIAAQEBAAEBFQABAQcAAQENAAEBBwABAQ8AAwEOAAEBBwABAQMAAQEUAAEBEwABASkAAQElAAEBNQACAUUAAQEHAAEBTwABAQEAAQEVAAEBBwABAQ0AAQEHAAEBIAABAQcAAQEDAAEBFAABARMAAQEpAAEBJQACATQAAQFGAAEBBwABAQgAAQEQAAMBAwAxAQEAAQEVAAEBAQACAQQAAQEIAAQBAQABAQMAAQEDAAEBIAANARQAAQETAAEBKQABASYAAQE0AAEBRgABAQcAAQEIAAIBDgACAQEAAgECABUBAwABARcAAQEBAAEBFQABAQEAAgEEAAEBBgAGAQEAAQEDAAEBAwABASgAAQEBAAQBEwABARMAAQEpAAEBJgABATQAAQFGAAEBBwABAQgAAgEOAAEBAgACAQIAAQETAAEBAwABARcAAQEBAAEBFQAFAQMAAQEGAAEBAwACAQEABQEDAAEBKQACARYAAQETAAEBKQABAScAAQEzAAEBRgABAQcAAQEYAAQBAwABARMAAQEDAAEBFwABAQEAAQEUAAMBAQACAQMAAQEGAAkBAQACAQMAAQFBAAEBEwABASkAAQEnAAEBMwABAUYAAQEHAAEBGgACAQMAAQETAAEBAwANAQsAAQEBAAEBFAACAQIAAgEDAAEBBgAFAQEAAgECAAIBAwABAUAADgEHAAEBKQABASgAAQExAAIBRgABAQcAAQEYAAIBAQACAQIAAQETAAEBAwACARYAAQEBAAEBFAACAQIAAgEDAAEBDAACAQIAAgEDAAEBTQABATEAAQEoAAEBMQACAUYAAQEHAAEBGAACAQIAAQECAAEBEwABAQMAAgEWAAEBAQABARQACgEMAAoBTQABATEAAQEoAAIBMAACAUYAAQEHAAEBGQACAQEAAgEBAAEBEwABAQMAAgEWAAEBAQABAQUABAELAAQBEgAEAVMAAQExAAEBKQABATAAAgFGAAEBBwABARoABAEBAAEBLwABAQEACgF4AAEBMQABASkAAQEwAAIBRgAJARoABgEvAAEBAQABAQMAAgECAAIBeAABATEAAQEqAAEBLwACAWkAAgEBAAMBLwABAQEAAQEDAAIBAgACAToAAwFtAAEBKgABAS8AAQFXAAIBEQABAQIAAwEvAAEBAQABAQMAAgEBAAMBOgABAQEAAQFtAAEBKgACAS4AAQFXAAEBEgABAQMADgEXAA0BAQABAQMABQE7AAEBAQABAW0AAQErAAEBLgABAVcAAgERAAYBCwABARcAAQEKAAIBAQABAQcAAQE7AAEBAQABAW0AAQErAAEBLgABAVcAAgESAAEBJwABAQoAAgEBAAEBBwABATsAAQEBAAEBAQACAWoAAQEsAAEBLQABAVcAAgFFAAIBAQABAQcAAQE7AAEBAQADASwAAwECAAQBCwADASgAAQEsAAEBLAACAT8AGQEvAAIBFQACAQEAAQEHAAEBNwAFAQEAFQEWAA0BCgAHASUAAQEtAAEBKwACAUIAEgEzAAIBFQACAQEAAQEHAAEBNwAFAQEAAQELAAkBFgABAQMABAE7ABkBFQABASsAAgFKAAIBOwACARUAAgEBAAEBBwABATcAAgEBAAIBAQABAQsAAQEeAAYBawACASoAAgFLAAEBOwACARUAAgEBAAEBBwABATcABQEBAAEBCwABAR4AAgECAAIBbAABASoAAgFLAAEBOwACARUAAgEBAAkBNwAFAQEAAQELAAEBHgAGAWwAAQEqAAIBSwABATsAAgEWAAEBAQABAT8ABQEBAAEBCwABAR4ABgEtAAEBPgACASkAAgFLAAEBLwABAQsAAgEKAAEBCwADAT8AAQEDAAEBAQABAQsAAQEeAAEBAwACASwAAQFAAAEBKQABAUwAAQEnAAkBCwACAQoAAQFNAAEBAwABAQEAAQErAAEBAgACASwAAQFAAAIBKAABAUwAAQEnACEBTQAFAQEAAQErAAUBLAABAUEAAQEoAAEBTAABAUMAAgEBAAIBUQABAQEAAQEvAAEBKwACAUEAAQEoAAEBTAABAUMAAQEDAAEBUQABAQEAAQFbAAEBQgACASYAAgFMAAEBQwACAQEAAQFSAAEBAQABAVsAAQFDAAEBJgACAUQAAQEHAA4BNwACAVMAAQEBAAEBEwAGAUIAAQFDAAIBJQACAUQAAQETAAEBbAAFARwAAQEBAAEBFwABAUIAAQFFAAEBJQACAUQAAQETAAEBbAAOARMAAQEBAAEBCwABAU4AAQFFAAEBJQABAUUAAQETAAEBbAACAQIAAgEHAAEBEwABAQEAAQEDAAEBBwABAU4AAQFFAAIBJAABAUUAAQETAAEBbAACAQMAAQEHAAEBEwABAQEAAQEDAAEBVQACAUYAAQEkAAEBRQABARMAAQFtAAUBBwABARMAAQEBAAEBAwABAVUAAQFHAAIBIwABAUUAAQETAAEBRwADASMABQEHAAEBEwABAQEAAQEDAAEBVQABAUgAAQEjAAEBRQABARMAAQFHAAEBAQABASMAAQELAAEBEwABAQEAAQEDAAEBKwABASgAAgExAAEBFgACASEAAgFFAAEBEwABAUcAAQEBAAEBIwABAQsAAQETAAEBAQABAQMAAQEoAAQBKAABATEAAQEYAAEBIQACAUUAAQETAAEBRwABAQEAAQEjAAEBCwABARMAAQEBAAEBAwABASgAAQEBAAIBKAABATEAAQEYAAEBIQACAUUAAQETAAIBRgABAQEANQELAAUBAQABAQMAAQETAAEBEwACAQIAAQEoAAEBMQABARgAAgEgAAIBRQAWAUYAAQE1AAEBCwABAQUAAQEDABUBFAAEAScAAQExAAIBGQABASAAAgFBAB0BCAAgARsANwELACABFQAJAQkACAEPAAEBMQABARoAAgEfAAIBQQABAS8AAQELAAkBGwABARcAAgEOAAkBGwACAQEAAgELAAEBAwACARUAAwEBAAQBHQABAQMAAQExAAEBGwABAR8AAQFCAAEBLwABAQsAAQEjAAEBFwACAQ4ACgEVAAIBAwABAQMAAQELAAMBAQACARYAAQEgAAUBAQACATAAAgEbAAEBHwABAUIAAQEvAAEBCwABASMAAQEXAAIBDgAKARUAAgEDAAUBCwAHARUAAQEgAAQBAgABATEAAQEcAAIBHgABAUIAAQEvAAEBCwABAR8ABQEXAAEBDwAEAQEABQEeAAEBBwAGAQEABAEVAAEBJgABATEAAQEdAAEBHQACAUIAAQEvAAEBKwAFARcAAQEPAAoBHgABAQcACAEBAAIBFQACASYABAEtAAEBHQACAR0AAQFCAAEBLwABASsAAQEDAAEBFwABARUAAgEgAAEBBwABAQMABgEWAAEBKgAEASkAAQEfAAEBHAACAUIACAEoAAEBKwAFARcAAQE3AAEBBwACAQIAAgEBAAMBFgABAS4AAwEmAAEBHwACARsAAgFCAAEBBgABASgAAQErAAUBFwABATcADgEaAAEBMQAEASIAAQEgAAEBGwACAUIAAQEGAAEBKAABASsAAQECAAIBFwABAUAABQEaAAEBNAAEAR4AAgEgAAEBGwACAUIAAQEGAAEBKAABASsAAQECAAIBFwABAV8AAQE4AAQBGgABASEAAgEaAAEBQwABAQYAAQFUAAUBFwABAQUABAFWAAEBOwAEARcAAQEiAAEBGgABAUMAAQEGAAEBMwACAQcABgESAAUBFwAKAVYAAQE/AAMBEwACASIAAgEZAAEBQwABAQYAAQFAAAEBEwACAQEAAgEXAAEBAwACAQIAAgFWAAEBQgAEAQ8AAQEkAAEBGQABAUMAAQEGAAEBQAABARMABQEXAAEBAwACAQIAAgFVAAMBRQAEAQsAAQEJABkBAgABARkAAQFDAAEBBgABAUAAAQEUAAQBFwABAQMAAgEBAAMBVgABAUkABAEIAAEBCQAVAQYAAQEZAAEBQwABAQYAAQFAAAEBFwABARcAAQEDAAUBVwABAU0AAwEEAAIBCQABARMAAQEGAAEBGAACAUMABgFCAAEBFwABARcAAQEHAAEBVwABAVAABQEKAAEBEwABAQYAAQEYAAIBQwABAS8AAQEXAAEBFwABARcAAQEHAAEBVwABAVMAAgEKAAEBEwABAQYAAQEYAAIBQwABAS8AAQEDAAEBEwABARcAAQEXAAEBBwABAVcAAQFfAAEBEwABAQYAAQEYAAIBQwABAS8AAQEDAAEBEwABARcAAQEXAAEBBwABAVcAAQFfAAEBEwABAQYAAQEYAAIBQwABAS8AAQEDAAEBEwABARcAAQEXAAEBBwABASMABAEwAAIBFgABAUcAAQETAAEBBgABARgAAQFEAAEBLwABAQMAAQETAAEBFwABARcAAgEGAAEBIwAEARgAAgEWAAIBFgALAT0AAQETAAEBBgABARgAAQFEAAEBLwABAQMAFQEXAAEBFwACAQYAAQEjAAEBAgACARcAAgEWAAIBFQACAQkACgE0AAEBEwABAQYAAQEYAAEBRAAGAQgAOwEPAAkBFwAaAREAAgECACABCAAMARQAAQEUAAoBKAABAQEAAQETAAEBBgABARgAAQGMAAEBDwABAQcAAQEXAAEBFwACARIABQEHAAEBBAABAQcAAQEYAAEBFgADAR4ACgE0AAEBBgABARgAAQFZAAEBMgABAQ8AAQEHAAEBFwABARcAAgETAAQBBwABAQwAAQExAAEBJwAJASwAAQEGAAEBGAABAVkAAQEyAAEBDwABAQcAAQEXAAEBFwABARcAAQEHAAEBDAABATEAAQEvAAEBLAABAQYAAQEXAAIBWQACATEAAQEPAAEBBwABAR8ABQELAAEBFwABAQcAAQEMAAEBMQABAS8AAQEsAAEBBgABARcAAgFaAAEBMQABAQ8AAQEHAAEBLwABARcAAQEHAAEBDAABATEAAQEvAAEBLAABAQYAAQEXAAIBWgABATEAAQEPAAEBBwABAS8AAQEXAAEBBwABAQwAAQEmAAEBCgABAS8AAQEsAAEBBgABARcAAgFaAAIBMAABAQ8AAQEHAAEBLwABARcAAQEHAAEBDAABARgAAQEIAA0BAQADAS8AAQEeAAcBBwABAQYAAQEXAAEBXAABATAAAgEOAAUBAwABAS8AAQEXAAEBBwABAQwAAQEZABkBLwABASQAAQEOAAEBFwABAVwAAgEvAAIBDQADAQEAAgEDAAEBLwABARcAAQEHAAMBCAADATAAAQEwAAEBFgABAQ0AAQEOAAEBFwABAV0AAQEvAAIBDQACAQIAAgEDAAEBLwABARYAAgEJAAEBCAACATEAAQEwAAEBFgABAQ0AAQEOAAEBFwABAV0AAQEvAAIBDQACAQIAAgEDAAEBLwABARUAAwFFAAEBLwACASQAAQEOAAEBFwABAV0AAgEuAAIBDQAKARcAAgEKAAMBBwADARUAAwFFAAEBLwABASUAAQEOAAEBFwABAV4AAQEuAAMBDAAEAQUAAQEXAAIBCgABAQoAAgEVAAMBRQABAS8AAQElAAEBDgABARYAAgFeAAEBLgACARYAAQEXAAIBCgABAQoAAgEVAAMBRQABAS8AAQElAAEBJQACAV8AAQEtAAIBFgABARcAAgEKAAEBCgACARUAAwFFAAEBLwABASUAAQENAAEBFwACAV8AAQEtAAIBFgABARcAAgEKAAEBCgACARUAAwFFAAEBLwABASUAAQENAAEBFwACAV8AAQEtAAIBFgABAQ4AAwEGAAIBCgABAQoAAgEVAAMBRQABAS8AAQElAAEBDQABARcAAgFgAAEBLAACARYAAQEQAAEBBgACAQoAAQEKAAIBFQADAUUAAQEvAAEBJQABAQ0AAQEXAAEBLgABATIAAQEsAAIBFgABARAAAQEGAAIBCgABAQoAAgEVAAMBRAABATAAAQElAAEBDQABARcAAQEuAAEBMgACASsAAgEWAAEBEAABAQYAAgEKAAEBCgACARQABAFEAAEBMAABASUAAQENAAEBFwABAS8AAQEyAAEBKwACARYAAQEQAAEBBgACAQoAAQELAAEBFAAEAUQAAQEvAAIBJQABAQ0AAQEXAAEBLwABATIAAgESAA0BCwABARcAAQEQAAEBBgACAQoAAQEgAAQBdAABASYAAQElAAEBLwACATIAAQESAAEBCwABAQsAAQEXAAEBEAABAQYAAgEKAAEBIAAEAXQAAQEeAAkBJAACATAAAQExAAIBEgAZARQACgEIABYBIAAEAXQAAQEjABABGAACASYAAQEJAAEBLwACARQAAQECAA4BBgAEARIAAgEBAAIBFQAEAQEAAQEHAAEBIAACAQEAAQF0AAEBMwABARcAAgEmAAEBCQACASsAAwEWAAEBBwAFAQoABAETAAEBAQACARQABAECAAEBJAAGAQEAAQF0AAEBMAACARkAAgEnAAEBCQABASgABAEYAAEBBwAFAQoAAwEUAAQBFAACAQEABAEkAAgBowABARwAAgEnAAIBCAABASYAAwEbAAEBBwABAQMAAgEKAAIBFAAEARQAAgECAAIBJwAGAaAAAgEeAAIBKAACAQgAAQEiAAMBHgABAQcAAgECAAIBCgABARUAAQFDAAMBAQADAZ4AAgEgAAEBKgABAQgAAQEfAAMBIQAOAQoAAQFZAAcBnAABASMAAQEqAAIBBwACARwAAwEsAAUBCgABAVoABAEBAAEBmQACASUAAQErAAIBBwABARkAAwE+AAEBWwADAQEAAQGXAAEBKAABASwAAQEHAAEBFgAEAUAAAQFfAAEBlQABASoAAQEtAAEBBgACARMAAwFCAAMBXgABAZMAAQErAAIBLQACAQYAAQEQAAMBRgABAV8AAQGQAAEBLgACAS4AAQEGAAIBDQACAUkAAQFfAAEBjgABATAAAgEvAAEBBgABAQoAAwFLAAEBXwABAYsAAgEyAAIBLwACAQUAAQEHAAQBTQABAV8AAQGIAAIBNQABATEAAgEEAAIBBAADASIAAgEsAAEBXwABAYcAAQE3AAEBMgABAQUAAQEBAAMBJAAFASoAAQFfAAEBhAACATkAAQEzAAEBBAACAScAAQEDAAIBKQABAVoABgGCAAEBPAABATMAAgErAAEBBAAEAScAAQFZAAcBfwACAT4AAQE0AAEBKgACAQMAAgEBAAQBJAACAVgACAF9AAIBQAABATUAAQEoAAIBBAACAQMAAgElAAEBDAAIAQEAAQFBAAkBewABAUIAAgE1AAIBJgACAQQAAwECAAIBJgABAQsAAQEDAAkBPwAJAXgAAgFEAAIBNAACAScAAQEHAAUBJgABAQsAAQEDAAIBAQAEAUEABQEBAAMBdgABAUcAAgEzAAIBJwACAQgABAElAAIBCwACAQEAAwEBAAIBPwABAQMABwEBAAEBcwACAUkAAgExAAIBKAACAQYABwEOADEBOwANAXEAAgFLAAIBMAACASoAAgEDAAUBAgACAQ4AAQEvAAEBOwABAQoAAgFvAAEBTgABAS8AAgEtAAQBAwABAQMAAQEPAAEBLwABATsAAQEKAAIBbQABAVAAAQEuAAIBLQAEAQMAAQEEAAIBDgABAS8AAQE7AAEBCgACAWoAAgFSAAEBLQABASwAAwEDAAIBAQACAQUAAQEOAAEBLwABAS8AAgEKAAEBCgACAWgAAQFVAAEBAQACASgAAgEqAAMBCAACAQYAAQEOAAEBLwABAS8AAgEKAAEBCgACAWYAAQFXAAIBAQABAScAAgEoAAMBEwACAQ0AAQEvAAEBLwACAQoAAQEKAAIBYwACAVoAAgEBAAEBJAACASgAAwEWAAEBDQABAS8AAQEvAAIBCgABAQoAAgFhAAEBXQACAQEAAgEiAAIBJgAEARgAAgEMAAEBLwABAS8AAgEKAAEBCgACAV4AAgFgAAEBAgABASAAAgEmAAMBHAABAQwAAQEvAAEBLwACAQoAAQEKAAIBXAABAWMAAgECAAEBHgACASQAAwEfAAEBDAABAS8AAQEvAAIBCgABAQoAAgFaAAEBZgACAQEAAgEbAAIBIwADASIAAgELAAEBLwABAS8AAgEKAAEBCgACAVcAAgFoAAIBAgABARoAAgEhAAQBJQABAQsAAQEvAAEBLwANAQoAAgFVAAEBbAABAQMAAQEYAAEBIQADASgAAQELAAEBLwABAS8AAQEWAAIBUgACAW4AAgEDAAEBFQACAR8ABAEqAAIBCgABAS8AAQEvAAEBFgACAVAAAgFxAAIBAgACARMAAgEeAAMBLgABAQoAAQEvAAEBLwABARYAAgFOAAEBdAACAQMAAQERAAIBHgACATEAAQEKAAEBLwABAS8AAQEWAAIBTAABAXcAAQEEAAEBDwACAR8AAgEyAAEBCQABAS8AAQEvAAEBFgACAUkAAgF5AAIBAwACAQwAAgEiAAEBMgABAQkAAQEvAAEBLwABARYAAgFHAAEBfQACAQMAAgEKAAIBIwABATIAAgEIAAEBLwAFAR0AAQECAAUBBgABARYAAgFFAAEBfwACAQQAAQEIAAIBJQACATIAAQEIAAEBLwAFAR0ACQEFAAEBCwANAUIAAgGCAAIBAwACAQYAAgEnAAEBMgABAQgAAQEvAAEBAwABAR0ABQECAAIBBQABARcAAQFAAAEBhQACAQQAAgEEAAEBKQABATsAAQEvAAEBAwABAR8ABwEFAAEBFwABAT0AAgGIAAEBBQABAQIAAgErAAEBOgABAS8ABQEeAAcBBgABARcAAQE7AAEBiwACAQUAAwEsAAEBOgABAS8AFQEOAA4BFwABATkAAQGOAAIBBAABAS4AAgF1AAkBDgACAQIAAgEHAAEBTgACAZAAAgE0AAEBdQABARYAAgEDAAEBBwABAUwAAQGUAAEBNAABAXUAAQEXAAUBBwABAUoAAQGWAAIBMwACAXQAAQEXAAUBBwABAUYAAQGbAAIBMwABAXQAAQEXAAEBCwABAUIAAQGgAAEBMwABAXQAAQEXAAEBCwABAT4AAgGjAAEBNAABAXMAAQEXAAEBCwABATsAAQGnAAIBMwABAXMAAQEXAA0BNwABAawAAgEyAAIBcgABARUACQE5AAEB5QABAXIAAQESAAYB/wABASUAAQFyAAEBDgAGATwAAQHtAAEBaQABAQcAEAH/ABgAAQEXAAEBaQABARMAAQH/ACMAAQEPAAIBaAABARMAAQH/ACoAAQFyAAEBEwABAf8AMgACAWkAAQETAAEB/wA+AAIBXQABARMAAQH/AEsAAQFRAAEBEwABAf8AVwABAUUAAQETAAEB/wBkAAEBOAABARMAAQH/AHAAAQEsAAEBEwABAf8AfAACAR8AAQETAAEB/wCLAAEBEQAVAf8AlQACAQIAGQEBAAEB/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8AqAA=";
var solidRuns = "/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAAEgAAARwAAR8BCRwBAh8BCBwBAh8BCRwBAh8BCBwBAh8BCRwBAR8BAR8A/wAAeQAAAxwAAR8BCRwBAh8BCBwBAh8BCRwBAh8BCBwBAh8BCRwBAR8BARwA/wAAdgAABRwAAQAAAQADAQABAf4BLwABAfwBAQABAQADAhwA/wAAcwAABBwABAAAAQADAQABAf4BLwAAAfwBAQABAQADAQAAAhwA/wAAbwAAARwAAh8AAhwABgAAAQACAQADAf4DLwAAAfwDAQADAQACAgAAAhwA/wAAbAAAAxwAAh8ACAAAAgACAf4DLwAAAfwDAgACAwAAAhwA/wAAaAAABRwACwAAAQAGAQACAf4DLwAAAfwDAQACAQAGBAAAAhwA/wAAZAAAAh8AAxwADgAAAQAGAQACAf4DLwAAAfwDAQACAQAGBQAAAxwA/wAAYAAAAhwAAh8AARwAEAAAAgAGAf4DLwAAAfwDAgAGBgAAAhwAAR8A/wAAXQAABBwAEwAAAgAEAf4HLwAAAfwHAgAEBwAAAh8A/wAAWgAABBwAFgAAAQAMAQAEAf4HLwAAAfwHAQAEAQAMCQAAAhwA/wAAVQAAAh8AAhwAGQAAAQAMAQAEAYAHLwAAAfwHAQAEAQAMCgAAAhwA/wAAUgAAAxwAAR8AGwAAAQAMAQAEAYAHLwAAAfwHAgAMCwAAAhwA/wAATwAABBwAHAAAAgAIAQAMAYAPLwAAAfwPAQAMAgAICgAAAxwA/wAASwAABBwAHwAAAgAYAQAIAYAPLwAIAfwPAQAIAgAYDAAAAhwA/wAASAAAAh8AAhwAIQAAAgAIAQAMAYAPEQAIBAAMAwAEBAAMEwAIAfwPAQAMAgAIDQAAAhwA/wAARAAAAxwAAh8AJAAAAgAMAYAPCgAIBQAMDwAEBAAMDQAIAfwPAgAMDwAAAhwA/wAAQQAABBwAJwAAAgAMAYAPAgAIAwAMIQAEAwAMBgAIAfwPAgAMEAAAAh8A/wAAPAAAAR8ABBwAKgAAAgAMAYAPKgAEAwAMAgAIAfwPAgAMEAAAAh8AARwA/wAAOwAAAh8MARwMDQAMHwAAAgAEAf4HLwAEAfwHAgAEEgAAAhwA/wAAOQAAARwAARwEGgAEFAAAAgAGAf4HLwAEAfwHAgAGEwAAAhwA/wAANgAAAxwAGwAEFAAAAgAGAf4HDAAEBAAGCgACBAAGEQAEAfwHAgAGFAAAAhwA/wAANAAAAxwAAQAAAQAEAf4HFwAEAf8HAX8EAn8ACQ8AAx8AAT8ABX8AAn8GAf8HAwIGCAICAQYCDAQCDgACAwAGBgAEAfwHAgAGFQAAAhwA/wAAMgAAAxwAAgAAAQAEAf4HFwAEAf8HAQAEAQAAB3gAAzgABHAAAUAABAAAAgACAf8DCwICAQYCDAQCFwACAfwDAgACFgAAAhwA/wAAMAAAAxwAAwAAAQAEAf4HFwAEAf8HAQAEBwAABGAAAUAACAAAAgADAf8DCwICAQYCDAQCFwACAfwDAgADFwAAAhwA/wAALgAAAhwABQAAAQAEAf4HFwAEAf8HAQAEFAAAAgADAf8DCwICAQYCDAQCFwACAfwDAgADGAAAARwAAh8A/wAAKwAAAR8AARwABgAAAQAEAf4HDBwECwAEAf8HAQAEFAAAAgADAf8DEP4DB4QDAv4DF/wDAgADGQAAAh8A/wAAKgAAAh8ABwAAAQAEAf4HARwECwQECwAEAf8HAQAEFAAAAgABAQcBCwIBAQYBDAQBGgABGgAAAxwA/wAAJwAAAhwACAAAAQAEAf4HARwECwQECwAEAf8HAQAEFAAAAgABAQcBCwIBAQYBDAQBGgABGwAAAxwA/wAAJQAAAhwACQAAAQAEAf4HARwECwQECwAEAf8HAQAEFgAAAQcACwIAAQYADAQANgAAAhwA/wAAJAAAAhwACgAAAQAEAf4HARwECwQECwAEAf8HAQAEFgAAAQcACwIAAQYADAQANwAAAhwA/wAAIgAAAhwACwAAAQAEAf4HARwECwQECwAEAf8HAQAEFgAAAQcACwIAAQYADAQAOQAAAhwA/wAAHwAAAhwADAAAAQAEAf4HARwECwQECwAEAf8HAQAEFgAAAQcACwIAAQYADAQAOgAAAhwA/wAAHQAAAhwADQAAAQAGAf4HARwGCwQGAgAGCQAEAf8HAQAEFgAAAQcACwIAAQYADAQAOgAAAxwA/wAAGgAAAh8AARwADgAAAQAGAf4HARwGCgQGDPwHAf8HAQAEFgAAAQcACwIAAQYADAQAOwAAARwAAh8A/wAAGQAAAh8ADwAAAQAGAf4HARwGCgQGAfwHCgQGARwGAR8GAQAGFgAAAQcACwIAAQYADAQAPAAAAh8AARwA/wAAFgAAAxwAEAAAAQAGAf4HARwGCgQGAfwHCgQGARwGAR8GAQAGFgAAAQcACwIAAQYADAQAPgAAAhwA/wAAFAAAAxwAEQAAAQAGAf4HARwGCgQGAfwHCgQGARwGAR8GAQAGFgAAAQcACwIAAQYADAQAPwAAAhwA/wAAEwAAAhwAEgAAAQAGAf4HARwGCgQGAfQHAgQGCAQCARwCAR8CAQACFgAAAQcACwIAAQYADAQAQAAAAhwA/wAAEQAAAhwAEwAAAQAGAf4HARwGCgQGAfQHAgQGCAQCARwCAR8CAQACFgAAAQcACwIAAQYADAQAQQAAAhwA/wAADgAAAhwAFQAAAQACAf4DARwCCgQCAfQDCgQCARwCARcCAQACFgAAAQcACwIAAQYADAQAQgAAAhwA/wAADAAAAhwAFgAAAQACAf4DARwCCgQCAfQDCgQCAfwDAf8DAQACFgAAAQcACwIAAQYADAQAQwAAAhwA/wAACgAAAR8AAhwAFgAAAQACAf4DARwCCgQCAfQDCgQCAfwDAf8DAQACFgAAAQcACwIAAQYADAQARAAAARwAAh8A/wAABwAAAx8AFwAAAQACAf4DARwCCgQCAfwDCwQCAQcCAQACFgAAAQcACwIAAQYAAgQAAQQIAQQYAQQIBwQARQAAAh8A/wAABgAAAhwAGQAAAQACAf4DARwCCgQCAfwDAgQCCQQAAQcAFwAAAQcAAQIAAgIBAwIDAQICAwIGAQIEAQYMAgQMAQQIAQQYAQQIAwQMAQQEAwQGAgACAgADAgABQAAAAhwA/wAABAAAAhwAGgAAAQACAf4DARwCCgQCAfwDAgQCCQQAAQcAFwAAAQcAAQIAAgIBAwIDAQICAwIGAQIEAQYMAwQMAQQIAQQMBAQEAQQGAgQCAQACAQADBAABQQAAAhwA/wAAAgAAAhwAGwAAAQACDf4DAgYCCQYAAQcAFwAAAQcAAQIAAgIBBP4DBP4HBv4PBP4HBf4DAv4BAgABQgAAAhwA/wAAAhwAHAAAAQACDAICAf4DAgQCCQQAAQcAFwAAAQcAAQIAAgIBAf4DAwICAQIGBAAEBAAICwAAAwABQwAAAhwA/QAAAhwAHQAAAQACDAICAQYCAgQCCQQAAQcAFwAAAQcAAQIAAgIBAf4DAwICAQIGBAAEBAAICwAAAwABRAAAAxwA+gAAAhwAHgAAAQACDAICAQYCAgQCCQQAAQcAFwAAAQcAAQIAAgIBAf4DAwICAQIGBAAEBAAICwAAAwABRQAAAhwA+AAAAh8AARwAIAAADAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICBAAEAQAMAwAICwAAAwABRgAAAhwA9wAAAh8AIQAADAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICBAAEAQAMAwAICwAAAwABSAAAAh8A9AAAAhwAIgAADAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICBAAEAQAMAwAICwAAAwABSAAAAR8AAhwA8gAAAhwAIwAADAIAAQYACgQAAQYAAh8ABh4AAh8ABh4AAR8ABh4AAh8AAQYAAgIBAf4DBAICBQAEAwAICwAAAwABSQAAAxwA8AAAAhwAJAAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICBQAEAwAICwAAAwABSgAAAxwA7QAAAxwAJQAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICBQAEAwAICwAAAwABTAAAARwA7AAAAxwAJgAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICBQAEAwAICwAAAwABTQAAAhwA6QAAAxwAJwAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICBQAEAQAMAgAICwAAAwABTgAAAhwA5wAAAh8AARwAKAAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICBQAEAQAMAgAICwAAAwABTwAAAhwA5QAAARwAAh8AKQAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICAQAGBAAEAQAMAgAICwAAAwABTwAAAhwAAR8A4wAAAhwAKwAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICAQAGBAAEAQAMAgAICwAAAwABUAAAAx8A4QAAAhwALAAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICAQAGBAAEAQAMAgAICwAAAwABUgAAAhwA3wAAAhwALQAADAIAAQYACgQAAQYAAQcAFwYAAQcAAQYAAgIBAf4DBAICAQAGBQAEAgAICwAAAwABUwAAAhwA3QAAAhwALgAADAIAAQYACgQAAQYAAh8ABh4AAh8ABh4AAR8ABh4AAh8AAQYAAgIBAf4DBAICAQACBQAEAgAICwAAAwABVAAAAhwA2wAAAhwALwAADAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICAQACBQAEAQAMAQAICwAAAwABVQAAAhwA2QAAAhwAMAAADAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICAQACBQAEAQAMAQAICwAAAwABVgAAAhwA1gAAAh8AARwAMQAADAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICAQACBQAEAQAMAQAICwAAAwABVwAAAhwA1QAAAR8AAR8QAgAQAQAwAwAgAgBgAgBAAgDABACAFQAABACAAgDAAgBAAgBgAwAgAQIwAwIQCAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICAQACBQAEAQAMAQAICwAAAwABQAAAEAAMCAAAAhwA1AAAARwABAAQAQAwAwAgAQBgAwBAAQDABACAFQAABACAAgDAAgBAAgBgAwAgAQIwAwIQCAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICAQACBgAEAQAICwAAAwABQAAAGQAEAh8E0gAAAhwABAAQAQAwAwAgAQBgAwBAAQDABACAFQAABACAAgDAAgBAAgBgAwAgAQIwAwIQCAIAAQYACwQAAQcAFwAAAQcAAQIAAgIBAf4DBAICAQACBgAEAQAICwAAAwABQAAAGgAEAR8EARwA0QAAAhwABAAQBAAgAQBgAwBAAQDABACAFQAABACAAgDAAwBAAQBgAwAgAf4/AwIQCAIAAQYACwQAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQACBgAEAQAICwAAAwABQAAAAQAEAf4HFwAEAf4HAQAEAhwA0AAAARwAAQAABAAQIgAABQCAAQDAAwBAAQBgAwAgAfw/AwAQFAAAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQACBQAEAQAMAQAICwAAAwABQAAAAQAEAf4HFwAEAf4HAQAEAQAAARwAzwAAAhwAAQAABAAQIgAABQCABABABAAgAfw/AwAQFAAAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQACBQAEAQAMAQAICwAAAwABQAAAAQAEAf4HFwAEAf4HAQAEAQAAAhwAzgAAARwAAgAABAAQIgAABQCABABABAAgAfw/AwAQFAAAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQAGBQAEAQAMAQAICwAAAwABQAAAAQAEAf4HFgAEAXgEAf4HAQAEAgAAAhwAzAAAAhwAAgAABAAQIgAABQCABABABAAgAfw/AwAQFAAAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQAGBQAEAQAMAQAICwAAAwABQAAAAQAEAf4HDBwECgAEAXgEAf4HAQAEAwAAAhwAywAAARwAAwAABAAQIgAABQCABABABAAgAfw/AwAQFAAAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQAGBQAEAgAICwAAAwABQAAAAQAEAf4HARwECwQECgAEAXgEAf4HAQAEBAAAARwAywAAARwAAwAABAAQIgAABACAAQDAAwBAAQBgBAAgAfw/AwAQFAAAAX8AFwAAAQcAAQIAAgIBAf4DBAICAQAGBQAEAgAICwAAAwABQAAAAQAEAf4HARwECwQECgAEAXgEAf4HAQAEBAAAAhwAyQAAAh8AAwAABAAQIgAABACAAQDAAwBAAQBgBAAgAfw/AwAQFAAAAX8AAUAAFgAAAQcAAQIAAgIBAf4DBAICBQAEAQAMAgAICwAAAwABQAAAAQAEAf4HARwECwQECgAEAXgEAf4HAQAEBQAAARwAAR8AyAAAAh8AAwAABAAQIgAABACAAQDAAwBAAQBgBAAgAfw/AwAQFAAAAT8AAXAAFgAAAQcAAQIAAgIBAf4DBAICBQAEAQAMAgAICwAAAwABQAAAAQAEAf4HARwECwQECgAEAXgEAf4HAQAEBgAAAh8AxgAAAhwABAAABAAQIgAABACAAQDAAwBAAQBgBAAgAfw/AwAQFAAAAR8AAXAAFgAAAQcAAQIAAgIBAf4DBAICBQAEAQAMAgAICwAAAwABQAAAAQAEAf4HARwECwQECQAEAWAEAXgEAf4HAQAEBgAAAhwAxgAAARwABQAABAAQIgAABACABABAAQBgBAAgAfw/AwAQFAAAAR8AAXAAFgAAAQcAAQIAAgIBAf4DBAICBQAEAQAMAgAICwAAAwABQAAAAQAEAf4HARwECwQECQAEAWAEATgEAf4HAQAEBwAAAhwAxAAAAhwABQAABAAQIgAABACABABAAQBgBAAgAfw/AwAQFAAAAR8AAXAAAUAAFQAAAQcAAQIAAgIBAf4DBAICBQAEAwAICwAAAwABQAAAAQAGAf4HARwGCwQGAgAGBwAEAWAEATgEAf4HAQAECAAAAhwAwwAAAhwABQAABAAQIgAABACABABAAQBgBAAgAfw/AwAQFAAAAQ8AATgAAWAAFQAAAQcAAQIAAgIBAf4DBAICBQAEAwAICwAAAwABQAAAAQAGAf4HARwGCgQGDPwHAf4HAQAECQAAAhwAwQAAAhwABgAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AATgAAWAAFQAAAQcAAQIAAgIBAf4DBAICBQAEAwAICwAAAwABQAAAAQAGAf4HARwGCgQGAfwHCQQGAUQGAXwGAR4GAQAGCQAAAxwAwAAAAhwABgAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AATgAAWAAFQAAAQcAAQIAAgIBAf4DBAICBQAEAwAICwAAAwABQAAAAQAGAf4HARwGCgQGAfwHCgQGAXwGAR4GAQAGCgAAAhwAwAAAARwABwAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AAXgAAWAAFQAAAQcAAQIAAgIBAf4DAwICAQIGBAAEAQAMAwAICwAAAwABQAAAAQAGAf4HARwGCgQGAfwHCgQGAXwGAR4GAQAGCwAAAhwAvgAAAhwABwAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AAXgAFgAAAQcAAQIAAgIBAf4DAwICAQIGBAAEAQAMAwAICwAAAwABQAAAAQAGAf4HARwGCgQGAfQHAgQGCAQCAXwCAT4CAQACDAAAAhwAvQAAARwACAAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AAXgAFgAAAQcAAQIAAgIBAf4DAwICAQIGBAAEAQAMAwAICwAAAwABQAAAAQAGAf4HARwGCgQGAfQHAgQGCAQCAVwCAX4CAQACDQAAAh8AuwAAAh8ACAAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AAXgAFgAAAQcAAQIAAgIBAf4DAwICAQIEBAAEBAAICwAAAwABQAAAAQACAf4DARwCCgQCAfQDCgQCARwCAX4CAQACDQAAAh8AuwAAARwAAR8ACAAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AAXgAFgAAAQcAAQIAAgIBAf4DAwICAQIEBAAEBAAICwAAAwABQAAAAQACAf4DARwCCgQCAfQDCgQCAfwDAf4DAQACDgAAAhwAuQAAAhwACQAABAAQIQAABACAAQDABABAAQBgBAAgAfw/AwAQFAAAAQ8AAXgAFgAAAQcAAQIAAgIBAf4DAwICAQIEAwAEAQAMBAAICwAAAwABQAAAAQACAf4DARwCCgQCAfQDCgQCAfwDAf4DAQACDwAAAhwAuAAAAhwACQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAsAfw/AwAcCwAMCQAAAX8AAXgAFQAAAQAMAQcMAQIMAgINAf4PAwIOAQIMBgAMAgAICwAAAwABQAAAAQACAf4DARwCCgQCAfwDCwQCAX4CAQACEAAAARwAuAAAARwACgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAfw/AwAUFAAEAX8EAQAEFQAAAQAEAQcEAQIEAgIFAf4HAwIGAQIEAwAEBQAMBQAEBAAFMQABFAAAAQACAf4DARwCCgQCAfwDAgQCCQQAAX4AEQAAAhwAtgAAAhwACgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAfw/AwAUFAAEAX8EAQAEFQAAAQAEAQcEAQIEAgIFAf4HAwIGAQIEAwAEBQAMBQAEBAAFMQABFAAAAQACAf4DARwCCgQCAfwDAgQCCQQAAX4AEgAAAhwAtQAAAhwACgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/A34UAw4EAv4ECQAEAv4EBHwEAf8HAQAEFQAAAQAEAf8HAQIEAgIFCP4HBv4PCP4HAf4DAv4BEwABGAcBAf8BAQABAQADFAAAAQACDf4DAgYCCQYAAX4AEwAAAhwAswAAAhwACwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/AgAUAXgUBHgEEAAEAf8HAQAEEQAAAQYAAgQAAQAAAQAEAf8HAQAEAgAFAwAHBAAGAQAEBwAMAwAEAgAHAf4HAQAGAQADBAABEQAAAQcAFwAAAf8BAQABAQADFAAAAQACAf4DCwICAf4DAgICCQIAAX4AFAAAARwAswAAAhwACwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/AwAUFAAEAf8HAQAEDgAAAQEAAQMAAQIAAQYAAgQAAQAAAQAEAf8HAQAEAgAFAwAHBAAGAQAEBAAMAQAcBAAMAQAEAQAGAQAHAf4HAQAGAQACAgADAgABEQAAAQcAFwAAAf8DAQADAQACFAAAAQACAf4DDgICCQIAAX4AFAAAAhwAsgAAARwADAAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/AwAUFAAEAf8HAQAEDQAAAwEAAgIAAQYAAgQAAQAEAf8HDgAEAQAMAQAcAQAMBAAEAgAGAf4HAQAEFgAAAQcAFwAAAf8DAgACFAAAAQACAf4DDgICCAIAAXoAAX4AFQAAAh8AsAAAAR8AARwADAAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/AxwUBBwEBQQECwAEAf8HAQAEDQAAAwEAAQMAAQIAAQYAAgQAAQAEAf8HDBwECQAEAgAGAf4HAQAEFgAAAQcAFwAAAf8DAQACAQAGFQAAAf4BFgIAAXoAAQ4AFQAAAh8AARwArwAAAh8ADAAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/ARwUAgQUCQQECwAEAf8HAQAEDgAAAgEAAQMAAgIAAQYAAQQAAQQEAf8HARwECwQECQAEAgAGAf4HAQAEFgAAAQcAFwAAAf8DAQACAQAGFQAAAf4BFgIAAXoAAQ4AFgAAAhwArgAAAhwADQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/ARwUAgQUCQQECwAEAf8HAQAEDgAAAwEAAQMAAgIAAQYAAQQEAf8HARwECwQECQAEAgAGAf4HAQAEFgAAAQcAFwAAAf8DAgAGFQAAAf4BFgIAAXoAAf4AFwAAAhwArQAAAhwADQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/ARwUAgQUCQQECwAEAf8HAQAEDwAAAgEAAQMAAgIAAQYAAQQEAf8HARwECwQECwAEAf4HAQAEFgAAAQcAFwAAAf8HAgAEFQAAAf4AFwIAAf4AGAAAAhwAqwAAAhwADgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/ARwUAgQUCQQECwAEAf8HAQAEDwAAAwEAAQMAAgIAAQQEAf8HARwECwQECQAEAQAMAQAEAf4HAQAEFgAAAQcAFwAAAf8HAQAEAQAMFQAAGQIAGQAAAhwAqgAAAhwADgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/ARwUAgQUCQQECwAEAf8HAQAEEAAAAgEAAgMAAQIAAQYEAf8HARwECwQECQAEAQAMAQAEAf4HAQAEFgAAAQcAFwAAAf8HAQAEAQAMFQAAGQIAGQAAAxwAqQAAARwADwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAkAf4/ARwUAgQUCQQECwAEAf8HAQAEEAAAAwEAAgAAAQAEAf8HARwECwQECQAEAQAMAQAEAf4HAQAEFgAAAQcAFwAAAf8HAgAMFQAAGQIAGgAAAhwAqAAAAhwADwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCQQGAgAGCQAEAf8HAQAEFQAAAQAGAf8HARwGCwQGAgAGBgAEAwAMAf4PAQAEFgAAAQcAFwAAAf8PAQAMAgAIFAAAGQIAGwAAAhwApwAAAhwADwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCAQGDPwHAf8HAQAGFQAAAQAGAf8HARwGCgQGCfwHAvwfAfwPAf4PAQAMFgAIAQcIFwAIAf8PAQAIAgAYFAAAGQIAHAAAAhwApQAAAhwAEAAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCAQGAfwHCgQGARwGAR8GAQAGFQAAAQAGAf8HARwGCgQGAfwHCAQGAgQOARwOAf4PAQAOEAAIBAAMAgAEAQcEBAAMEwAIAf8PAQAMAgAIFAAAGQIAHQAAAh8ApAAAARwAEQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCAQGAfwHCgQGARwGAR8GAQAGFQAAAQAGAf8HARwGCgQGAfwHCQQGAQQOARwOAf4PAQAOCQAIBQAMCAAEAQcEBgAEBAAMDQAIAf8PAgAMFQAAGQIAHQAAAR8AARwAowAAAh8AEQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCAQGAfwHCgQGARwGAR8GAQAGFQAAAQAGAf8HARwGCgQGAfwHCQQGAQQOARwOAf4PAQAOAgAIAwAMEQAEAQcEDgAEAwAMBgAIAf8PAgAMFQAAGQIAHgAAAhwAogAAAh8AEQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCAQGAfQHAgQGCAQCARwCAR8CAQACFQAAAQAGAf8HARwGCgQGAfQHAgQGBwQCAQQOARwOAf4PAQAGFgAEAQcEEwAEAgAMAgAIAf8PAgAMFQAAGQIAHwAAAhwAoQAAARwAEgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAmAf4/ARwWAgQWCAQGAYQHAgQGCAQCARwCAR8CAQACFQAAAQAGAf8HARwGCgQGAfQHAgQGBwQCAQQGARwGAf4HAQAGFgAEAQcEFwAEAf8HAgAEFQAAAf4AFwIAAf4AIAAAARwAoAAAAhwAEgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/ARwSAgQSCAQCAYQDCgQCARwCARcCAQACFQAAAQACAf8DARwCCgQCAfQDCQQCAQQGARwGAf4HAQAGFgAEAQcEFwAEAf8HAgAGFQAAAf4AAfoBFgIAAf4AIAAAAhwAnwAAARwAEwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/ARwSAgQSCAQCAYQDCgQCAfwDAf8DAQACFQAAAQACAf8DARwCCgQCAfQDCQQCAQQGAfwHAf4HAQAGCwAEBAAGBwACAQcCAgACBAAGEQAEAf8HAgAGFQAAAQ4AAfoBFgIAAX4AIQAAAhwAnQAAAhwAEwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/ARwSAgQSCAQCAYQDCgQCAfwDAf8DAQACFQAAAQACAf8DARwCCgQCAfQDCQQCAQQGAfwHAf4HAwAGFAACAQcCDgACAwAGBgAEAf8HAgAGFQAAAQ4AAfoBFgIAAX4AIgAAAhwAnAAAAhwAEwAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/ARwSAgQSCAQCAYQDCwQCAQcCAQACFQAAAQACAf8DARwCCgQCAfwDCgQCAQQOAf4PDgAOCQACAQcCFAACAwASAf8zAgAiAQAgAgBgAgBAAQDABQCACgAAAf4BAfoBCQIABAKAAgLAAgJAAgJgAwIgAX4wAwAQIAAAARwAnAAAARwAFAAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/ARwSAgQSCAQCAYQDAgQCBwQAAgwAAQ8AAQwAFQAAAQACAf8DARwCCgQCAfwDAgQCBwQAAQQDAQQHAf4HFwAGAQcGAQAGEwACAwASAf8zAgAjAQAgAgBgAgBAAgDABACACgAAAf4BCgIABAKAAQLAAwJAAQJgBAIgAX4wAwAQIAAAARwAAh8AmQAAAhwAFAAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/ARwSAgQSCAQCAYQDAgQCBgQAAwwAAQ8AAQwAFQAAAQACAf8DARwCCgQCAfwDAgQCBwQAAQQDAQQHAf4HFwAGAQcGAQAGEwACAwASAf8zAgAjAQAgAgBgAgBAAgDABACACgAAAf4BCgIABAKAAQLAAwJAAQJgBAIgAX4wAwAQIQAAAh8AmQAAARwAFQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/A/4TA/4DBoYDAoYCAv4ABAYAAw4AAQ8AAQwAFQAAAQACAf8DDP4DAgYCBwYAAQYDAQYHAv4HCIAHDv4HAf8HAf4HE/4DA/4TAf8/AgIjAQIgAgJgAQJAAwLABAKACgIAAf4BBQIAAf4ABIIABYKAAoLAAf5AAQJAAwJgAQIgAf4/AwAQIgAAAhwAlwAAAhwAFQAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/AwISCAICAYIDAgICBQIAAQYAAQQAAgwAAQ8AAQwAFQAAAQACAQcCCwICAf4DAgICBwIAAQIBAQIFAf4HFgAHARgHAf8HAQgFBQgBAh4BAwABCQgBAxgRAf8/ARIhAQIhAQIgAQJgAgJAAgLABAKAEQIAAf4ABoIABYKAAf5AAgJAAgJgAQIAAf4fAwAQIgAAAhwAlwAAAR8AFgAABAAQIAAABQCAAQDABABAAQBgAwAgAQAiAf4/AwISCwICBQIAAQYAAQQAAgwAAQ8AAQwAFQAAAQACAQcCDgICBwIAAQIBAQIFAf4HEQAHAQAFBAAHARgHAf8HAR8FAT4BAh4BARoBAQoBAg8BBgoBAQ4BAQ8BAQsBAwoBAh4RAR8RAf8/ARoxAv4/A/5/GP7/C4L/Bf5/AQIQAf4fAwAQIwAAAhwAlgAAAR8AFgAABAAQIQAABACAAQDABABAAQBgAwAgAQAiAf4/AwISCwICBQIAAQYAAz4AAT8AARAAFQAAAQACAQcCDgICCAIAAQIEAf4HAgAGAQAHBQAFAgAHAwAGAgAHBQAFAQAHAgAGAf8HARwEAT4AAQ4AAR4AARIADwIAAQYQAgQQAf8/AQIwAf4/AQI0AgI8AQJsAQLMAgL8AQLMAQLcAQKcAgK0AQLkAQJkAQJEAQLEAQKEAf6FAwIFAQL9AwIFAf6FAQKEAQLEAQJEAQJkAQLkAgK0AQKcAQLcAQLMAgL8AQLMAQJsAgJ8AQJ0Af5/AQIQAf4fAwAQJAAAAhwAlAAAAhwAFgAABAAQIQAABACAAQDABABAAQBgBAAgAf4/AwIQAQIAAfIBAf4BAQYADAIAAQYAAR4AAQ4AATwAAT8AARAAFgAAAQcAAv4BFAIAAQIEAf4HARwGAQQHCAQFARwHARwGAQAHCAAFAQAHAQAGAf8HATwEAT4AAQ4AAR4AEAIAAQYQAgQQAf8/AQIgAf4/AwIAAgJAAQLABAKABwIAAf4BBwIBAf4BCAIABQKABAJAAf5/AQIAAf4fAwAQJQAAAhwAkwAAARwAFwAABAAQIQAABACAAQDABABAAQBgBAAgAf4/AgIQAQIWAfIHAfIBAf4BATYBAwIBAYIBCIIAAYYAAZ4AAY4AAbwAAb8AAZgABIAAAYABBQABAQADBAACAQAGAgAEAQAMAwAJAQcZAf4RAf4/AoIBAQIBEQIAAQIEAf4HARwHCgQFAQQHCgAFAQAHAf8HATwEAS4AAh4AEAIAAQYQAgQQAf8/AQIgAf4/AwIAAgJAAQLABAKABwIAAf4BBwIBAf4BCAIABQKABAJAAf5/AQIAAf4fAwAQJQAAAxwAkQAAAhwAFwAABAAQIQAABACAAQDABABAAQBgBAAgAf4/AwIQAn4ADgIAARYAAR4AAQ4AATwAAR8AAQgAFgAAAR8AAf4AAeIBAQIBEwIAAQIEAf4HARwFBAQFAoQFBQQFBAAFA4AFBAAFAf8HATwEAz4AEAIAAwQQAf8/Af4gAf4/AwIAAgJAAQLABAKABwIAAf4DBAIDAwIBAf4BCQIABAKABAJAAf5/AQIAAf4fAwAQJgAAAhwAkQAAARwAGAAABAAQIQAABACAAQDABABAAQBgBAAgAf4/AwIQEAIAARYAAh4AATwAAR8ABggAAh4AAwAACQgAAxgAAR8AARIAAQIAAQIBEwIAAQIEAf4HARwFAgQFAYQFBIQEAYQFAwQFAgAFAYAFBIAEAYAFAwAFAf8HAQQEAQoAARoAARIADwIAAQYAAwQQAYc/AYIgAYI/AwIAAgJAAQLABQKABgIAAf4DBAIDAwIBAf4BCQIABAKAAQLAAwJAAf5/AQIAAf4fAwAQJwAAAhwAjwAAAhwAGAAABAAQIQAABACAAQDABABAAQBgBAAgAf4/AQIcAgIQEAIAAQYAAR4AARwAATwAAh8ABQoAAg8ABgoAAQ4AAQ8AAQsAAwoAAh4AAh8AARoAAQIAAgIBEgIAAQIEAf4HARwFAQQFAYQFBoQEAYQFAgQFAQAFAYAFBoAEAYAFAgAFAf8HAQQEEgIAAQYAAwQQAYc/AYIgAYI/AwIAAgJAAQLABQKABgIAAf4DBAIDAwIBAf4BCQIABAKAAQLAAwJAAf5/AQIAAf4fAwAQKAAAAh8AjgAAARwAGQAABAAQIQAABACAAQDABABAAQBgBAAgAf4+AQIeAgIQEAIAAQYAAwQAAQcAAQQAEwIAAQYAAgQAAQcAAwIAAQIBEAIAAhoAARoEAf4HARwFAYQFB4QEAYQFAgQFAYAFCIAEAYAFAQAFAf8HAQQEEAIAAQYAAQIAAQYAAwQQAYc/AYIgAYI/AwIAAgJAAgLABAKABgIAAf4BBAIDAwIBAf4BCAIABQKAAQLAAwJAAf5/AQIAAf4fAwAQKAAAAh8AjgAAARwAGQAABAAQIgAABACABABAAQBgBAAgAQI+AQIeAgIQEAIAAQYAAwQAAQcAAQQAEwIAAQYAAgQAAQcAAwIAAgIBDwIAARoAARIAARIEAf4HARwFAYQFCIQEAYQFAQQFAYAFCIAEAYAFAQAFAf8HAQQEEAIAAQYAAQQAAQYAAwQQAYc/AYIgAYI/CAIAAwKABgIAAf4BAtoDAtoBA0IBAf4BDQIABAJAAf5/AQIAAf4fAwAQKQAAAhwAjAAAAhwAGQAABAAQIgAABACABABAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQAEwIAAQYAAgQAAQcABAIAAYIBDwIAARoAARIAARIGAf4HAZwHCoQGAYQHAoAGCIAEAYAFAf8HAQQEDwIAAQYAAgQAAQYAAwQQAYc/AYIgAYI/EAIAARoAAf4AA9oAAdoBA0IBAf4BEQIAAf4/AQIAAf4fAwAQKgAAAhwAiwAAARwAGgAABAAQIgAABACABABAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQAEwIAAwQAAQcABAIAAoIADgIAAh4AAR4GAf4HAZwGBIQGAcQGBYQGAfwHAv4HAoQHAsQHA4QHAv4HAf8HAQQEDwIAAwQAAQYAAwQQAYc/AYIgAYI/EAIAARoAAf4AA9oAAdoBA0IBAf4BEQIAAf4/AQIAAf4fAwAQKwAAAhwAiQAAAh8AGgAABAAQIgAABACABABAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQAEgIAAQYAAwQAAQcABQIAAYIADQIAAQ4AAR4AARoAAR4GAf4HAZwGA4QGAcQGAUQGAcQGBIQGAfwHA4QGA8QGBIQGAZwGAR8GAQQGDgIAAQYAAwQAAQYAAwQQAYc/AYIgAYI/EAIAARoAAf4AA9oAAdoBA0IBAf4BBwIAAgYACAIAAf4/AQIAAf4fAwAQLAAAARwAiQAAAh8AGgAABAAQIgAABACAAQDAAwBAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQAEgIAAQYAAwQAAQcABQIAAYIADQIAAQ4AAgoAAQoGAf4HAZwGA4QGAcQGAkQGAcQGA4QGAfwHA4QGAcQGAkQGAcQGA4QGAZwGAR8GAQQGDgIAAQYAAwQAAQYAAwQQAYc/AYIgAYI/EAIAARoABP4ABf4BAQIABQYAAwaAAQKAAgLABAJAAQIAAf4/AQIAAf4fAwAQLAAAAhwAhwAAAhwAGwAABAAQGgAACPwABPyAAfzAAfxAAgBAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQAEAIAAQYAAQIAAQYAAwQAAQcABgIAAYIADAIAAQ4AAgoAAQoGAf4HAZwGAoQGAcQGA0QGAcQGA4QGAfwHA4QGBEQGA4QGAZwGAR8GAQQGCAYABgQAAQYAAwQAAQYAAwQQAYc/AYIgAYI/EAIABBoAAQIACwYAAwaAAQKAAQLABQJAAQIAAf4/AQIAAf4fAwAQLQAAAhwAhgAAAhwAGwAABAAQGgAAAfwABwQABASAAQTAAfxAAgBAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQAEAIAAQYAAQQAAQYAAwQAAQcABgIAAoIACwIAAw4AAQ4GAf4HAZwGAoQGAcQGBEQGA4QGAfQHAoQGAcQCBEQCAcQCAoQCAZwCAR8CAQQCBwQAAQYABgQAAQYAAwQAAQYAAwQQAYc/AYIgAYI/EwIADQYAAwaAAQKAAQLABQJAAQIAAf4/AQIAAf4fAwAQLgAAAhwAhAAAAhwAHAAABAAQGgAAAfwABwQABASAAQTAAfxAAgBAAQBgBAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQADwIAAQYAAgQAAQYAAwQAAQcABwIAAYIADgIAAQIGAf4HAZwGAoQGAcQGA0QGAcQGA4QGAfQHAoQGAYQCBEQCA4QCAZwCAR8CAQQCBwQAAQYABgQAAR4AARwAAQQEAQQAAQYAAwQQAYc/AYIgAYI/EwIADQYAAwaAAQKAAQLABQJAAQIAAf4/AQIAAf4fAwAQLwAAARwAhAAAAhwAHAAABAAQGgAAAfwABwQABQSAAfxAAwBABAAgAQI8AQIcAgIQEAIAAQYAAwQAAQcAAQQADwIAAwQAAQYAAwQAAQcABwIAAYIADgIAAQICAf4DAZwCA4QCAcQCAUQCAsQCA4QCAfQDA4QCAcQCAkQCAcQCA4QCAZwCARcCAQYCDgYAAR8AAR8HAR4HAh4AAh4QAR8QAf8/Af4gAf4/EwIADQYAAwaAAQKAAQLAAgJAAz5AAT4AAf4/AQIAAf4fAwARLwABARwBAR8BgwAAARwAHQAABAAQGgAAAfwABwQABQSAAfxAAwBABAAgAf48AQIcAgIQEAIAAQYAAwQAAQcAAQQADgIAAQYAAwQAAQYAAwQAAQcACAIAAYIADQIAAQICAf4DAZwCBIQCAcQCBYQCAfQDBIQCAsQCBIQCAfwDAf8DAQQCDgQAAR8AAf8DAYAHAgAAAgAQAR8QAf8/AQIwAf4/AQJ0AQJ8AwJsAgL8AgLMAQKcAQKUAQK0AQKkAgJkAQJEAQLEAgKEAgYEAQb8AgYEAgaEAQbEAQZEAgZkAQakAQa0AQaUAQacAgbMAQL8AQJ8AQJsAR5sAT5sAS58AT40Af4/AQIQAf4fAwARMAABAR8BAR8AgQAAAhwAHQAABAAQGgAAAfwABwQABQSAAfxAAwBABAAgAf4/AwIQEAIAAQYAAwQAAQcAAQQADgIAAQYAAwQAAQYAAwQAAQcACAYAAoYADAYAAQYCAf4DAZwCCoQCAfQDCoQCAfwDAf8DAQQCAQQADQYAAQ4AAf4BAfwBAgAAAwAQAf8/AQIwAf4/AQI0AgJ8AgJsAgL8AgLMAQKcAQKUAQK0AQKkAgJkAQJEAQLEAgKEAQIEAQYEAQb8AgYEAgaEAQbEAQZEAgZkAQakAQa0AQaUAQacAgbMAQL8AQJ8AQJsAR5sAR58AQ58AT40Af4/AQIQAf4fAQARAf4RAQARLgABAf4BAQABARwDARwAgQAAARwAHgAABAAQGgAAAfwABwQABQSAAfxAAwBAAQBgAwAgAf4/AwIQEAIAAQYAAwQAAQcAAQQACAYAAQQAAQQIAQQYAQQIAgQAAQYAAwQAAQYAAwQAAQcACQQAAYQADAQAAQQCAf4DAZwCCoQCAfwDC4QCAQcCAQQCAQQADQIAARoAAX4BAX4AAgAAAwAQAf8/AQIgAf4/AQIgAQJgAwJAAQLABQKACQIACAYABAYEAwaEAQaAAQLAAgJAAh5AAQ5AAT4AAf4/AQIAAf4fAQARAf4RAQAQLgAAAf4BAQABAQADAhwAfwAAAhwAHgAABAAQGgAAAfwACAQABASAAfzAAwBAAQBgAwAgAf4/AwIQEAIAAQYAAQQAAgQBAQcDAgQDAQQCAwQGAQQEAQQMAQYMAQQMAQQIAQQYAQQIAgQMAQYMAQQEAgQGAQYGAgQCAQQDAQcDAgQBBwQAAYQADAQAAQQCAf4DAZwCCoQCAfwDAoQCCYQAAQcAAgQADQIAAQoBAQgAAwAAAwAQAf8/AQIgAf4/AQIgAQJgAwJAAQLABQKACQIACAYABAYEAgaEAQKEAQKAAQLAAgJAAx5AAT4AAf4/AQIAAf4fAQATAf4TAQAQLgAAAf4DAQADAQACAQAAARwAfwAAAR8AARwAHgAAAQAQAwAUDAAEAwAGBgACBQAAAfwACAQABASAAfzAAwBAAQBgAwAgAf4/AwIQEAIAAQYAAQQAAgQBAQcDAgQDAQQCAwQGAQQEAQQMAQYMAgQMAQQIAwQMAQYMAQQEAgQGAQYGAQQCAgQDAQcDAgQBCAQAAYQACwQAAQQCAf4DAZwDCoQCAfwDAoQCCIQAAYQBAQcAAgQADQIAAQoBAQgAAwAAAwAQAf8/AQIgAf4/AQIgAQJgAwJAAQLABQKACQIACAYAAQIEAwYEAwaEAQKAAQLAAgJAAx5AAT4AAf4/AQIAAf4fAQASAf4TAQAQLgAAAf4DAgACAQAAARwAfgAAAh8AHwAAAQAQAgAUAf4fBP4/BP5/Ff7/CIb/A/7/BP5/BP4/Af4XAgITEAIDAQYDAwQDAf8HA/8DBP8HCf8PBP8HBP8DAgYBCAYAAoYACgYAAQYCAv4DCIYDA/4DAoYDCYYBAf8DAgQADAIAAQIBAQoBAQgAAwAAAwAQAf8/AQIgAf4/Af4hAf5hA/5BAf7BBf6BAf4BCAIAAgYABgIAAQIEAwYEBAaEAgbAAQJAAR5AAhpAARoAAf4/AQIAAf4fAQASAf4TAQAQLgAAAf4DAQACAQAGAQAAAhwAfQAAAhwAHwAAAQAQAwAUBAAkAQBkAwBEAQDEAgCEAfyHARyGAhwGAxwCAvwDAQQCAgQAAv4HCQIDBAKDAgLDAgJDAgJjAgIjAf4nAf43Af4XAgITEAIDAQYDAwQDAf4HAwACAQAGAgAEAR4EAQIECAIIAR4EAwAEAwACAf4DAgIBCQIAAYIACgIAAQICAv4DCoIDAf4DAoIDBYIBAYYBA4QBAf8DAgYADAIAAYIBAQoAAQgAAwAAAwAQAf8/AQIgAf4/AQIhAQJhAwJBAQLBAQKBBEKBAf4BEAIAAQIEBwYEAgYAAQIAAR4AAxoAAf4/AQIAAf4fAQASAf4TAQAQLgAAAf4DAQACAQAGAgAAARwAfQAAARwAIAAAAQAQAgAUAQA0AwAkAgBkAgBEAgDEAgCEAfyHAQSGAgQGBgQCAgQAAQYDAQIDCQIBBAKBAgLBAgJBAgJhAgIhAf4nAf43AQIRAgITAgIBAQIDAwIAAQIDAQIBAgIDBgIBAQYBAwQBAf4DAwACAQAGAgAEAR4EAQIECAIIAR4EAwAEAwACAf4DAgIBCQIAAYIACgIAAQICAYIDAYICAoIDAoICAYIDAwICAYIDAYICAoIDAYICBYIAAYYAA4QAAYcBAgQAAQYACwIAAYIAAQoAAQgAAwAAAwAQAf8/AQIgAf4/AQIhAQJhAwJBAQLBAQKBBEKBAf4BEAIAAQIEBwYEAgYAAQIABB4AAf4/AQIAAf4fAQAWAf4TAQAQLgAAAf4DAgAGAgAAAhwAewAAAhwAIQAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAgIDAgIBAQIDAwIAAQIDAQIBAgIDBgIBAQYBAwQBAf4DAwACAQAGAgAEAR4EAQIEBwIIAQIMAR4EAwAEAwACAf4DAgIBCgIAAYIACQIAAQICAYIDAYICAoIDAoICAYIDAwICAYIDAYICAoIDAYICBYIAAYYAA4QAAYcBAgQAAQYACgIAAYIAAQIAAQ8AAR4AAwAAAwAQAf8/AQIgAf4/AQIhAQJhAwJBAQLBAQKBBEKBAf4BBgIABwYAAwIABQYEAwaEAgbAAQJAAx5AAR5gAf4/AQIAAf4fAQAUAf4XAQAQLgAAAf4HAgAEAwAAARwAewAAAhwAIQAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAQIDAQIAAQIDAQIBAQIDAwIAAQIDAQIBAgIDBgIBAQYBAwQBAYQDBAACAgAEAgIEAQIMBgIIAQIMAR4EAwAEAwACAf4DAgIBCgIAAYIBCgIAAYIBAYIAAYIBAQIAAYIBAYIAAYIBAwIAAYIBAYIAAoIBBoIAAYYAA4QAAYcBAQQAAgYACgIAAYIAAQIAAQ8AAR4AAwAAAwAQAf8/AQIgAf4/AQIhAQJhAQJBAgJDAQLDAQKDBNqBAf4BBgIACQYAAQIABAYEBAaEAQbAAgJAAQ5AAQpAAQpgAQ5gAf4/AQIAAf4fAQAUAf4XAQAQLgAAAf4HAQAEAQAMAwAAAhwAeQAAAhwAIgAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAQIDAQIAAQIDAQIBAQIDAwIAAQIDAQIBAgIDBgIBAQYBAwQBAYQDBAACAgAEAgIEAQIMBgIIAQIMAR4EAwAEAwACAf4DAgIBCwIAAQIBCQIAAYIBAYIAAYIBAQIAAYIBAYIAAYIBAwIAAYIBAYIAAoIBBoIAAYYAA4QAAYcBAwYACQIAAoIAAQIAAQoAARAAAwAAAwAQAf8/AQIgAf4/AgJhAQJBAgJDAgLDAdqBA9qAAf4ABgIACQYAAQIAAQYAAwYEBAaEAQbAAgJAAQ5AAQpAAQpgAQ5gAf4/AQIAAf4fAQAUAf4XAQAQLgAAAf4HAQAEAQAMBAAAAh8AeAAAAhwAIgAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAQIDAQIAAQIDAgIBAQIDAgIAAQIDAQIBAgIDBgIBAQYBAwQBAYQDBAACAgAEAgIEAQIMBgIIAQIEAR4EAwAEAwACAf4DAgIBCwIAAQIBCQIAAYIBAYIAAYIBAQIAAYIBAoIAAYIBAgIAAYIBAYIAAoIBBoIAAYYAA4QAAYcBAQQAAgYACQIAAYIAAgIAAQoABAAAAwAQAf8/AQIgAf4/AgIBAQJBAgJDAgLDAdqDA9qAAf6AARoABQIACwYAAgYEBQaEAQaAAgJAAQ5AAQpAAQpgAQ4gAf4/AQIAAf4fAQAUAf4XAQAQLgAAAf4HAgAMBAAAAR8AARwAeAAAARwAIwAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAQIDAQIAAQIDAgIBAQIDAgIAAQIDAQIBAgIDBgIBAQYBAwQBAYQDBAACAgAEAQIEAh4EBR4IAR4MAh4EAgAEAQAGAwACAf4DAgIBCwIAAgIBCAIAAYIBAYIAAYIBAQIAAYIBAoIAAYIBAgIAAYIBAYIAAoIBBoIAAYYAA4QAAYcBAQQAAgYACQIAAYIAAgIAAQoABAAAAwAQAf8/AQIgAf4/AgIBAQJBAwJDAQLDAdqDA9qAAf6AARoABQIACwYAAgYEBQaEAQaAAgJAAg5AAQ5gAQ4gAf4/AQIIAf4fAQAcAf4fAQAQLgAAAf4PAQAMAgAIAwAAAhwAdwAAAhwAIwAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAgIBAgIDBgIBAQYBAwQBAYQDBAACBQAEBQAIAQAMBAAEAQAGAwACAf4DAgIBDAIAAQIBCAIAAYIBAYIAAYIBAQIAAYIBAoIAAYIBAQIAAYIBAoIAAoIBBoIAAYYAA4QAAYcBAQQAAgYACAIAAoIAAgIAAQoABAAAAwAQAf8/AQIgAf4/Av4BAf5BA/5DAf7DAf6BBP6AARoABAIACQYAAQIAAgYAAwYEBAaEAQLABAJAAQJgAQIgAf4/AQIYAf4fAQAYAf4fAQAYLgAIAf4PAQAIAgAYBAAAAhwAdgAAARwAJAAADgAEAfwHAwQGBgQCAgQAAQYDAQIDFQIBAgIDAQIBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDBgIBAQYBAwQBAYQDBAACBQAEBQAIAQAMBAAEAQAGAwACAf4DAgIBAwIABBoABgIAAQIBBwIAAYIBAYIAAYIBAQIAAYIBAoIAAYIBAQIAAYIBAYIAAYIBAQIAAYIBBoIAAYYAA4QAAYcBAQQAAgYACAIAAYIAAwIAAQoABAAAAwAQAf8/AQIgAf4/AoIAA4JAAYLCAQLCAQKABBqAARoABAIADAYAAwYEBAaEAQLEBAJAAQJgAQIgAf4/AQIIAf4fAQAcAf4fAQAYEAAIBAAMAQAEBgAMEwAIAf4PAQAMAgAIBQAAARwAdQAAAh8AIwAAAQAMDQAEAQAGAfwHBQQGBgQCAQYDAwIDEwIBAgIDAQIBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDBgIBAQYBAwQBAYQDBAACBQAEBQAIBQAEBAACAf4DBP4BBP4AARoABgIAAQIDBwIAAYIBAYIAAYIBAQIAAYIBAoIAAYIBAQIAAYIBAYIAAYIBAQIAAYIBBoIAAYYAA4QAAYcBAQQAAgYACAIAAYIAAwIAAQoAAQgAAwAAAwAQAf8/AQIgAf4/AoIAA4JAAYLCAQLCBQKABQIADAYAAwYEBAaEAQLEBAJAAQJgAQIgAf4/AQIAAf4fAQAcAf4fAQAYBwAIBgAMEAAEBAAMDQAIAf4PAgAMBgAAAhwAdAAAAh8AIwAAAQAMDQAEAQAGAfwHBQQGBgQCAQYDGAIDAQIBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAQIBBBoBAQIBAQYBAwQBAYQDBAACBQAEAQAMBAAIBQAEBAACAf4DA0IBAdoBA9oAAf4AARoABgIAAgICBgIAAYIBAYIAAYIBAQIAAYIBAoIAAYIBAQIAAYIBAYIAAYIBAQIAAYIBBoIAAYYAA4QAAYcBAQQAAgYABwIAAYIABAIAAQoAAQgAAwAAAwAQAf8/AQIwAf4/AYI0AYI8A4JsAYL/AQL/AgLMAQLcAQKUAQK0AQKkAQLkAQJkAgLEAgaEAgYEAQb8AgYEAgaEAgbEAQZkAQbkAQakAQa0AQaUAQbcAQbMAQLMAQL8AQJ8AwJsAQI8AQI0Af4/AQIQAf4fAQAcAf4fAQAYAQAIAwAMIQAEAwAMBgAIAf4PAgAMBgAAAhwAcwAAAhwAJAAAAQAMBgAEARwEBgQEAQQGBPwHAvQHA/QDA/wDAv4DDAIDCQIAAgIDAQIBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAQIBARoBBf4BA/wBAf4DBAACBQAEAQAMBAAIBQAEBAACAf4DA0IBAdoBA9oAAf4AARoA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BQJAAgIgAf4/AQIAAf4fAQASAf4TAQASAwACCwAACAACAgALAR4CFQACAf4DAgACCQAAAR8AARwAbgAAARwAJwAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAwIDDwIBBgIDAQIBAQIDAgIAAQIDAgIBAgIDAQIBAQIDAQIAAQIDAgIBAf4DAwIDAQYDAwQBAf4DBQACBQAEAQAMAgAIBgAEBAACAf4DAwIBBAIDAf4DCwIAAQIJAwIAAYIBAYIAAYIBAgIAAYIBAoIAAoIBAYIAAYIBAQIAAYIBBoIAAYYAA4QAAYcBBwQAAYYAAYIAAgIAARoAAR4AAxoAAQ4AAwAAAgAQAQAeAf8/AQIgAf4/AYIgAYJgA4JAAYJDAZ7AARrAARqAAR6AAwKAAwIACQYABQIABQKAAQLABQJAAgIgAf4/AQIAAf4fAQATAf4TAQASAwACCwAABwACAQAKAQALFwACAf4DAgADCgAAARwAbgAAARwAJwAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAwIDBAIBDAIDAwIAAgIDAQIBAQIDAgIAAQIDAgIBAgIDAQIBAQIDAQIAAQIDAgIBAf4DAwIDAQYDAwQBAf4DBQACBQAEAQAMAgAIBQAEAQAGBAACAf4DBwIBAf4BCwIAAgIJAgIAAYIBAYIAAYIBAgIAAYIBAoIAAoIBAYIAAYIBAQIAAYIBBoIAAYYAA4QAAYcBBwYAAYYBAgYAAQIAARoABB4AAQwAAwAAAgAQAQAeAf8/AQIgAf4/AYIgAYJgA4JAAYJDAZ7BAR7AAh6AAwKAEQIAAQKABBqAARrABQJAAgIgAf4/AQIAAf4fAQATAf4TAQASAwACCwAABgACAQAGAQAPGAACAf4DAgADCgAAAhwAbAAAAhwAJwAAAQAMBgAEARwEBgQEBwQGBgQCAf4DCAIDDgIAAg4DAQIBAQIDAgIAAQIDAgIBAgIDAQIBAQIDAQIAAQIDAgIBAf4DAwIDAQYDAwQBAf4DBQACBQAEAQAMAQAIAQAMBQAEAQAGBAACAf4DBwIBAf4BDAIAAQIJAgIAAYIBAYIAAYIBAgIAAYIBAoIAAoIBAYIAAYIBAQIAAYIBBYIAAp4AAZwAAoQAAYcBBwQAAQQBAwQABA4AAR4AARgAAwAAAgAQAQAfAf8/AQIgAf4/AYIgAYJgA4JAAYJDAYLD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BAAEAQAGAgACAQQCAYcDAgQBAQQMCgQABwYAAwYQAf8/AQIgAf4/Af4gAYJgAYJAAoJDAf7HAv7DBAKACQIECgIABAKAAQLABQJAAgIgAYI/AYIAAYIfAYIXAgIQCgIAAoIABAIAAQYAAx4CAf4DBgQCBwQGBgQEARwEBgAEAQAMEQAAAhwAYQAAAh8AKQAAAwABCwAAAwAIAQAMBAAEAQIGAwICAf4DAgIBAQIAAQMABAAAAR8ADQYAAR8AAwAAAQAGAR8GARwGCgQGAf4HCQQGAQQHARwHAf4HAQAGAwACBQAEAQAMAwAIAQAMBAAEAQAGBAACAf4DAgABEwAAAgABAf4DBAACBQAEBQAIAQAMBAAEAQAGAgACAQQCAf8DAQQBAR8BARwJBBwAAR8ABBwAAh8ABgYAAwYQAf8/AQIgAf4/AYIgAYJgAYJAAoJDAgLDAf7BAwKAAQKECQIECgIABAKAAQLABQJAAgIgAYI/AYIAAYIfAYIXAgIQCQIAAoIABQIAAR4AAR4CARICAR4CAf4DBgQCBwQGBgQEARwEBgAEAQAMEgAAARwAYAAAAhwAKgAAAwABCwAAAwAIBQAEBAICAf4DAgIBAQIAAQMABAAAAR4ADQYAAR4AAwAAAQAGAR8GARwGCgQGAfwHCQQGAgQHAYAHAQAGAwACBQAEAQAMAwAIAQAMBAAEAQAGBAACAYADAgABEwAAAgABAYADBAACBQAEBQAIBQAEAwACAQQCAf8DAQQBAR8JARwIBBwAAR8ABBwAAx8ABQYAAwYQAf8/AQIgAf4/AYIgAYJgA4JAAYLBAQLBAf7BAwKAAQKECQIECgIABAKAAQLABQJAAgIgAYI/AYIAAYIfAYIXAgIQCAIAAoIABgIAAR4AAR4CAhICAf4DBgQCBwQGBgQEARwEBgAEAQAMEgAAAhwAXwAAARwAKwAAAwABCwAAAwAIBQAEBAICAf4DAgIBAQIAAQMABAAAAR4ADQYAAR4AAwAAAQAGAR8GARwGCgQGAfwHCQQGAgQHAYAHAQAGAwACBQAEBAAIAQAMBQAEBAACAYADAgABEwAAAgABAYADBAACBQAEAQAMBAAIBQAEBAACAf8DAQ4BAQAJCwAAAh8ABQYAAwYQAf8/AQIgAf4/AYIgAYJgA4JAAYLAAYLBAf7AAwKAAQKECAIECwIABAKAAQLABQJAAgIgAYI/AYIAAYIfAYIXAgIQCAIAAYIACAIAAx4CAf4DBgQCBwQGBgQEARwEBgAEAQAMEwAAARwAXgAAAhwAKwAAAwABCwAAAwAIBQAEBAICAf4DAgIBAQIAAQMABAAAAR4ADQYAAR4AAwAAAQAEAf8HDPwHCQQGAgQHAYAHAQAGAwACBQAEBAAIAQAMBQAEBAACAYADAgABEwAAAgABAYADBAACBQAEAQAMBAAIBQAEBAACAf8DAX4BAQARCwAAAh4ABQYAAwYQAf8/AQIgAf4/AYIgAYJgA4JAAoLAAf6AAwKAAQKECAIECwIABQKABQJAAgIgAYI/AYIAAYIfAwIQBwIAAYIACQIAAgICAv4DA/wDA/QDAvQHBPwHAQQGBgQEARwEBgAEAQAMEwAAAhwAXQAAAhwAKwAAAwABCwAAAwAIBQAEBAICAf4DAgIBAQIAAQMABAAAAR4ADQYAAR4AAwAAAQAEAf8HCQAEAgAGCgQGAgQHAYAHAQAGAwACBQAEBQAIBQAEBAACAYADAgABEwAAAgABAYADBAACAQAGBAAEAQAMBAAIBQAEBAACAf8DAf4/Af4RAf4BCgAAAh4ABQYAAwYQAf8/AQIgAf4/Af4gAf5gA/5AAv7AAf6AAwKAAQKECAIECwIABQKABQJAAgIgAYI/AYIAAYIfAQIXAgIQBgIAAoIACQIAAwICAQYCBgQCBQQGAfwHAQAGDQAEAQAMFAAAAR8AXAAAAhwALAAAAwABCwAAAgAIAQAMBQAEBAICAf4DAgIBAQIAAQMABAAAAR4ADQYAAR4AAwAAAQAEAf8HCwAECgQEAgQFAYAHAQAGAwACBQAEBQAIBQAEBAACAYADAgABEwAAAgABAYADBAACAQAGBAAEAQAMAwAIAQAMBQAEBAACAf8DAf4/Af4BCwAAAh4ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLABAKAAQKECAIECwIABQKABQJAAgIgAYI/AYIAAYIfAQIXAgIQBQIAAoIACgIAAwICAQYCBgQCBQQGAfwHAQAGDQAEAQAMFAAAAh8AWwAAAhwALAAAAwABCwAAAgAIAQAMBQAEBAICAf4DAgIBAQIAAQMAAwAAAQEAAR8AAgcACwYAAR8AAwAAAQAEAf8HCwAECgQEAgQFAYAHAQAGAgACAQAGBAAEAQAMBQAIBQAEBAACAYADAgABEwAAAgABAYADBAACAQAGBAAEAQAMAwAIAQAMBQAEBAACAf8DAYABAQABCwAAAh4ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLABAKACQIEDAIABAKAAQLABAJAAgIgAYI/AYIAAYIfAQIXAgIQBAIAAoIADgIAAQYAAgQABgQCAwQGAfwHDgAEFQAAAhwAWwAAARwALQAAAwABCwAAAgAIAQAMBQAEBAICAf4DAgIBAQIAAQMAAgAAAgEAAR8AAgcACwYAAR8AAwAAAQAEAf8HCwAECgQEAgQFAYAHAQAGAgACAQAGBAAEAQAMBQAIBQAEBAACAYADAgABEwAAAgABAYADBAACAQAGBQAEAwAIAQAMBQAEBAACAf8DAgABCwAAAh4ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLAAwKAAQKECQIEDAIABAKAAQLABAJAAgIgAYI/AYIAAYIfAQIXAgIQAwIAAoIADwIAAQYAAgQABgQCAwQGAfwHDgAEFgAAAhwAWQAAAhwALQAAAwABCwAAAgAIAQAMBQAEBAICAf4DAgIBAQIAAQMAAgAAAgEAAR8AAQcADAYAAR4AAwAAAQAEAf8HCwAECgQEAgQFAYAHAQAGAgACAQAGBAAEAQAMBQAIBQAEBAACAYADAgABEwAAAgABAYADBQACBQAEAwAIAQAMBQAEBAACAf8DAgABCwAAAh4ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLAAwKAAQKECAIEDQIABAKAAQLABAJAAgIgAYI/AYIAAYIfAQIXAgIQAgIAAoIAEAIAAQYAAgQABgQCAwQGAfwHDgAEFgAAAhwAWQAAARwALgAAAwABCwAAAgAIBQAEAQAGBAICAf4DAgIBAQIAAQMAAgAAAgEAAR8AAQcADAYAAR4AAwAAAQAEAf8HCwAECgQEAQQFARwFAf4HAQAGAgACBQAEBgAIAQAMBAAEBAACAf4DAgABEwAAAgABAf4DBQACBQAEAQAMAgAIBgAEBAACAf8DAgABCwAAAh4ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLAAwKAAQKECAIEDQIABAKAAQLABAJAAgIgAf4/Af4AAf4fAQIXAgIQAgIAAoIAEAIAAQYAAgQABgQCAwQGAfwHDgAEFwAAARwAWAAAAh8ALgAAAwABCwAAAgAIBQAEAQAGBAICAf4DAgIBAQIAAQMAAQAAAgEAAQMAAR8AAQcADAYAAR4AAwAAAQAEAf8HCwAECgQEAQQFARwFAf4HAQAGAgACBQAEBgAIAQAMBAAEBAACAf4DAgABEwAAAgABAf4DBQACBQAEAQAMAgAIBQAEAQAGBAACAf8DAgABCwAAAh8ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLAAwKAAQKECAIEDQIABAKAAQLABAJAAgIgAf4/AQIAAf4fAwIQAQIAAoIAEQIAAQYAAgQABgQCAwQGAfwHDgAEFwAAAhwAVwAAAhwAEgAAAQAIAgAMGQAAAwABCwAAAQAIAQAMBQAEAQAGBAICAf4DAgIBAQIAAQMAAQEAAwMAAR8AAQcADAYAAR4AAwAAAQAEAf8HCwAEChwEAhwFAf4HAQAGAgACBAAEAQAMBgAIAQAMBAAEBAACAf4DAgABEwAAAgABAf4DBQACBQAEAQAMAQAIAQAMBQAEAQAGBAACAf8DAgABCwAAAh8ABQYAAwYQAf8/AQIgAf4/AQIgAQJgAwJAAgLAAwKAAQKECAIEBgIABw4ABA6AAQ7ABA5AAgIgAf4/AQIAAf4fAwIQAoIAEgIAAQYAAgQABgQCAwQGAfwHDgAEGAAAAhwAVQAAAhwAEAAAAQAQAgAYAgAIAQAMGQAAAwABCwAAAQAIAQAMBQAEAQAGBAICAf4DAgIBAQIAAgMAAQIAAQMAAQEAAR8AAQcADAYAAR4AAwAAAQAEAf8HFQAEAgAFAf4HAQAGAgACBAAEAQAMBwAIBAAEAQAGAwACAf4DAgABEwAAAgABAf4DBQACBQAEAQAMAQAIAQAMBQAEAQAGBAACAf8DAgABCwAAAh4ABQYAAwYQAf8/AQIwAf4/AQI0AQJ8AgJsAQJMAgL8AQLMAQLcAQKcAgK0AQLkAQJkAQJEAQLEAv6HA/4HAf7/A/4FAjqEATrEATpEATpkATrkAjq0ATqcATrcATrMATr8ATp8ATpMATpsAT5sAQJ8AQI0Af4/AQIQAf4fAgIQAQIRAYIBEwIAAQYAAgQABgQCAgQGAQQOAfwfAQAMDQAEGAAAAhwAVQAAAhwADgAAAgAwAQAQAwAYAfAPAQAMGQAAAwABCwAAAQAIAQAMBQAEAQACBAICAf4DAgIBAQIABAMAAQEAAR8ADQYAAR8AAwAAAQAEAf8HFQAEAgAFAf4HAQAGAgACBAAECAAIBAAEAQAGAwACAf4DAgABEwAAAgABAf4DBQACBgAEAQAIAQAMBQAEAQAGBAACAf8DAgABCwAAAh4AAwYAAQYQBOb/Af8/AQIwAv4/A/5/AYJ/CoL/Fv7/Bf5/Av4/AQIQAf4fAQIQAgIREgIAAgIBAQYDAgQDAQQCBAQGBAQOAfwfBAAMAQAEBQAGAgAHAgAFGQAAARwAVQAAARwACwAAAgBgAQAgAwAwAQAQATAYAvAfAfAPAgAMGAAAAwABCwAAAQAIAQAMBQAEAQACBAICAf4DAQYBAf4BAQYABAcAAQYAAR8ADQYAAR8AAwYAAQYEAf8HFQYEAgYFAf4HAQYGAgYCBAYECAYIAQYMAwYEAQYGAwYCAf4DAgADBAACBwAGCAAEAgAFAf4HAgAGAQAOAgACBgAEAQAIAQAMBQAEBQACAf8DAgABCwAAAh4AAwYAAQYQBOb/Af8/AwIgAQJgAQJAAf5AAYJAAYLABIKABYIAAf4AHQIAAf4fAQIQAQIRAQIQEgIAAgIBAQYDAgQDAQQCAvwHAhwGBBwOAfwPAQAMBAAEBAAGAQAHBAAFGQAAAhwAUwAAAhwACQAAAQBAAwBgAQAgAgAwAfA/AvAfAgAQAfAfAQAIAQAMGAAAAwABCwAAAQAIBgAEAQACBAICAYIDAQYBAf4BAQYABQcAEgYAAQYEGv8HAv8DBP8HCIcPAf8PAf8HA4cHA4cDAf8DBoADAYAHA/4HCIAHBv4HAgAGAQAOAgACBgAEAQAIBgAEBQACAf8DAgABCwAAAh4ABQYAAwYQBP8/A/9/AYd/Cof/B///D/7/BP5/Bf4/AT4RAgIQCAIACgYAAgYBBP4DBP4HBv4PC/4HAgAFGgAAAh8AUgAAARwABwAAAwBgAQBAAwBgA/A/AQAgAQAwAwAQAQAYAfAPAgAMFwAAAwABCwAAAQAIBgAEAQACBAICAYIDAQYBAYYBAQYABQcAEgYAFwYEAgYFAgYHAQYDAQYCAwYGAQYEBAYMAQYIBAYMAQYEAwYGAQYCAgYDAYcDAgQDBAQCAQQGAxwGAwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAgACBQAEAQAMAQAIBgAEBQACAf8DAgABCwAAAh4ABQYAAwYQAQYyAwQiAQZiAQRiAgRCAQbCAQTCBASCAQQCAQYCBwQCAQQAAQcABAQABgQEAQSEAQaEAgKEAQLEAQJEAgJAAQ5gAYYjAYYnAcYnAf4nAf43AX4RAgIQCAIAAQYACQQAAgQBAf4DAwACBQAGAwAOAQAMCwAEAwAFGgAAAh8AUQAAAhwABQAAAgAgAQBgAQAgAgBgBPB/AwAgAQAwBAAQAfAfAQAIAQAMFwAAAwABCwAAAQAIBgAEAQACBAICAYIDAQYBAYYBAQYABQcAEgYAFwYEAgYFAgYHAQYDAQYCAwYGAQYEAwYMAQYIAQYYAQYIAwYMAQYEAwYGAgYCAQYDAYcDAgQDBAQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAgACBQAEAQAMAQAIAQAMBQAEBQACAf8DAgABCwAAAh4ABQYAAwYQAQYyAgQiAQQjAQZjAwRDAQbDBQSCAQQCAQYDBAQDAwQCAQQAAQcABAQABQQEAQQGAQSGAQaGAQKGAgKEAQLEAgJAAY5AAYZjAcYjAcYvAY4vAf43AQ4QAgIQCAIAAQYACAQAAv4BAYQBAf4DAwACAQAGBAAEBAAICwAAAwABGwAAARwAUQAAAhwAAwAAAwAwAwAgAvA/AfB/AgBAAQBgBAAgBAAQAfAfAfAPAQAMFwAAAwABCwAAAQAIAQAMBQAEAQACBAICAYIDAQYBAYYBAQYAAQcAAgYAAQcAHgYAEAYMCQYAAQYIAQYYAQYIBwYAAwYCAYcDBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACAQAGBQAEAQAMAQAIAQAMBQAEBQACAf8DAgABCwAAAh4ACAYAAQYCAQQCAQQDAQQBAQYBAwQBAQYBAQQDAwQCAgQDAQYBBAIBAgIDAQICAQQAAQcABAQAAwQEAQQGAwQCAQYCAQICAQIGAgIEAgIAAY4AAY4DAc4HAY4PAQ4PAf4GAQYACgIAAQYACAQAAf4BAv4/Af4DAwACAQAGBAAEBAAICwAAAwABGwAAAhwAUAAAARwAAQAAAQAYBQAQA/A/AeA/AQAAAwBAAQBgBAAgAQAwBAAQAfAPAgAMFgAAAwABCwAAAQAIAQAMBQAEAQACBAICAYIDAQYBAYYBAQYAAQcARAYAAwYCAYcDBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACAQAGBQAEAQAMAQAIAQAMBQAEBQACAf8DAgABCwAAAh8ACAYAAQYCAQQDAgQBAQYBAwQBAQYBAQIBAQIDAgICCAIBAQIDAQICAQQAAQcABAQAAgQEAQQGBAQCAQYCAgICAQIGAQIEAwIAAgICAQIDAQICDAIAAQYACAQAAQQQATQRAfwBAf4DBAACBAAEAQAMAwAICwAAAwABHAAAARwATwAAAR8AARwIAwAYAgAQA/AfBAAAAwBAAQBgBAAgAQAwBAAQAfAfAQAIAQAMFgAAAwABCwAAAQAIAQAMBQAEAQACBAICAYIDAQYBAYYBAQYAAQcARAYAAwYCAYcDBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACAQAGBQAEAgAIAQAMBQAEBQACAf8DAgABCwAAAh8ACAYAAQYDAwQBAQYBAwQBAQYBAgIBAgIDCQIBAQIDAQQAAQcABAQAAQQEAQQGBQQCAQYCAwICAQIGAwIAAgYADgIAAQYACAQAAQQZAR4RAT4BAf4DBAACBAAEAQAMAwAICwAAAwABHAAAAhwATgAAAh8IAgAIAfAPAvAfCAAAAgBAAQBgBAAgAQAwBAAQAfAfAfAPAgAMFQAAAwABCwAAAQAIAQAMBQAEAQACBAICAYIDAQYBAYYBAQYAAQcAQwYAAQcAAQcCAgYCAYcDBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACAQAGBQAEAgAIAQAMBQAEBQACAf8DAgABCwAAAh4ACAYAAQYBAwQBAQYBAoQBAQYBCQIBAoIBBAIBAQQAAQcABAQAAQQGBQQCAQQDAQYCBAICAgIACAYACQIAAQYABwQAAQQIAQQJAgYBAf4DBAACBAAEAQAMAwAICwAAAwABHAAAAhwATgAAARwIAQAIA/APCgAAAwBAAQBgBAAgBQAQAfAPAQAIAQAMFQAAAwABCwAAAgAIBQAEAQACBAICAYIDAQYBAYYBAQYAAQcAQwYAAQcAAQcCAgYCAYcDBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACBQAEAQAMAwAIBQAEAQAGBAACAf8DAgABCwAAAh4ACAYAAQYBAgQBAYQBAYYAAoQAAYYAAYIBBQIBAoIBA4IAAoIBAgIBAQQAAQcABAQABAQCAQQDAgQBAQYBAQIDAwICAgIACQYACAIAAQYABwQAAQQJAwQBAf4DBAACBQAEAwAICwAAAwABHQAAAhwATQAAARwAAwAICwAAAwBAAQBgBAAgBQAQAvAPAQAMFQAAAwABCwAAAgAIBQAEAQAGBAICAYIDAQYBAf4BAQYAAQcAEwYAAh8ABx4AAR8ACB4AAR8ADgYAAR8ABx4AAh8ABB4AAh8AAh8CAQcCAYcDBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACBQAEAQAMAwAIBQAEAQAGBAACAf8DAgABCwAAAh4ACAYAAQYBAQQBAYQBAYQAAYYAAYQAAYYAAoIAAYIBBAIBBoIAAoIBAQIBAQQAAQcABAQAAwQCAQQDAwQBAQYBAQIBAQIDAgICAgIACQYACAIAAQYABgQAAgQMAQQAAgQBAf4DBAACBQAEAwAICwAAAwABHgAAARwATQAAARwAAwAIDAAAAgBAAQBgBAAgAQAwBAAQAQAYAfAPAgAMFAAAAwABCwAAAgAIAQAMBAAEAQAGBAICAf4DAQYBAf4BAQYAAQcABAYAAR8ADgYAAh8ABx4AAR8ACB4AAR8AAQYAAR8ACgYAAR8AAQYAAR8ABx4AAh8ABh4AAh8CAQYCAf8DBgQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACBQAEAQAMAwAIAQAMBAAEAQAGBAACAf8DAgABCwAAAh4ACAYAAQYBAYQBAoQAAYYAAYIAAYYAAoIAAYIBAwIBAYIBB4IAAYIBAQIBAQQAAQcABAQAAgQCAQQDBAQBAQYBAgIBAQIDAQICAgIACQYACAIAAQYABgQAAQQEAgQAAgQBAf4DBAACBQAEAwAICwAAAwABHgAAARwATAAAAhwAAQAAAwAICwAAAgBAAQBgBAAgAQAwBAAQAQAYAfAPAQAIAQAMFAAAAwABCwAAAgAIAQAMBAAEAQAGBAICAf4DAQIBAYIBAQIAAQcABAAAAR8ADQYAAR8AFAAAAR4ACgYAAR4AEQAAAwACAf8DAYQDBQQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACBQAEAQAMAwAIAQAMBAAEAQAGBAACAf8DAgABCwAAAh4ACAYAAQYBAYQBAoQAAYYABYIAAYIBAQIBAYIBCYIAAYIBAQQAAQcABAQAAQQCAgQDBAQBAQYBAgIBAQIDAQICAQIACgYACAIAAQYABQQAAQQEAwQAAgQBAf4DBAACBQAEAwAICwAAAwABHgAAAhwASwAAAhwAAQAAAwAIDAAAAQBAAQBgBAAgAQAwBQAQAQAYAfAPAQAMFAAAAwABCwAAAgAIAQAMBAAEAQAGBAICAf4DAQIBAYIBAQIAAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AEQAAAwACAf8DAQQDBQQCBwQGBgQEARwEAQAEAgAFAf4HAgAGAQAOAQACBQAEBAAIAQAMBQAEBAACAf8DAgABCwAAAh4ACAYAAYYBA4QAAYYABoIAAYIBCoIAAYIBAQQAAQcABAQAAQQCAQQDBQQBAQYBAwIBAQIDAQIACQYACQIAAQYABAQAAQQCAQQGAwQAAgQBAf4DBAACBQAEAQAMAgAICwAAAwABHwAAAh8ASgAAAhwAAQAAAwAIDAAAAQBAAQBgBQAgBQAQAQAYAfAPAgAMEwAAAwABCwAAAgAIAQAMBQAEBAICAf4DAf4BAf4/AcIBAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AEQAAAgACAf4DAf8/Afw/AvwDA/QDAvQHBPwHAQQGBwQEAQAEAgAFAf4HAgAGAQAOAQACBQAEBAAIAQAMBQAEBAACAf8DAgABCwAAAh4ACAYAAYYAA4QAAYIAAcIAC4IAAcIABYIAAQQAAQcABAQAAQQDBgQBAQYBAwIBAQIDAQIACQYACQIAAQYABAQAAQQCBAQAAgQBAf4DBAACBQAEAQAMAgAICwAAAwABHwAAAh8ASgAAAhwAAgAAAwAICwAAAgBAAQBgBAAgAQAwBQAQAfAPAQAIAQAMEwAAAwABCwAAAgAIAQAMBQAEBAICAf4DAf4BAf4/AfoBAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AEQAAAgACAfwDAf8/Afw/ATwCBBwCBQQGAfwHAQAGCAAEAgAFAYAHAgAGAQAOAQACBQAEBQAIBQAEBAACAf8DAgABCwAAAh8ACAYAAYYAAoQAAYYAAcIAAUIAAcIACYIAAcIAAUIAAcIABIIAAQQAAQcABAQABgQBAYQBAQYBBAIBAQIACQYACQIAAQYAAwQAAgQCBAQAAgQBAf4DBAACAQAGBAAEAQAMAgAICwAAAwABIAAAARwASgAAAhwAAgAAAwAIDAAAAQBAAQBgBAAgAQAwBQAQAQAYAfAPAgAMEgAAAwABCwAAAwAIBQAEBAICAf4DAQIBAQIRAT4AAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AEQAAAwACAQcSATwTATwCARwCAhQCARwCBRwGAfwHAQAGCAAEAgAFAYAHAgAGAQAOAQACBQAEBQAIBQAEBAACAf8DAgABCwAAAh8ACAYAAYYAAoQAAYYAAcIAAkIAAcIAB4IAAcIAAkIAAcIABIIAAQQAAQcABAQABQQBAoQBAYYBBAIBCgYACQIAAQYAAwQAAQQCBQQAAgQBAf4DBAACAQAGBAAEAQAMAgAICwAAAwABIAAAAhwASQAAARwABAAAAgAIDAAAAQBAAQBgBQAgAQAwBAAQAQAYAfAPAQAIAQAMEgAAAwABCwAAAwAIBQAEBAICAf4DAQIBAQIJAQYAAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AFAAAAQcYAQQZARwAARwCAhQCAxwCAxwGAfwHCQAEAgAFAYAHAgAGAQACAQAGBAAEAQAMBQAIBQAEBAACAf8DAgABCwAAAh4ABwYAAR4AAZ4AApwAAd4AA0oAAcoABYoAAoIAAcIAA0IAAcIAA5oAARwAAR8AARwAAwQABAQBAYQBAoQAAYYBBAIBCgYACQIAAQYAAgQAAQQDBgQAAgQBAf4DBAACAQAGBAAEAQAMAgAICwAAAwABIQAAARwASQAAARwABAAAAwAIDAAAAQBABQAgAQAwBQAQAvAPAQAMEgAAAwABCwAAAwAIBQAEBAICAf4DAQIBAQIJAQIAAQcABAAAAR4ADQYAAR4AFAAAAR8ACgYAAR8AFAAAAQcIAQQJAQQAAxwCAQQCAhwCAxwGAfwHCQAEAgAFAYAHAgAGAQACAQAGBAAEAQAMBQAIBQAEBAACAf8DAgABCwAAAh4ABwYAAR4AAp8AAZ4AAd4AA0oAAUsAAY8AAY4AAooAA58ABF8AAd8AA58AAh8AARwAAwQABAQBAYQBAoQAAYYAAYIBAwIBCQYACgIAAQYAAQQAAgQBBgQAAgQBAf4DBAACAQAGBQAEAgAICwAAAwABIQAAAhwASAAAAR8ABAAAAwAIDAAAAQBAAQBgBQAgAQAwBAAQAQAYAfAPAgAMEQAAAwABCwAAAwAIBQAEBAICAf4DAQIBAQIJAQIAAQcABAAAAR4ADQYAAR8AFAAAAR4ACgYAAR4AFAAAAQcIAQQJAQQABAQCAhwCAxwGAfwHCQAEAgAFAYAHAgAGAQACAQAGBAAEAQAMBQAIBQAEBAACAf8DAgABCwAAAh4ABwYAAR8AAZ8AAoAAAcAAA0AAAcAABIAAAZ8AApAAAdAAAlgAAVAAAdAAA5gAARgAAR8AARwAAwQABAQBAYQBAoQAAYYBBAIBCQYACgIAAQYAAQQAAQQBBwQAAgQBAf4DBQACBQAEAgAICwAAAwABIQAAAhwASAAAAR8ABQAAAwAICwAAAQBAAQBgBQAgBQAQAQAYAfAPAQAIAQAMEQAAAwABCwAAAwAIAQAMBAAEBAICAf4DAQIBAQINAQIAAQcABAAAAR8ADQYAAR4AFAAAAR4ACgYAAR4AFAAAAQcMAQQMAQQABAQCAhwCAxwGAfwHCQAEAgAFAYAHAgAGAQACBQAEBgAIAQAMBAAEBAACAf8DAgABCwAAAh4ABwYAAR8AAZ8AA4AAAcAAAUAAAsAABIAAAZ8AApAAAdAAAlAAAdAAAZAAA5gAARgAAR8AARwAAwQABQQBAoQBAQYBBAIBCQYACgIAAQYAAQQBCAQAAgQBAf4DBQACBQAEAQAMAQAICwAAAwABIgAAAhwARwAAARwABQAAAwAIDAAAAQBgBQAgAQAwBQAQAQAIAfAPAQAMAQAIEAAAAwABCwAAAwAIAQAMBAAEBAICAf4DAQIBAQIFAQIAAQcABAAAAR8ADQYAAR4AFAAAAR4ACgYAAR4AFAAAAQcEAQQEAQQABAQCAgwCAgwGAQQGAfwHCQAEAgAFAYAHAgAGAQACBQAEBgAIAQAMBAAEBAACAf8DAgABCwAAAh4ABwYAAR4AAZ4ABIAAAcAABoAAAZ8AA5AAAtAAAvAAA5gAARgAAR8AARwAAwQABwQBAQYBAwIBAQYBCQYACgIAAQYBAQQBCAQAAgQBAf4DBQACBQAEAQAMAQAICwAAAwABIwAAARwARgAAAhwABQAAAwAIDAAAAQBABQAgAQAwBQAQAQAYAfAPAQAIAQAMEAAAAwABCwAAAwAIAQAMBAAEBAICAf4DAQIBAQIFAQIAAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AFAAAAQcEAQQEAQQABAQCAgwCAgwGAQQGAfwHCQAEAgAFAf4HAgAGAQACBAAEAQAMBgAIAQAMBAAEBAACAf8DAgABCwAAAh4ABwYAAR4AAZ4AC4AAAZ8AA5AAAvAAAtAAAfsAApsAARsAAh8AAwQABwQBAQYBAwIBAQYBCQYACgIAAYYBCQQAAgQBAf4DBQACBQAEAQAMAQAICwAAAwABIwAAAhwARQAAAhwABgAAAwAIDAAAAQBgBAAgAQAwBQAQAQAYAvAPAQAMEAAAAwABCwAABAAIBAAEAQIGAwICAf4DAQIBAQIFAQIAAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AFAAAAQcEAQQEAQQABAQCAgwCAwwGAfwHCQAEAgAFAf4HAgAGAQACBAAEAQAMBwAIBAAEAQAGAwACAf8DAgABCwAAAh4ABwYAAR4AAZ4AC4AAAZ8AA5AAAfAAA9AAAfsAApsAARsAAR8AAQcAAwQABwQBAQYBBAIBBAIABAYACgIAAYIAAYYACQQAAgQBAf4DBQACBQAEAQAMAQAICwAAAwABIwAAAhwARQAAAhwABgAAAwAIDAAABgAgBQAQAQAYAQAIAfAPAgAMDwAAAwABCwAAAwAIAUAIBGAEAQIGAwICAf4DAQIBAQIDAQICAQcABAAAAR4ADQYAAR4AFAAAAR4ACgYAAR4AFAAAAQcGAQQGAQQABAQCAgwCAQwGAgQGAfwHCQAEAgAFAf4HAgAGAQACBAAECAAIBAAEAQAGAQACAgADAf8DDQABAh8BBwYBAR8BAZ8BC4ABAZ8BA5ABAvABAtABAfsBApsBARsBAR8BAQcBAQQBAgQAAQQDBgQBAQYBAwIBAQIDEgIAAYIAAQYACQQAAgQBAf4DBQACBgAEAQAICwAAAwABCgAAAwAYAQAQAwAwAQAgAwBgAQBAAgDAAgBAAwBgAQAgAwAwAQAQAgAYAR8IAR8ARAAAAhwABwAAAwAICwAABgAgAQAwBQAQAQAIAfAPAQAIAQAMDwAAAwABCgAAAUAABHAIAzgEAXgEAXoGA3oCAf4DAXoBAQIDAQICAQcABAAAAR4ADQYAAR4AFAAAAR8ACgYAAR8AFAAAAQcCAQQCAQQAAQQCAvwDAxwCAxwGAfwHCQAEAgAFAf4HAgAGAQACBAAECAAIAQAMAwAEAQAGAQACAgADAf8DDQABAh8BBwYBAR8BAZ8BC4ABAZ8BBJABA/ABAfsBApsBARsBAR8BAQcBAQQBAgQAAQQDBgQBAQYBAwIBAQIDEQIAAYIAAQIAAQYACQQAAgQBAf4DBQACBgAEAQAICwAAAwABCQAAAQAIAwAYAQAQAwAwAgAgAwBgAQBAAQDAAQBAAQBgBAAgAQAwAwAQAQAYAQAIAR8IAR8ARAAAAhwABwAAAwAIDAAABQAgAQAwBQAQAQAYAvAPAQAMDwAAAgABAv4BBf4DBP4HBv4PBP4HBP4DAn4BAX4CAX8ABAAAAR4ADQYAAR8AFAAAAR8ACgYAAR8AFAAAAgcCAQcAAQcCAv8DARcCAh8CAx8GDf8HAv4HAf4DBP4HAf4PB4IPAf4PBP4HA/4DAf8HD/8DB4cDGf8DAv8HCgQDAQYDCgIDAf4HAf8HCAcAAocACwcAAgcBAf8DBQACBgAEAQAICwAAAwABCQAAAQAIAwAYAQAQBAAwAQAgAwBgAQBAAQDAAQBAAQBgAwAgAQAwBAAQAQAYAgAIARwARAAAARwACAAAAwAIDAAABQAgAQAwBgAQAQAIAfAPAQAIAQAMDgAABAABAQADAwACAQAGBAAEAQAMAQAIBAAMAQAEAwAGAQACAwADAgABAQACAX8ABAAAAR4ADQYAAx8ABx4AAh8ABx4AAh8AEgYAAR8ACB4AAR8ABB4AAh4CAR4AAR4CAR8CBB4CAx4GAR4EAR8EAR8GBx4GAR8HAR8FAf8HAf4HAQIHAQIDBAIHBAIPAQILBAIPAv4HAoIHAoIDAf4DAf4HAgADCwACCwYCFAACAwMCAf4DAfwDAQQDCQQBAQYBCgIBAf4HAf8HAwQAAQYAAwQAAQYAAYQABQQAAQYABgQAAgQBAf8DBQACBQAEAQAMAQAICwAAAwABCQAAAQAIAQAYBOAfBOA/BOB/AeD/AeB/BeA/BOAfAuAPAQAIAhwAQwAAARwACQAAAwAICwAABgAgAQAwBQAQAQAYAfAPAQAIAQAMDgAAAgABAgADAgACAwAGAQAEAwAMAQAIAQAYAQAIAwAMAQAEAwAGAQACAwADAgABAQADAX8ABAAAAR4AQgYAAgYCCgYAAQYEAQYGCAYCAQYDAQYFAQcDAQYDAgIDAwIHAQIEAgIMAQIPAQIJAQIbAQILAwINAQIFA4IHA4IDAf4DAgADCwACCwYCFwACAv4DCgQDAQYDCwIDAQcDAwQAAQYAAwQAAYYAAYQABQQAAQYABgQAAgQBAf8DBQACBQAEAQAMAQAICwAAAwABCQAAAQAIAQAYAeAfAwAQBAAgAQBgBABACwAAAgAIAhwAQwAAARwACQAAAwAIDAAABQAgAQAwBQAQAQAYAQAIAfAPAgAMGgAAAQAIAQAYAQAIDQAAAQABAX8ABAAAAR8AQgYAAQYDAQYBCgYAAQYEAQYGCQYCAQYGAQcDAQYBAgIDAgIBAQIDAwIAAQIDAQIJAQIbAQILBAIBAYIDA4IBAoIDAf4DLwACAf4DAT4DAQQCCQQAAQYACAIAAwIDAQcDAwQAAQYAAgQAAYQAAYYABgQABwYAAQYBAQQBAf8DBAACAQAGBQAEAQAMAQAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwAwAgAQBgBABACwAAAgAIAQAAAhwAQgAAARwACgAAAwAICwAABgAgBgAQAQAIAfAPAQAIAQAMKgAAAQABAX8ABAAAAR8AQgYAAgYBCgYAAQYGCgYCAQYGAQcDAQYBAQIDAQIAAQIDAQIBAQIDAwIAAQIDAQIBAgIDBAIBAYIDA4IBAoIHAf4HBgAEAwAGIwACAwAGAf4HAQQHAQQGCAQAAQQDAQYDCAIDAgIBAQIDAQcDAwQAAQYAAgQAAYQAAYYADQIAAQIBAQQBAf8DBAACAQAGBQAEAQAMAQAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgBABACwAAAgAIAQAAAhwAQQAAAh8ACgAAAwAIDAAAAQBgBAAgAQAwBQAQAQAYAvAPAQAMKgAAAQABAX8ABAAAAR4AQgYAAgYBCgYADAYCAQcDAQYBAQIDAQIAAQIDAQIBAQIDAwIAAQIDAQIBAgIDBAIBAYIDA4IBAoIHAf4HEQAEBAAGCgACBAAGDAAEAYQHAgQHCAQDAQQBAQYBCgIBAQIDAQcDAwQAAQYAAQQAAoQAAQYADQIAAQIBAQQBAf8DBAACAQAGBQAEAgAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgBABACwAAAgAIAgAAARwAQQAAAh8ACgAAAwAIDAAAAQBgBQAgAQAwBAAQAQAYAQAIAfAPAgAMKQAAAQABAX8ABAAAAR4AQgYAAgYBCgYADAYCAQcDAQYBAQIDAQIAAQIDAgIBAQIDAgIAAQIDAQIBAgIDBAIBAYIDA4IBAoIHAf4HLwAEAYQHAgQHCQQBAQYBBgIBBQIDAQcDAwQAAQYAAQQAAYQAAQQADgIAAQIBAQQBAf8DBAACAQAGBQAEAgAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIAgAAAhwAQAAAAhwACwAAAwAICwAAAQBAAQBgBAAgAQAwBQAQAQAYAfAPAQAIAQAMKQAAAQABAX8AAUAAAwAAAR4AQgYAAgYBCgYADAYCAQcDAQYBAQIDAQIAAQIDAgIBAQIDAgIAAQIDAQIBAgIDAwIBAYIBAYIDA4IBAoIFAYIHKAAEBwIEAYYHAQQHAQQFBQQBBAQDAQYDBgIDBAIAAQIDAQcDAwQAAQYAAoQAAQYADgIAAQIBAQQBAf8DBAACBQAEAQAMAgAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIAwAAARwAQAAAAhwACwAAAwAIDAAAAQBgBQAgAQAwBQAQAQAIAfAPAgAMKAAAAYABAT8AAXAAAwAAAR4AQgYAAgYBCgYABgYCAQYDBQYCAQcDAQYBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAgIBAgIDAwIBAoIDA4IBAoINAYIPAgAIAgAMJAAEBwIEAYYPAgQPBgQDAwQAAQYACgIAAQIDAQcDAwQAAYYAAYQAAQYADwIAAQIBAQQBAf8DBAACBQAEAQAMAgAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIAwAAAhwAPwAAAhwADAAAAgAIDAAAAQBAAQBgBQAgBQAQAQAYAfAPAQAIAQAMKAAAAYAAAR8AAXAAAwAAAR4AQgYAAgYBCgYABQYCAgYDBQYCAQcDAQYBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAoIDA4IBAoINAYIPBgAIAwAMHwAEAQIEAwIMAwIIAYYPAgQPCQQDAQYDBAIDBgIAAQIDAQcDAwQAAYYAAQIAAQYADwIAAQIBAQQBAf8DBAACBQAEAQAMAgAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIAwAAAh8APwAAAhwADAAAAwAICwAAAQBAAQBgBQAgAQAwBQAQAfAPAQAIAQAMKAAAAYAAAR8AAXAAAwAAAR4AQgYAAoYBCgYADAYCAQcDAQYBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAoIDA4IBAoINAYIPDQAIBAAMDwAEBQAMAwAIBwIIAYYPAQQPAQQNCQQBAQYBBAIBBwIDAQcDAgQAAYQAAYYAEQIAAQIBAQQBAf8DBAACBQAEAQAMAgAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIBAAAAR8AARwAPgAAARwADQAAAwAIDAAAAQBAAQBgBAAgAgAwBAAQAQAYAfAPAgAMJwAAAYAAAR8AAXAAAUAAAgAAAR4AQQYAAR4AAZ4AAY4ABQ4AAh4AAwYAAQ4GCA4CAh4CAR4GAR8DARYBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAoIDAoIBAoIJAYINAYIPEwAIBAAMAwAEBAAMCgAIBwIIAYYPAQQPAgQLCAQDAQYDAwIDBwIBAQIDAQcDAgQAAYQAAQYAEQIAAQIBAQQBAf8DBAACBQAEAwAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIBAAAAhwAPgAAARwADgAAAwAICwAAAgBABQAgAQAwBAAQAQAYAfAPAQAIAQAMJwAAAYAAAQ8AATgAAWAAAgAAAR8AQQYAAR4AAp8ABQ4AAg8AAw4AAQ4EAQ4GAg4CAg8CAw4CAh4CAR8GAR8DAR4BAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAoIDAoIBAoIZAYIJAYIPKAAIBwIIAYYPAQQLAgQYCAQAAQYAAwIACAIDAQcDAQQAAYQBAYQAEgIAAQIBAQQBAf8DBAACBQAEAwAICwAAAwABCQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIBQAAARwAPgAAARwADgAAAwAIDAAAAQBAAQBgBQAgBQAQAvAPAQAMJwAAAYAAAY8AATgAAWAAAgAAAR4ADgYAAh8ACB4AAh8ACB4AAR8ACB4AAh8ACB4AAR8ADAYAAoYACgYAAQYEAQYGCQYCAQYGAQcDAQYBAQIDAQIAAQIDAgIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAYIBAYIDAoIBAoIJAYINAYIPEQAIBQAMAgAEBAAMDAAIAR4IBgIIAf4PAQQPAgQLCAQDAQYDCwIDAQcDAgQBAQYAEgIAAQIBAQQBAf8DBAACBQAEAwAICwAAAwABCQAAAgAIAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIBQAAAhwAPQAAARwADwAAAgAIDAAAAgBABQAgAQAwBAAQAQAYAfAPAgAMJgAAAYAAAY8AATgAAWAAAgAAAR4ADgYAAh8ACB4AAh8ACB4AAR8ACB4AAh8ACB4AAR8AAwYAAR8ACAYAAoYACgYAAgYEAQYGBwYCAQYGAQYEAQcDAQYBAQIDAgIAAQIDAQIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAYIBAYIDA4IBAoINAYIPCwAIBAAMDwAEBAAMBgAIAR4IBgIIAf4PAQQPAQQNCQQBAQYBCgIBAQIDAQcDAQQBAQQAAQYAEgIAAQIBAQQBAf8DBAACBQAEAwAICwAAAwABCQAAAgAIAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIBQAAAhwAPQAAARwADwAAAwAICwAAAgBAAQBgBAAgAQAwBQAQAvAPAQAMJwAAAY8AAXgAAWAAAgAAAR4ADgYAKwAAAR4ACAYAAYYAAYQACgIAAgIEAQIGBgICAQYCAQQGAQQEAQcDAQIBAQIDAgIAAQIDAQIBAQIDAQIAAQIDAQIBAQIDAQIAAQIDAwIBAYIBAYIDA4IBAoINAf4PAwAIAwAMIAAEAgAMAR4MBgIIAf4PAQQPAQQNCQQBAQYBCgIBAQIDARcDAQQBAQQAAQYAEgIAAQIBAQQBAf8DAwACAQAGBAAEAQAMAwAICwAAAwABCQAAAgAIAeAfBAAQBAAgAQBgAwBACwAAAgAIBgAAAhwAPAAAARwADwAAAwAIDAAAAgBAAQBgBAAgBQAQAQAYAfAPAgAMJgAAAY8AAXgAAwAAAR4ADgYAKwAAAR4ACAYAAYYAAYQACgIAAwIEAQIGBQICAQQGAgQEAQcDAQIBAQIDAgIAAQIDAQIBAwIDAQIBAQIDAQIAAQIDBAIBAYIDA4IBAoINAf4PAQAMJwAEAR4EAQIEAwIMAgIIAf4PAQQPAQQNCQQBAQYBCgIBAf4DAX8DAR8AAh4AAwoAAQsAAQ8AAQ4ABgoAAg8ABAoAAQoBAR8BAf8DARgCAgACAQAGBAAEAQAMAwAICwAAAwABCQAAAgAIAeAfBAAQBQAgAwBACwAAAgAIBgAAAhwAOwAAAh8AEAAAAgAIDAAAAgBAAQBgBAAgAQAwBAAQAQAYAfAPAQAIAQAMJgAAAY8AAXgAAwAAAR4ADgYAKwAAAR4ACAYAAYYAAYQACgIAAwIEAgIGAwICAQYGAwQEAQcDAQIBAQIDAgIAAQIDAgIBAgIDAQIBAQIDAQIAAQIDBAIBAYIDA4IBAoIFAf4HKAAEBx4EAf4HAQQHAQQFCQQBAQYBCQIBAeIBAf4DAX8DAxgACQgAAwAAAh4ABAgAAggBAf8DARgCAgACAQAGBAAEAQAMAwAICwAAAwABCQAAAgAIAeAfBAAQAQAwBAAgAwBACwAAAgAIBwAAARwAOwAAAh8AEAAAAwAIDAAAAgBAAQBgBAAgBQAQAvAPAQAMJgAAAY8AAXgAAwAAAR4ADgYAKwAAAR4ACAYAAYYAAYQACgIABQIEAgIGAQIEAQYEAwQEAQcDAQIBAQIDAgIAAQIDAgIBAgIDAQIBAQIDAQIAAQIDBAIBAYIDA4IBAoIHAf4HLwAEAf4HAgQHCQQBAQYBCQIBAQIHAf4HAX8DFQAAAgABAf8DAwACBQAEBAAICwAAAwABCQAAAgAIAeAfBAAQAQAwBAAgAwBACwAAAgAIBwAAAhwAOgAAAhwAEAAAAwAIDAAAAgBAAQBgBAAgAQAwBAAQAQAYAfAPAgAMJQAAAY8AAXgAAwAAAR4ADgYAKwAAAR4ACAYAAeb/AeT/CgIAAQIIAQIMBAIEAQYEAQIEAQYEAgQEAQQMAQcDAQIBAQIDAgIAAQIDAgIBAgIDAQIBAQIDAQIAAQIDAwIBAQIDAYIDA4IBAoIHAf4HDQAEBAAGCAACBAAGEgAEAf4HAgQHCQQBAQYBCQIBAQIHAQIDAQcDFQAAAgABAf8DAwACBQAEBAAICwAAAwABCQAAAgAIAeAfBAAQAQAwBAAgAQBgAgBACwAAAgAICAAAARwAOgAAAhwAEQAAAwAICwAAAwBAAQBgBAAgAQAwAQAQA/AfAQAYAQAIAQAMJQAAAY8AAXgAAwAAAR4ADgYAKwAAAR4ACAYAAeb/AeT/CgIAAgIIAQIMAwIEAQYEAQQEAQYEAQQEAQQMAQQIAQcDAQYBAQYDAgYAAQYDAgYBAgYDAQYBAQYDAQYAAQYDAwYBAQYDAYYDA4YBAoYHAf4HAwAGIwACAwAGBgAEAf4HAgQHCQQBAQYBCgIBAQIDAQcDFQAAAgABAf8DAwACBAAEAQAMBAAICwAAAwABCQAAAgAIAeAfBAAQAQAwBAAgAQBgAgBACwAAAgAICAAAAh8AOQAAAhwAEQAAAwAIDAAAAwBAAwAgAfA7AfA/AvAfAwAYAgAIJQAAAf8AAXgAAwAAAR8ADgYAKwAAAR4ABgYAAgYQAeb/AeT/CgIQAwIYAQIcAQIUAQYUAgQUAQYcAQQcAgQYAQcTAQQRAQQTAgQQAQQTAgQRAgQTAQQRAQQTAQQQAQQTAwQRAQQTAYQTA4QRAoQTAf4TGwASFAACAf4DAgQDCQQBAQYBCgIBAQIDAQcDFQAAAgABAf8DAwACBAAEAQAMBAAICwAAAwABCQAAAgAIAeAfBAAQAQAwBAAgAQBgAgBACwAAAgAICAAAAh8AOQAAARwAEgAAAwAIDAAAAwBAAQBgA/A/AgAwAQAQAgAYAQAQJwAAAf8ABAAAAR4ADgYAKwAAAR8ABgYAAgYQAeb/AeT/CgIQBAIYAQIcAgQcAQQUAQYYAwQYAQcTAQQRAQQTAgQQAQQTAgQRAgQTAQQRAQQTAQQQAQQTAwQRAQQTAYQTA4QRAoQTAf4TGwASFAACAf4HAfwHAQQDCQQBAQYBCgIBAQIDAQcDFQAAAgABAf8DAwACBAAEBQAICwAAAwABCQAAAgAIAeAfBAAQAQAwBAAgAQBgAgBACwAAAgAICQAAARwAOQAAARwAEwAAAwAICwAAAQBAA/B/AcBhAQAgAwAwAQAQKgAAAf8ABAAAAR4ADwYAAh8ABx4AAh8ACB4AAR8ACB4AAh8ABx4AAh8ACgYAAgYQAYY0AYQUCgIQBAIYAQYYAwQYAQYYAwQYAf8XAfwTAf4TAT4TDgQTBIQTAvwXAf4XGwASFAACAf4HAfwHAQQDCQQBAQYBCAIBAwIDAQcDBgACBwAGCAAEAgAFAf8HAgAGAQAOBAAEBQAICwAAAwABCQAAAgAIAeAfBAAQAQAwBQAgAgBACwAAAgAICQAAAhwAOAAAARwAEwAAAwAICgAAAvA/AfB/AwBgAgAgAQAwLAAAAf8ABAAAAR4AQAYAAgYwB/8/AYM/Coc/B/8/IP4/CYI/B/4/A/4zFP4DAv4HAv4DCQYDCgIDAf4HAf8HBv8DEv8HAv4HAf4PBP4HBv4PBP4HBf4DAv4BAgABCQAAAgAIAeAfBAAQAQAwBQAgAgBACwAAAgAICgAAARwAOAAAARwAFAAAAwAIBgAAAfAfAvA/AgAgBQBgLgAAAf8ABAAAAR4AQAYAAgYgAf8/AYYgAgYwAgYgAf4gBYYgAoYwBIYoAf4oAQY4AgYoAQY4AQYwAQYgCwIgAgIwAwIgAQIiAgIgAQYgAQQgAgQhAQYhAwIhAgIxAQIhAYIhAf4hCIIhAv4hAgIhAgIxAQIhAf4/AwIhCwIBAf4BBIIBAYYBAoQBAcQBAcYBAsIBAf4AEQIAAwICAf4DBhwCBxwGBxwEAQAEAgAFAwAHAQAOAwAGAQAEBAAMAQAIAgAMAwAEAQAGAwACAQADBAABCQAAAQAIAQAYAeAfBAAQAQAwBAAgAQBgAgBACwAAAgAICgAAAhwANwAAARwAFAAAAwAIAwAABPAfAQAwAgAgAQBgAwBAMAAAAf8ABAAAAR4AQAYAAgYgAf8/AYYgBf4/C4Y/J/4/BYI/BIJ/Bf5/AQJhAf5/AwIhCwIBAf4BBIIBAYYBAoQBAcQBAcYBAsIBAf4AEQIAAwICAf4DBgQCBwQGBgQEARwEAQAEAgAFAwAHAQAOAwAGAQAEAwAMAQAIAQAYAQAIAwAMAQAEAwAGAgACAgADAgABCQAAAQAIAQAYAeAfBAAQAQAwBAAgAQBgAgBACwAAAgAICgAAAhwANgAAAhwAFAAAAwAIAQAAAfAPAvAfAgAQAQAwAgAgAQBgAQBAMwAAAf8BAYAAAwAAAR4AQAYAAgYgAf8/AQYhAf4/AQY0DgYgAQYkAQY0AQYkAwYgAf4gAYIgAv4gBIIgAf4gA4IgAoJ0AYJgBIIgAYJgAYZgAYRgAf4AAYQAAYYAAYIAAf4AAYIAAoI0Af4ABwIABwJAAQJ0Af5/AQJgAf5/AwIgCwIAAf4ABIIAAYYAAoQAAcQAAcYAAsIAAf4AEQIAAwICAf4DBgQCBwQGBgQEARwEBgAEAQAMBwAAAQAIAQAYAQAIFgAAAQAIAQAYAeAfBAAQBQAgAQBgAgBACwAAAgAICwAAAhwANQAAAhwAFQAAAgAIAfAPAgAIAgAQAgAwAQAgLAAABOAABgAAAX8BAQABAwAAAR4AQAYAAgZgAf9/AQZhAf5/AQZ8DgZgAQZkAQZ8AQZkAwZgAf5gB4JgAf5gAYJgAoIgAoJ8BoJgAYZgAYRAAf4AAYQAAYZAA4JAAoJ8Af5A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BB4AAwICAf4DBgQCBwQGBgQEARwEAwAEAf4HAgAEAQAMEgAEAgCEAf//AQKEAf7/AQLcDgKAAQLEAQLcAQLEAgKEARqEAf6EBNqEA8KEAf6EAwKEAgLMAQKAAT6AAw6AAT6AAQ6AARyAAf4AAdwAAd6AAtqAAcKAAsLMAf6ABAKABAIAAQKAAwIAAgKAAQLcAYL/AYKAAYL/AQKeAgKAEAIAAQYAAwQAAQYAFAIAAwICAf4DBgQCBwQGBgQEARwEBgAEAQAMIAAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIDgAAAhwAMgAAARwARgAAAfAHAwAEBAAMAfAPBwAAAQcAEgIAAg4AAwICAf4DBgQCBwQGBgQEARwEAwAEAf4HAhwEARwMCRwECQAEAgCEAf//AQKEAf7/AQKcDgKAAQKEAQKcAwKEARqEAf6EBNqEA8KEAf6EAwKEAgLcAQKABTqAAQaAARyAAf4AAdwAAd6AAtqAAcKAAsKcAf6ABAKACgIAAQKcAYL/AYKAAYL/AQKeAgKAEAIAAQYAAwQAAQYAFAIAAgICAv4DA/wDA/QDAvQHBPwHAQQGBgQEARwEBgAEAQAMIAAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIDwAAARwAMQAAAhwARgAAAfAHAwAEBAAMAfAPBwAAAQcAEAIAAg4AAQYAAQ4AAQ4CAgICAf4DBgQCBwQGBgQEARwEAwAEAf4HARwEAQQEAQQMCQQECQAEAgCEAf//AQIEAf7/AQK0DgKAAQKEAQK0AwKEARqEAf6EBNqEA8KEAf6EAwKEAgKUBgKAAQaAARwAAf4AAdwAAd6AAtqAAcKAAsKUAf6ABAKACgIAAQK0AYL/AYIAAYL/AQKOAgKAEAIAAQYAAwQAAQYAAwIACgYABwIAAwICAQYCBgQCBQQGAfwHAQAGDQAEAQAMIAAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIDwAAARwAMQAAAhwARgAAAfAHBwAEAfAHBwAAAQcAEAIAAg4AAgYAAQ4CAgICAf4DBgQCBwQGBgQEARwEAwAEAf4HARwEAQQEAQQMCQQECwAEAf//AQIEAf7/AQK0BgIACAKAAQKEAQK0AwKEARqECf6EAwKEAgK0AwIAAgKAAQIAAQYAARwABv4AAv60Af4ADgIAAQK0AYL/AYIAAYL/AQIOEgIAAQYAAwQAAQYAAwIAEAYAAQIAAwICAQYCBgQCBQQGAfwHAQAGDQAEAQAMIAAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIDwAAAhwAMAAAAhwARgAAAfAHBwAEAfAHBwAAAQcAEQIAAg4AAQYAAg4CAQICAf4DBgQCBwQGBgQEARwEAwAEAf4HARwEAQQEAQQMCQQECwAEAf//AQIEAf7/AQLkBAIABBoABgIAAQKEAQLkAwKEBBqECQKEAgKkBgIAAQYAAxwAAR4AAwIAAgKkDwIAAQLkAYL/AYIAAYL/AQIOEgIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABgQCAwQGAfwHDgAEIQAAAQAIAQAYAeAfAwAQAQAwBAAgAQBgAwBACwAAAgAIEAAAARwAMAAAAhwARgAAAfAHBwAEAfAHBwAAAQcAEgIAAg4AAg4CAQICAf4DBgQCBwQGBwQEAwAEAYAHAgQEAQQMCQQECwAEAf//AQIEAf7/Af5kB/4AARoABgIAAQIEAQJkEAIEAgLkBgIAAQYAAwQAAQYAAwIAAgJkDwIAAQJkAYL/AYIAAYL/AQIOEgIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABgQCAwQGAfwHDgAEIQAAAQAIAQAYAeAfAwAQBQAgBABACwAAAgAIEAAAAhwALwAAAh8ARgAACfAHBwAAAQcAEgIAAQ4AAR4AAh4CAQ4CAf4DBgQCBwQGBwQEAwAEAYAHAgQEAQQMCQQECwAEAf//AQIEAf7/AcJEAsIABNoAAf4AARoABgIAAQIEAQJEEAIEAgJkBgIAAQYAAwQAAQYAAwIAAgJkDwIAAQJEAYL/AYIAAYL/AQIOEgIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABgQCAwQGAfwHDgAEIQAAAQAIAQAYAeAfAwAQBQAgBABACwAAAgAIEQAAAR8ALwAAAh8AVgAAAQcAEgIAAR4AARoAAhoCAQ4CAf4DBgQCBwQGBwQEAwAEAYAHAgQEAQQMCQQECwAEAf//AQIEAf7/AcLEAsIABNoAAf4AARoABgIAAQIEAQLEEAIEAgLEBgIAAQYAAwQAAQYAAwIAAgJEBgIAAgYABwIAAQLEAf7/Af4AAf7/AQIOEgIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABQQCAQQABAQEDgAEIQAAAQAIAQAYAeAfAgAQAQAwBAAgAQBgBABACwAAAgAIEQAAAh8ALgAAARwAVwAAAf8HAf4HEQIAAR4AARoAAhoCAv4HBgQCBwQGBwQEAgAEAQAGAYAHAgQGAQQOCQQGAgAGCQAEAf//AQIEAf7/AcKEAsIABNoAAf4AARoABgIAAQIEAQKEAQIEDwIAAgLEBgIAAQYAAwQAAQYAAwIAAgLECAYABwIAAQKEAf7/AQIAAf7/EwIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABQQCAQQABAQEDgAEIQAAAQAIAQAYAeAfAgAQAQAwBAAgAQBgBABACwAAAgAIEQAAAhwALgAAARwAVwAAAf8DAeYDEQYDBB4DAv4HA/wDA/QDAvQHBPwHAQQGBwQEAgAEAQAGAYAHAgQGAQQOCAQGDPwHAf//AQIEAf7/AcKEAsIAAtoAAtoDAf4ABwIAAQIEAQKEAQIEDwIAAgKEBgIAAQYAAwQABAYAAgaECAYABwIAAQKEAf7/AQIAAf7/EwIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABQQCAQQABAQEDgAEIQAAAQAIAQAYAeAfAgAQAQAwBAAgBQBACwAAAgAIEgAAARwALgAAARwAVwAAAf8DAfwDEQQDBB4DAv4HBgQCBQQGAf4HAQAGCQAEAQAGAYAHAgQGAQQOCAQGAf4HCgQGARwGAf//AQIGAf7/AYIEAoIAAoIDAYICAYIDAf4ABwIAAwIEDwIAAgKEBgIAAQYAAwQABAYAAgaECAYABwIAAQIEAf7/AQIAAf7/AQL/AYL/AYb/AYL/AYJADgIAAQYAAwQAAQYAAwIAEAYABAIAAQYAAgQABQQCAQQABAQEDgAEIQAAAQAIAQAYAeAfAgAQAQAwBAAgBQBACwAAAgAIEgAAAhwALQAAARwAVwAAAf8DAf4DEgQAARwAAgQCAQQDAQYDBgQCBQQGAYQHAQAGCQAEAQAGAYAHAgQGAQQOCAQGAf4HCgQGARwGAf//AQIGAf7/AYIEAoIAAYIDAoICAYIDAf4DBwIAAwIEDwIAAgIEBgIAAQYAAwQABAYAAgYECAYABwIAAQIEAf7/AYIBAf7/AcL/Afr/AZ7/AYL/AYJBAQIBDQIAAQYAAwQAFAYAAgIAAQIEAQIGAQYAAgQABQQCAQQABAQEDgAEIQAAAQAIAQAYAeAfAgAQAQAwAwAgAQBgBQBACwAAAgAIEwAAARwALQAAARwAPQAADwAEAwAGBgACAgAAAX8DAR4DFAQAAgQDAQYDAgQABgQCAwQGAYQHCgAEAQAGAYAHCwQGAYQHCgQGARwGAf//AQIGAf7/AYIEAoIAAYIDA4ICAf4DBwIAAwIEDwIAAgIEBgIAAQYAAwQABAYAAgYECQYABgIAAQIEAf7/AYIFAf7/Av4/AQIVAwINAQIMAwIEBAIGAQIHBAIDAQYDAYQDAoQAEIYAAYYBBgIBAf4HAf4DAf4BAQQAAQQCAvwDARwCAVwCAQQABAQEBgAEA3gEBQAEIQAAAQAIAQAYAeAfAgAQAQAwAwAgAQBgBQBACwAAAgAIEwAAAhwAKwAAAhwAPQAAAgAEDf4HAx4GAT4CAn4CAv4DAX4CAn4AAX8DAQQDCwQACQQDAQQBAQQDAQYDAgYABgYCAwYGAYYHCgIEAQIGAf4HAR4GCgYGAYYHAgYGCAYCAR4CAf//AQICAf7/AYL8AoIABIIDAf4DBwIAAgL8AQIEDwIAAgL8BgIAAQYAAwQABAYAAgb8CQYAAwIAAw4AAQ78Af7/AQYEAf7/DP4HAx4GAh4CARYCAv4DAQYCEwYAAgIABA4AAf4AAv4BAX4AAX4CAv4DAX4CAf4CAQYABAYEBQAEAf4EBv4HAgIECQIAAQYADAQACwAAAQAIAQAYAeAfAgAQAQAwAwAgAQBgBABAAQCACwAAAgAIFAAAARwAKwAAAhwAPQAABQAEB3gEAjgEAfwHA3wGAXwCAVwCARwCAvwDAQQCAgQAAQYDAQQDAgQACQQDCgQBAQQDAQYDAgYABgYCAwYGAYYHCgIEAQIGAf4HAR4GCgYGAYYHAgYGCAYCAR4CAf7/AQICAf7/AYIEBoIAAf4ABwIABwIECwIAAgIEBgIAAQYAAwQABAYAAgYECQYAAwIAAQ4AARoAAR4AARwEAf7/AQQEAf7/CwAEAfwHAxwGAxwCAvwDAQQCAgQAEQYAAgIAAg4AAgwAAQ4AAX4AARAAARABAQADBAACAQAADwAEAwIECQIAAQYADAQACwAAAQAIAQAYA+AfBOA/BeB/AeD/AuB/BOA/BeAfAeAPAQAIFAAAARwAKwAAAhwAPQAACwAEA2AEAfwHAUQGAgQGBgQCAgQAAQYDAwQDEwQBAQQDAQYDAgYABgYCAwYGAYYHCgIEAQIGAf4HAR4GAQYGCQYCAYYDCgYCAR4CAf7/AQICAf7/AYIEBoIAAf4ABwIACwIEBwIAAgIEBgIAAQYAAwQABAYAAgYECQYAAwIAAQ4AARoAAR4AARwEAf7/AQQEAf7/CwAEAfwHAwQGBgQCAgQAEQYAAgIAAQ4AAR4AAhwAAR4AAX4AAgAAAgABEwAADAIAAQYADAQACwAAAQAIAwAYAQAQAwAwAQAgBABgAgDAAQBAAQBgBAAgAQAwAwAQAQAYAgAIFAAAAhwAKgAAAhwAPQAADgAEAfwHAwQGBgQCAgQAAQYDAQQDDgQBCAQDAQYDAgYABgYCAwYGAYYHCgIEAQIGAf4HAR4GAQYGCQYCAYYDCgYCAf4DAf7/AQICAf7/AYIEBoIAAf4ABwIADwIEAwIAAgKEBgIAAQYAAwQABAYAAgaEBwYABQIAAQ4AAh4AAR4EAf7/AQQEAf7/CwAEAfwHAwQGBgQCAgQAEQYAAgIAAQ4AAR4AAhwAAn4AAwAAAQABAYABEgAADAIAAQYABwQAAgQBAwQACwAAAQAIAwAYAQAQAwAwAQAgAwBgAQBAAgDAAgBAAwBgAQAgAwAwAQAQAgAYAQAIFQAAARwAKgAAAhwAPQAADgAEAfwHAwQGBgQCAgQAAQYDAQQDBQQBCQQDBwQAAQQDAQYDAgYABgYCAwYGAYYHCgIEAQIGAf4HAR4GAQYGCQYCAYYDCgYCAf4DAf7/AQICAf7/Af6EB/4ABwIAAQIEAQKEEAIEAgKEBgIAAQYAAwQABAYAAgaEAQYAAQIABgYABAIAAQ4AAh4AAR6EAfz/AQQEAf7/CwAEAfwHAwQGBgQCAgQAEQYAAgIAAQ4AAx4AAX4AAQ4ABQAAAoAAEAAADAIAAQYABwQAAQQDBAQBAQABOwAAAh8AKQAAAh8APQAADgAEAfwHAwQGBgQCAgQAAQYDBgQDAQQBDwQAAQQDAQYDAgYABgYCAwYGAYYHCgIEAQIGAf4HAR4GAQYGCQYCAYYDCwYCAf7/AQICAf7/AQKEDgIAAQIEAQKEEAIEAgLEAQIEBQIAAQYAAwQAAQYAAwIAAgLEAgIACQYAAQIAAQ4AARoAAR4AAR6EAfz/AQQEAf7/CwAEAf4HAwQGBgQCAgQAEQYAAgIAAQ4AAR4AAhwAAX4AAQ4ABgAAAoAADwAADAIAAQYABgQAAgQDAQQBAfwBAgQBBAABOAAAAh8AKQAAAh8APQAADgAEAfwHAwQGBgQCAgQAAQYDDAQDCgQAAQQDAQYDAgYABgYCAwYGAf4HCgIEAQIGAf4HAR4GAQYGCQYCAf4DAgYCCQYAAf7/Af4AAf7/AQbEDgIAAQIEAQLEEAIEAgLEAQIEBQIAAQYAAwQAAQYAAwIAAgJEAgIACQYAAQIAAQ4AAQoAAQ4AAQzEAf7/AQQEAf7/CwAEAf4HAwQGBgQCAgQAEQYAAgIAAg4AAgwAAX4AAQ4ABwAAAoAADgAADAIAAQYABgQAAgQDAfwBAQQAAgQBBwABNgAAAhwAKAAAARwAPgAADgAEAfwHAwQGBgQCAgQAAQYDAQQDCwQBCwQDAQYDAgYAAQYCAv4DAx4CAx4GAf4HCgIEAQIGAf4HAR4GAQYGCQYCAf4DAgYCCQYAAYb/AYYAAYb/AQZECAYABgIAAQIEAQJEEAIEAgJkBgIAAQYAAwQAAQYAAwIAAgJkAgIACQYAAQIAAQ4AAQoAAQ4AAQxEAf7/AQQEAf7/CwAEAYQHAwQGBgQCAgQAAQYACwIAAwYABQIAAQ4AAgwAAX4AAQ4ACQAAAYAADQAADAIAAQYABgQAAgQCAfwDAwQAAQAACQABMwAAAhwAKAAAARwAPgAADgAEAfwHAwQGBgQCAgQABgYDEQYBAgYDAwYCAv4DARYDAh4DAx4HD/4HCv4DAgYCCQYAAYb/AYYAAYb/AQZkCwYAAwIAAQIEAQJkEAIEAgLkBgIAAQYAAwQAAQYAAwIAAgJkAQIACgYAAQIAAw4AAQ5kAfz/AQQEAf7/CwAEAYQHAwQGBgQCAgQAAQYACgIACQYAAw4AAX4AAf4ACgAAAoAACwAADAIAAQYABQQAAQQGAgQCAfwDAwQABQAACQABMAAAARwAKAAAARwAPgAADgAEAfwHAwQGBgQCAgQAAQYDAQIDBAIADwIDAgIBAgIDAgICBgIDAwIHBAIFAQIHAwIGAwIEBAIGBQICAh4CARICAR4CAf4DAgICCAIAAQYcAYb/AYYAAYb/AQbkCwYAAwIAAQKEAQLkEAKEAgKkBgIAAQYAAwQAAQYAAwIAAgKkAQIACQYABAIAAQYAAQTkAfz/AQQEAf7/CwAEAYQHAwQGBgQCAgQAAQYACgIACgYAAwQAAf4ACwAAAoAACgAADAIAAQYABQQAAQQGAQQCAvwDAwQACAAACQABLQAAAhwAJwAAARwAPQAAAQAMDQAEAQAGAfwHBQQGBgQCAQYDAQIDAgICEAIABQIDAgICAQIDDQIBAQIDAgICAwIACQICAR4CAxICAR4CAgICCAIAAQYcAYb/AYYAAYb/AQa0BgYABQaAAwKAAQKEAQK0AQKEAwKADAKEAgK0BQKAAQIAAQYAAwQAAQYAAwIAAgK0AQIACQYABAIAAQYAAQS8Afz/AQQEAf7/CgAEAQAGAYQHBQQGBgQCAQYCAwICBwIACgYABAQADAAAAoAACQAADAIAAQYABQQAAQQGAQQCAfwDBAQACwAACgABKQAAAhwAJgAAAhwAPQAAAQAMDQAEAQAGAfwHBQQGBgQCAQYDGAIDAQICAQIDDgIBAQIDAgICAwIACQICAh4CARICAR4CAwICBwIAAQaAAQacAYb/AYYAAYb/AQa0CwaAAwKAAQKEAQK0AQKEBgKACQKEAgKUBgKAAQaAAwSAAQaAAwKAAgKUCAYAAgaAAgKAAgIAAQYAAQS8Afz/AQQEAf7/AwCEBwAEAQAGAYQHBQQGBgQCAQYCAwICBwIACgYABAQADgAAAoAABwAADAIAAQYABAQAAgQEAQQGAfwDBAQADwAACgABJgAAAhwAJQAAAhwAPQAAAQAMBgAEARwEBgQEAQQGBPwHAvQHA/QDA/wDAv4DAgIDEwIBAwIDEAIBAQIDAQICBAIACQYAAh4ACwYAAQaAAQacAYb/AYaAAYb/AQacCgaABAKAAQKEAQKcAQKECgKABQKEAgLcBgKAAQaAAwSAAQaAAwKAAgKcCAYAAgaABAKAAQaAAQScAfz/AQSEAf7/AwCEBwQEAQQGBoQHAoQDAfQDA/wDAv4DAgICBwIACgYABAQADwAAAoAABgAADAIAAQYABAQAAQQMAgQEAfwHBAQAEgAACgABIwAAAhwAJQAAAhwAPQAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAcIDAgIDEwIBAgIDEwIBBAIAAQYAFQQAAQSAAQScAYb/AYaAAYb/AQbcCgaABAKAAQLEAQLcAQLEDgKAAQKEAQLMARrMBBqAAgKAAQaAAwSAAQaAAwKAAgLMCAYAAQaABQKAAQaAAQTcAfz/AQSEAf7/AwCEBwQEAQQGAYQGBQQGBgQCAf4DAwICBwIACgYABAQAEAAAAoAABQAADAIAAQYABAQAAQQMAQQEAfwHBQQAFQAACgABIQAAARwAJQAAAhwAPQAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAcIDAgIDEwIBAgIDEwIBBAIAAQYAFQQAAQSAAQS8AYb/AYaAAYb/AQbMCQaAAQbABALAAQLEAQLMAQLEDwLAAQLMARrMBv6AA/6DBP6AAQKAAQLMAQbMCQYABQKAAQaAAQTMAfz/AQSEAf7/AwCEBwQEAQQGAf4GBQQGBgQCAYYDAwICBgIACwYABAQAEgAAAYAAAYABAwAADAIAAQYAAwQAAQQIAQQMAQQEAfwHBQQAGQAACQABHgAAAhwAJAAAARwAPgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAcIDAgIDEwIBAgIDCAIBAoIBCQIBBAIAAQYAFQQAAQSAAQT8AYb/AYKAAYL/AQL8CgbABALAAQLEAQL8AQLEDwLAAQL8ARr8Af7AA9rAAdrDAYLDAYaDAYSCAYSDAYSAAYaAAYKAAf6AAQKAAQL8AQb8CQYAAQLABAKAAQaAAQT8Afz/AQSEAf7/AgDEAQCEARwEBgQEAQQGAf4GBQQGBgQCAYYDAwICBgIACQYAAQIAAQYABAQAEwAAAYABAQABAgAADAIAAQYAAwQAAQQIAgQMAfwHBQQAHAAACgABGgAAARwAAR8AJAAAARwAPgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAcIDAgIDEwIBAgIDBQIBAoIBBIIAAoIBBgIBBAIAAQYAFQQAAQTAAQT8AYb/AYLAAYL/AQL8CALAAgbABALAAQLEAQL8AQLEBQLABwJAAwLAAQL8ARr8Af7AAdrAAtpAAdrDAYLCAYbCAYTCAYTDAYTAAYbAAYLAAf7AAQLAAQL8AQb8CAYAAQIABQLAAQbAAQT8Afz/AQTEAf7/AwDEARwEBgQEBwQGBgQCAYYDAwICBgIACQYAAQIAAQYABAQAFAAAAgABAQAADAIAAQYAAwQAAgQYAfwPARwEBQQAIAAACQABGAAAAh8AIwAAAR8APgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAcIDAgIDEwIBAgIDBQIBB4IAAYIBBgIBBAIAAQYAFQQAAQRAAQR8AYZ/AYJAAYJ/AQJMDgJAAQJkAQJsAQJkDwJAAgJsAf5ABNpAAYJDAYZCAYRCAYRDAYRAAYZAAYJAAf5AAQJAAQJsAQZsCAYAAQIABQJAAQZAAQTMAfz/AQTEAf7/AwBEARwEBgQEBwQGBgQCAYYDAwICBgIACQYAAQIAAQYABAQAFgAAAQABDAIAAQYAAgQAAwQIAfwPAgQIBAQAIwAACgABFAAAAhwAIwAAAR8APgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAwIDEwIBAgIDBAIBAYIBCIIAAYIBBQIBBAIAAQYAFQQAAQRAAQR8Af5/Af5AAf5/AQJsDgJAAQJkAQJsAQJkDwJAAgJsAf5ABNpAAYJDAYZDAoRDAYRAAYZAAYJAAf5AAQJAAQJsAQZsCAYAAQIABQJAAQZAAQRsAfx/AQREAf5/AwBEARwEBgQEBwQGBgQCAYYDAwICBgIACQYAAQIAAQYABAQAFwAAAQIBAQIDCgIAAQYAAgQAAwQMAfwPBgQIJwAABwABFAAAARwAIwAAARwAPgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAwIDEwIBAgIDBAIBAYIBCIIAAYIBBQIBBAIAAQYAFQQAAQRAAYR3Af5/AQJAAf5/AQJsDgJAAQJkAQJ8AQJkDwJAAQJ8AQJsAf5ABMJAAYJAAYZAA4RAAYZAAYJAAf5AAQJAAQJ8AQJsAgIABgYABgIAAQYAAQQ8Afx/AQREAf5/AwBkARwEBgQEBwQGBgQCAYYDAwICBQIACgYAAQIAAQYAAwQAAf4AFwAAAQIAAgICCQIAAQYAAgQAAgQMAvwPBgQIAwAIJwAAAQABAfwBAQABAQADFAAAAhwAIQAAAhwAPgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAwIDEwIBAgIDBAIBCoIABQIBBAIAAQYAFQQAAQRgAYRnAf5/AQJgAf5/AQJ8DgJgAQJkAQJ8AQJkDQJgAgIgAgI8Af4ABMIAAYJgAYZgA4RgAYZgAYJgAf5gAQJgAgJ8BgIAAQYABwIAAQYAAQQ8Afx/AQRkAf5/AwBkARwEBgQEBwQGBgQCAYYDAwICBQIACgYAAQIAAQYAAxwAAf4AFwAAAwIAAgICBwIAAQYAAgQAAgQMAfwPBwQIBwAIIwAAAfwBAQABAQADFgAAARwAIQAAAhwAPgAAAQAMBgAEARwEBgQEBwQGBgQCAf4DAwIDEwIBAgIDAwIBAYIBCoIAAYIBBAIBBAIAAQYAFQQAAQQgAYQnAf4/AQIgAf4/AQI0CAIgAQJgBQIgAQIkAQI0AQIkDwIgAgI0Af4ABMIAAYJgAYYgA4QgAYYgAYIgAf4gAQIgAQI0AQJ0DgIAAQYAAQQ8Afw/AQQkAf4/AwAkARwEBgQEBwQGBgQCAYYDAwICBQIACQYAAgIAAQYAARwAARQAARwAAXwAFwAABAIAAQIGAQIEBgIAAQYAAQQAAwQEAfwHAgQEBQQMCgAIIAAAAfwDAgADFgAAAhwAIAAAAhwAPgAAAQAMBgAGARwGEwQGAv4HGQIHAgIBAYIBCIIAAYIBBQIBBAIAAQYAFQQAAQQkAYQnAf4/AQIsCv4/Af5/Kv4/C4I/A/4/Avw/AQQkAf4/AwAkARwEBgQEBwQGBgQCAf4DAwICBQIACQYAAgIAAR4AARwAAhQAAXwAFwAABQIAAgIEBQIAAQYAAQQAAwQGAfwHBwQEAQAEBAAMCQAIHAAAAfwDAgACFgAAAhwAIAAAAhwAPgAAAQAMBgAGFBwGAv4HGQIHAgIFAYIFB4IEAYIGAYIHAQIHBAIDAgICAgIAAQYAFQQAAQQkAYQnAf4/AQIsAQI8BAI4BQIwAQIgBQIwAwI4AQIoAwIsAgIkCQIgAgIwBgIgAQYgAwQgAQYgAwIgAgIwAf4gC4IgAf4gAQIgAQYgAQQ8AQQ0AQQkAf4/AwAkBxwEBxwGBhwCAf4DAwICCQIABQYAAgIAAQYAAxwAAXwAFwAABgIAAQIEAQIMBAIAAQYAAQQAAgQGAfwHAQQHBwQEBgAEBgAMBQAIGAAAAfwDAXwDAQACAQAGFwAAAhwAHwAAAhwAPgAAAwAMC/4PEv4HCIIHDv4PCv4HAZ4HAh4HAh4DARYDAv4DAQYCGAYAAQY0AYY3Af8/F/4/Af8/Hv4/C4I/B/4/A/43Dv4HBv4DAv4HEgIDAwYDAv4HA34AAQ4AAQwAAv4ACQQAAv4ABXwAAX4ABgIAAQIBAQIJAQIIAgIAAQYAAQQAAgQGAfwHCAQEDQAEAQAMAQAEAgAMAwAIFQAAAfwDAQACAgAGFwAAAhwAHwAAAhwAPgAAAwAMAfwPCgAMBwAOBgAKBAIKEgIIAgIMAf4PAgANAwAFAoAFBIAEAfwHAZwHAhwHAxwDAvwDAQQCAgQAAQYAFQIAAgIUAf8fBAAYAwAQCQAwBAAQAwAYAf8fAeIfDgIUAhoUAjoUAjIUAToUAvofBcIRAUIQDgIQAQIcBgIUAh4EARIEAR4EAf4EAoIEBYIGAsIGAsICAf4CAwICAvoDAgIDEwIBAv4HARIAAQIAAXoAAX4AAnwAEQQAAQYABwIAAQIBAQIJAQIZAQIAAf4BAwQCAfwDAQQCBAQGAwQEEQAEAgAMBQAIEQAAAfwHAgAGGQAAARwAHwAAARwAQAAAAgAMAfwPFwAIFgIIAgIMAf4PAgANBgAFAoAFAQAFAfwHAwQHBAQDAgQCAgQAAQYAFQIAAgIUAf8fBAAYBAAQCAAwBAAQAwAYAf8fAfofDgIcAR4cATIcAj4cAjIcATocATIcAf4fAf4XFQITAv4XAwIQAR4AAxIAAf4AB4IABMIAAf4AARIAARoAAQIAAv4DFgIDAR4DARIAAgIAAQYAEwQAAQYACAIAAQ4AAT4RAv4/AfwDAQQDAvwDBgQCAgQGAQAGEwAEAQAMBgAIDQAAAfwHAXwHAgAEGQAAAh8AHgAAARwAQAAAAgAYAfwfBwAYEAAIFgIIAgIMAf4PAQAPAQAdCQAFAfwHAwQHAwQDAwQCAgQAAQYAFQIAAgIUAf8fBAAYBAAQCAAwBAAQAwAYAf8fAfocAQIUDQIQAR4QATYQAj4QATYQATYcAT4cATYcAf4fAfoTFQIRAv4XAwIQBB4AAf4AB4IABMIAAf4AAz4AAj4DARoAEgIAAwIDAR4DARIAAgIAAQYAEwQAAQYACAIAAQ4AAX4AAfI/Af4/AgQDAfwDCQQCAgACBAAGEAAEAQAMBwAICgAAAfwHAgAEAQAMGQAAAh8AHgAAARwAQAAAAgAYAfwfCAAQCgAYBQAIDAYICgYYAgYcAf4fAQAeAQAfCQAFAfwHAwQHAgQDBAQCAgQAAQYAEwIAAg4AAg4EAf8PBAAIBAAQAQAwBgAgAQAwBAAQAwAIAf8PAQIMAQIECAIABQIMAx4MAg4MAQ4EAR4EAR4MAf4PAf4DFwIDBwIAAf4AA4IABIIDBNoAAf4AAT4AAS4AAT4AAj4DATIACAIACgIDAgIBAQIDAR4DARIAAgIAAQYAEwQAAQYACwIAAYYBAYQDAQQDAfwDCAQCAQYCBwICBAIGAQYEDAQEAgAMCAAIBgAAAfwHAQAEAgAMGgAAAhwAHAAAAh8AQAAAAgAYAfwfFAAQAwAYCQQYDQQQAgQUAf4fAgAeAQAHBAAFAQAlAwAFAYQHAwQHAQQDBQQCAgQAAQYAEwIAAR4AARoAAhoEAf8PBAAIBAAQAQAwBgAgBQAQAwAIAf8PCgIMBQIEAQoEBg4EAQ4MAT4PAT4DEwIABAIDBwIAAf4AA4IAAYIDAoICAYIDBNoAAf4AAT4AAg4AAQ4DAR4DARIDCAIDDAIBAQIDAR4DAR4AAgIAAQYAEwQAAQYACwIAAQYBAgQBAQQDBPwDBAQCAQYCCwICAQYCAgQGCgQEAQAEAwAMCQAIAwAAAfwPAgAMGwAAAhwAHQAAAR8AQAAAAgAQAfwfFwAQFgQQAgQUAf4fAgAWAgAGAgAHAQAFAQBlAwAFAYQHAgQHAQQGBgQCAgQAAQYAEwIAAR4AARoAAhoEAf8PBAAIBAAQAQAwBgAgBQAQAwAIAf8PAQIMEAIEAQYEBQYMAQIPAQIDCQIACgIDAgIBAgIDBwIAAf4AA4IAAYIDA4ICAdoDA9oAAf4AAT4AAh4AAh4DEQIBBQIDAQ4DAwIAAQYAEwQAAQYACwIAAQYABgQBBPwDAQQCAQYCCwICAQYCAgQCAwQGBwQEBQAEAQAMCQAIAfwPAwAIHAAAARwAHAAAAhwAQAAAAgAwAfw/BDwgAjwwATwQEAAQFgQQAgQ0Af4/AgA2BAAGAQAHAQBnAQB3AgAHAYQHAwQGBgQCAgQAAQYAEwIAAh4AAh4EAf8PBAAIBQAQBQAgAQAwBAAQAQAYAwAIAf8PAQIMBgIECwIMBAIAAQIMAQIPCgIDDAIBAgIDBwIAAf4AA4IAAYIDAYICAoIDAdoDA9oAAf4AARoAAQIAARIAAhIDBgIBCwIDBAIAAQIDAQ4DAwIAAQYAEwQAAQYACwIAAQYABAQABQQBAQQDAfwDAv4DAQIDCQICAQYCBQQCAgQGBQQEBwAEAgAMBgAIAfwPAQAIAgAYHAAAAhwAGwAAAhwAQAAAAgAwAfw/BgQgATwgAQAgCQAwBgAQCwQQCAQwAwQgAgQkAf4/AgA2BAAGAYB/AYD/AQD+AQAPAQAGAYQHAwQGBgQCAgQAAQYAEwIAAh4AAh4EAf8PBAAIBQAQBQAgAQAwBAAQAQAYAwAIAf8PCAIMDgIAAQIMAQIPAQIDEQIBBgIDBwIABP4AA/4DBv4AARoAAgIACQIDDgIAAQIDAQ4DAwIAAQYAEwQAAQYACwIAAQYABwQABAQBAQYBAQIDAf4BA/4DBgICAQYCCAQCAwQEAQYECAIEAwIMAQYIAwQIAfwPAQQMAgQIBQQAGAAAARwAGwAAAhwAQAAAAQAgAQAwAfw/BgQgATwgDAAgBAAwBAAQBAAwDgAgAgAkAf4/AQA0AQAkBAAEAoB/AQBsAYAPAQAEAYQHAwQGBgQCAgQAAQYAEwIAAQ4AAQoAAQoEAQ4EAf8PBAAIBQAQBQAgAQAwBAAQAQAYAwAIAf8PEAIMBgIAAQIMAQIPAQIDBgIBCwIDBAIAAgIDEAIABRoAAgIAEQIDBgIAAQIDAQ4DAwIAAQYAEwQAAQYACwIAAQYACwQAAQYBBAIBAv4BAv4DAQIDAgICAQYCCQQCAgQGAQYGCgIEAQIMAQYMAgQIAvwPAgQMBgQAGAAAAhwAGgAAAhwAQAAAAgBgAfx/AgRgBAQgATwgJQAgAQAsAgAkAf5/AgBkBgAEAQBEAYBEAQAGAYQHBQQGBgQCAQYCAwICEAIAAQ4AAQoAAQoEAQ4EAf8PBAAIBQAQBQAgBQAQBAAIAf8PAQIMDwIEBwIMAQIPCAIDDgIAAgIDFwIAAgIDDwIBBwIDAQ4DAwIAAQYAEwQAAQYACwIAAQYACwQAAQYAAgIABgIBAf4BA/4DCwQCAQYCAQICAgIGCAIEAQYEAgQMAfwPAwQMBgQAGAAAAhwAGgAAARwAQAAAAQBAAgBgAfx/BARAAgRgATwgIwAgAgBgAQBsAgBEAYB/AgBkAQBEBgAEAQBEAQAGAYQHBQQGBgQCAQYCAwICEAIAAQ4AARoAARoEAR4EAf8PBAAIBQAQBQAgBQAQBAAIAf8PBQIMBBoMBgIMBwIEAQIMAQIPEAIDBgIAAgIDFwIAEAIDBwIBAQIDAQ4DAwIAAQYAEwQAAQYACwIAAQYACwQAAQYABQIABgIBAf4BA/wDCAQCAQYCBAICAQIGBgIEAQYEAgQEAfwHAQQEAQQMBwQAGQAAAhwAGQAAARwAQAAAAQBAAgBgAfx/BgRAATxABABgGQAgBABgBABAAQBMAgBEAYB/AgBkAQBEBgQEAQREAf4GAf4HBYQHAoQDAv4DAvwDAv4DAgYCEAYAAh4AAh4EAf8PBAAIBQAQAQAwBAAgBQAQBAAIAf8PAf4NAf4FAv4BBP4AARoABgIACAIMAQIPAQIDDwIBCAIDFwIAAgIDDgIACAIDAQ4DAwIAAQYAEwQAAQYACwIAAQYACwQAAQYACQIAAgIBAQYBAgQBAQQDA/wDAQQDBAQCAQYCBgICAQIGBAIEAQYEAQQEAQwHAfwHAgQEBwQAGQAAAhwAGQAAARwAQAAAAQBAAgBgAfx/AgRAAwRgAQQgATwgIgAgAgBgAQBAAQBMAgBEAYB/AgBkAQBEBwQEBwQGBgQCAf4DAwQCEAQAARwAATwAARQEATwEAf8PBAAIBQAQAQAwBAAgBQAQBAAIAf8PA0INAdoNA9oMAf4MARoMDgIMAQIPDwIDBwIBAgIDFwIAGAIDAQ4DAwIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYABQQBAQQDBPwDAQQCAQYCCAICAgIGAQIEAQYEAQQEAfwHAwQGAwQABAQCBgACBwAGDQAEAR8MGQAAARwAQQAAAgBgAfR/BgQgATwgJQAgAQAsAgBkAYB/AgBkAQAEBwQEBwQGBgQCAf4DAwQCEAQAARwAATwAATQEATwEAf8PBAAIAQAYBAAQAQAwAwAgAQAwBQAQBAAIAf8PAUINAkIFAdoFA9oEAf4EARoEDQIEAQIMAQIPAQIDDgIACQIDFwIAAgIDFQIBAQYDAR4DAQ4AAgIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYABAQABQQBAQQDAfwDA/4DCQICAQYGAQQGAfwHAgQGBAQAAwQCB/4DEv4HAgAEAR8MGQAAARwAQQAAAgAwAfQ/BgQgATwgCAAgBQAwBAAQBAAwEAAgAQAsAgAkAYA/AgA0AQAEBwQEBwQGBgQCAf4DAwQCEQQAARwAAhwEAf8PBAAIAQAYBAAQAQAwAwAgAQAwBQAQBAAIAf8PAUINAkIFAdoFA9oEAf4EARoEDQIEAQIMAQIPGAIDFwIAAgIDFQIBAQYDAR4DARIAAgIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYABwQABAQBAQYBAQIDBP4DBgICAQYCAQQCAfwDAQQCAQQGBAQAAwQCAf4DBhwCBxwGBxwEBgAEARwMGQAAARwAQQAAAgAwAfQ/BQQgAQQwATwwBgAwEQAQCQAwBQAgAQAsAgAkAYA/AgA0AQAEBwQEAgSGBQQGBgQCAf4DAwQCEgQAAgQEAf8PBAAIAQAYBQAQAwAgAQAwBQAQBAAIAf8PAUINAkIFAtoFAtoHAf4FDgIEAQIMAQIPAQIDFQIBAgIDFwIAAgIDFQIBAQYDAR4DARIAAgIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYACgQAAQQBAQYBAwIBAgIDA/4DAQIDAgICAQYCAvwDAgQCBAQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAAh8AQQAAAgAwAfw/AjwwAzwQAgQQIgAQAwAwAQAsAgAkAYA/AgA0AQAEBwQEAQQGAQSGBQQGBgQCAf4DAwQCEgQAAgQEAf8PBAAIAQAYBQAQAwAgAQAwBQAQBAAIAf8PAQINAgIFBAIHAf4FDgIEAQIMAQIPAQIDFQIBAgIDFwIAAgIDFQIBAQIDAR4DARIAAgIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYACwQAAQYAAgIABQIBAQIDBP4DAfwDAgQDAQQCBAQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAAhwAQQAAAQAQAQAYAfwfLAAQAQAcAgAUAf4fAgAUAQAEBwQEAQQGAQSGBQQGBgQCAf4DAwwCEgwAAgwEAf8PBQAIBQAQAQAwAgAgBQAQAQAYBAAIAf8PAQINAgIFBAIHAf4HDgIEAQIMAQIPAQIDFQIBAgIDFwIAAgIDFQIBAQIDAR4DARIAAgIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYACwQAAQYABQIABgIBAf4DAfwDAgQDBQQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAAhwAQQAAAgAYAfwfDgAQDQAYEQAQAQAcAgAUAf4fAgAcAQAEARwEBgQEAQQGAgSGBAQGBgQCAf4DAwgCEggAAggEAf8PBQAIBQAQAQAwAgAgBQAQAQAYBAAIAf8PAQINAgIFBAIHAf4HDgIEAQIMAQIPAQIDFQIBAgIDFwIAAgIDFQIBAQIDAR4DARIAAgIAAQYAEwQAAQYACwIAAQYACwQAAQYACwIAAQYACwQAAQYACQIAAgIBAQYBAgQBAQQDBQQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAAhwAQQAAAgAYAfwfCwAYGgAIAgAYBQAQAQAcAgAUAf4fAgAcAQAEARwEBgQEAgQGAQRGBAQGBgQCAf4DAwgCEggAAggEAf8PBQAIBQAQAQAwAQAgAQAwBQAQAQAYBAAIAf8PAYYNAgYFBAYHAf4HDgYEAQYMAQYPAQYDFQYBAgYDFwYAAgYDFQYBAQYDAR4DARIAAgIAAQYAEQQAAgQBAQYBBgIBBQIAAQYACwQAAQYACwIAAQYACwQAAQYACwIAAQYAAgQBBgQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAAhwAQQAAAQAYAQAIAfwPKQAIAwAYAwAcAf4fAgAcAQAEARwEBgQEAgQGAQRGBAQGBgQCAf4DAwgCEggAAggEAf8PBQAIBQAQAQAwAQAgAQAwBQAQAQAYAwAIAQA4Af8/AYQ8AYQ1BQQ1Af41BgQ0CAQEAQQMAQQPAQQDEgQBAgwBARwBAQ4DAQQDFwQAAgQDFQQBAQQDAQ4DARoAAgIAAQYAEQQAAgQDAf4DAgIDCQIBAQYBBAQBBwQAAQYACwIAAQYACwQAAQYACwIAAQYACAQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAARwAQgAAAgAMAfwPLAAIAwAMAf4PAgAMAQAEARwEBgQEAgQGAgRGAwQGBgQCAf4DAwgCEggAAggEAf8PBQAIBQAQAQAwAQAgAQAwBQAQBAAIAQAYAf8fAfwfAYQUAYQVBAQVAf4VDgQUAQQcAQQfAQQTEgQBAQwBAhwRAR4TAQQzAwQgAgRgAgRAAgTABASACgQAAvwHCQQBBASBAgTBAgRBAgRhAgQhAQQjAQ4zARoQAgIQAQYAEAQAAQQCAgQDC/4DAQIDAQYDCwQBAQYBAgIBCQIAAQYACwQAAQYACwIAAQYACAQAAwQCAf4DBgQCBwQGBgQEARwEBgAEARwMGAAAARwAQgAAAgAMAfwPFQAIAQAJAQAIAQAMFAAIAwAMAf4PAgAMAQAEBxwEAxwGARxGAxwGBhwCAf4DAwgCEggAAggEAf8PBQAIBgAQAQAgAQAwBQAQBAAIAQAYAf8fAfwfAoQUAYQVAwQVAf4VDgQUAQQcAQQfAQQTEgQBARwBAhwRAR4TARwzAwQgAgRgAgRAAgTABASACgQAAfwHAfz3BQTxBAQBBASBAQTBAwRBAQRhAwQhAQQjAQ4TARoQAgIQAQYAEAQAAgQDAv4DCQICCv4DAwQDAQQBAQYBCwIBAQYACwQAAQYACwIAAQYACAQAAoQCAQQCAf4DBgQCBwQGBgQEARwEBgAEAR8MGAAAARwAQgAAAgAMBfwHAf4HCIAHAv4HCPwHDv4HDf4PC/4HAf5HA/4HB/4DAwgCDAgABvgDAvgHAf8PBQAIBgAQAQAgBgAQBAAIAQAYGf8fAf4XCwYBBgQBAhwBAhwRAR4TBPw/BPx/Ffz/Av7/CIT/Af7/BPx/BPw/Af4fAR4QAQ4QAQIQCQYACAQAAgQCAf4DAQYCCwICAQYCBwQCCP4DAv4BBgIBAQYBCQQBAgQAAQYACwIAAQYACAQAAYQCAf4CAQQCAf4DBgQCBwQGBgQEARwEBgAEAR8MGAAAARwAQgAAEwAGBwAHDQgGCBAGARAOAxAGAgAGCAAEBAAGAQBmAgAGBgACAfgDAwgCDAgAAfgDBQgCAggGAfgPBQAIBQAQAQAwAQAgBgAQBAAIAQAYAfgfAgAUFQAQAf8fAf4XCwIBBwQBARwBAhwRAR4TAfw/AwAgAQBgAwBAAfzABASAARwABwQAAfwAFwAAAQACAf4CAYACAYISA4ITBIIDAYICA4IDAYYDCIQDA/4HAQQGAQAGFgACBgICCv4DAgQDBgQBAQYBAgIBCQIAAQYACAQAAoQCAQQCAYQDBgQCBwQGBgQEARwEBgAEARwMGAAAARwAQgAAEAAGBwAHAf4HAgAHDQgGDBAGAgAGDAAAAQAgCAAAAfgBDwgAAfgDBQgCAggGAfgPBAAIAQAYBQAQAQAwAQAgBgAQBAAIAQAYAfgfAgAUFQAQAf8fAf4XCwIDCAQDAhwTAf4XAf4/AwAgAQBgAwBAAfzABASACAQAAfwAGAAAAoACBIIQBIIAAoICAYIDAYICAYYAAoQCBYQAAYQDAoQHAf4HAQQEBQAEAgAGEAACDAICAQYCAgQCCf4DAQYDAgIDCQIAAQYACAQAAoQCAQQCAYQDBgQCBwQGBgQEARwEBgAEARwMGAAAARwATwAACAABAgAAAf4BAQADAQACAQgCDAgADBAADgAAAgAgBwAAAfgBDwgAAfgDBQgCAggGAfgPBAAIAQAYBQAQAQAwAQAgAQAwBQAQBAAIAQAYAfgfAgAUFQAQAf8fAQIQCwIACAQAAwQQAfw/AwAgAQBgAwBAAfxABQSABwQAAfwAGAAAAoAABIIQCIIAAYYACIQAAoQGAf4HAQQECAAEBAAGCwACDAICAQYCCgQCAf4DAQYDAQIDCgIAAQYACAQAAoQCAQQCAYQDBgQCBwQGBgQEARwEBgAEARwMFwAAAhwATQAABwABBQAAAv4DAQACAQgGDAgADBAADwAAAQAgBwAAAfgBDwgAAfgPBAgOAQgCAggGAfgPBAAIAQAYBQAQAQAwAQAgAQAwBQAQBAAIAQAYAQAeAhAUBRAQBXAQCwAQAf8fAQIQCwIACAQAAwQQAfw/BAAgAwBAAfxABQSABwQAAfwAGAAAAoAABIIQCIIAAYYACIQAAoQEAf4HAQQEEAAEAgAGBQACDAICAQYCCgQCAf4DAQYDAQIDCgIAAQYACAQAAoQCAQQCAYQDBgQCBwQGBgQEARwEBgAEARwMFwAAAh8ASgAACAABCAAAAf4DAQACAQgGDAgADBAADwAAAQAgBwAAAfgBDwgAAfgPAwgKAQgOAQgCAggGAfgPBAAIAQAYBQAQAgAgAQAwBQAQBAAIAQAYAQAeAhAUChAQCwAQAf8fAQIQCwIACAQAAwQQAfw/BAAgAwBAAfxABQSABwQAAfwAGAAAAoAABIIQCIIAAYYAB4QAA4QMAf4PAQQMFAAEAgAGGAACAf4DAgICCgIAAQYACAQAAoQCAQQCAYQDBgQCBwQGBgQEARwEBgAEARwMFwAAAhwASAAABwABCwAAAf4DAQACAggGCwgADBAAEAAAAQAgBgAAAfgBDwgAAfgPAQgOAggKAQgOAQgCAggGAfgPBAAIBgAQAgAgAQAwBQAQBAAIAQAYAQAeAhAUChAQCwAQAf8fAQIQCwIACAQAAwQQAfw/BAAgAwBAAfxABQSABwQAAfwAGAAAAoAABIIQBoIAAcIAAeIAAeYAAeQABoQAA4QMAf4PAQQIAQAIAgAMFQAEDwAGBwACAf4HAgIGCgIAAQYACAQAAoQCAQQCAYQDBgQCBwQGBgQEARwEBgAEARwMFwAAAhwARQAACAABDQAAAeABAf4HAQgGAQgECwgADBAAEAAAAQAgBgAAAfgBAQgBDggAAfgDAQgOAQgKAggOAQgCAggGAfgPBAAIBQAQAQAwAwAgBQAQBAAIAQAYAQAeAhAUChAQCwAQAf8fAQIQCwIACAQAAwQQAfw/BAAgAQBgAgBAAfxAAQTABASABwQAAfwAGAAAAf4AAYAABIIQAoIAAcIABPIAAboAAb4AAbwABvwAAYQMAv4MAf4PAQQIBQAIAQAMJQAEAQAGAgAEAf4HAgIGCgIAAQYACAQAAoQCAYQDAYYDBYQDAfQDAvQHBPwHAQQGBgQEARwEBgAEARwMFwAAARwAQwAACAABEQAAAf4HAggEAQgMCggADBAAEAAAAgAgBQAAAfgAAcgBDggAAfgDAmgPAmgDAQgDAggHAfgPBAAIBQAQAQAwAwAgBQAQAQAYAwAIAQAYAQAeAhAUChAQCwAQAf8fAQIQCwIACAQAAwQQAfw/BAAgAQBgAgBAAfxAAQTABASABwQAAfwAGQAAAXwABH4QA34AAT4AAx4ACQ4AAX4IAn4MAf4PAQQIBwAIBQAMIgAEAf4HAgIGCgIAAQYACAQAAoQCAYQDAYYDBgQCBQQGAfwHAQAGDQAEARwMFwAAARwAQAAACAABFAAAAf4HAfgHAQgEAQgMCggADBAAEQAAAQAgBQAAAXgAAcgBDQgAAWgAAfgDBGgDAQgDAggHAfgPBAAIBQAQAQAwAwAgAQAwBAAQAQAYAwAIAQAYAQAeAhAUChAQCwAQAf8fAQIQCwIACAQAAwQQAfw/BAAgAQBgAgBAAfxAAfzAAf6AA4SABYQAAv4AAfwAGgAABAIQCAIAAQYABwQAAgQYAf4PAgQIDAAIAwAMHwAEAf4HAgAEEwAAAYACAf4CAQACAQYCBgQCBQQGAfwHAQAGDQAEARwMFwAAARwAPgAACAABFwAAAf4HAQgEAQgMAQgICQgADBAAEQAAAQAgBQAAAXgAAcgBDQgAAWgAAfgDBGgDAQgDAggHAfgPBAAIBQAQAQAwAwAgAQAwBAAQAQAYAwAIAQAYAQAeAhAUChAQCwAQAf8fAQIQCwIACAQAAgQQATQQAfw/BAAgAQBgAwBAAYDAAf6AA4CABYAAAv4AGwAABAIQCAIAAQYABwQAAgQIAf4PAQQAAQQIEAAIAgAMHAAEAf4HAQAEAQAMEwAAAYACAf4CAQACAQYCBgQCBQQGAfwHAQAGDQAEAR8MFwAAARwAOwAACAABGgAAAf4HAQgMAggICQgADBAAEQAAAgAgBAAAAXgAAcgBAQgBDAgAAWgAAfgDBGgDAQgDAggHAfgPBAAIBQAQBAAgAQAwBAAQAQAYAwAIAQAYAQAeAhAcChAYAgAYCQAQAf8fAQIQCwIACAQAAQQQARwQAXwQAfw/BAAgAQBgBABABACAIgAABAIQCAIAAQYABwQAAgQMAf4HAgQACQAACwAIAwAMAQAECwAMAQAIBwAMAgAIAX4PAf4PAgAMFgAAAQYAAgQABgQCAwQGAfwHDgAEAR8AFwAAARwAOQAABwABHQAAAT4HAf4PAggYCQgADBAAEgAAAQAgBAAAATgAAegAAYgBDAgAAWgABvgDAvgHAfgPBAAIBQAQBAAgAQAwBQAQAwAIAQAYAfgfAXAcARAcCRAYAfAfAvgfBxAeAvgfAf8fAQYQCwYACAQAAQQQARwQAXQQAfw/BAAgAQBgBABABACAIgAABAIQCAIAAQYABwQAAQQMAQQEAf4HAgQAEwAAGgAIAf4PAwAMFgAAAQYAAgQABgQCAwQGAfwHDgAEARwAFwAAARwANgAACAABHgAAAQAIAQgIAf4PAwgICAgADBAAEgAAAQAgBAAAATgAAegAAYgBDAgABGgAAwgAAggEAfgPBAAIBQAQBAAgAQAwBQAQAwAIAQAYAfgfAXAcARAcCRAYAfAfChAYAXAYAX8YAQQYEwQAAQQQARwQAXQQAfw/BAAgAQBgBABABACAIgAABAIQCAIAAQYABwQAAQQMAQQEAf4HAgQAHAAAEQAIAf4PAgAMAQAIFgAAAQYAAgQABgQCAwQGAfwHDgAEARwAFgAAAhwAMwAACAABHwAAAwAIAQgIAf4PAR4MAggMCAgADBAAEgAAAgAgAwAAATgAAegAAYgBEwgAAggEAfgPBAAIBQAQBQAgBQAQAwAIAQAYAfgfAXAcARAcCRAYAfAfChAYAXAYAX8YAQQYEwQAAQQQARwQAXQQAfw/BAAgAQBgBABABACAIgAABAIQCAIAAQYABwQAAgQEAf4HAgQAJgAABwAIAf4PAQAIAQAYAQAIFgAAAQYAAgQABgQCAwQGAfwHDgAEARwAFgAAAhwAMQAABwABHwAABgAIAggIAf4PAggMCAgADBAAEwAAAQAgAwAAATgAAegBAYgBEwgAAggEAfgPAwAIAQAYBAAQAQAwBQAgBQAQAwAIAQAYAfgfAXAcARAcCRAYAfAfChAYAXAYAX8YAQQYEwQAAQQQATwQAWQQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABwQAAQQEAQQGAf4DAgQALQAAAf4PAQAMAgAYFgAAAQYAAgQABgQCAwQGAfwHDQAEARwEARwAFgAAAR8AARwALgAACAABHgAACQAIAggIAf4PAwgMBwgADBAAEwAAAQAgAwAAATgAAegBFAgAAggEAfgPAwAIAQAYBAAQAQAwBQAgBQAQAwAIAQAYAfgfAXAcARAcCRAYAdAfAhAYCBAIAXAIAX8IAQQIEwQAAQwQATwQAWQQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABgQAAgQGAQQCAf4DAgQALQAAAf4HAQAMAgAIFgAAAQYAAgQABgQCAwQGAfwHDQAEARwEARwAFgAAAh8AKwAACAABHwAACwAIAQgIAQgMAf4PAQ4PAggEBwgADBAAFAAAAQAgAgAAATgAAegBFAgAAggEAfgPAwAIAQAYAgAQAggQAQgwBQggA3gQAgAQAwAIAQAYAfgfAXAcARAcCRAYAdAfAhAYCBAIAXAIAX8IAQQIEwQAAQwQATwQAeQQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABgQAAQQGAgQCAf4DAgQALQAAAf4HAQAEAQAMFwAAAQYAAgQABgQCAwQGAfwHDQAEAR8EAR8AFgAAAhwAKgAABwABHgAACQAIBQAMAwgEAf4HAggGBwgADBAAFAAAAQAgAgAAATgAAegBFAgAAggEAfgPAwAIAwAQAggQBgggAQgwAQgQAXgQAgAQBAAIAfgPAXAMARAMCRAIAdAPChAIAXAIAV8IAQwIEwwAAQwQATwQAewQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABgQAAgQCAcQDAf4DAgQALQAAAf4HAQAEAQAMFwAAAQYAAgQABgQCAwQGAfwHDQAEAR8EAR8AFgAAARwALAAAAQADAQABAf4BHwAABwAIAwAMBgAEAwgEAf4HAwgGBggADBAAFAAAAgAgAQAAATgAAegBFAgAAggEAfgPAwAIAwAQAQgQAQgwBgggAQgwAQgQAXgQAgAQBAAIAfgPAXAMARAMCRAIAdAPChAIAfAPAf8PAQgIEwgAAQgQAXgQAcgQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABgQAAgQCAf4DAwQALQAAAf4HAQAEAQAMFwAAAQYAAgQABgQCAwQGAfwHDQAEARwEARwAFgAAARwALAAAAQADAQABAf4BHAAABgAIBAAMCQAEAwgEAv4HAggGBggADBAAFQAAAQAgAQAAATgAAegBFAgAAggEAfgPAwAIAwAQAQgQAQgwBgggAQgwAQgQAXgQAgAQBAAIAfgPAXAMARAMCRAIAdAPChAIAfAPAf8PAQgIEwgAARgQAXgQAcgQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABgQAAgQDAf4BAwQALQAAAf4HAgAEFwAAAQYAAgQABgQCAwQGAfwHDQAEARwEFwAAARwALAAAAgADAQYCAf4DGAAABAAIBAAMDgAEAggEAggGAf4DAggCBggADBAAFQAAAQAgAQAAAfgBAegBFAgAAggEAfgPAwAIAwAQAQgQAQgwBwggAQgQAXgQAgAQAQAYAwAIAfgPAXAMARAMCRAIAfAPCxAIAR8IAQgIEwgAARgQAXgQAcgQAfw/BAAgAQBgBABAAQDABACAIQAABAIQCAIAAQYABgQAAQQDAQQBAf4BAgQBAQQALAAAAf4DAQ4DAgAGFwAAAQYAAgQABgQCAwQGAfwHDQAEARwEFwAAARwALQAAAgACAf4DFgAAAgAIAwAMEwAEAggGAggCAv4DAggDBQgACxAADfgDCQAAAQAgAQBgAfgBFQgAAggEAfgPAwAIAwAQAQgQCAggAQgQAXgQAgAQAQAYAwAIAfgPAXAMARAMCRAIAfAPAhAICRAAAR8AFAgAARgQAXgQAcgQAfw/BAAgAQBgBABAAQDABQCAIAAABAIQCAIAAQYABgQAAQQDBQQBCQABIwAAAf4DAgACAQAGFwAAAQYAAgQABgQCAwQGAfwHDQAEARwEFwAAARwAJgAAAYAAAYABBQAAAQAGAQACAf4DAQ4DEgAABAAIEgAEBAAGAQACBQgCAf4DAggDBQgACxAAAfgDBwACBAADAfgDCgAAAQBAAfgBFQgAAQgEASgEAfgPAwAIAwAQAQgQCAggAQgQAXgQAgAQAQAYAwAIAfgPAXAMARAMCRAIAfAPAhAICRAAAR8AFAgAARgQAXgQAYgRAfw/BAAgAQBgBABAAQDABQCAIAAABAIQCAIAAQYABgQABgQBEgABGgAAAf4DAgACAQAGFwAAAQYAAgQAAQQCAvwDAxwCAxwGAfwHDQAEARwEFgAAAhwAJQAAAoAAAoAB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AQgeAQgaAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQYgAABBwAJwAAARwAFwAABYAAEQAAAf4HAQAEAgAMAQAAAgAMAX4PAf4HBgAEAgAGBQACBggCAv4DAf4BBQgBLwgAAggCDAgAATgAAXgAARgAWwgAAQgeAQgaAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQYAAAAh8AARwAKQAAAhwAFgAABYAAEgAAAf4HAf4PAgAMAQAEAQAMAgAEAf4HAwAEAgAGBQACBggCA/4DBQgBMAgAAwgCDggAATgAXAgAAQgeAQgaAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQXQAAAxwAAR8AKwAAAhwAFAAABYAAEwAAAQAIAQAMAf4PAYAHAgAEAQAAAQAEAQAGAf4HAT4EAQAEAQAGBAACBggCAQgDAv4DBQgBMQgAAwgCEAgAATgAXAgAAQgeAQgaAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQWwAAAxwALgAAAhwAEwAABYAAEwAAAQAEAQAMAgAEAf4HBgAGAf4HBAACBggCAv4DAf4BBQgBMggAAggCEggAATgAXAgAAggeAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQWAAABBwAMAAAAhwAEQAABYAAEwAABgAEAv4HBQAGAf4DAQACBggCBP4DBAgBHAgAAQgHFggAAQgGAQgCFAgAATgAXAgAAggeAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQVQAAAh8AAxwAMgAAARwAEQAABYAAEwAACAAEAv4HAQAGAwACAv4DAwgCAQgDA/4DAQgDBAgBHQgAAvgHAQgHEwgAAggEAQgGFQgAATgAXAgAAQgeAQgaAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQVAAAARwAAh8ANQAAAR8AEAAABYAAEgAACgAEAQAGAf4DAQACAQADAwgDAf4DAQgCA/4DAQgDBAgBHwgAAvgHAfgFAvgHEAgAAggEGAgAATgAXAgAAQgeAQgaAQgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQUQAABBwANwAAAR8ADgAABYAAEwAACQAEAgAGAQACAY4DAf4DBAgDAv4DAQgDBAgBIQgAAQgHAfgHAwgFAfgFAfgHDggAAggEGQgAATgAFQgAAQgHRAgAARgAATgAATgeAXgaAWgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQTwAAAxwAOgAAARwADQAABYAAEgAACQAEAgAGBAgCAv4DBAgDBAgBIwgAAfgHBAgFAWgHAfgHAfgDAWgACQgAAggIAQgMGwgAATgAFQgAAwgHDggAAxgAMAgAARgAAjgAAXgeAVgaAfgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQTAAABRwAOwAAARwACwAABYAAEwAABwAEAgAGAQACBwgCAf4DAggBAYgBAggBJQgAAvgHAwgFAmgHAWgDAvgDAmgABQgAAwgIHAgAAngAEggAAQgGAQgAAQgHAQgPAQgEAQgPDAgABRgALwgAAzgAASgAAfgeAegeAegQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQSgAAAh8AAhwAPgAAARwACgAABYAAEwAABgAEAQAGAQACCAgCAggDAYoBAf4BA4gBJQgAAvgHAggEAggFAWgHBGgDAfgBAWgABAgAAQgQAQgYHggAAUgAAXgACwgAASgABjgAAjgGAQgHAcgfAQgfAQgPCggACBgALQgAAjgAAXgAATgAAfgAAfgQAegQAcgQAfw/BAAgAQBgBABAAQDABQCAIAAABAAQSAAAAhwAAh8APwAAAhwACAAABYAAEwAABwAEAQAGCQgCAQgDAwgBAv4BAogBJAgAAvgHAQgEAhgEARgMAXgPAXgHAXgDAnADAfADAXACAhAAARAEARAwARAQIBAAAVAAAXAACxAAATgAAzAAAngAAnAAATgAAvj/AfgfARgeARAIBxAAAxgABhAAARgAJxAABhAIA3AIAfAIAdAIAdAYAfAYAdAYAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQRQAABBwAQgAAAhwABwAABYAAEwAABQAEAQAGAggGCQgCAQgDAwgBAv4BAogBAYgAJAgAAfgHAggEAhgEAhgMARgOAXgPAXgHAfADAXAHAXgGARgAAhAkARAgCBAAGRAEAVAEAXAECxAEATgEAzAEAngEAnAEAvgHAfhPARBsARAMAhAEBxAAARgACBAAARgAJhAABhAIAXAIA/AIAdAIAdAYApAYAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQQwAABBwARAAAAhwABgAABIAAEwAABgAEAQgGCQgCAggDAwgBAYgBAv4BAYgBAogAJAgAAvgHAggEARgEBRgOAfwPAfwHAfAHAfBHARBkARAgChAAGRAEAVAEAXAECxAEAjgEATAEATgEAngEAnAEATgEARAEAhAMARAsARAkARAEBxAAARgACBAAARgAJhAAAhAIAfgPAxAIAXAIAfAIAdAIAfAIAdAIApAYARAYAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQQAAAAR8ABBwARgAAAhwABAAABYAAEwAABAAEAQgEAggGCAgCAQgDBQgBAv4BAogBAYgAJQgAAvgHAggEAQgGARgGAhgOA/wPAfgHAfwHAvj/ARgEAhgACRAAAhAMMfgPARgsARg8NxgAAhgICfgPA/gfAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQPgAAARwAAh8AARwASQAAAhwAAwAABYAAEwAAAwAEAQgEAggGCAgCAggDBQgBAv4BAogBAYgAJwgAAvgHAwgGAfwHAvwPAYgPAfgPAggGAfwHAfgHAQgEAggACRAAAhAMAfgPLwAIAfgPAggMAggQBggAChgAGwgAARgACRAAAhAIAfAPCBAIAhAYAXAYAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQPAAABBwASwAAARwAAgAABYAAEwAAAgAEAQgEAggGCggCAggDBAgBAv4BAogBAYgAJggABAgCAfgHA/wHAwgEAfgPAwgEAfwHAwgMAQgACRAAAhAMAfgPLwAIAfgPAggMAggAAQgYAQgIBQgAChgAGggAARgACRAAAhAIAfAPCBAIAhAYAXAYAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQOgAAAxwATgAAARwAAQAABYAAEwAAAwgEAQgGCwgCAQgDBQgBAv4BAogBAYgAJQgABQgCA/wHAfAHAwgEAfgHBAgEAvwPAggMAQgACRAAAhAIAfgPLwAIAfgPAggIAwgAAggIBAgAChgAGQgAAQgIARgICxAIAfAPCBAIAhAYAXAYAfw/AQAoAwAgAQBgBABAAQDABQCAIAAABAAQNwAABBwAUAAAAZ8ABIAAEwAABAgEAQgGCggCAggDBAgBAYgBAf4BAogBAYgAJAgABQgCAfwDAvwHAwAEAfAHAfgHAQgEAvgHAggEAQgMAggIAfwPAggMAQgICRAAAhAYAfgfBgAQAwAYIwAIAwAYAfgfAggYBQgAAQgIAQgMAwgAChgAGAgAAQgIAfgPAfAPChAIAdAPCBAIAhAYAXAYAfw/AQAoAwAgAQBgBABAAQDABACAIQAABAAQNQAAAh8AAhwAUgAAAZ8BAYAAAv4AEgAAAQgABAgEAQgGCQgCAggDBQgBAv4BAogBAYgAIggABQgCAfwDAvwHBwAEAQgEAvgHAQgEAggMAwgIAfwPAQgMAQgIAQgYCRAAAhAYAfgfEQAQBAAYCgAIBAAYDAAQAfgfAggYBggAAwgEAQgAChgAGAgAAQgIAfgPAfAPChAIAdAPCBAIAhAYAXAYAfw/AQAoAwAgAQBgBABAAQDABACAIQAABAAQMwAAAhwAAh8AVAAAARwAAZwBAYABAf4BAYIBDgAAAggABAgEAggGCAgCAggDBQgBAYgBAv4BAogBIggABAgCAfwDAvwHAQAGCQAEAQgEAggMBggIAegPAfwPAggYCRAAAhAYAfgfLwAQAfgfAggYCAgAAwgEChgAFwgAAQgIAVgIAXAIChAIAdAPCBAIAhAYAXAYAfw/AQAoAwAgAQBgBABAAQDABACAIQAABAAQMAAABBwAWAAAAhwBAQABAf4BDAAAAwgABQgEAQgGBwgCAggDBggBAv4BAogBAYgAIAgABQgCAfwDAvwHCwAEAQAMAQgMCAgIAQgYAfwfAggYARAYCBAAAhAQAfgfLwAQAfgfAggQCQgAAggEARgECRgAFwgAAQgIAXgIAXAICBAIAhAYAdAfChAYAXAYAfw/AQA4AwAgAQBgBABAAQDABACAIQAABAAQLgAAAxwAWwAAARwAARwBAQABAv4BCAAABQgABAgEAQgGBwgCAggDBwgBAv4BAogBAYgAHggABQgCBPwHCwAEAQAMAgAIBwgIAggYAQgQAfwfAfgfAQgYARAQCBAAAhAwAfg/AgAgAgAwKwAQAfg/AggwCwgAARgGAhgCBhgAGAgAAQgIAXgIAXAICBAIAhAYAdAfChAYAXAYAfw/AQA4AwAgAQBgBABAAQDABACAIQAABAAQKwAABRwAXQAAARwDAQADAQABAf4BAYYBBQAABQgABggEAQgGBggCAQgDBwgBAv4BAogBAYgAHggABAgCAQgGA/wHDAAEAgAMAwAIBggIAQgYBAgQAfwfAQgQARAQARAwBxAAAhAwAfg/BgAgAwAwIAAQAwAwAwAgAfg/AggwDAgAARgAAhgCAxgAGggAAQgYAXgYAXAYChAYAfAfChAYAXAYAfw/AQA4AwAgAQBgBABAAQDABACAIQAABAAQKQAAARwAAh8AARwAYAAAARwAARwDAQADAQACAf4DAgAABwgABQgEAQgGBwgCAQgDBggBAYgBAv4BAogBAYgAHAgABAgCAQgGA/wHDQAEAQAMBgAIBAgIAQgYBggQAfwfAQgQARAwARAQBxAAAhAwAfg/DQAgBAAwDwAQBQAwCgAgAfg/AggwDAgAAhgAAhgCAQgCGwgAAQgYAXgYAXAYChAYAfAfChAYAXAYAfw/AQA4AwAgAQBgBABAAQDABACAIQAABAAQJwAAAxwAAR8AYwAAARwAARwCAQACAv4DBggABwgEBggCAggDBggBAv4BAogBAYgAHAgAAwgCAQgGA/wHAQAGDQAEAgAMBwAIAggIAQgYCAgQAvwfARAYARAQBhAAAhAgARAwAfg/EwAgBAAwAwAQBAAwEQAgAfg/AQgwAgggDAgAARgAAggAAwgCGQgAAQgYAXgYAXAYChAYAfAfChAYAXAYAfw/AQA4AwAgAQBgBABAAQDABACAIQAABAAQJAAABBwAZgAAARwAARwCAQAGAQgCAf4DAY4DBAgABggEAQgGBwgCAQgDBggBAv4BAogBAYgAGggABAgCBPwHDQAEAgAMCgAIAQgYCAgQAwgAAfwPARAIAhAYBRAAAhBgARAgAfg/LwAgAfg/AQggAghgEQgAAggCGAgAAQgQAfgfDPAfChAYAXAYAfw/AQA4AwAgAQBgBABABACAIgAABAAQIgAABBwAaQAAARwAAQAGAggGAf4HAggAAQgIAQgMBQgEAQgGBggCAQgDBggBAYgBAf4BAYgBAogAGQgABAgCAQgGA/wHDAAEAwAMCgAIAwAYBggQBggAAfwPAhAIARAYBRAAAhAgARAwAfg/LwAAAfg/AQgwAgggEggAAwgCFggAAQgQAfgfCQAQAgAYCxAYAXAYAfw/AQA4AwAgAQBgBABABACAIgAABAAQHwAAAh8AAxwAawAAAh8AAQAEAggEAf4HAggMBAgEAQgGBwgCAQgDBggBAv4BAYgBAogAGAgABAgCBPwHCgAEAwAMDQAIAQAYAwAQBAgQCAgAATwAAfwPAhAIBhAAAhAwAfgfLwAAAfgfAQgQAQgwFQgAAggCFQgAAQgQAfgfCwAQCxAQAXAQAfw/AQAwAwAgAQBgBABABACAIgAABAAQHQAAAhwAAh8AbwAAAR8AARwEAQgEAQgMAv4PBQgEBwgCAQgDBQgBAYgBAv4BAogAGAgAAwgCAQgGA/wHCgAEAgAMDwAIAQAYBQAQAQgQDAgAAfwPAhAMARAIBRAAARAwARAQAfgfLwAAAfgfAQgQAQgwFggAAwgCEwgAAQgQAfgfCwAQCxAQAXAQAfw/AQAwAwAgAQBgAwBAAQDABACAIgAABAAQGwAABBwAcQAAAhwAAQAMAggMAf4HAQ4EAggEAggGBggCAQgDBQgBAv4BAYgBAogAGQgAAggGAvwHCwAEAQAMEAAIAgAYBAAQAgAADQgAAfwHARwGARAEARAMBRAAARAwARAQAfgfLwAAAfgfAQgQAQgwGAgAAggCEggAAQgQAfgfCwAQCxAQAXAQAfw/AQAwAwAgAQBgAwBAAQDABACAIgAABAAQGQAAAxwAdQAAARwAAQAAAQgMAQgEAQgGAf4HAggEBggCAQgDBQgBAYgBAv4BAYgBAogAGggAAQgGAQAGAvwHBQAEBQAMEQAIAQAYBAAQBAAADQgAARAAAfwHARAEARAMBRAAAhAQAfgfLwAAAfgfAggQGggAAggCEAgAAQgQAfgfCwAQCxAQAXAQAfw/AQAwAwAgAQBgAwBAAQDABACAIgAABAAQFgAABBwAdwAAAhwAAggEAQgGAv4HBggCAQgDBQgBAv4BAYgBAogAGwgAAgAAAgAGAfwHAwAEAgAMEgAIAwAYAwAQBwAADQgAARAAAfwHAxAEBBAAAhAYAfgPLwAAAfgPAggYGwgAAQgGAggEDggAAQgQAfgfCwAQCxAQAXAQAfw/AQAwAwAgAQBgAwBAAQDABACAIgAABAAQFAAAAh8AAhwAegAAAhwAAwgGAf4HAb4DAwgCAQgDBggBAv4BAYgBAogAGggABAAAAgAEAfwHAgAMEQAIAwAYBAAQCgAADQgAARAAAvwHARAEARAGBBAAARAYARAIAfgPLwAAAfgPATgIATgYAjgAGwgAAggEAUgEAggABHgAAfgABQgAAQgQAfgfCwAQCxAQAXAQAfw/AQAwAwAgBABABQCAIgAABAAQEgAAAxwAAR8AfAAAAhwAAQgAAQgGAggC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";

function unpack2(runs, wide = false) {
    const data = atob(runs),
        cells = wide ? new Uint16Array(gridSize * gridSize) : new Uint8Array(gridSize * gridSize);
    let offset2 = 0;
    for (let i = 0; i < data.length; i += wide ? 3 : 2) {
        const end = offset2 + data.charCodeAt(i);
        cells.fill(data.charCodeAt(i + 1) | (wide ? data.charCodeAt(i + 2) << 8 : 0), offset2, end);
        offset2 = end
    }
    if (offset2 !== cells.length) throw new Error("Incomplete village collision grid");
    return cells
}
var floors;
var cover2;
var solids3;
var ix = value => (value - gridOrigin) / cell3;

function sample(data, x, z) {
    return x < 0 || z < 0 || x >= gridSize || z >= gridSize ? 0 : data[z * gridSize + x]
}

function villageFloor(x, z) {
    floors ? ? = unpack2(floorRuns);
    const u = ix(x),
        v = ix(z),
        nearest2 = sample(floors, Math.round(u), Math.round(v));
    if (!nearest2) return null;
    const left2 = Math.floor(u),
        top3 = Math.floor(v);
    let sum = 0;
    for (let dz = 0; dz < 2; dz++)
        for (let dx = 0; dx < 2; dx++) {
            const code = sample(floors, left2 + dx, top3 + dz);
            const weight = (dx ? u - left2 : 1 - u + left2) * (dz ? v - top3 : 1 - v + top3);
            sum += (code && Math.abs(nearest2 - code) <= 7 ? code : nearest2) * weight
        }
    return (sum - 70) / 20
}

function villageWall(x, z) {
    cover2 ? ? = unpack2(coverRuns);
    return !!sample(cover2, Math.round(ix(x)), Math.round(ix(z)))
}

function villageSolid(x, y, z) {
    solids3 ? ? = unpack2(solidRuns, true);
    const band = Math.floor((y + 1) * 2);
    return band >= 0 && band < 16 && !!(sample(solids3, Math.round(ix(x)), Math.round(ix(z))) & 1 << band)
}
var practiceMarks = [
    [18, 7],
    [16, 14],
    [23, 4]
];

function villageSpawn(index2) {
    const team = index2 % 2,
        slot = Math.floor(index2 / 2);
    const [x, , z] = starts[team * 5 + slot], other = starts[(1 - team) * 5];
    return {
        x,
        y: villageFloor(x, z),
        z,
        team,
        heading: Math.atan2(other[0] - x, other[2] - z)
    }
}

function jumpVillage(r, t) {
    if (r.respawnAt || r.stun > t || r.input.crouch || r.crouched || t < (r.nextJump ? ? 0)) return false;
    if (r.airborne && t > (r.edgeUntil ? ? -1)) {
        if (r.vy < 0 && r.y - r.ground < .55) {
            r.jumpUntil = t + .115;
            return true
        }
        return false
    }
    r.vy = 7.4;
    r.nextJump = t + .27;
    r.airborne = true;
    r.activity = "jump";
    r.edgeUntil = r.jumpUntil = -1;
    return true
}

function moveVillage(r, dt, t, doors2) {
    const input = r.input,
        stunned = r.stun > t;
    const yard2 = r.map === "docks",
        bank = r.map === "bank";
    const solid = r.map === "house" ? (x, y, z) => courtyardSolid(x, y, z, doors2, t) : (x, y, z) => bank ? bankSolid(x, y, z, doors2, t) : villageSolid(x, y, z);
    const floor = r.map === "house" ? courtyardFloor : (x, z) => bank ? bankFloor(x, z, r.ground ? ? r.y) : yard2 ? dockFloor(x, z, .23) : villageFloor(x, z);
    r.crouched = !r.airborne && input.crouch === true;
    if (!r.airborne && r.jumpUntil >= t) jumpVillage(r, t);
    if (r.airborne) {
        const oldY = r.y;
        r.y += r.vy * dt - 12 * dt * dt;
        r.vy -= 24 * dt;
        if (!yard2 && r.vy > 0 && solid(r.x, r.y + 1.64, r.z)) {
            r.y = oldY;
            r.vy = 0
        }
    }
    const pace = (r.crouched ? 2.15 : bank || r.map === "house" ? 4.35 : 5.4) * (r.captive ? .79 : 1);
    const smoothing = 1 - Math.exp(-dt * (stunned ? 32 : r.airborne ? 7 : 16));
    r.vx += ((stunned ? 0 : pace * input.x) - r.vx) * smoothing;
    r.vz += ((stunned ? 0 : pace * input.z) - r.vz) * smoothing;
    const dx = r.vx * dt,
        dz = r.vz * dt;

    function advance(x, z) {
        const y = floor(x, z);
        if (y === null || y > r.y + (r.airborne ? .065 : .36)) return false;
        if ((bank || r.map === "house") && doorBlocksMove(doors2, t, x, r.y, z)) return false;
        if (!yard2 && r.airborne && r.y - y > .16 && solid(x, r.y + 1.54, z)) return false;
        r.x = x;
        r.z = z;
        if (!r.airborne && r.y - y > .36) {
            r.airborne = true;
            r.vy = 0;
            r.edgeUntil = t + .085
        }
        if (!r.airborne) r.y = y;
        r.ground = y;
        return true
    }
    if (!advance(r.x + dx, r.z + dz)) {
        if (!advance(r.x + dx, r.z)) r.vx = 0;
        if (!advance(r.x, r.z + dz)) r.vz = 0
    }
    r.ground = floor(r.x, r.z);
    if (r.airborne && r.y <= r.ground && r.vy <= 0) {
        r.airborne = false;
        r.y = r.ground;
        r.vy = 0
    }
    r.speed = Math.hypot(r.vx, r.vz);
    if (Math.hypot(input.ax, input.az) > .02) r.heading = Math.atan2(input.ax, input.az);
    r.activity = stunned ? "reset" : r.airborne ? "jump" : r.speed > .18 ? "run" : "idle"
}
var circuitLength = 1245.804;
var roadSamples = [
    [6.19, 71.31, 10.965, 10.537, 10.137, 9.926, 9.848, 9.847, 9.882, 9.93, 9.984, 10.039, 10.11, 10.204, 10.272],
    [6.239, 69.843, 10.82, 10.382, 10.043, 9.882, 9.824, 9.82, 9.842, 9.876, 9.921, 9.979, 10.054, 10.139, 10.163],
    [6.288, 68.377, 10.615, 10.278, 10.049, 9.951, 9.915, 9.911, 9.921, 9.939, 9.972, 10.022, 10.082, 10.125, 10.06],
    [6.346, 66.911, 10.414, 10.232, 10.133, 10.094, 10.076, 10.07, 10.071, 10.076, 10.091, 10.118, 10.142, 10.111, 9.942],
    [6.405, 65.444, 10.292, 10.233, 10.226, 10.225, 10.218, 10.211, 10.206, 10.203, 10.205, 10.208, 10.193, 10.095, 9.852],
    [6.463, 63.978, 10.228, 10.217, 10.232, 10.236, 10.231, 10.225, 10.222, 10.223, 10.229, 10.232, 10.2, 10.062, 9.776],
    [6.522, 62.512, 10.14, 10.12, 10.111, 10.098, 10.09, 10.089, 10.093, 10.105, 10.131, 10.154, 10.128, 9.978, 9.667],
    [6.581, 61.046, 9.994, 9.959, 9.93, 9.906, 9.895, 9.894, 9.901, 9.921, 9.959, 9.996, 9.973, 9.814, 9.492],
    [6.647, 59.58, 9.832, 9.796, 9.757, 9.725, 9.709, 9.706, 9.712, 9.733, 9.769, 9.799, 9.75, 9.561, 9.215],
    [6.716, 58.114, 9.662, 9.632, 9.591, 9.553, 9.535, 9.532, 9.537, 9.554, 9.578, 9.588, 9.493, 9.252, 8.85],
    [6.776, 56.648, 9.467, 9.452, 9.421, 9.388, 9.373, 9.372, 9.378, 9.39, 9.396, 9.372, 9.217, 8.899, 8.415],
    [6.843, 55.182, 9.254, 9.259, 9.238, 9.21, 9.196, 9.197, 9.209, 9.222, 9.213, 9.141, 8.922, 8.525, 8.051],
    [6.911, 53.716, 9.024, 9.037, 9.018, 8.983, 8.96, 8.959, 8.979, 9.003, 8.993, 8.894, 8.638, 8.207, 7.803],
    [6.98, 52.251, 8.777, 8.779, 8.748, 8.695, 8.66, 8.655, 8.682, 8.72, 8.726, 8.626, 8.365, 7.931, 7.497],
    [7.055, 50.785, 8.524, 8.501, 8.444, 8.375, 8.331, 8.325, 8.353, 8.399, 8.414, 8.314, 8.045, 7.599, 7.183],
    [7.126, 49.32, 8.252, 8.204, 8.12, 8.038, 7.992, 7.989, 8.017, 8.06, 8.078, 7.986, 7.727, 7.281, 6.871],
    [7.195, 47.854, 7.925, 7.865, 7.77, 7.685, 7.64, 7.645, 7.673, 7.713, 7.732, 7.658, 7.431, 7, 6.565],
    [7.27, 46.388, 7.55, 7.49, 7.402, 7.321, 7.282, 7.291, 7.32, 7.359, 7.379, 7.32, 7.118, 6.711, 6.248],
    [7.341, 44.923, 7.16, 7.095, 7.023, 6.956, 6.923, 6.932, 6.961, 7.001, 7.023, 6.976, 6.793, 6.431, 5.963],
    [7.417, 43.457, 6.8, 6.711, 6.645, 6.59, 6.564, 6.571, 6.599, 6.64, 6.668, 6.638, 6.484, 6.175, 5.752],
    [7.494, 41.992, 6.493, 6.362, 6.283, 6.231, 6.209, 6.213, 6.236, 6.277, 6.314, 6.306, 6.187, 5.931, 5.555],
    [7.573, 40.527, 6.238, 6.055, 5.952, 5.898, 5.878, 5.879, 5.9, 5.937, 5.976, 5.977, 5.886, 5.673, 5.348],
    [7.645, 39.061, 6.037, 5.799, 5.667, 5.61, 5.591, 5.595, 5.614, 5.643, 5.672, 5.666, 5.585, 5.406, 5.131],
    [7.72, 37.596, 5.894, 5.592, 5.423, 5.357, 5.337, 5.342, 5.363, 5.387, 5.405, 5.384, 5.3, 5.141, 4.908],
    [7.803, 36.131, 5.797, 5.424, 5.211, 5.124, 5.095, 5.099, 5.121, 5.146, 5.161, 5.135, 5.05, 4.901, 4.698],
    [7.885, 34.665, 5.712, 5.281, 5.029, 4.911, 4.864, 4.864, 4.887, 4.916, 4.936, 4.918, 4.841, 4.704, 4.522],
    [7.964, 33.2, 5.588, 5.142, 4.868, 4.722, 4.659, 4.655, 4.678, 4.711, 4.733, 4.721, 4.655, 4.532, 4.371],
    [8.047, 31.735, 5.435, 4.997, 4.718, 4.559, 4.489, 4.48, 4.5, 4.529, 4.546, 4.534, 4.475, 4.369, 4.23],
    [8.134, 30.27, 5.289, 4.869, 4.594, 4.429, 4.353, 4.334, 4.346, 4.367, 4.375, 4.36, 4.307, 4.223, 4.111],
    [8.222, 28.806, 5.187, 4.795, 4.52, 4.344, 4.258, 4.225, 4.225, 4.234, 4.235, 4.217, 4.171, 4.104, 4.015],
    [8.31, 27.341, 5.159, 4.795, 4.51, 4.318, 4.22, 4.175, 4.162, 4.163, 4.158, 4.138, 4.097, 4.033, 3.936],
    [8.393, 25.876, 5.184, 4.839, 4.546, 4.348, 4.248, 4.204, 4.193, 4.192, 4.187, 4.174, 4.138, 4.057, 3.911],
    [8.477, 24.411, 5.198, 4.877, 4.607, 4.433, 4.348, 4.318, 4.319, 4.325, 4.325, 4.318, 4.281, 4.169, 3.945],
    [8.568, 22.946, 5.236, 4.954, 4.734, 4.599, 4.531, 4.512, 4.516, 4.526, 4.531, 4.518, 4.459, 4.286, 3.975],
    [8.66, 21.482, 5.385, 5.146, 4.968, 4.852, 4.79, 4.77, 4.77, 4.779, 4.783, 4.755, 4.65, 4.383, 3.979],
    [8.75, 20.017, 5.619, 5.427, 5.268, 5.152, 5.085, 5.063, 5.061, 5.07, 5.068, 5.01, 4.84, 4.461, 4.015],
    [8.838, 18.552, 5.796, 5.659, 5.526, 5.421, 5.36, 5.341, 5.342, 5.351, 5.332, 5.231, 4.982, 4.525, 4.202],
    [8.926, 17.088, 5.81, 5.729, 5.644, 5.57, 5.528, 5.516, 5.523, 5.529, 5.494, 5.362, 5.067, 4.622, 4.35],
    [9.014, 15.623, 5.695, 5.65, 5.6, 5.555, 5.526, 5.517, 5.526, 5.534, 5.507, 5.388, 5.094, 4.613, 4.365],
    [9.102, 14.158, 5.545, 5.51, 5.472, 5.437, 5.412, 5.402, 5.408, 5.418, 5.411, 5.321, 5.057, 4.566, 4.258],
    [9.19, 12.694, 5.398, 5.365, 5.331, 5.305, 5.286, 5.277, 5.28, 5.289, 5.291, 5.216, 4.969, 4.486, 4.135],
    [9.278, 11.229, 5.257, 5.228, 5.205, 5.191, 5.181, 5.177, 5.181, 5.189, 5.19, 5.112, 4.867, 4.393, 4.035],
    [9.366, 9.764, 5.118, 5.097, 5.084, 5.08, 5.079, 5.083, 5.091, 5.104, 5.103, 5.024, 4.779, 4.319, 3.944],
    [9.454, 8.299, 4.967, 4.955, 4.951, 4.954, 4.963, 4.976, 4.994, 5.014, 5.016, 4.945, 4.714, 4.264, 3.865],
    [9.542, 6.835, 4.8, 4.799, 4.809, 4.825, 4.846, 4.869, 4.894, 4.918, 4.923, 4.863, 4.645, 4.201, 3.781],
    [9.63, 5.37, 4.625, 4.642, 4.674, 4.711, 4.747, 4.779, 4.807, 4.83, 4.833, 4.777, 4.56, 4.129, 3.692],
    [9.718, 3.905, 4.46, 4.498, 4.555, 4.614, 4.663, 4.702, 4.731, 4.751, 4.748, 4.692, 4.472, 4.054, 3.605],
    [9.806, 2.44, 4.326, 4.372, 4.446, 4.518, 4.573, 4.614, 4.644, 4.661, 4.655, 4.592, 4.378, 3.976, 3.502],
    [9.891, .975, 4.22, 4.252, 4.329, 4.4, 4.45, 4.487, 4.514, 4.531, 4.524, 4.454, 4.25, 3.866, 3.372],
    [9.975, -.49, 4.111, 4.106, 4.167, 4.232, 4.277, 4.307, 4.331, 4.35, 4.346, 4.275, 4.079, 3.713, 3.238],
    [10.058, -1.955, 3.99, 3.932, 3.966, 4.025, 4.069, 4.096, 4.116, 4.135, 4.133, 4.061, 3.872, 3.525, 3.074],
    [10.141, -3.42, 3.901, 3.771, 3.77, 3.814, 3.855, 3.877, 3.891, 3.905, 3.897, 3.822, 3.638, 3.311, 2.893],
    [10.224, -4.885, 3.805, 3.602, 3.56, 3.587, 3.623, 3.642, 3.653, 3.661, 3.643, 3.564, 3.389, 3.086, 2.711],
    [10.305, -6.35, 3.651, 3.385, 3.296, 3.304, 3.339, 3.361, 3.374, 3.378, 3.357, 3.281, 3.122, 2.854, 2.531],
    [10.382, -7.815, 3.474, 3.139, 2.993, 2.978, 3.008, 3.032, 3.045, 3.049, 3.031, 2.968, 2.834, 2.613, 2.358],
    [10.456, -9.281, 3.29, 2.891, 2.693, 2.656, 2.68, 2.705, 2.718, 2.721, 2.706, 2.657, 2.553, 2.394, 2.227],
    [10.529, -10.746, 3.184, 2.682, 2.439, 2.377, 2.393, 2.42, 2.437, 2.441, 2.43, 2.391, 2.316, 2.219, 2.136],
    [10.6, -12.212, 3.163, 2.58, 2.273, 2.174, 2.17, 2.19, 2.205, 2.209, 2.198, 2.167, 2.119, 2.073, 2.055],
    [10.67, -13.678, 3.208, 2.572, 2.178, 2.035, 2.007, 2.012, 2.017, 2.014, 1.999, 1.975, 1.953, 1.948, 1.976],
    [10.736, -15.143, 3.213, 2.591, 2.109, 1.928, 1.879, 1.875, 1.877, 1.871, 1.857, 1.842, 1.84, 1.86, 1.916],
    [10.799, -16.609, 3.153, 2.587, 2.078, 1.854, 1.784, 1.775, 1.779, 1.781, 1.777, 1.77, 1.776, 1.803, 1.867],
    [10.857, -18.076, 3.078, 2.569, 2.067, 1.808, 1.716, 1.699, 1.706, 1.717, 1.724, 1.726, 1.734, 1.763, 1.827],
    [10.91, -19.542, 2.997, 2.516, 2.034, 1.767, 1.663, 1.64, 1.648, 1.666, 1.686, 1.7, 1.715, 1.748, 1.813],
    [10.96, -21.009, 2.93, 2.455, 1.981, 1.728, 1.629, 1.606, 1.611, 1.632, 1.66, 1.686, 1.712, 1.752, 1.818],
    [11.007, -22.475, 2.888, 2.427, 1.952, 1.708, 1.617, 1.597, 1.597, 1.612, 1.639, 1.672, 1.709, 1.758, 1.825],
    [11.051, -23.942, 2.859, 2.429, 1.948, 1.699, 1.615, 1.596, 1.592, 1.6, 1.622, 1.657, 1.705, 1.764, 1.838],
    [11.09, -25.409, 2.886, 2.435, 1.957, 1.692, 1.606, 1.586, 1.581, 1.586, 1.608, 1.647, 1.702, 1.772, 1.855],
    [11.124, -26.876, 2.887, 2.439, 1.973, 1.69, 1.598, 1.572, 1.567, 1.578, 1.608, 1.654, 1.714, 1.788, 1.874],
    [11.154, -28.343, 2.853, 2.437, 1.981, 1.698, 1.604, 1.578, 1.577, 1.595, 1.633, 1.686, 1.752, 1.827, 1.912],
    [11.178, -29.81, 2.85, 2.44, 1.99, 1.721, 1.631, 1.609, 1.614, 1.638, 1.678, 1.735, 1.804, 1.881, 1.966],
    [11.199, -31.277, 2.856, 2.455, 2.014, 1.756, 1.667, 1.645, 1.655, 1.686, 1.731, 1.787, 1.856, 1.933, 2.017],
    [11.217, -32.745, 2.874, 2.489, 2.062, 1.81, 1.716, 1.69, 1.703, 1.742, 1.793, 1.851, 1.917, 1.988, 2.063],
    [11.233, -34.212, 2.951, 2.565, 2.156, 1.907, 1.813, 1.786, 1.799, 1.84, 1.891, 1.947, 2.005, 2.064, 2.121],
    [11.243, -35.679, 3.101, 2.713, 2.31, 2.064, 1.977, 1.955, 1.968, 2.004, 2.049, 2.098, 2.144, 2.182, 2.212],
    [11.248, -37.147, 3.33, 2.916, 2.51, 2.263, 2.185, 2.172, 2.189, 2.224, 2.266, 2.311, 2.345, 2.361, 2.362],
    [11.25, -38.614, 3.576, 3.128, 2.729, 2.488, 2.42, 2.416, 2.442, 2.483, 2.528, 2.569, 2.588, 2.584, 2.559],
    [11.25, -40.081, 3.737, 3.295, 2.944, 2.74, 2.687, 2.69, 2.724, 2.773, 2.82, 2.855, 2.854, 2.824, 2.77],
    [11.25, -41.549, 3.761, 3.424, 3.169, 3.029, 2.988, 2.99, 3.023, 3.077, 3.128, 3.159, 3.137, 3.076, 2.985],
    [11.249, -43.016, 3.861, 3.627, 3.459, 3.361, 3.313, 3.3, 3.322, 3.375, 3.431, 3.465, 3.43, 3.337, 3.199],
    [11.24, -44.483, 4.084, 3.909, 3.783, 3.695, 3.636, 3.608, 3.618, 3.666, 3.724, 3.761, 3.714, 3.587, 3.392],
    [11.214, -45.951, 4.3, 4.143, 4.035, 3.959, 3.907, 3.88, 3.888, 3.931, 3.982, 4.008, 3.945, 3.788, 3.546],
    [11.16, -47.417, 4.439, 4.276, 4.165, 4.097, 4.055, 4.039, 4.054, 4.101, 4.146, 4.159, 4.088, 3.916, 3.65],
    [11.071, -48.881, 4.521, 4.332, 4.186, 4.092, 4.043, 4.031, 4.056, 4.113, 4.178, 4.21, 4.164, 3.999, 3.718],
    [10.951, -50.344, 4.55, 4.35, 4.163, 4.024, 3.946, 3.929, 3.962, 4.03, 4.118, 4.19, 4.185, 4.042, 3.752],
    [10.811, -51.804, 4.505, 4.337, 4.15, 3.991, 3.895, 3.869, 3.907, 3.979, 4.072, 4.153, 4.158, 4.032, 3.731],
    [10.669, -53.265, 4.435, 4.328, 4.183, 4.042, 3.95, 3.922, 3.953, 4.013, 4.092, 4.158, 4.147, 4.007, 3.703],
    [10.547, -54.727, 4.407, 4.36, 4.268, 4.158, 4.079, 4.046, 4.056, 4.093, 4.148, 4.198, 4.174, 4.017, 3.709],
    [10.469, -56.192, 4.423, 4.413, 4.358, 4.277, 4.212, 4.178, 4.17, 4.184, 4.215, 4.248, 4.22, 4.057, 3.742],
    [10.453, -57.659, 4.462, 4.471, 4.429, 4.363, 4.31, 4.285, 4.276, 4.277, 4.291, 4.31, 4.279, 4.115, 3.792],
    [10.506, -59.125, 4.519, 4.534, 4.496, 4.434, 4.392, 4.381, 4.379, 4.377, 4.378, 4.387, 4.347, 4.181, 3.845],
    [10.625, -60.587, 4.604, 4.614, 4.576, 4.516, 4.48, 4.479, 4.486, 4.483, 4.475, 4.469, 4.42, 4.247, 3.886],
    [10.8, -62.044, 4.704, 4.707, 4.665, 4.605, 4.573, 4.577, 4.59, 4.587, 4.572, 4.555, 4.495, 4.323, 3.942],
    [11.018, -63.495, 4.81, 4.807, 4.762, 4.701, 4.667, 4.67, 4.679, 4.673, 4.655, 4.633, 4.578, 4.4, 4.042],
    [11.268, -64.941, 4.926, 4.916, 4.864, 4.796, 4.756, 4.744, 4.742, 4.727, 4.71, 4.698, 4.658, 4.515, 4.203],
    [11.539, -66.383, 5.028, 5.011, 4.951, 4.883, 4.836, 4.813, 4.794, 4.771, 4.754, 4.759, 4.759, 4.669, 4.443],
    [11.831, -67.821, 5.107, 5.063, 4.996, 4.937, 4.901, 4.879, 4.855, 4.823, 4.805, 4.824, 4.862, 4.847, 4.735],
    [12.141, -69.255, 5.177, 5.094, 5.007, 4.951, 4.932, 4.928, 4.908, 4.873, 4.844, 4.866, 4.929, 4.979, 4.959],
    [12.469, -70.685, 5.27, 5.147, 5.028, 4.961, 4.95, 4.956, 4.939, 4.899, 4.866, 4.878, 4.943, 5.023, 5.077],
    [12.811, -72.112, 5.368, 5.211, 5.068, 4.988, 4.974, 4.974, 4.953, 4.91, 4.877, 4.881, 4.944, 5.034, 5.111],
    [13.166, -73.536, 5.45, 5.265, 5.096, 5.005, 4.978, 4.973, 4.95, 4.914, 4.889, 4.901, 4.958, 5.046, 5.123],
    [13.531, -74.957, 5.523, 5.305, 5.112, 5.004, 4.97, 4.964, 4.95, 4.927, 4.911, 4.924, 4.979, 5.061, 5.132],
    [13.908, -76.376, 5.619, 5.376, 5.164, 5.04, 4.993, 4.98, 4.969, 4.954, 4.944, 4.959, 5.008, 5.082, 5.143],
    [14.3, -77.789, 5.733, 5.468, 5.24, 5.1, 5.039, 5.018, 5.005, 4.994, 4.99, 5.003, 5.051, 5.117, 5.172],
    [14.703, -79.2, 5.845, 5.56, 5.312, 5.15, 5.075, 5.049, 5.036, 5.031, 5.034, 5.057, 5.11, 5.177, 5.217],
    [15.116, -80.609, 5.946, 5.636, 5.361, 5.189, 5.105, 5.073, 5.059, 5.053, 5.059, 5.091, 5.153, 5.22, 5.253],
    [15.539, -82.014, 6.056, 5.71, 5.422, 5.228, 5.14, 5.107, 5.09, 5.075, 5.08, 5.11, 5.171, 5.238, 5.257],
    [15.972, -83.416, 6.162, 5.796, 5.496, 5.297, 5.206, 5.176, 5.16, 5.144, 5.141, 5.164, 5.22, 5.269, 5.275],
    [16.424, -84.812, 6.254, 5.882, 5.575, 5.387, 5.305, 5.285, 5.272, 5.258, 5.255, 5.278, 5.322, 5.343, 5.304],
    [16.897, -86.201, 6.31, 5.932, 5.65, 5.483, 5.418, 5.407, 5.4, 5.389, 5.388, 5.412, 5.44, 5.433, 5.344],
    [17.394, -87.581, 6.316, 5.935, 5.694, 5.566, 5.523, 5.517, 5.513, 5.509, 5.519, 5.544, 5.559, 5.522, 5.393],
    [17.928, -88.948, 6.316, 5.96, 5.742, 5.646, 5.615, 5.607, 5.603, 5.611, 5.637, 5.666, 5.679, 5.636, 5.514],
    [18.501, -90.298, 6.402, 6.065, 5.866, 5.76, 5.725, 5.71, 5.709, 5.728, 5.768, 5.809, 5.83, 5.809, 5.71],
    [19.104, -91.636, 6.568, 6.243, 6.044, 5.93, 5.879, 5.865, 5.869, 5.897, 5.945, 6.003, 6.045, 6.055, 5.991],
    [19.729, -92.964, 6.746, 6.439, 6.249, 6.134, 6.08, 6.068, 6.078, 6.11, 6.169, 6.246, 6.32, 6.354, 6.316],
    [20.372, -94.283, 6.921, 6.626, 6.457, 6.349, 6.296, 6.287, 6.303, 6.343, 6.412, 6.509, 6.602, 6.653, 6.631],
    [21.031, -95.594, 7.074, 6.807, 6.653, 6.551, 6.493, 6.487, 6.511, 6.565, 6.646, 6.75, 6.85, 6.901, 6.895],
    [21.692, -96.904, 7.216, 6.972, 6.836, 6.734, 6.668, 6.656, 6.688, 6.753, 6.846, 6.953, 7.05, 7.098, 7.089],
    [22.347, -98.217, 7.344, 7.129, 6.997, 6.892, 6.823, 6.806, 6.84, 6.905, 7.001, 7.115, 7.218, 7.259, 7.238],
    [22.994, -99.534, 7.475, 7.266, 7.134, 7.027, 6.963, 6.948, 6.975, 7.038, 7.13, 7.248, 7.35, 7.385, 7.339],
    [23.62, -100.861, 7.606, 7.395, 7.257, 7.157, 7.099, 7.09, 7.112, 7.166, 7.253, 7.358, 7.437, 7.444, 7.374],
    [24.222, -102.199, 7.707, 7.507, 7.37, 7.283, 7.242, 7.237, 7.259, 7.307, 7.384, 7.464, 7.5, 7.464, 7.367],
    [24.786, -103.554, 7.791, 7.589, 7.468, 7.398, 7.377, 7.382, 7.407, 7.457, 7.526, 7.582, 7.58, 7.511, 7.395],
    [25.305, -104.926, 7.847, 7.669, 7.558, 7.503, 7.492, 7.505, 7.538, 7.594, 7.666, 7.713, 7.694, 7.61, 7.48],
    [25.775, -106.316, 7.916, 7.756, 7.658, 7.612, 7.602, 7.616, 7.654, 7.717, 7.794, 7.844, 7.828, 7.742, 7.594],
    [26.215, -107.716, 7.993, 7.86, 7.771, 7.729, 7.726, 7.743, 7.779, 7.844, 7.921, 7.978, 7.973, 7.867, 7.645],
    [26.637, -109.121, 8.073, 7.965, 7.891, 7.856, 7.856, 7.877, 7.914, 7.978, 8.057, 8.12, 8.112, 7.974, 7.608],
    [27.031, -110.534, 8.17, 8.08, 8.008, 7.976, 7.979, 7.999, 8.04, 8.11, 8.2, 8.273, 8.265, 8.077, 7.589],
    [27.401, -111.955, 8.292, 8.204, 8.128, 8.089, 8.089, 8.114, 8.163, 8.241, 8.342, 8.425, 8.424, 8.264, 7.772],
    [27.751, -113.38, 8.432, 8.337, 8.255, 8.208, 8.209, 8.239, 8.292, 8.377, 8.477, 8.563, 8.578, 8.468, 8.11],
    [28.08, -114.809, 8.591, 8.484, 8.398, 8.354, 8.357, 8.397, 8.459, 8.542, 8.633, 8.703, 8.728, 8.678, 8.483],
    [28.388, -116.244, 8.769, 8.649, 8.563, 8.525, 8.546, 8.601, 8.674, 8.758, 8.837, 8.893, 8.914, 8.872, 8.715],
    [28.669, -117.684, 8.961, 8.832, 8.743, 8.724, 8.76, 8.83, 8.915, 9.001, 9.077, 9.123, 9.12, 9.035, 8.785],
    [28.923, -119.129, 9.154, 9.022, 8.943, 8.928, 8.973, 9.055, 9.148, 9.236, 9.308, 9.341, 9.302, 9.115, 8.651],
    [29.153, -120.579, 9.328, 9.204, 9.126, 9.113, 9.17, 9.26, 9.357, 9.445, 9.509, 9.53, 9.444, 9.164, 8.606],
    [29.347, -122.033, 9.493, 9.368, 9.286, 9.274, 9.339, 9.437, 9.54, 9.626, 9.681, 9.682, 9.589, 9.376, 8.988],
    [29.5, -123.492, 9.661, 9.537, 9.451, 9.441, 9.503, 9.603, 9.704, 9.786, 9.828, 9.797, 9.699, 9.542, 9.347],
    [29.598, -124.956, 9.842, 9.718, 9.637, 9.628, 9.686, 9.776, 9.865, 9.933, 9.944, 9.846, 9.644, 9.339, 9.052],
    [29.636, -126.423, 10.036, 9.905, 9.827, 9.823, 9.88, 9.959, 10.024, 10.057, 9.989, 9.746, 9.364, 9.093, 8.908],
    [29.597, -127.889, 10.245, 10.096, 10.015, 10.017, 10.076, 10.142, 10.159, 10.087, 9.859, 9.619, 9.422, 9.253, 9.086],
    [29.465, -129.35, 10.461, 10.293, 10.203, 10.209, 10.27, 10.325, 10.283, 10.133, 9.952, 9.783, 9.623, 9.457, 9.263],
    [29.236, -130.799, 10.68, 10.5, 10.402, 10.398, 10.462, 10.502, 10.473, 10.313, 10.143, 9.99, 9.809, 9.642, 9.468],
    [28.897, -132.226, 10.884, 10.698, 10.595, 10.59, 10.65, 10.693, 10.643, 10.504, 10.345, 10.175, 10.007, 9.829, 9.655],
    [28.441, -133.62, 11.071, 10.89, 10.772, 10.764, 10.822, 10.872, 10.845, 10.697, 10.533, 10.364, 10.19, 10.021, 9.85],
    [27.846, -134.96, 11.235, 11.066, 10.956, 10.93, 10.982, 11.029, 11.029, 10.884, 10.721, 10.557, 10.38, 10.209, 10.03],
    [27.112, -136.23, 11.411, 11.246, 11.129, 11.088, 11.129, 11.174, 11.175, 11.057, 10.894, 10.724, 10.55, 10.383, 10.215],
    [26.26, -137.423, 11.585, 11.429, 11.302, 11.248, 11.273, 11.309, 11.346, 11.212, 11.037, 10.872, 10.704, 10.536, 10.297],
    [25.3, -138.532, 11.745, 11.604, 11.474, 11.4, 11.414, 11.454, 11.459, 11.342, 11.173, 10.998, 10.826, 10.657, 10.456],
    [24.23, -139.534, 11.878, 11.759, 11.632, 11.547, 11.545, 11.598, 11.6, 11.453, 11.283, 11.119, 10.943, 10.778, 10.565],
    [23.045, -140.396, 11.973, 11.885, 11.775, 11.693, 11.676, 11.734, 11.781, 11.654, 11.397, 11.219, 11.049, 10.879, 10.712],
    [21.745, -141.071, 12.04, 11.98, 11.901, 11.833, 11.808, 11.858, 11.939, 11.945, 11.783, 11.396, 11.137, 10.964, 10.788],
    [20.348, -141.503, 12.078, 12.053, 12.007, 11.955, 11.933, 11.961, 12.03, 12.112, 12.129, 11.969, 11.454, 11.028, 10.859],
    [18.893, -141.651, 12.111, 12.112, 12.099, 12.074, 12.056, 12.056, 12.087, 12.154, 12.234, 12.298, 12.213, 11.88, 11.229],
    [17.436, -141.513, 12.14, 12.162, 12.177, 12.183, 12.174, 12.165, 12.165, 12.191, 12.252, 12.331, 12.411, 12.459, 12.384],
    [16.024, -141.127, 12.172, 12.2, 12.235, 12.262, 12.279, 12.282, 12.28, 12.292, 12.325, 12.368, 12.425, 12.488, 12.548],
    [14.68, -140.544, 12.19, 12.21, 12.251, 12.294, 12.338, 12.363, 12.383, 12.413, 12.446, 12.479, 12.505, 12.53, 12.559],
    [13.41, -139.812, 12.197, 12.194, 12.218, 12.26, 12.308, 12.354, 12.404, 12.463, 12.534, 12.604, 12.654, 12.672, 12.679],
    [12.218, -138.958, 12.199, 12.166, 12.156, 12.173, 12.203, 12.242, 12.293, 12.374, 12.485, 12.605, 12.708, 12.775, 12.816],
    [11.107, -138.002, 12.207, 12.146, 12.105, 12.081, 12.077, 12.086, 12.118, 12.18, 12.28, 12.409, 12.547, 12.675, 12.767],
    [10.081, -136.954, 12.199, 12.119, 12.059, 12.014, 11.984, 11.972, 11.978, 12.008, 12.059, 12.139, 12.255, 12.392, 12.524],
    [9.164, -135.812, 12.179, 12.075, 11.994, 11.935, 11.896, 11.876, 11.879, 11.899, 11.937, 11.991, 12.063, 12.153, 12.262],
    [8.416, -134.554, 12.157, 12.025, 11.912, 11.831, 11.784, 11.763, 11.763, 11.791, 11.837, 11.903, 11.981, 12.071, 12.174],
    [7.85, -133.202, 12.139, 11.97, 11.816, 11.708, 11.646, 11.621, 11.614, 11.629, 11.661, 11.714, 11.784, 11.881, 11.996],
    [7.417, -131.801, 12.112, 11.913, 11.719, 11.583, 11.504, 11.457, 11.428, 11.416, 11.422, 11.457, 11.535, 11.672, 11.853],
    [7.074, -130.374, 12.075, 11.849, 11.629, 11.468, 11.36, 11.283, 11.224, 11.184, 11.175, 11.216, 11.328, 11.516, 11.754],
    [6.797, -128.934, 11.995, 11.757, 11.529, 11.346, 11.218, 11.118, 11.037, 10.984, 10.967, 11.009, 11.152, 11.362, 11.572],
    [6.569, -127.484, 11.861, 11.624, 11.398, 11.22, 11.088, 10.984, 10.904, 10.848, 10.825, 10.868, 11.005, 11.189, 11.353],
    [6.371, -126.03, 11.719, 11.487, 11.274, 11.109, 10.987, 10.898, 10.828, 10.777, 10.759, 10.798, 10.913, 11.066, 11.198],
    [6.198, -124.573, 11.63, 11.399, 11.191, 11.036, 10.929, 10.856, 10.799, 10.755, 10.741, 10.774, 10.866, 10.995, 11.11],
    [6.036, -123.115, 11.598, 11.38, 11.177, 11.025, 10.925, 10.857, 10.805, 10.764, 10.74, 10.753, 10.815, 10.918, 11.017],
    [5.887, -121.655, 11.608, 11.425, 11.237, 11.088, 10.98, 10.904, 10.851, 10.807, 10.768, 10.748, 10.77, 10.841, 10.923],
    [5.74, -120.195, 11.647, 11.501, 11.343, 11.209, 11.102, 11.026, 10.977, 10.932, 10.88, 10.821, 10.795, 10.818, 10.881],
    [5.591, -118.735, 11.714, 11.604, 11.485, 11.377, 11.295, 11.241, 11.203, 11.16, 11.092, 10.994, 10.903, 10.862, 10.892],
    [5.437, -117.276, 11.789, 11.728, 11.655, 11.587, 11.54, 11.51, 11.483, 11.44, 11.352, 11.213, 11.047, 10.94, 10.924],
    [5.284, -115.816, 11.838, 11.837, 11.824, 11.812, 11.801, 11.785, 11.759, 11.694, 11.576, 11.392, 11.167, 10.994, 10.937],
    [5.119, -114.358, 11.842, 11.879, 11.922, 11.963, 11.982, 11.975, 11.934, 11.836, 11.678, 11.456, 11.202, 11.008, 10.928],
    [4.948, -112.901, 11.778, 11.824, 11.868, 11.905, 11.916, 11.908, 11.863, 11.766, 11.61, 11.404, 11.187, 11.01, 10.937],
    [4.76, -111.446, 11.632, 11.648, 11.633, 11.606, 11.577, 11.55, 11.52, 11.465, 11.374, 11.258, 11.129, 11.029, 10.974],
    [4.56, -109.992, 11.424, 11.378, 11.309, 11.233, 11.177, 11.139, 11.115, 11.099, 11.082, 11.071, 11.051, 11.028, 11.004],
    [4.345, -108.541, 11.167, 11.098, 11.016, 10.949, 10.9, 10.861, 10.838, 10.836, 10.862, 10.908, 10.956, 10.98, 10.988],
    [4.118, -107.091, 10.917, 10.856, 10.808, 10.776, 10.744, 10.713, 10.692, 10.692, 10.721, 10.774, 10.829, 10.869, 10.89],
    [3.882, -105.643, 10.728, 10.687, 10.663, 10.651, 10.634, 10.615, 10.601, 10.602, 10.617, 10.642, 10.662, 10.673, 10.694],
    [3.639, -104.196, 10.592, 10.562, 10.537, 10.519, 10.503, 10.492, 10.492, 10.497, 10.498, 10.483, 10.43, 10.384, 10.391],
    [3.395, -102.749, 10.439, 10.418, 10.377, 10.341, 10.319, 10.312, 10.321, 10.331, 10.32, 10.256, 10.143, 10.037, 10.045],
    [3.15, -101.302, 10.235, 10.222, 10.169, 10.122, 10.094, 10.088, 10.097, 10.105, 10.073, 9.978, 9.822, 9.69, 9.685],
    [2.906, -99.855, 9.975, 9.975, 9.92, 9.867, 9.838, 9.833, 9.839, 9.833, 9.786, 9.664, 9.482, 9.328, 9.326],
    [2.663, -98.408, 9.651, 9.671, 9.617, 9.562, 9.534, 9.53, 9.531, 9.517, 9.462, 9.329, 9.148, 8.996, 9.041],
    [2.426, -96.96, 9.275, 9.298, 9.251, 9.198, 9.169, 9.165, 9.17, 9.159, 9.108, 8.997, 8.844, 8.732, 8.778],
    [2.192, -95.511, 8.855, 8.884, 8.843, 8.792, 8.767, 8.769, 8.784, 8.788, 8.751, 8.672, 8.56, 8.475, 8.497],
    [1.96, -94.062, 8.437, 8.468, 8.426, 8.377, 8.355, 8.369, 8.402, 8.422, 8.409, 8.365, 8.305, 8.253, 8.274],
    [1.742, -92.611, 8.049, 8.067, 8.02, 7.972, 7.954, 7.977, 8.014, 8.047, 8.062, 8.064, 8.061, 8.075, 8.124],
    [1.536, -91.158, 7.7, 7.698, 7.652, 7.608, 7.594, 7.607, 7.636, 7.673, 7.711, 7.758, 7.81, 7.874, 7.966],
    [1.34, -89.704, 7.392, 7.383, 7.344, 7.31, 7.292, 7.29, 7.303, 7.331, 7.378, 7.449, 7.532, 7.621, 7.758],
    [1.16, -88.248, 7.126, 7.115, 7.08, 7.048, 7.026, 7.014, 7.014, 7.03, 7.07, 7.146, 7.239, 7.343, 7.509],
    [.991, -86.79, 6.885, 6.866, 6.827, 6.793, 6.77, 6.758, 6.755, 6.765, 6.802, 6.87, 6.959, 7.068, 7.239],
    [.826, -85.332, 6.66, 6.629, 6.583, 6.546, 6.527, 6.521, 6.524, 6.543, 6.581, 6.641, 6.722, 6.825, 6.99],
    [.668, -83.873, 6.445, 6.411, 6.362, 6.325, 6.312, 6.313, 6.327, 6.353, 6.393, 6.452, 6.534, 6.641, 6.808],
    [.518, -82.413, 6.25, 6.22, 6.172, 6.14, 6.129, 6.133, 6.15, 6.177, 6.216, 6.277, 6.363, 6.48, 6.665],
    [.371, -80.953, 6.082, 6.057, 6.014, 5.983, 5.969, 5.969, 5.982, 6.004, 6.04, 6.098, 6.184, 6.309, 6.5],
    [.232, -79.493, 5.935, 5.918, 5.874, 5.839, 5.819, 5.814, 5.82, 5.835, 5.865, 5.916, 5.998, 6.124, 6.311],
    [.101, -78.031, 5.799, 5.788, 5.742, 5.7, 5.673, 5.662, 5.662, 5.673, 5.696, 5.74, 5.818, 5.937, 6.119],
    [-.026, -76.569, 5.673, 5.664, 5.615, 5.565, 5.532, 5.516, 5.514, 5.524, 5.543, 5.579, 5.648, 5.76, 5.941],
    [-.152, -75.107, 5.55, 5.542, 5.492, 5.435, 5.396, 5.377, 5.377, 5.386, 5.4, 5.43, 5.492, 5.597, 5.791],
    [-.267, -73.644, 5.424, 5.418, 5.366, 5.304, 5.26, 5.24, 5.241, 5.249, 5.262, 5.294, 5.358, 5.466, 5.669],
    [-.375, -72.181, 5.296, 5.289, 5.232, 5.166, 5.119, 5.1, 5.102, 5.113, 5.132, 5.173, 5.249, 5.371, 5.575],
    [-.477, -70.717, 5.183, 5.164, 5.098, 5.027, 4.98, 4.964, 4.968, 4.981, 5.006, 5.057, 5.142, 5.268, 5.468],
    [-.575, -69.253, 5.096, 5.055, 4.979, 4.905, 4.861, 4.847, 4.85, 4.862, 4.888, 4.939, 5.025, 5.145, 5.333],
    [-.661, -67.788, 5.018, 4.961, 4.883, 4.812, 4.772, 4.756, 4.754, 4.762, 4.783, 4.831, 4.915, 5.031, 5.209],
    [-.74, -66.323, 4.924, 4.869, 4.799, 4.735, 4.695, 4.673, 4.666, 4.671, 4.692, 4.741, 4.833, 4.953, 5.127],
    [-.818, -64.858, 4.82, 4.776, 4.716, 4.658, 4.614, 4.586, 4.574, 4.578, 4.603, 4.663, 4.768, 4.9, 5.086],
    [-.886, -63.392, 4.73, 4.691, 4.633, 4.574, 4.526, 4.494, 4.479, 4.482, 4.511, 4.583, 4.7, 4.848, 5.061],
    [-.936, -61.925, 4.648, 4.607, 4.547, 4.489, 4.441, 4.407, 4.388, 4.388, 4.419, 4.496, 4.617, 4.773, 5.009],
    [-.972, -60.458, 4.572, 4.53, 4.469, 4.416, 4.375, 4.342, 4.317, 4.308, 4.333, 4.409, 4.524, 4.677, 4.922],
    [-.997, -58.991, 4.513, 4.475, 4.419, 4.373, 4.34, 4.312, 4.283, 4.264, 4.278, 4.346, 4.453, 4.594, 4.831],
    [-1.008, -57.524, 4.466, 4.44, 4.396, 4.361, 4.336, 4.314, 4.289, 4.268, 4.275, 4.332, 4.425, 4.547, 4.751],
    [-1.01, -56.057, 4.425, 4.415, 4.39, 4.371, 4.358, 4.346, 4.329, 4.31, 4.31, 4.351, 4.428, 4.53, 4.697],
    [-1.001, -54.589, 4.394, 4.412, 4.412, 4.414, 4.418, 4.42, 4.41, 4.391, 4.38, 4.402, 4.465, 4.558, 4.703],
    [-.988, -53.122, 4.391, 4.451, 4.486, 4.512, 4.532, 4.543, 4.541, 4.526, 4.509, 4.512, 4.556, 4.636, 4.769],
    [-.969, -51.655, 4.444, 4.556, 4.634, 4.681, 4.708, 4.723, 4.728, 4.72, 4.699, 4.677, 4.684, 4.732, 4.841],
    [-.946, -50.187, 4.521, 4.686, 4.808, 4.88, 4.915, 4.933, 4.943, 4.935, 4.899, 4.841, 4.8, 4.805, 4.884],
    [-.925, -48.72, 4.534, 4.727, 4.885, 4.99, 5.05, 5.082, 5.09, 5.067, 5.005, 4.92, 4.853, 4.836, 4.898],
    [-.902, -47.253, 4.469, 4.665, 4.84, 4.966, 5.038, 5.068, 5.062, 5.023, 4.959, 4.887, 4.833, 4.826, 4.888],
    [-.881, -45.786, 4.327, 4.527, 4.71, 4.836, 4.889, 4.894, 4.869, 4.834, 4.799, 4.773, 4.769, 4.796, 4.87],
    [-.868, -44.318, 4.1, 4.326, 4.529, 4.663, 4.712, 4.709, 4.685, 4.662, 4.653, 4.665, 4.709, 4.774, 4.864],
    [-.862, -42.851, 3.875, 4.16, 4.4, 4.559, 4.629, 4.645, 4.634, 4.621, 4.618, 4.642, 4.706, 4.795, 4.897],
    [-.863, -41.384, 3.8, 4.158, 4.432, 4.602, 4.676, 4.697, 4.691, 4.68, 4.677, 4.703, 4.777, 4.879, 4.987],
    [-.877, -39.916, 3.788, 4.212, 4.529, 4.719, 4.795, 4.805, 4.788, 4.772, 4.771, 4.801, 4.882, 4.993, 5.107],
    [-.908, -38.449, 3.616, 4.159, 4.549, 4.794, 4.898, 4.909, 4.881, 4.861, 4.864, 4.901, 4.98, 5.09, 5.201],
    [-.953, -36.983, 3.435, 4.058, 4.494, 4.811, 4.957, 4.979, 4.948, 4.925, 4.931, 4.972, 5.044, 5.138, 5.227],
    [-1.007, -35.516, 3.333, 3.997, 4.434, 4.801, 4.983, 5.018, 4.99, 4.968, 4.974, 5.013, 5.074, 5.143, 5.201],
    [-1.074, -34.05, 3.337, 4.017, 4.419, 4.796, 4.99, 5.032, 5.014, 4.997, 5.005, 5.039, 5.087, 5.137, 5.179],
    [-1.152, -32.585, 3.421, 4.041, 4.46, 4.819, 5.005, 5.044, 5.032, 5.018, 5.029, 5.06, 5.101, 5.144, 5.184],
    [-1.238, -31.12, 3.545, 4.067, 4.54, 4.876, 5.047, 5.072, 5.056, 5.04, 5.053, 5.085, 5.127, 5.174, 5.221],
    [-1.325, -29.656, 3.683, 4.165, 4.637, 4.942, 5.087, 5.104, 5.083, 5.065, 5.077, 5.113, 5.162, 5.215, 5.268],
    [-1.416, -28.191, 3.828, 4.282, 4.717, 4.986, 5.102, 5.117, 5.095, 5.08, 5.094, 5.133, 5.187, 5.241, 5.284],
    [-1.508, -26.727, 3.931, 4.343, 4.761, 5.001, 5.091, 5.102, 5.085, 5.079, 5.099, 5.144, 5.2, 5.249, 5.272],
    [-1.599, -25.262, 3.517, 4.32, 4.752, 4.982, 5.068, 5.076, 5.064, 5.068, 5.097, 5.149, 5.208, 5.253, 5.256],
    [-1.685, -23.797, 3.503, 4.255, 4.711, 4.953, 5.047, 5.057, 5.047, 5.055, 5.088, 5.143, 5.205, 5.255, 5.246],
    [-1.765, -22.332, 3.553, 4.249, 4.71, 4.952, 5.048, 5.058, 5.044, 5.049, 5.076, 5.128, 5.191, 5.248, 5.242],
    [-1.835, -20.866, 3.664, 4.357, 4.779, 4.99, 5.07, 5.072, 5.055, 5.052, 5.07, 5.113, 5.171, 5.23, 5.242],
    [-1.894, -19.4, 3.796, 4.507, 4.863, 5.026, 5.082, 5.079, 5.065, 5.059, 5.071, 5.104, 5.158, 5.22, 5.251],
    [-1.937, -17.933, 3.869, 4.575, 4.889, 5.016, 5.051, 5.048, 5.042, 5.042, 5.055, 5.087, 5.144, 5.215, 5.262],
    [-1.963, -16.466, 3.844, 4.524, 4.839, 4.955, 4.975, 4.965, 4.963, 4.972, 4.993, 5.032, 5.099, 5.181, 5.242],
    [-1.975, -14.999, 3.747, 4.378, 4.718, 4.851, 4.871, 4.852, 4.843, 4.854, 4.883, 4.935, 5.016, 5.112, 5.191],
    [-1.979, -13.531, 3.593, 4.164, 4.541, 4.717, 4.758, 4.739, 4.722, 4.726, 4.756, 4.817, 4.917, 5.04, 5.148],
    [-1.979, -12.064, 3.454, 3.991, 4.393, 4.603, 4.668, 4.656, 4.636, 4.632, 4.657, 4.72, 4.834, 4.989, 5.134],
    [-1.974, -10.597, 3.453, 3.965, 4.35, 4.551, 4.617, 4.609, 4.59, 4.586, 4.609, 4.669, 4.789, 4.968, 5.143],
    [-1.971, -9.129, 3.548, 4.02, 4.358, 4.53, 4.587, 4.582, 4.569, 4.571, 4.595, 4.652, 4.77, 4.961, 5.156],
    [-1.97, -7.662, 3.667, 4.071, 4.367, 4.52, 4.573, 4.573, 4.568, 4.574, 4.597, 4.648, 4.764, 4.959, 5.165],
    [-1.972, -6.195, 3.791, 4.132, 4.393, 4.528, 4.575, 4.578, 4.576, 4.58, 4.594, 4.642, 4.764, 4.974, 5.196],
    [-1.984, -4.727, 3.888, 4.165, 4.396, 4.521, 4.565, 4.571, 4.57, 4.571, 4.581, 4.629, 4.763, 4.995, 5.238],
    [-2.009, -3.26, 3.953, 4.162, 4.37, 4.497, 4.541, 4.544, 4.544, 4.548, 4.563, 4.613, 4.749, 4.988, 5.248],
    [-2.051, -1.793, 4.056, 4.207, 4.392, 4.511, 4.541, 4.527, 4.518, 4.525, 4.546, 4.6, 4.736, 4.974, 5.244],
    [-2.121, -.328, 4.181, 4.286, 4.446, 4.56, 4.574, 4.545, 4.524, 4.525, 4.546, 4.602, 4.747, 4.991, 5.278],
    [-2.225, 1.136, 4.292, 4.36, 4.487, 4.593, 4.608, 4.586, 4.562, 4.557, 4.573, 4.626, 4.779, 5.034, 5.343],
    [-2.375, 2.595, 4.443, 4.472, 4.55, 4.619, 4.639, 4.629, 4.613, 4.609, 4.623, 4.681, 4.836, 5.095, 5.413],
    [-2.593, 4.046, 4.641, 4.643, 4.661, 4.68, 4.685, 4.678, 4.671, 4.671, 4.691, 4.76, 4.917, 5.18, 5.491],
    [-2.895, 5.482, 4.86, 4.84, 4.814, 4.788, 4.765, 4.75, 4.742, 4.744, 4.771, 4.848, 5.009, 5.277, 5.569],
    [-3.294, 6.893, 5.072, 5.042, 4.992, 4.936, 4.888, 4.854, 4.834, 4.832, 4.856, 4.941, 5.109, 5.367, 5.644],
    [-3.796, 8.271, 5.264, 5.227, 5.167, 5.098, 5.034, 4.982, 4.945, 4.935, 4.959, 5.039, 5.205, 5.445, 5.705],
    [-4.392, 9.611, 5.433, 5.381, 5.311, 5.238, 5.171, 5.115, 5.073, 5.056, 5.08, 5.159, 5.313, 5.532, 5.773],
    [-5.051, 10.922, 5.593, 5.528, 5.449, 5.375, 5.31, 5.257, 5.22, 5.209, 5.237, 5.321, 5.463, 5.654, 5.859],
    [-5.728, 12.224, 5.76, 5.685, 5.604, 5.53, 5.468, 5.419, 5.392, 5.398, 5.447, 5.544, 5.684, 5.852, 6.034],
    [-6.389, 13.534, 5.922, 5.845, 5.767, 5.698, 5.641, 5.6, 5.59, 5.624, 5.697, 5.808, 5.95, 6.119, 6.307],
    [-7.044, 14.847, 6.089, 6.016, 5.946, 5.883, 5.829, 5.803, 5.815, 5.87, 5.953, 6.062, 6.201, 6.365, 6.554],
    [-7.731, 16.143, 6.297, 6.228, 6.159, 6.096, 6.046, 6.031, 6.065, 6.129, 6.208, 6.304, 6.425, 6.562, 6.707],
    [-8.473, 17.408, 6.522, 6.469, 6.408, 6.345, 6.296, 6.292, 6.335, 6.407, 6.48, 6.558, 6.649, 6.738, 6.813],
    [-9.29, 18.627, 6.728, 6.705, 6.668, 6.615, 6.565, 6.554, 6.601, 6.677, 6.748, 6.805, 6.852, 6.881, 6.901],
    [-10.202, 19.775, 6.945, 6.938, 6.92, 6.88, 6.825, 6.793, 6.817, 6.884, 6.948, 6.987, 6.997, 6.985, 6.966],
    [-11.23, 20.819, 7.192, 7.18, 7.163, 7.122, 7.056, 6.999, 6.989, 7.021, 7.064, 7.085, 7.077, 7.051, 7.018],
    [-12.389, 21.715, 7.464, 7.419, 7.386, 7.337, 7.259, 7.18, 7.129, 7.121, 7.131, 7.136, 7.124, 7.092, 7.054],
    [-13.681, 22.401, 7.746, 7.667, 7.611, 7.55, 7.464, 7.362, 7.276, 7.222, 7.195, 7.178, 7.158, 7.123, 7.079],
    [-15.083, 22.817, 8.037, 7.932, 7.857, 7.777, 7.672, 7.543, 7.421, 7.324, 7.262, 7.222, 7.187, 7.145, 7.091],
    [-16.543, 22.91, 8.322, 8.166, 8.063, 7.964, 7.839, 7.689, 7.541, 7.417, 7.328, 7.265, 7.215, 7.16, 7.096],
    [-17.984, 22.659, 8.645, 8.377, 8.196, 8.061, 7.93, 7.78, 7.626, 7.49, 7.384, 7.302, 7.237, 7.171, 7.098],
    [-19.331, 22.08, 8.873, 8.572, 8.312, 8.117, 7.968, 7.822, 7.674, 7.538, 7.424, 7.332, 7.255, 7.18, 7.1],
    [-20.524, 21.227, 9.002, 8.716, 8.405, 8.157, 7.974, 7.824, 7.685, 7.559, 7.45, 7.354, 7.269, 7.187, 7.102],
    [-21.56, 20.189, 9.01, 8.729, 8.404, 8.155, 7.953, 7.802, 7.673, 7.563, 7.463, 7.369, 7.28, 7.194, 7.105],
    [-22.462, 19.032, 8.976, 8.703, 8.387, 8.106, 7.903, 7.761, 7.652, 7.559, 7.468, 7.377, 7.289, 7.203, 7.116],
    [-23.258, 17.799, 8.884, 8.608, 8.295, 8.026, 7.838, 7.717, 7.628, 7.549, 7.466, 7.379, 7.293, 7.211, 7.13],
    [-23.977, 16.52, 8.746, 8.453, 8.158, 7.917, 7.768, 7.672, 7.605, 7.536, 7.457, 7.371, 7.285, 7.203, 7.132],
    [-24.645, 15.214, 8.597, 8.292, 8.019, 7.816, 7.706, 7.639, 7.586, 7.52, 7.441, 7.353, 7.262, 7.172, 7.11],
    [-25.294, 13.898, 8.464, 8.161, 7.906, 7.754, 7.67, 7.624, 7.573, 7.506, 7.425, 7.339, 7.247, 7.148, 7.064],
    [-25.946, 12.583, 8.351, 8.062, 7.841, 7.721, 7.662, 7.622, 7.565, 7.489, 7.408, 7.328, 7.245, 7.149, 7.046],
    [-26.589, 11.264, 8.266, 7.997, 7.818, 7.717, 7.672, 7.623, 7.556, 7.467, 7.379, 7.304, 7.235, 7.156, 7.057],
    [-27.188, 9.925, 8.208, 7.97, 7.817, 7.735, 7.684, 7.622, 7.535, 7.432, 7.334, 7.258, 7.203, 7.148, 7.069],
    [-27.693, 8.547, 8.162, 7.96, 7.834, 7.764, 7.699, 7.617, 7.508, 7.383, 7.27, 7.19, 7.153, 7.125, 7.071],
    [-28.063, 7.127, 8.107, 7.965, 7.885, 7.814, 7.73, 7.614, 7.474, 7.326, 7.198, 7.124, 7.103, 7.104, 7.072],
    [-28.297, 5.679, 8.129, 8.04, 7.974, 7.896, 7.781, 7.627, 7.441, 7.266, 7.125, 7.058, 7.055, 7.077, 7.058],
    [-28.408, 4.216, 8.241, 8.163, 8.078, 7.94, 7.771, 7.596, 7.383, 7.191, 7.055, 6.996, 7.005, 7.031, 7.012],
    [-28.411, 2.749, 8.33, 8.173, 7.999, 7.83, 7.662, 7.494, 7.287, 7.107, 6.99, 6.945, 6.952, 6.966, 6.925],
    [-28.329, 1.284, 8.258, 8.088, 7.918, 7.748, 7.574, 7.383, 7.187, 7.038, 6.943, 6.908, 6.905, 6.891, 6.812],
    [-28.189, -.177, 8.202, 8.034, 7.866, 7.687, 7.485, 7.281, 7.117, 6.995, 6.916, 6.885, 6.869, 6.827, 6.698],
    [-28.015, -1.634, 8.17, 7.999, 7.824, 7.616, 7.404, 7.224, 7.078, 6.971, 6.907, 6.877, 6.853, 6.776, 6.615],
    [-27.822, -3.089, 8.142, 7.971, 7.792, 7.58, 7.378, 7.198, 7.05, 6.949, 6.892, 6.868, 6.839, 6.744, 6.559],
    [-27.62, -4.542, 8.109, 7.939, 7.77, 7.591, 7.382, 7.183, 7.02, 6.911, 6.856, 6.842, 6.819, 6.718, 6.517],
    [-27.401, -5.993, 8.051, 7.882, 7.713, 7.54, 7.37, 7.151, 6.971, 6.853, 6.808, 6.81, 6.795, 6.692, 6.473],
    [-27.159, -7.44, 7.966, 7.792, 7.626, 7.457, 7.284, 7.077, 6.887, 6.78, 6.761, 6.778, 6.773, 6.652, 6.421],
    [-26.899, -8.885, 7.894, 7.725, 7.554, 7.386, 7.213, 6.998, 6.819, 6.733, 6.724, 6.753, 6.739, 6.617, 6.371],
    [-26.632, -10.328, 7.876, 7.703, 7.534, 7.365, 7.194, 6.971, 6.804, 6.726, 6.721, 6.751, 6.737, 6.613, 6.347],
    [-26.357, -11.769, 7.896, 7.727, 7.557, 7.387, 7.206, 6.984, 6.822, 6.759, 6.76, 6.79, 6.772, 6.632, 6.362],
    [-26.079, -13.21, 7.959, 7.792, 7.621, 7.452, 7.245, 7.02, 6.881, 6.828, 6.829, 6.852, 6.823, 6.671, 6.386],
    [-25.8, -14.65, 8.062, 7.895, 7.721, 7.536, 7.289, 7.09, 6.972, 6.921, 6.919, 6.927, 6.885, 6.702, 6.382],
    [-25.518, -16.09, 8.186, 8.015, 7.843, 7.594, 7.343, 7.178, 7.078, 7.03, 7.018, 7.007, 6.928, 6.708, 6.365],
    [-25.236, -17.53, 8.288, 8.114, 7.93, 7.614, 7.389, 7.251, 7.17, 7.121, 7.093, 7.055, 6.941, 6.701, 6.332],
    [-24.954, -18.97, 8.315, 8.143, 7.933, 7.601, 7.38, 7.261, 7.189, 7.138, 7.1, 7.052, 6.925, 6.656, 6.275],
    [-24.68, -20.412, 8.257, 8.084, 7.9, 7.573, 7.328, 7.198, 7.126, 7.081, 7.05, 7.01, 6.873, 6.598, 6.213],
    [-24.414, -21.855, 8.154, 7.985, 7.814, 7.56, 7.265, 7.111, 7.034, 6.994, 6.977, 6.944, 6.816, 6.542, 6.137],
    [-24.152, -23.299, 8.046, 7.878, 7.703, 7.489, 7.179, 7.015, 6.936, 6.906, 6.904, 6.878, 6.76, 6.462, 6.048],
    [-23.891, -24.743, 7.932, 7.763, 7.591, 7.364, 7.065, 6.901, 6.831, 6.81, 6.817, 6.805, 6.681, 6.398, 5.973],
    [-23.624, -26.186, 7.826, 7.653, 7.477, 7.216, 6.935, 6.785, 6.719, 6.696, 6.707, 6.707, 6.609, 6.354, 5.937],
    [-23.356, -27.628, 7.718, 7.545, 7.367, 7.058, 6.804, 6.672, 6.603, 6.58, 6.593, 6.609, 6.545, 6.335, 5.972],
    [-23.085, -29.07, 7.625, 7.451, 7.27, 6.924, 6.69, 6.567, 6.505, 6.481, 6.493, 6.518, 6.493, 6.353, 6.083],
    [-22.811, -30.512, 7.558, 7.385, 7.134, 6.799, 6.588, 6.49, 6.435, 6.408, 6.414, 6.435, 6.433, 6.349, 6.171],
    [-22.539, -31.954, 7.514, 7.322, 6.986, 6.669, 6.509, 6.429, 6.383, 6.357, 6.351, 6.356, 6.347, 6.288, 6.158],
    [-22.273, -33.397, 7.48, 7.254, 6.851, 6.585, 6.444, 6.377, 6.341, 6.316, 6.301, 6.298, 6.289, 6.24, 6.128],
    [-22.017, -34.842, 7.477, 7.203, 6.805, 6.56, 6.43, 6.37, 6.331, 6.302, 6.287, 6.289, 6.286, 6.25, 6.146],
    [-21.768, -36.288, 7.542, 7.218, 6.875, 6.652, 6.532, 6.457, 6.404, 6.365, 6.345, 6.346, 6.344, 6.303, 6.198],
    [-21.526, -37.735, 7.696, 7.363, 7.067, 6.87, 6.745, 6.661, 6.594, 6.54, 6.51, 6.503, 6.493, 6.434, 6.299],
    [-21.295, -39.184, 7.88, 7.547, 7.301, 7.126, 7.018, 6.95, 6.886, 6.828, 6.796, 6.784, 6.766, 6.691, 6.539],
    [-21.078, -40.636, 7.949, 7.705, 7.514, 7.39, 7.328, 7.284, 7.237, 7.194, 7.165, 7.146, 7.111, 7.021, 6.869],
    [-20.874, -42.089, 8.031, 7.847, 7.73, 7.67, 7.645, 7.626, 7.602, 7.575, 7.545, 7.509, 7.443, 7.337, 7.183],
    [-20.679, -43.543, 8.147, 7.977, 7.9, 7.874, 7.868, 7.864, 7.855, 7.836, 7.81, 7.768, 7.701, 7.601, 7.45],
    [-20.493, -44.999, 8.276, 8.058, 7.965, 7.924, 7.907, 7.896, 7.888, 7.877, 7.866, 7.849, 7.816, 7.753, 7.629],
    [-20.311, -46.455, 8.394, 8.108, 7.951, 7.87, 7.822, 7.8, 7.792, 7.792, 7.797, 7.799, 7.787, 7.735, 7.611],
    [-20.131, -47.911, 8.517, 8.14, 7.923, 7.798, 7.732, 7.702, 7.696, 7.702, 7.709, 7.709, 7.677, 7.588, 7.414],
    [-19.956, -49.368, 8.605, 8.167, 7.903, 7.756, 7.681, 7.652, 7.648, 7.651, 7.65, 7.627, 7.56, 7.41, 7.16],
    [-19.785, -50.825, 8.674, 8.191, 7.901, 7.749, 7.686, 7.677, 7.681, 7.679, 7.658, 7.601, 7.484, 7.26, 6.969],
    [-19.619, -52.283, 8.762, 8.241, 7.919, 7.779, 7.753, 7.77, 7.785, 7.783, 7.745, 7.649, 7.463, 7.183, 6.871],
    [-19.458, -53.742, 8.853, 8.297, 7.948, 7.822, 7.826, 7.857, 7.88, 7.883, 7.848, 7.732, 7.497, 7.178, 6.847],
    [-19.301, -55.201, 8.887, 8.363, 7.97, 7.834, 7.82, 7.845, 7.866, 7.877, 7.859, 7.753, 7.527, 7.21, 6.876],
    [-19.149, -56.66, 8.836, 8.376, 7.952, 7.765, 7.711, 7.715, 7.727, 7.743, 7.742, 7.671, 7.498, 7.229, 6.919],
    [-19.006, -58.121, 8.661, 8.262, 7.835, 7.62, 7.55, 7.534, 7.535, 7.548, 7.557, 7.523, 7.409, 7.194, 6.922],
    [-18.873, -59.582, 8.484, 8.079, 7.679, 7.467, 7.392, 7.363, 7.355, 7.364, 7.376, 7.368, 7.291, 7.124, 6.891],
    [-18.745, -61.044, 8.298, 7.835, 7.513, 7.327, 7.257, 7.228, 7.219, 7.228, 7.239, 7.24, 7.184, 7.057, 6.865],
    [-18.626, -62.506, 7.931, 7.589, 7.351, 7.207, 7.147, 7.127, 7.131, 7.14, 7.147, 7.141, 7.101, 7.008, 6.856],
    [-18.517, -63.97, 7.704, 7.44, 7.249, 7.13, 7.077, 7.066, 7.076, 7.086, 7.089, 7.081, 7.058, 6.997, 6.878],
    [-18.413, -65.433, 7.669, 7.437, 7.263, 7.144, 7.087, 7.072, 7.074, 7.079, 7.082, 7.082, 7.076, 7.041, 6.944],
    [-18.318, -66.898, 7.794, 7.573, 7.401, 7.275, 7.205, 7.178, 7.168, 7.166, 7.172, 7.184, 7.193, 7.172, 7.086],
    [-18.233, -68.362, 8.02, 7.802, 7.628, 7.498, 7.42, 7.383, 7.364, 7.356, 7.364, 7.387, 7.41, 7.402, 7.322],
    [-18.157, -69.828, 8.269, 8.053, 7.885, 7.762, 7.688, 7.647, 7.623, 7.614, 7.627, 7.66, 7.696, 7.695, 7.613],
    [-18.09, -71.294, 8.478, 8.277, 8.129, 8.028, 7.969, 7.935, 7.916, 7.916, 7.941, 7.983, 8.016, 8.001, 7.906],
    [-18.033, -72.76, 8.642, 8.471, 8.355, 8.285, 8.248, 8.227, 8.22, 8.231, 8.262, 8.297, 8.304, 8.263, 8.162],
    [-17.986, -74.227, 8.786, 8.641, 8.554, 8.511, 8.496, 8.489, 8.488, 8.499, 8.517, 8.526, 8.5, 8.446, 8.366],
    [-17.945, -75.693, 8.908, 8.773, 8.692, 8.658, 8.652, 8.651, 8.651, 8.653, 8.654, 8.639, 8.595, 8.542, 8.488],
    [-17.909, -77.16, 8.999, 8.858, 8.765, 8.723, 8.712, 8.71, 8.709, 8.707, 8.701, 8.677, 8.624, 8.552, 8.475],
    [-17.88, -78.627, 9.082, 8.937, 8.838, 8.792, 8.777, 8.771, 8.768, 8.765, 8.759, 8.734, 8.669, 8.561, 8.405],
    [-17.859, -80.095, 9.179, 9.038, 8.945, 8.907, 8.897, 8.894, 8.89, 8.885, 8.877, 8.853, 8.791, 8.675, 8.48],
    [-17.839, -81.562, 9.268, 9.129, 9.039, 9.011, 9.011, 9.015, 9.01, 8.998, 8.983, 8.959, 8.912, 8.819, 8.644],
    [-17.822, -83.029, 9.333, 9.187, 9.093, 9.065, 9.063, 9.065, 9.058, 9.045, 9.029, 9.01, 8.972, 8.891, 8.737],
    [-17.812, -84.496, 9.385, 9.23, 9.129, 9.092, 9.08, 9.075, 9.068, 9.062, 9.057, 9.051, 9.02, 8.943, 8.809],
    [-17.808, -85.964, 9.427, 9.276, 9.179, 9.14, 9.123, 9.114, 9.108, 9.108, 9.114, 9.117, 9.094, 9.027, 8.916],
    [-17.803, -87.431, 9.468, 9.331, 9.246, 9.213, 9.196, 9.185, 9.178, 9.179, 9.188, 9.196, 9.177, 9.115, 9.018],
    [-17.802, -88.899, 9.534, 9.402, 9.321, 9.284, 9.263, 9.246, 9.236, 9.237, 9.248, 9.259, 9.241, 9.176, 9.07],
    [-17.809, -90.366, 9.638, 9.497, 9.402, 9.349, 9.313, 9.287, 9.274, 9.277, 9.293, 9.31, 9.293, 9.218, 9.083],
    [-17.819, -91.833, 9.767, 9.616, 9.504, 9.431, 9.379, 9.343, 9.329, 9.335, 9.356, 9.382, 9.377, 9.308, 9.16],
    [-17.83, -93.301, 9.912, 9.753, 9.633, 9.549, 9.486, 9.443, 9.423, 9.425, 9.447, 9.485, 9.509, 9.476, 9.358],
    [-17.847, -94.768, 10.054, 9.895, 9.777, 9.695, 9.628, 9.577, 9.545, 9.536, 9.554, 9.602, 9.653, 9.665, 9.592],
    [-17.866, -96.235, 10.174, 10.028, 9.923, 9.85, 9.786, 9.728, 9.684, 9.664, 9.678, 9.732, 9.795, 9.826, 9.775],
    [-17.887, -97.702, 10.291, 10.165, 10.074, 10.009, 9.948, 9.888, 9.842, 9.824, 9.843, 9.903, 9.97, 10.001, 9.96],
    [-17.915, -99.17, 10.426, 10.318, 10.235, 10.172, 10.115, 10.064, 10.034, 10.033, 10.065, 10.127, 10.188, 10.213, 10.178],
    [-17.95, -100.636, 10.582, 10.481, 10.401, 10.341, 10.296, 10.268, 10.265, 10.288, 10.33, 10.385, 10.427, 10.433, 10.393],
    [-17.99, -102.103, 10.758, 10.66, 10.583, 10.533, 10.51, 10.511, 10.535, 10.573, 10.618, 10.663, 10.687, 10.671, 10.622],
    [-18.035, -103.57, 10.968, 10.882, 10.819, 10.783, 10.777, 10.796, 10.831, 10.876, 10.924, 10.97, 10.991, 10.965, 10.907],
    [-18.085, -105.037, 11.22, 11.161, 11.122, 11.103, 11.101, 11.116, 11.147, 11.191, 11.244, 11.298, 11.326, 11.303, 11.245],
    [-18.142, -106.503, 11.5, 11.457, 11.437, 11.433, 11.434, 11.443, 11.464, 11.502, 11.557, 11.612, 11.646, 11.634, 11.587],
    [-18.212, -107.968, 11.803, 11.736, 11.702, 11.693, 11.696, 11.706, 11.727, 11.763, 11.813, 11.864, 11.9, 11.902, 11.873],
    [-18.291, -109.434, 12.094, 11.982, 11.906, 11.869, 11.859, 11.868, 11.892, 11.932, 11.985, 12.04, 12.088, 12.116, 12.113],
    [-18.383, -110.898, 12.308, 12.177, 12.07, 12.007, 11.979, 11.979, 12.004, 12.051, 12.115, 12.186, 12.256, 12.317, 12.352],
    [-18.491, -112.362, 12.458, 12.337, 12.223, 12.15, 12.115, 12.11, 12.143, 12.206, 12.286, 12.37, 12.448, 12.52, 12.571],
    [-18.616, -113.824, 12.628, 12.521, 12.409, 12.33, 12.299, 12.305, 12.35, 12.43, 12.523, 12.611, 12.682, 12.738, 12.77],
    [-18.757, -115.284, 12.886, 12.784, 12.666, 12.573, 12.546, 12.567, 12.625, 12.717, 12.816, 12.905, 12.963, 12.997, 13.006],
    [-18.921, -116.742, 13.212, 13.123, 12.997, 12.887, 12.847, 12.873, 12.943, 13.04, 13.142, 13.227, 13.283, 13.306, 13.299],
    [-19.113, -118.197, 13.53, 13.458, 13.339, 13.223, 13.163, 13.177, 13.245, 13.336, 13.433, 13.513, 13.569, 13.598, 13.592],
    [-19.341, -119.646, 13.781, 13.717, 13.612, 13.499, 13.43, 13.418, 13.465, 13.539, 13.622, 13.695, 13.753, 13.79, 13.803],
    [-19.617, -121.087, 13.962, 13.898, 13.797, 13.682, 13.597, 13.57, 13.591, 13.648, 13.72, 13.791, 13.853, 13.899, 13.933],
    [-19.953, -122.515, 14.112, 14.037, 13.935, 13.817, 13.719, 13.677, 13.692, 13.742, 13.811, 13.885, 13.954, 14.018, 14.077],
    [-20.375, -123.92, 14.266, 14.176, 14.067, 13.945, 13.851, 13.806, 13.814, 13.862, 13.931, 14.009, 14.09, 14.169, 14.242],
    [-20.922, -125.279, 14.416, 14.32, 14.208, 14.089, 13.997, 13.955, 13.964, 14.006, 14.063, 14.127, 14.197, 14.27, 14.342],
    [-21.637, -126.556, 14.551, 14.46, 14.346, 14.234, 14.152, 14.126, 14.146, 14.193, 14.252, 14.313, 14.369, 14.418, 14.464],
    [-22.535, -127.711, 14.683, 14.594, 14.486, 14.379, 14.316, 14.308, 14.345, 14.409, 14.492, 14.579, 14.662, 14.731, 14.779],
    [-23.59, -128.726, 14.823, 14.737, 14.629, 14.529, 14.484, 14.499, 14.556, 14.642, 14.748, 14.863, 14.973, 15.064, 15.139],
    [-24.767, -129.597, 14.966, 14.879, 14.767, 14.678, 14.654, 14.689, 14.773, 14.887, 15.018, 15.157, 15.291, 15.407, 15.511],
    [-26.047, -130.308, 15.081, 14.997, 14.891, 14.819, 14.814, 14.878, 14.987, 15.125, 15.278, 15.435, 15.588, 15.724, 15.838],
    [-27.417, -130.824, 15.172, 15.096, 15.008, 14.958, 14.971, 15.05, 15.182, 15.338, 15.51, 15.687, 15.855, 15.996, 16.084],
    [-28.852, -131.104, 15.233, 15.177, 15.112, 15.081, 15.118, 15.214, 15.351, 15.521, 15.708, 15.901, 16.08, 16.226, 16.311],
    [-30.312, -131.1, 15.267, 15.239, 15.199, 15.193, 15.249, 15.36, 15.51, 15.689, 15.886, 16.078, 16.255, 16.429, 16.573],
    [-31.737, -130.781, 15.289, 15.292, 15.277, 15.293, 15.361, 15.485, 15.654, 15.85, 16.059, 16.229, 16.395, 16.564, 16.731],
    [-33.058, -130.157, 15.315, 15.346, 15.35, 15.376, 15.447, 15.577, 15.755, 15.963, 16.155, 16.321, 16.486, 16.66, 16.831],
    [-34.225, -129.277, 15.352, 15.409, 15.427, 15.449, 15.506, 15.62, 15.789, 15.997, 16.186, 16.356, 16.526, 16.695, 16.864],
    [-35.218, -128.201, 15.398, 15.469, 15.493, 15.5, 15.533, 15.618, 15.757, 15.941, 16.143, 16.326, 16.496, 16.665, 16.833],
    [-36.034, -126.984, 15.434, 15.515, 15.538, 15.531, 15.536, 15.579, 15.675, 15.815, 15.998, 16.207, 16.401, 16.559, 16.701],
    [-36.68, -125.668, 15.447, 15.536, 15.558, 15.539, 15.509, 15.52, 15.574, 15.675, 15.823, 16.011, 16.203, 16.374, 16.568],
    [-37.167, -124.285, 15.434, 15.517, 15.532, 15.501, 15.457, 15.439, 15.465, 15.534, 15.652, 15.81, 15.992, 16.181, 16.426],
    [-37.513, -122.86, 15.39, 15.464, 15.473, 15.43, 15.367, 15.33, 15.338, 15.392, 15.489, 15.628, 15.797, 15.999, 16.285],
    [-37.746, -121.412, 15.33, 15.397, 15.398, 15.338, 15.263, 15.211, 15.215, 15.263, 15.354, 15.496, 15.67, 15.875, 16.192],
    [-37.898, -119.953, 15.284, 15.35, 15.336, 15.266, 15.18, 15.125, 15.127, 15.178, 15.276, 15.418, 15.597, 15.83, 16.158],
    [-37.994, -118.488, 15.275, 15.34, 15.314, 15.235, 15.142, 15.086, 15.089, 15.146, 15.246, 15.383, 15.562, 15.825, 16.145],
    [-38.052, -117.022, 15.298, 15.357, 15.324, 15.239, 15.144, 15.088, 15.09, 15.147, 15.246, 15.381, 15.567, 15.853, 16.158],
    [-38.081, -115.555, 15.333, 15.379, 15.336, 15.252, 15.167, 15.118, 15.118, 15.169, 15.264, 15.4, 15.598, 15.903, 16.199],
    [-38.092, -114.088, 15.333, 15.366, 15.324, 15.26, 15.203, 15.172, 15.173, 15.217, 15.308, 15.446, 15.655, 15.974, 16.264],
    [-38.086, -112.621, 15.28, 15.32, 15.305, 15.281, 15.258, 15.247, 15.255, 15.298, 15.386, 15.523, 15.741, 16.073, 16.348],
    [-38.058, -111.153, 15.216, 15.302, 15.331, 15.337, 15.334, 15.333, 15.347, 15.393, 15.481, 15.616, 15.843, 16.192, 16.445],
    [-38.014, -109.687, 15.149, 15.311, 15.386, 15.407, 15.405, 15.403, 15.422, 15.47, 15.554, 15.681, 15.913, 16.276, 16.508],
    [-37.955, -108.221, 15.008, 15.242, 15.357, 15.39, 15.388, 15.386, 15.406, 15.454, 15.528, 15.649, 15.885, 16.262, 16.483],
    [-37.877, -106.755, 14.773, 15.038, 15.166, 15.195, 15.192, 15.189, 15.206, 15.248, 15.318, 15.448, 15.701, 16.103, 16.302],
    [-37.776, -105.291, 14.493, 14.751, 14.862, 14.87, 14.857, 14.847, 14.856, 14.889, 14.955, 15.106, 15.386, 15.808, 15.979],
    [-37.652, -103.829, 14.224, 14.474, 14.565, 14.559, 14.53, 14.508, 14.507, 14.536, 14.606, 14.762, 15.057, 15.447, 15.634],
    [-37.508, -102.369, 14.013, 14.263, 14.345, 14.334, 14.293, 14.258, 14.248, 14.274, 14.346, 14.495, 14.791, 15.161, 15.37],
    [-37.349, -100.91, 13.867, 14.127, 14.191, 14.173, 14.126, 14.089, 14.076, 14.094, 14.162, 14.306, 14.579, 14.971, 15.194],
    [-37.175, -99.453, 13.747, 14.02, 14.071, 14.041, 13.988, 13.948, 13.933, 13.944, 13.999, 14.13, 14.383, 14.802, 15.046],
    [-36.988, -97.998, 13.582, 13.854, 13.924, 13.887, 13.827, 13.778, 13.758, 13.762, 13.8, 13.916, 14.16, 14.588, 14.881],
    [-36.793, -96.543, 13.362, 13.624, 13.697, 13.662, 13.598, 13.55, 13.525, 13.529, 13.57, 13.673, 13.917, 14.32, 14.645],
    [-36.594, -95.09, 13.096, 13.361, 13.428, 13.389, 13.327, 13.283, 13.264, 13.272, 13.323, 13.442, 13.675, 14.065, 14.38],
    [-36.39, -93.637, 12.821, 13.099, 13.167, 13.122, 13.06, 13.019, 13.008, 13.02, 13.076, 13.211, 13.46, 13.852, 14.135],
    [-36.184, -92.184, 12.593, 12.851, 12.926, 12.877, 12.813, 12.77, 12.76, 12.779, 12.838, 12.981, 13.243, 13.667, 13.891],
    [-35.982, -90.73, 12.369, 12.613, 12.676, 12.637, 12.571, 12.528, 12.515, 12.539, 12.61, 12.752, 13.014, 13.399, 13.642],
    [-35.782, -89.277, 12.104, 12.365, 12.424, 12.39, 12.326, 12.284, 12.272, 12.296, 12.38, 12.532, 12.776, 13.151, 13.392],
    [-35.584, -87.823, 11.854, 12.12, 12.189, 12.155, 12.091, 12.044, 12.033, 12.062, 12.146, 12.302, 12.548, 12.921, 13.15],
    [-35.395, -86.367, 11.623, 11.89, 11.982, 11.953, 11.885, 11.831, 11.812, 11.841, 11.926, 12.075, 12.317, 12.672, 12.93],
    [-35.21, -84.912, 11.424, 11.69, 11.796, 11.783, 11.714, 11.653, 11.622, 11.647, 11.733, 11.877, 12.107, 12.448, 12.73],
    [-35.022, -83.457, 11.251, 11.531, 11.636, 11.623, 11.559, 11.497, 11.465, 11.481, 11.566, 11.713, 11.924, 12.252, 12.559],
    [-34.825, -82.002, 11.107, 11.38, 11.491, 11.473, 11.413, 11.351, 11.322, 11.338, 11.413, 11.563, 11.775, 12.086, 12.418],
    [-34.622, -80.549, 10.995, 11.252, 11.359, 11.345, 11.287, 11.229, 11.2, 11.214, 11.282, 11.422, 11.638, 11.958, 12.316],
    [-34.419, -79.096, 10.908, 11.166, 11.262, 11.256, 11.204, 11.156, 11.131, 11.138, 11.193, 11.308, 11.51, 11.852, 12.229],
    [-34.219, -77.642, 10.798, 11.1, 11.2, 11.205, 11.169, 11.137, 11.12, 11.122, 11.161, 11.253, 11.427, 11.776, 12.188],
    [-34.02, -76.188, 10.687, 11.022, 11.168, 11.19, 11.169, 11.146, 11.135, 11.14, 11.168, 11.244, 11.407, 11.738, 12.222],
    [-33.83, -74.733, 10.581, 10.963, 11.152, 11.202, 11.191, 11.173, 11.161, 11.163, 11.183, 11.234, 11.388, 11.739, 12.295],
    [-33.652, -73.277, 10.445, 10.898, 11.144, 11.228, 11.231, 11.218, 11.205, 11.197, 11.198, 11.223, 11.355, 11.725, 12.289],
    [-33.499, -71.818, 10.274, 10.794, 11.122, 11.255, 11.285, 11.28, 11.267, 11.25, 11.232, 11.234, 11.334, 11.71, 12.305],
    [-33.375, -70.356, 10.21, 10.639, 11.082, 11.279, 11.345, 11.353, 11.341, 11.319, 11.289, 11.271, 11.352, 11.687, 12.325],
    [-33.293, -68.891, 10.282, 10.551, 11.048, 11.309, 11.408, 11.427, 11.416, 11.394, 11.36, 11.327, 11.378, 11.654, 12.328],
    [-33.263, -67.424, 10.318, 10.552, 11.04, 11.339, 11.454, 11.477, 11.465, 11.443, 11.412, 11.375, 11.4, 11.617, 12.263],
    [-33.287, -65.957, 10.264, 10.525, 11.048, 11.338, 11.44, 11.447, 11.424, 11.401, 11.374, 11.352, 11.384, 11.578, 12.144],
    [-33.379, -64.493, 10.14, 10.546, 11.05, 11.287, 11.352, 11.329, 11.287, 11.251, 11.231, 11.242, 11.315, 11.538, 12.038],
    [-33.564, -63.038, 10.158, 10.683, 11.047, 11.219, 11.243, 11.197, 11.133, 11.082, 11.063, 11.099, 11.229, 11.518, 11.989],
    [-33.861, -61.602, 10.454, 10.83, 11.082, 11.184, 11.182, 11.122, 11.04, 10.968, 10.938, 10.988, 11.192, 11.533, 12.014],
    [-34.262, -60.192, 10.715, 10.991, 11.149, 11.2, 11.176, 11.105, 11.016, 10.929, 10.893, 10.967, 11.192, 11.574, 12.054],
    [-34.745, -58.806, 10.986, 11.172, 11.242, 11.238, 11.197, 11.128, 11.039, 10.949, 10.903, 10.982, 11.229, 11.635, 12.115],
    [-35.298, -57.448, 11.196, 11.32, 11.336, 11.304, 11.252, 11.176, 11.082, 10.987, 10.948, 11.036, 11.3, 11.718, 12.171],
    [-35.924, -56.121, 11.34, 11.437, 11.444, 11.397, 11.326, 11.233, 11.126, 11.033, 11.026, 11.16, 11.465, 11.908, 12.262],
    [-36.619, -54.83, 11.479, 11.566, 11.565, 11.506, 11.41, 11.292, 11.175, 11.112, 11.165, 11.387, 11.733, 12.064, 12.28],
    [-37.378, -53.574, 11.632, 11.698, 11.701, 11.632, 11.511, 11.37, 11.261, 11.246, 11.402, 11.676, 11.952, 12.135, 12.306],
    [-38.192, -52.354, 11.791, 11.848, 11.852, 11.778, 11.64, 11.488, 11.386, 11.469, 11.685, 11.865, 12.032, 12.207, 12.38],
    [-39.058, -51.169, 11.988, 12.055, 12.043, 11.949, 11.795, 11.644, 11.54, 11.665, 11.829, 12.001, 12.175, 12.344, 12.516],
    [-39.975, -50.024, 12.196, 12.279, 12.264, 12.146, 11.979, 11.835, 11.702, 11.863, 12.026, 12.201, 12.374, 12.529, 12.713],
    [-40.941, -48.921, 12.376, 12.477, 12.466, 12.343, 12.171, 12.047, 11.966, 12.11, 12.274, 12.434, 12.604, 12.773, 12.953],
    [-41.954, -47.859, 12.53, 12.648, 12.645, 12.527, 12.364, 12.26, 12.263, 12.373, 12.552, 12.715, 12.891, 13.061, 13.237],
    [-43.007, -46.838, 12.702, 12.828, 12.826, 12.71, 12.57, 12.504, 12.533, 12.685, 12.88, 13.042, 13.205, 13.4, 13.562],
    [-44.091, -45.849, 12.892, 13.015, 13.011, 12.907, 12.798, 12.773, 12.857, 13.026, 13.218, 13.374, 13.557, 13.715, 13.888],
    [-45.197, -44.884, 13.091, 13.211, 13.208, 13.126, 13.054, 13.058, 13.168, 13.364, 13.546, 13.713, 13.883, 14.058, 14.219],
    [-46.317, -43.937, 13.328, 13.442, 13.434, 13.36, 13.307, 13.331, 13.454, 13.668, 13.841, 14.023, 14.179, 14.364, 14.521],
    [-47.447, -43, 13.619, 13.71, 13.687, 13.608, 13.558, 13.591, 13.723, 13.951, 14.13, 14.309, 14.469, 14.645, 14.817],
    [-48.585, -42.074, 13.953, 14.008, 13.959, 13.876, 13.829, 13.866, 14.019, 14.255, 14.413, 14.598, 14.757, 14.93, 15.097],
    [-49.729, -41.155, 14.299, 14.321, 14.256, 14.178, 14.14, 14.193, 14.365, 14.549, 14.73, 14.91, 15.074, 15.24, 15.405],
    [-50.884, -40.25, 14.647, 14.658, 14.593, 14.519, 14.493, 14.558, 14.749, 14.93, 15.097, 15.255, 15.434, 15.612, 15.782],
    [-52.059, -39.372, 15.007, 15.019, 14.956, 14.89, 14.871, 14.945, 15.134, 15.321, 15.49, 15.667, 15.826, 15.985, 16.172],
    [-53.255, -38.521, 15.381, 15.396, 15.335, 15.27, 15.251, 15.336, 15.541, 15.73, 15.897, 16.065, 16.234, 16.402, 16.576],
    [-54.46, -37.683, 15.765, 15.79, 15.732, 15.66, 15.637, 15.709, 15.925, 16.131, 16.289, 16.469, 16.634, 16.812, 16.976],
    [-55.667, -36.849, 16.153, 16.197, 16.146, 16.074, 16.045, 16.123, 16.335, 16.537, 16.713, 16.884, 17.052, 17.22, 17.393],
    [-56.865, -36.002, 16.527, 16.6, 16.574, 16.506, 16.48, 16.564, 16.806, 16.969, 17.155, 17.331, 17.491, 17.665, 17.831],
    [-58.039, -35.122, 16.9, 17.001, 16.997, 16.944, 16.921, 17.025, 17.26, 17.423, 17.605, 17.758, 17.931, 18.101, 18.276],
    [-59.175, -34.194, 17.245, 17.375, 17.396, 17.359, 17.35, 17.464, 17.676, 17.844, 18.017, 18.187, 18.346, 18.531, 18.694],
    [-60.271, -33.219, 17.574, 17.718, 17.76, 17.744, 17.751, 17.876, 18.081, 18.234, 18.405, 18.562, 18.729, 18.924, 19.094],
    [-61.337, -32.21, 17.874, 18.036, 18.095, 18.099, 18.126, 18.275, 18.476, 18.625, 18.792, 18.959, 19.127, 19.295, 19.463],
    [-62.369, -31.168, 18.144, 18.332, 18.411, 18.438, 18.49, 18.666, 18.873, 19.024, 19.197, 19.352, 19.517, 19.702, 19.864],
    [-63.352, -30.079, 18.386, 18.598, 18.702, 18.755, 18.843, 19.033, 19.277, 19.44, 19.61, 19.778, 19.945, 20.122, 20.271],
    [-64.264, -28.931, 18.571, 18.81, 18.936, 19.02, 19.133, 19.316, 19.566, 19.742, 19.905, 20.083, 20.254, 20.425, 20.588],
    [-65.077, -27.711, 18.682, 18.95, 19.103, 19.212, 19.33, 19.501, 19.72, 19.906, 20.076, 20.246, 20.417, 20.581, 20.459],
    [-65.769, -26.419, 18.73, 19.032, 19.218, 19.348, 19.484, 19.653, 19.87, 20.045, 20.213, 20.39, 20.558, 20.72, 20.655],
    [-66.329, -25.065, 18.779, 19.069, 19.296, 19.452, 19.602, 19.777, 19.998, 20.187, 20.359, 20.534, 20.694, 20.871, 21.039],
    [-66.756, -23.663, 18.859, 19.093, 19.351, 19.536, 19.694, 19.864, 20.07, 20.293, 20.465, 20.635, 20.809, 20.97, 21.146],
    [-67.043, -22.225, 18.934, 19.118, 19.393, 19.607, 19.774, 19.936, 20.121, 20.346, 20.533, 20.701, 20.871, 21.045, 21.218],
    [-67.181, -20.767, 18.99, 19.159, 19.42, 19.668, 19.846, 20.001, 20.173, 20.392, 20.585, 20.756, 20.925, 21.096, 21.265],
    [-67.16, -19.302, 19.024, 19.195, 19.424, 19.694, 19.89, 20.046, 20.212, 20.423, 20.628, 20.798, 20.966, 21.136, 21.306],
    [-66.975, -17.848, 19.006, 19.192, 19.387, 19.66, 19.869, 20.034, 20.206, 20.419, 20.618, 20.788, 20.955, 21.125, 21.311],
    [-66.634, -16.423, 18.89, 19.055, 19.274, 19.547, 19.754, 19.923, 20.096, 20.306, 20.49, 20.655, 20.835, 21.006, 21.181],
    [-66.143, -15.042, 18.561, 18.81, 19.048, 19.318, 19.532, 19.687, 19.852, 20.056, 20.228, 20.403, 20.578, 20.749, 20.912],
    [-65.519, -13.715, 18.31, 18.512, 18.766, 19.025, 19.226, 19.363, 19.501, 19.687, 19.863, 20.049, 20.203, 20.398, 20.547],
    [-64.793, -12.441, 18.031, 18.209, 18.433, 18.672, 18.857, 18.98, 19.096, 19.252, 19.453, 19.633, 19.802, 19.972, 20.158],
    [-63.995, -11.21, 17.765, 17.88, 18.052, 18.27, 18.444, 18.552, 18.645, 18.779, 18.971, 19.172, 19.359, 19.541, 19.704],
    [-63.15, -10.011, 17.464, 17.524, 17.654, 17.838, 17.995, 18.086, 18.159, 18.27, 18.438, 18.661, 18.886, 19.05, 19.21],
    [-62.263, -8.843, 17.124, 17.151, 17.231, 17.378, 17.517, 17.601, 17.662, 17.75, 17.894, 18.13, 18.406, 18.578, 18.774],
    [-61.34, -7.702, 16.758, 16.763, 16.798, 16.902, 17.027, 17.114, 17.181, 17.266, 17.403, 17.622, 17.91, 18.097, 18.265],
    [-60.393, -6.581, 16.41, 16.402, 16.392, 16.449, 16.548, 16.639, 16.713, 16.804, 16.94, 17.159, 17.424, 17.632, 17.82],
    [-59.429, -5.474, 16.068, 16.075, 16.036, 16.042, 16.104, 16.178, 16.253, 16.348, 16.486, 16.695, 16.962, 17.166, 17.337],
    [-58.455, -4.377, 15.699, 15.738, 15.691, 15.661, 15.683, 15.73, 15.792, 15.878, 16.004, 16.196, 16.488, 16.713, 16.902],
    [-57.471, -3.289, 15.254, 15.344, 15.33, 15.294, 15.282, 15.296, 15.334, 15.4, 15.511, 15.695, 15.982, 16.266, 16.442],
    [-56.477, -2.209, 14.771, 14.915, 14.946, 14.918, 14.886, 14.875, 14.89, 14.938, 15.03, 15.204, 15.473, 15.791, 16.012],
    [-55.477, -1.135, 14.279, 14.469, 14.532, 14.523, 14.494, 14.483, 14.499, 14.543, 14.628, 14.777, 15.027, 15.357, 15.603],
    [-54.474, -.064, 13.748, 13.97, 14.081, 14.108, 14.106, 14.113, 14.148, 14.203, 14.287, 14.425, 14.654, 14.975, 15.269],
    [-53.468, 1.004, 13.232, 13.482, 13.628, 13.694, 13.724, 13.756, 13.808, 13.877, 13.963, 14.085, 14.284, 14.606, 14.919],
    [-52.458, 2.068, 12.751, 13.023, 13.198, 13.292, 13.338, 13.382, 13.447, 13.53, 13.625, 13.746, 13.934, 14.215, 14.528],
    [-51.442, 3.127, 12.275, 12.562, 12.763, 12.88, 12.943, 12.991, 13.055, 13.143, 13.251, 13.38, 13.556, 13.795, 14.078],
    [-50.418, 4.179, 11.791, 12.102, 12.331, 12.474, 12.548, 12.591, 12.645, 12.729, 12.84, 12.977, 13.149, 13.357, 13.575],
    [-49.387, 5.222, 11.33, 11.654, 11.908, 12.077, 12.157, 12.192, 12.232, 12.304, 12.412, 12.558, 12.739, 12.934, 13.113],
    [-48.349, 6.26, 10.945, 11.255, 11.503, 11.671, 11.76, 11.801, 11.838, 11.904, 12.014, 12.168, 12.366, 12.575, 12.758],
    [-47.309, 7.295, 10.65, 10.942, 11.16, 11.31, 11.393, 11.435, 11.478, 11.553, 11.674, 11.846, 12.059, 12.291, 12.506],
    [-46.265, 8.326, 10.386, 10.671, 10.868, 10.996, 11.069, 11.114, 11.167, 11.254, 11.384, 11.563, 11.784, 12.034, 12.268],
    [-45.22, 9.356, 10.124, 10.412, 10.61, 10.725, 10.787, 10.832, 10.89, 10.982, 11.116, 11.294, 11.52, 11.776, 12.003],
    [-44.175, 10.387, 9.859, 10.169, 10.372, 10.481, 10.527, 10.562, 10.622, 10.716, 10.85, 11.034, 11.265, 11.52, 11.732],
    [-43.128, 11.415, 9.584, 9.898, 10.106, 10.219, 10.271, 10.309, 10.368, 10.46, 10.592, 10.775, 11.01, 11.276, 11.474],
    [-42.082, 12.443, 9.302, 9.617, 9.839, 9.97, 10.034, 10.078, 10.137, 10.226, 10.358, 10.539, 10.772, 11.029, 11.256],
    [-41.038, 13.474, 9.052, 9.369, 9.606, 9.754, 9.834, 9.881, 9.936, 10.024, 10.156, 10.335, 10.554, 10.79, 11.015],
    [-39.997, 14.509, 8.842, 9.148, 9.389, 9.551, 9.643, 9.693, 9.745, 9.829, 9.959, 10.134, 10.342, 10.567, 10.788],
    [-38.955, 15.542, 8.649, 8.952, 9.201, 9.365, 9.446, 9.483, 9.527, 9.612, 9.745, 9.923, 10.132, 10.356, 10.578],
    [-37.909, 16.571, 8.48, 8.779, 9.032, 9.193, 9.263, 9.292, 9.332, 9.413, 9.548, 9.729, 9.951, 10.185, 10.409],
    [-36.857, 17.594, 8.351, 8.649, 8.903, 9.066, 9.138, 9.163, 9.198, 9.275, 9.402, 9.589, 9.822, 10.072, 10.291],
    [-35.799, 18.611, 8.248, 8.558, 8.829, 8.996, 9.063, 9.087, 9.119, 9.186, 9.305, 9.489, 9.734, 10.002, 10.22],
    [-34.739, 19.626, 8.184, 8.494, 8.769, 8.947, 9.026, 9.055, 9.083, 9.14, 9.246, 9.418, 9.677, 9.972, 10.191],
    [-33.682, 20.643, 8.143, 8.457, 8.745, 8.938, 9.028, 9.061, 9.091, 9.146, 9.241, 9.407, 9.651, 9.929, 10.162],
    [-32.625, 21.661, 8.122, 8.439, 8.739, 8.947, 9.047, 9.086, 9.12, 9.169, 9.251, 9.395, 9.617, 9.874, 10.083],
    [-31.572, 22.683, 8.131, 8.434, 8.739, 8.963, 9.073, 9.111, 9.131, 9.166, 9.235, 9.365, 9.576, 9.818, 10.004],
    [-30.529, 23.715, 8.123, 8.433, 8.757, 8.993, 9.103, 9.122, 9.12, 9.142, 9.209, 9.345, 9.549, 9.775, 9.948],
    [-29.497, 24.759, 8.129, 8.417, 8.733, 8.991, 9.121, 9.134, 9.111, 9.119, 9.182, 9.324, 9.54, 9.773, 9.934],
    [-28.478, 25.814, 8.122, 8.393, 8.714, 8.991, 9.134, 9.154, 9.129, 9.131, 9.193, 9.33, 9.552, 9.795, 9.942],
    [-27.478, 26.888, 8.14, 8.393, 8.709, 8.997, 9.157, 9.186, 9.168, 9.174, 9.233, 9.368, 9.581, 9.814, 9.965],
    [-26.493, 27.975, 8.165, 8.407, 8.718, 9.008, 9.176, 9.221, 9.214, 9.219, 9.27, 9.393, 9.605, 9.847, 10.002],
    [-25.527, 29.08, 8.2, 8.432, 8.738, 9.029, 9.207, 9.258, 9.251, 9.257, 9.308, 9.425, 9.634, 9.884, 10.057],
    [-24.572, 30.195, 8.255, 8.491, 8.794, 9.067, 9.239, 9.297, 9.295, 9.3, 9.345, 9.464, 9.668, 9.912, 10.089],
    [-23.633, 31.322, 8.333, 8.594, 8.905, 9.181, 9.336, 9.366, 9.351, 9.351, 9.394, 9.505, 9.701, 9.939, 10.102],
    [-22.703, 32.457, 8.426, 8.722, 9.072, 9.338, 9.444, 9.444, 9.413, 9.401, 9.435, 9.548, 9.75, 9.977, 10.141],
    [-21.783, 33.6, 8.572, 8.904, 9.235, 9.463, 9.542, 9.51, 9.467, 9.455, 9.487, 9.6, 9.806, 10.06, 10.232],
    [-20.874, 34.752, 8.799, 9.114, 9.391, 9.541, 9.575, 9.551, 9.52, 9.51, 9.541, 9.645, 9.864, 10.129, 10.317],
    [-19.979, 35.915, 9.092, 9.346, 9.516, 9.59, 9.596, 9.574, 9.564, 9.572, 9.608, 9.717, 9.927, 10.201, 10.406],
    [-19.097, 37.088, 9.352, 9.533, 9.624, 9.636, 9.605, 9.592, 9.605, 9.63, 9.676, 9.795, 10.015, 10.283, 10.484],
    [-18.233, 38.274, 9.48, 9.639, 9.687, 9.659, 9.619, 9.611, 9.638, 9.684, 9.75, 9.88, 10.099, 10.366, 10.556],
    [-17.381, 39.468, 9.454, 9.622, 9.689, 9.671, 9.633, 9.633, 9.672, 9.732, 9.813, 9.953, 10.188, 10.448, 10.638],
    [-16.55, 40.678, 9.33, 9.526, 9.634, 9.65, 9.636, 9.648, 9.7, 9.77, 9.866, 10.024, 10.258, 10.524, 10.711],
    [-15.744, 41.904, 9.196, 9.397, 9.542, 9.601, 9.625, 9.661, 9.725, 9.804, 9.905, 10.057, 10.292, 10.559, 10.768],
    [-14.96, 43.144, 9.096, 9.284, 9.443, 9.55, 9.619, 9.685, 9.756, 9.83, 9.923, 10.07, 10.297, 10.568, 10.805],
    [-14.184, 44.389, 9.052, 9.208, 9.368, 9.506, 9.617, 9.709, 9.788, 9.854, 9.932, 10.066, 10.277, 10.563, 10.827],
    [-13.415, 45.639, 9.064, 9.193, 9.342, 9.489, 9.619, 9.729, 9.817, 9.886, 9.954, 10.061, 10.265, 10.542, 10.833],
    [-12.664, 46.9, 9.159, 9.253, 9.381, 9.513, 9.64, 9.75, 9.848, 9.927, 9.995, 10.092, 10.264, 10.527, 10.821],
    [-11.945, 48.179, 9.317, 9.391, 9.475, 9.574, 9.682, 9.787, 9.886, 9.974, 10.051, 10.141, 10.295, 10.536, 10.829],
    [-11.282, 49.488, 9.444, 9.553, 9.608, 9.67, 9.752, 9.847, 9.943, 10.03, 10.11, 10.201, 10.342, 10.564, 10.85],
    [-10.68, 50.826, 9.521, 9.688, 9.76, 9.798, 9.851, 9.926, 10.012, 10.095, 10.174, 10.262, 10.396, 10.61, 10.879],
    [-10.146, 52.193, 9.599, 9.815, 9.916, 9.953, 9.98, 10.032, 10.101, 10.176, 10.25, 10.335, 10.465, 10.657, 10.911],
    [-9.679, 53.584, 9.71, 9.949, 10.084, 10.134, 10.15, 10.178, 10.225, 10.285, 10.35, 10.429, 10.543, 10.725, 10.973],
    [-9.275, 54.995, 9.842, 10.107, 10.271, 10.341, 10.36, 10.366, 10.388, 10.426, 10.475, 10.545, 10.653, 10.815, 11.059],
    [-8.936, 56.422, 9.938, 10.222, 10.429, 10.544, 10.577, 10.573, 10.57, 10.58, 10.609, 10.664, 10.762, 10.929, 11.173],
    [-8.659, 57.863, 10.038, 10.331, 10.564, 10.712, 10.77, 10.761, 10.738, 10.722, 10.731, 10.775, 10.867, 11.034, 11.296],
    [-8.441, 59.314, 10.227, 10.526, 10.772, 10.91, 10.948, 10.927, 10.885, 10.851, 10.843, 10.877, 10.969, 11.137, 11.418],
    [-8.271, 60.772, 10.429, 10.74, 10.982, 11.113, 11.119, 11.076, 11.02, 10.979, 10.963, 10.984, 11.076, 11.246, 11.509],
    [-8.136, 62.233, 10.59, 10.922, 11.17, 11.287, 11.276, 11.218, 11.158, 11.114, 11.095, 11.112, 11.194, 11.358, 11.612],
    [-8.025, 63.696, 10.733, 11.096, 11.358, 11.454, 11.427, 11.358, 11.299, 11.257, 11.238, 11.253, 11.325, 11.484, 11.731],
    [-7.934, 65.161, 10.868, 11.259, 11.536, 11.618, 11.575, 11.499, 11.442, 11.403, 11.382, 11.398, 11.474, 11.641, 11.902],
    [-7.851, 66.626, 11.071, 11.461, 11.733, 11.793, 11.735, 11.646, 11.582, 11.538, 11.514, 11.536, 11.632, 11.824, 12.121],
    [-7.767, 68.091, 11.373, 11.732, 11.962, 11.98, 11.896, 11.788, 11.711, 11.659, 11.633, 11.67, 11.794, 12.012, 12.362],
    [-7.688, 69.556, 11.636, 11.966, 12.151, 12.144, 12.039, 11.917, 11.831, 11.779, 11.761, 11.815, 11.961, 12.198, 12.602],
    [-7.606, 71.021, 11.808, 12.133, 12.304, 12.291, 12.172, 12.043, 11.955, 11.91, 11.907, 11.977, 12.139, 12.39, 12.769],
    [-7.512, 72.485, 11.953, 12.28, 12.442, 12.428, 12.304, 12.178, 12.093, 12.059, 12.074, 12.158, 12.338, 12.602, 12.943],
    [-7.4, 73.948, 12.068, 12.4, 12.558, 12.548, 12.438, 12.328, 12.257, 12.234, 12.264, 12.363, 12.548, 12.817, 13.163],
    [-7.262, 75.409, 12.179, 12.52, 12.675, 12.675, 12.584, 12.497, 12.445, 12.429, 12.47, 12.574, 12.751, 13.003, 13.293],
    [-7.092, 76.867, 12.323, 12.66, 12.823, 12.83, 12.756, 12.687, 12.651, 12.645, 12.682, 12.783, 12.95, 13.166, 13.399],
    [-6.882, 78.319, 12.476, 12.81, 12.988, 13.009, 12.953, 12.902, 12.875, 12.874, 12.907, 12.995, 13.148, 13.331, 13.513],
    [-6.629, 79.764, 12.608, 12.961, 13.148, 13.194, 13.157, 13.118, 13.096, 13.097, 13.131, 13.212, 13.344, 13.499, 13.643],
    [-6.342, 81.203, 12.599, 13.128, 13.33, 13.374, 13.347, 13.311, 13.299, 13.309, 13.346, 13.423, 13.531, 13.661, 13.786],
    [-6.03, 82.637, 12.78, 13.292, 13.524, 13.566, 13.529, 13.494, 13.492, 13.523, 13.574, 13.642, 13.727, 13.826, 13.931],
    [-5.696, 84.066, 12.911, 13.48, 13.706, 13.754, 13.708, 13.68, 13.695, 13.744, 13.812, 13.885, 13.963, 14.049, 14.141],
    [-5.346, 85.491, 13.143, 13.642, 13.897, 13.945, 13.902, 13.88, 13.907, 13.972, 14.049, 14.132, 14.22, 14.313, 14.407],
    [-4.987, 86.914, 13.278, 13.796, 14.043, 14.118, 14.096, 14.088, 14.125, 14.19, 14.268, 14.358, 14.459, 14.563, 14.659],
    [-4.626, 88.336, 13.588, 13.941, 14.2, 14.279, 14.281, 14.282, 14.323, 14.387, 14.462, 14.555, 14.673, 14.796, 14.901],
    [-4.266, 89.759, 13.803, 14.109, 14.333, 14.437, 14.451, 14.457, 14.493, 14.551, 14.625, 14.728, 14.864, 15.02, 15.151],
    [-3.916, 91.184, 14.042, 14.307, 14.508, 14.595, 14.608, 14.611, 14.641, 14.692, 14.762, 14.87, 15.037, 15.233, 15.416],
    [-3.589, 92.614, 14.262, 14.484, 14.658, 14.752, 14.769, 14.768, 14.785, 14.827, 14.896, 15.014, 15.199, 15.438, 15.662],
    [-3.302, 94.053, 14.452, 14.637, 14.804, 14.902, 14.933, 14.93, 14.942, 14.978, 15.043, 15.171, 15.376, 15.637, 15.885],
    [-3.07, 95.502, 14.639, 14.794, 14.956, 15.071, 15.115, 15.119, 15.129, 15.165, 15.23, 15.35, 15.553, 15.811, 16.056],
    [-2.92, 96.961, 14.899, 15.018, 15.158, 15.276, 15.338, 15.356, 15.368, 15.395, 15.451, 15.556, 15.732, 15.956, 16.174],
    [-2.872, 98.427, 15.21, 15.294, 15.401, 15.504, 15.573, 15.602, 15.616, 15.633, 15.675, 15.762, 15.907, 16.09, 16.274],
    [-2.944, 99.892, 15.507, 15.585, 15.677, 15.758, 15.805, 15.821, 15.825, 15.835, 15.87, 15.949, 16.072, 16.218, 16.381],
    [-3.143, 101.345, 15.826, 15.879, 15.948, 15.996, 16.015, 16.013, 16.007, 16.013, 16.048, 16.129, 16.241, 16.367, 16.519],
    [-3.456, 102.778, 16.134, 16.151, 16.18, 16.202, 16.204, 16.193, 16.182, 16.193, 16.241, 16.331, 16.443, 16.566, 16.719],
    [-3.845, 104.192, 16.398, 16.407, 16.417, 16.416, 16.402, 16.382, 16.373, 16.397, 16.46, 16.562, 16.686, 16.821, 16.973],
    [-4.295, 105.589, 16.66, 16.675, 16.678, 16.661, 16.633, 16.607, 16.599, 16.623, 16.699, 16.807, 16.93, 17.057, 17.201],
    [-4.822, 106.958, 16.951, 16.975, 16.97, 16.945, 16.91, 16.875, 16.861, 16.888, 16.956, 17.045, 17.134, 17.235, 17.356],
    [-5.454, 108.281, 17.296, 17.296, 17.274, 17.244, 17.205, 17.163, 17.137, 17.16, 17.217, 17.275, 17.32, 17.375, 17.465],
    [-6.225, 109.528, 17.651, 17.594, 17.546, 17.513, 17.475, 17.428, 17.396, 17.403, 17.442, 17.472, 17.479, 17.496, 17.548],
    [-7.177, 110.642, 18.004, 17.884, 17.817, 17.774, 17.729, 17.669, 17.615, 17.596, 17.608, 17.611, 17.587, 17.568, 17.585],
    [-8.365, 111.494, 18.363, 18.233, 18.143, 18.067, 17.985, 17.893, 17.805, 17.746, 17.718, 17.691, 17.629, 17.568, 17.539],
    [-9.764, 111.885, 18.73, 18.587, 18.461, 18.337, 18.208, 18.075, 17.95, 17.854, 17.789, 17.724, 17.628, 17.515, 17.428],
    [-11.202, 111.711, 19.006, 18.792, 18.619, 18.468, 18.321, 18.173, 18.033, 17.92, 17.831, 17.743, 17.623, 17.478, 17.33],
    [-12.489, 111.037, 18.999, 18.798, 18.606, 18.439, 18.299, 18.166, 18.042, 17.935, 17.846, 17.749, 17.621, 17.466, 17.299],
    [-13.552, 110.035, 18.847, 18.709, 18.527, 18.348, 18.206, 18.093, 17.996, 17.911, 17.83, 17.737, 17.612, 17.461, 17.295],
    [-14.407, 108.846, 18.676, 18.59, 18.425, 18.24, 18.09, 17.986, 17.916, 17.858, 17.796, 17.711, 17.594, 17.445, 17.284],
    [-15.099, 107.553, 18.463, 18.424, 18.302, 18.118, 17.961, 17.86, 17.811, 17.784, 17.755, 17.696, 17.59, 17.446, 17.277],
    [-15.664, 106.2, 18.269, 18.26, 18.16, 17.993, 17.833, 17.73, 17.69, 17.691, 17.697, 17.678, 17.595, 17.454, 17.268],
    [-16.129, 104.808, 18.089, 18.088, 18.011, 17.865, 17.711, 17.608, 17.569, 17.576, 17.605, 17.608, 17.555, 17.43, 17.227],
    [-16.509, 103.391, 17.896, 17.904, 17.849, 17.723, 17.582, 17.476, 17.427, 17.436, 17.472, 17.496, 17.46, 17.335, 17.132],
    [-16.821, 101.957, 17.731, 17.747, 17.683, 17.558, 17.417, 17.317, 17.272, 17.281, 17.323, 17.349, 17.322, 17.202, 16.998],
    [-17.084, 100.514, 17.59, 17.587, 17.513, 17.375, 17.236, 17.137, 17.1, 17.119, 17.161, 17.187, 17.15, 17.037, 16.853],
    [-17.313, 99.064, 17.463, 17.412, 17.293, 17.129, 16.993, 16.913, 16.89, 16.915, 16.952, 16.969, 16.929, 16.83, 16.682],
    [-17.524, 97.612, 17.294, 17.189, 16.996, 16.786, 16.633, 16.572, 16.573, 16.604, 16.637, 16.649, 16.624, 16.559, 16.462],
    [-17.73, 96.16, 17.08, 16.91, 16.649, 16.381, 16.203, 16.132, 16.146, 16.181, 16.22, 16.248, 16.251, 16.225, 16.172],
    [-17.933, 94.706, 16.826, 16.616, 16.298, 15.979, 15.773, 15.695, 15.705, 15.747, 15.796, 15.843, 15.868, 15.863, 15.832],
    [-18.128, 93.252, 16.452, 16.255, 15.962, 15.618, 15.392, 15.31, 15.312, 15.356, 15.414, 15.472, 15.512, 15.516, 15.493],
    [-18.31, 91.796, 16.089, 15.911, 15.638, 15.297, 15.066, 14.978, 14.968, 15.004, 15.062, 15.126, 15.179, 15.2, 15.191],
    [-18.476, 90.338, 15.803, 15.641, 15.311, 14.993, 14.789, 14.693, 14.676, 14.699, 14.746, 14.804, 14.864, 14.908, 14.92],
    [-18.627, 88.878, 15.574, 15.348, 15.006, 14.72, 14.553, 14.467, 14.443, 14.454, 14.486, 14.533, 14.59, 14.642, 14.667],
    [-18.774, 87.418, 15.4, 15.121, 14.76, 14.501, 14.364, 14.291, 14.263, 14.266, 14.287, 14.325, 14.372, 14.409, 14.42],
    [-18.919, 85.958, 15.266, 14.925, 14.569, 14.337, 14.21, 14.148, 14.123, 14.119, 14.132, 14.16, 14.193, 14.206, 14.185],
    [-19.058, 84.497, 15.132, 14.775, 14.427, 14.205, 14.078, 14.021, 13.998, 13.991, 13.997, 14.018, 14.041, 14.043, 14.006],
    [-19.195, 83.036, 15.015, 14.696, 14.335, 14.103, 13.967, 13.902, 13.878, 13.868, 13.871, 13.886, 13.902, 13.904, 13.865],
    [-19.332, 81.575, 14.924, 14.67, 14.299, 14.039, 13.885, 13.81, 13.78, 13.77, 13.774, 13.787, 13.796, 13.784, 13.731],
    [-19.471, 80.115, 14.914, 14.677, 14.315, 14.033, 13.872, 13.795, 13.764, 13.757, 13.765, 13.779, 13.775, 13.73, 13.633],
    [-19.617, 78.655, 15.015, 14.734, 14.395, 14.133, 13.982, 13.916, 13.892, 13.884, 13.882, 13.877, 13.841, 13.734, 13.563],
    [-19.773, 77.196, 15.034, 14.793, 14.533, 14.328, 14.201, 14.154, 14.131, 14.113, 14.08, 14.024, 13.931, 13.752, 13.505],
    [-19.944, 75.738, 14.98, 14.829, 14.655, 14.526, 14.451, 14.415, 14.391, 14.348, 14.273, 14.149, 13.977, 13.739, 13.424],
    [-20.126, 74.282, 14.879, 14.793, 14.694, 14.626, 14.602, 14.592, 14.571, 14.502, 14.382, 14.204, 13.963, 13.673, 13.409],
    [-20.312, 72.827, 14.741, 14.692, 14.631, 14.584, 14.573, 14.572, 14.56, 14.497, 14.367, 14.167, 13.885, 13.607, 13.416],
    [-20.502, 71.372, 14.57, 14.54, 14.479, 14.416, 14.375, 14.357, 14.344, 14.311, 14.217, 14.037, 13.759, 13.421, 13.202],
    [-20.694, 69.917, 14.376, 14.341, 14.262, 14.169, 14.098, 14.058, 14.042, 14.024, 13.981, 13.847, 13.599, 13.244, 12.89],
    [-20.894, 68.463, 14.186, 14.137, 14.038, 13.931, 13.852, 13.806, 13.785, 13.771, 13.749, 13.661, 13.439, 13.083, 12.679],
    [-21.105, 67.011, 14.029, 13.978, 13.875, 13.772, 13.703, 13.663, 13.64, 13.624, 13.598, 13.509, 13.289, 12.908, 12.537],
    [-21.329, 65.561, 13.901, 13.863, 13.769, 13.681, 13.622, 13.592, 13.572, 13.555, 13.513, 13.389, 13.139, 12.753, 12.428],
    [-21.572, 64.114, 13.789, 13.755, 13.673, 13.594, 13.544, 13.517, 13.505, 13.491, 13.446, 13.311, 13.039, 12.656, 12.334],
    [-21.841, 62.671, 13.668, 13.634, 13.555, 13.467, 13.407, 13.372, 13.353, 13.34, 13.304, 13.199, 12.973, 12.623, 12.235],
    [-22.144, 61.236, 13.503, 13.472, 13.382, 13.273, 13.181, 13.118, 13.079, 13.057, 13.036, 12.972, 12.812, 12.525, 12.106],
    [-22.489, 59.809, 13.32, 13.264, 13.155, 13.019, 12.896, 12.802, 12.74, 12.707, 12.69, 12.656, 12.543, 12.29, 11.921],
    [-22.878, 58.395, 13.136, 13.056, 12.903, 12.739, 12.589, 12.48, 12.406, 12.363, 12.339, 12.308, 12.221, 12.024, 11.711],
    [-23.317, 56.995, 12.948, 12.839, 12.651, 12.449, 12.287, 12.17, 12.09, 12.043, 12.01, 11.981, 11.921, 11.774, 11.529],
    [-23.806, 55.611, 12.78, 12.651, 12.427, 12.191, 12.002, 11.875, 11.8, 11.752, 11.717, 11.692, 11.654, 11.563, 11.391],
    [-24.343, 54.246, 12.62, 12.484, 12.253, 11.993, 11.774, 11.637, 11.555, 11.503, 11.471, 11.452, 11.434, 11.384, 11.27],
    [-24.929, 52.901, 12.473, 12.346, 12.137, 11.871, 11.643, 11.481, 11.386, 11.322, 11.285, 11.267, 11.261, 11.243, 11.165],
    [-25.562, 51.577, 12.341, 12.252, 12.062, 11.816, 11.584, 11.415, 11.302, 11.222, 11.166, 11.135, 11.13, 11.126, 11.084],
    [-26.236, 50.274, 12.203, 12.151, 12.007, 11.799, 11.582, 11.403, 11.274, 11.177, 11.095, 11.039, 11.016, 11.012, 10.988],
    [-26.952, 48.993, 12.047, 12.033, 11.949, 11.792, 11.6, 11.421, 11.281, 11.16, 11.049, 10.958, 10.907, 10.892, 10.886],
    [-27.719, 47.743, 11.902, 11.919, 11.878, 11.767, 11.606, 11.434, 11.282, 11.146, 11.005, 10.886, 10.809, 10.781, 10.776],
    [-28.552, 46.535, 11.78, 11.814, 11.797, 11.707, 11.556, 11.38, 11.215, 11.063, 10.918, 10.794, 10.712, 10.68, 10.67],
    [-29.446, 45.373, 11.677, 11.707, 11.702, 11.623, 11.453, 11.255, 11.061, 10.898, 10.766, 10.665, 10.602, 10.579, 10.578],
    [-30.388, 44.248, 11.598, 11.627, 11.576, 11.434, 11.262, 11.088, 10.886, 10.72, 10.607, 10.531, 10.482, 10.465, 10.467],
    [-31.355, 43.144, 11.548, 11.576, 11.435, 11.272, 11.105, 10.926, 10.747, 10.575, 10.468, 10.399, 10.356, 10.344, 10.36],
    [-32.323, 42.041, 11.535, 11.487, 11.33, 11.154, 10.987, 10.817, 10.637, 10.457, 10.345, 10.28, 10.243, 10.237, 10.258],
    [-33.275, 40.925, 11.527, 11.415, 11.248, 11.078, 10.907, 10.738, 10.545, 10.358, 10.238, 10.174, 10.146, 10.151, 10.176],
    [-34.215, 39.798, 11.513, 11.346, 11.177, 11.006, 10.837, 10.657, 10.441, 10.267, 10.151, 10.087, 10.068, 10.085, 10.129],
    [-35.165, 38.68, 11.453, 11.274, 11.105, 10.93, 10.734, 10.533, 10.346, 10.192, 10.081, 10.011, 9.986, 10.016, 10.083],
    [-36.151, 37.593, 11.387, 11.215, 11.016, 10.803, 10.612, 10.434, 10.278, 10.148, 10.045, 9.966, 9.927, 9.941, 10],
    [-37.195, 36.563, 11.343, 11.134, 10.913, 10.728, 10.56, 10.399, 10.254, 10.137, 10.04, 9.956, 9.894, 9.886, 9.938],
    [-38.313, 35.615, 11.314, 11.075, 10.882, 10.722, 10.57, 10.414, 10.273, 10.165, 10.075, 9.994, 9.927, 9.901, 9.933],
    [-39.521, 34.785, 11.296, 11.086, 10.92, 10.78, 10.636, 10.484, 10.35, 10.248, 10.17, 10.096, 10.031, 10.001, 10.014],
    [-40.829, 34.127, 11.311, 11.14, 11.007, 10.888, 10.755, 10.611, 10.494, 10.409, 10.35, 10.293, 10.239, 10.2, 10.2],
    [-42.234, 33.722, 11.325, 11.189, 11.097, 11.015, 10.911, 10.796, 10.698, 10.645, 10.613, 10.588, 10.568, 10.56, 10.561],
    [-43.694, 33.667, 11.291, 11.197, 11.156, 11.126, 11.072, 11.003, 10.948, 10.933, 10.941, 10.962, 10.988, 11.011, 11.022],
    [-45.097, 34.073, 11.212, 11.174, 11.191, 11.216, 11.219, 11.194, 11.19, 11.222, 11.287, 11.363, 11.426, 11.464, 11.488],
    [-46.301, 34.897, 11.157, 11.175, 11.24, 11.308, 11.339, 11.347, 11.37, 11.439, 11.553, 11.686, 11.814, 11.938, 12.077],
    [-47.25, 36.008, 11.17, 11.224, 11.315, 11.396, 11.437, 11.454, 11.488, 11.573, 11.716, 11.913, 12.153, 12.387, 12.576],
    [-47.955, 37.29, 11.252, 11.324, 11.415, 11.488, 11.522, 11.538, 11.574, 11.659, 11.823, 12.079, 12.326, 12.497, 12.669],
    [-48.462, 38.664, 11.413, 11.469, 11.537, 11.591, 11.61, 11.616, 11.645, 11.729, 11.902, 12.193, 12.407, 12.579, 12.752],
    [-48.818, 40.086, 11.626, 11.66, 11.696, 11.712, 11.703, 11.693, 11.713, 11.794, 11.981, 12.305, 12.476, 12.645, 12.815],
    [-49.062, 41.532, 11.81, 11.84, 11.851, 11.837, 11.801, 11.774, 11.782, 11.856, 12.058, 12.367, 12.539, 12.711, 12.883],
    [-49.223, 42.99, 11.878, 11.922, 11.943, 11.932, 11.892, 11.854, 11.853, 11.916, 12.156, 12.435, 12.604, 12.778, 12.948],
    [-49.325, 44.454, 11.789, 11.873, 11.948, 11.974, 11.958, 11.932, 11.932, 11.999, 12.244, 12.52, 12.694, 12.862, 13.03],
    [-49.388, 45.92, 11.661, 11.784, 11.913, 11.992, 12.019, 12.018, 12.03, 12.105, 12.343, 12.628, 12.806, 12.973, 13.141],
    [-49.428, 47.386, 11.614, 11.757, 11.919, 12.041, 12.1, 12.119, 12.139, 12.218, 12.451, 12.745, 12.922, 13.09, 13.259],
    [-49.454, 48.854, 11.686, 11.827, 11.995, 12.129, 12.198, 12.223, 12.245, 12.324, 12.556, 12.855, 13.03, 13.199, 13.368],
    [-49.472, 50.321, 11.837, 11.965, 12.117, 12.241, 12.303, 12.325, 12.344, 12.422, 12.658, 12.956, 13.129, 13.298, 13.468],
    [-49.48, 51.788, 12.024, 12.139, 12.272, 12.376, 12.42, 12.431, 12.441, 12.516, 12.751, 13.053, 13.226, 13.395, 13.565],
    [-49.48, 53.256, 12.225, 12.333, 12.451, 12.533, 12.554, 12.545, 12.544, 12.61, 12.832, 13.151, 13.325, 13.495, 13.665],
    [-49.479, 54.723, 12.405, 12.497, 12.602, 12.671, 12.681, 12.663, 12.655, 12.715, 12.926, 13.256, 13.429, 13.599, 13.77],
    [-49.474, 56.19, 12.551, 12.622, 12.71, 12.774, 12.791, 12.78, 12.778, 12.842, 13.052, 13.372, 13.547, 13.718, 13.888],
    [-49.464, 57.658, 12.697, 12.751, 12.823, 12.881, 12.906, 12.908, 12.918, 12.988, 13.205, 13.509, 13.685, 13.856, 14.027],
    [-49.453, 59.125, 12.851, 12.899, 12.964, 13.02, 13.049, 13.059, 13.073, 13.142, 13.351, 13.68, 13.84, 14.011, 14.182],
    [-49.438, 60.592, 13.014, 13.067, 13.136, 13.194, 13.222, 13.227, 13.237, 13.292, 13.47, 13.808, 14.022, 14.181, 14.346],
    [-49.418, 62.06, 13.194, 13.265, 13.348, 13.407, 13.423, 13.412, 13.408, 13.443, 13.582, 13.91, 14.196, 14.368, 14.53],
    [-49.394, 63.527, 13.401, 13.497, 13.595, 13.651, 13.652, 13.627, 13.612, 13.629, 13.73, 13.993, 14.396, 14.578, 14.751],
    [-49.364, 64.994, 13.657, 13.766, 13.865, 13.913, 13.909, 13.887, 13.873, 13.883, 13.953, 14.148, 14.52, 14.837, 15.018],
    [-49.331, 66.461, 13.984, 14.087, 14.169, 14.204, 14.197, 14.184, 14.179, 14.189, 14.242, 14.388, 14.684, 15.089, 15.323],
    [-49.291, 67.928, 14.361, 14.456, 14.52, 14.535, 14.519, 14.507, 14.506, 14.519, 14.573, 14.7, 14.941, 15.309, 15.644],
    [-49.248, 69.394, 14.765, 14.862, 14.913, 14.91, 14.881, 14.865, 14.866, 14.885, 14.95, 15.084, 15.309, 15.632, 15.953],
    [-49.199, 70.861, 15.198, 15.301, 15.352, 15.343, 15.31, 15.295, 15.301, 15.33, 15.405, 15.552, 15.782, 16.077, 16.34],
    [-49.146, 72.327, 15.659, 15.781, 15.852, 15.855, 15.83, 15.819, 15.831, 15.867, 15.95, 16.105, 16.339, 16.614, 16.84],
    [-49.087, 73.794, 16.139, 16.304, 16.415, 16.444, 16.431, 16.421, 16.434, 16.473, 16.561, 16.724, 16.964, 17.248, 17.506],
    [-49.025, 75.26, 16.624, 16.857, 17.029, 17.093, 17.093, 17.082, 17.09, 17.129, 17.217, 17.387, 17.649, 17.966, 18.204],
    [-48.957, 76.725, 17.098, 17.432, 17.689, 17.798, 17.81, 17.794, 17.789, 17.82, 17.903, 18.073, 18.359, 18.716, 18.892],
    [-48.889, 78.191, 17.528, 18.011, 18.383, 18.555, 18.57, 18.538, 18.509, 18.521, 18.592, 18.749, 19.026, 19.388, 19.595],
    [-48.817, 79.657, 18.009, 18.518, 19.02, 19.27, 19.293, 19.246, 19.193, 19.181, 19.229, 19.354, 19.58, 19.875, 20.163],
    [-48.736, 81.122, 18.532, 18.88, 19.43, 19.759, 19.812, 19.773, 19.713, 19.683, 19.701, 19.781, 19.938, 20.14, 20.347],
    [-48.649, 82.587, 18.822, 19.067, 19.58, 19.957, 20.066, 20.053, 20, 19.961, 19.959, 20.005, 20.107, 20.246, 20.396],
    [-48.558, 84.051, 18.984, 19.172, 19.575, 19.976, 20.15, 20.178, 20.145, 20.106, 20.093, 20.117, 20.176, 20.264, 20.377],
    [-48.461, 85.515, 19.098, 19.275, 19.533, 19.939, 20.168, 20.247, 20.24, 20.205, 20.181, 20.182, 20.203, 20.249, 20.342],
    [-48.363, 86.98, 19.203, 19.374, 19.568, 19.928, 20.191, 20.314, 20.322, 20.286, 20.247, 20.226, 20.224, 20.253, 20.362],
    [-48.263, 88.444, 19.298, 19.468, 19.64, 19.946, 20.234, 20.39, 20.407, 20.369, 20.321, 20.291, 20.284, 20.313, 20.449],
    [-48.159, 89.907, 19.376, 19.547, 19.715, 19.994, 20.292, 20.459, 20.488, 20.454, 20.409, 20.381, 20.38, 20.42, 20.555],
    [-48.058, 91.371, 19.423, 19.594, 19.772, 20.103, 20.387, 20.53, 20.557, 20.526, 20.492, 20.473, 20.48, 20.529, 20.654],
    [-47.949, 92.834, 19.452, 19.629, 19.888, 20.257, 20.512, 20.608, 20.611, 20.58, 20.559, 20.552, 20.57, 20.629, 20.759],
    [-47.834, 94.297, 19.485, 19.665, 19.983, 20.374, 20.613, 20.672, 20.655, 20.622, 20.61, 20.616, 20.644, 20.719, 20.863],
    [-47.716, 95.76, 19.527, 19.694, 20.024, 20.419, 20.654, 20.708, 20.691, 20.66, 20.653, 20.669, 20.71, 20.797, 20.95],
    [-47.597, 97.222, 19.57, 19.742, 20.03, 20.421, 20.652, 20.729, 20.723, 20.7, 20.699, 20.727, 20.781, 20.875, 21.023],
    [-47.472, 98.684, 19.606, 19.776, 20.01, 20.398, 20.641, 20.743, 20.751, 20.739, 20.745, 20.785, 20.852, 20.95, 21.09],
    [-47.343, 100.146, 19.62, 19.79, 19.996, 20.354, 20.612, 20.731, 20.758, 20.756, 20.773, 20.818, 20.896, 21.003, 21.138],
    [-47.206, 101.607, 19.613, 19.785, 19.974, 20.295, 20.565, 20.701, 20.743, 20.748, 20.769, 20.816, 20.899, 21.014, 21.156],
    [-47.062, 103.067, 19.57, 19.754, 19.937, 20.233, 20.514, 20.658, 20.707, 20.716, 20.735, 20.782, 20.86, 20.978, 21.132],
    [-46.912, 104.527, 19.502, 19.674, 19.865, 20.173, 20.454, 20.589, 20.632, 20.643, 20.661, 20.707, 20.785, 20.905, 21.08],
    [-46.749, 105.985, 19.389, 19.555, 19.76, 20.139, 20.384, 20.496, 20.52, 20.528, 20.544, 20.59, 20.671, 20.802, 21.02],
    [-46.575, 107.442, 19.249, 19.436, 19.745, 20.099, 20.301, 20.378, 20.393, 20.396, 20.412, 20.453, 20.537, 20.689, 20.948],
    [-46.391, 108.898, 19.109, 19.325, 19.68, 20.027, 20.207, 20.259, 20.264, 20.262, 20.279, 20.322, 20.409, 20.589, 20.886],
    [-46.195, 110.352, 18.976, 19.235, 19.619, 19.926, 20.102, 20.142, 20.135, 20.127, 20.147, 20.2, 20.303, 20.509, 20.822],
    [-45.975, 111.803, 18.97, 19.238, 19.553, 19.818, 19.974, 20.019, 20.002, 19.991, 20.013, 20.08, 20.212, 20.443, 20.769],
    [-45.725, 113.249, 19.034, 19.257, 19.51, 19.739, 19.86, 19.889, 19.868, 19.86, 19.889, 19.962, 20.116, 20.377, 20.719],
    [-45.434, 114.687, 19.12, 19.316, 19.519, 19.692, 19.782, 19.784, 19.755, 19.746, 19.778, 19.864, 20.027, 20.295, 20.649],
    [-45.095, 116.115, 19.225, 19.399, 19.564, 19.675, 19.715, 19.698, 19.669, 19.665, 19.7, 19.785, 19.962, 20.242, 20.587],
    [-44.721, 117.534, 19.354, 19.498, 19.603, 19.661, 19.668, 19.636, 19.612, 19.614, 19.66, 19.753, 19.92, 20.192, 20.534],
    [-44.317, 118.944, 19.48, 19.582, 19.645, 19.651, 19.629, 19.598, 19.584, 19.603, 19.655, 19.741, 19.905, 20.172, 20.512],
    [-43.888, 120.348, 19.566, 19.628, 19.649, 19.634, 19.608, 19.588, 19.594, 19.621, 19.672, 19.755, 19.899, 20.147, 20.505],
    [-43.453, 121.749, 19.601, 19.62, 19.615, 19.598, 19.589, 19.592, 19.614, 19.653, 19.703, 19.772, 19.886, 20.126, 20.481],
    [-43.039, 123.157, 19.63, 19.61, 19.575, 19.557, 19.57, 19.6, 19.644, 19.692, 19.742, 19.801, 19.902, 20.102, 20.444],
    [-42.68, 124.579, 19.683, 19.637, 19.588, 19.568, 19.594, 19.64, 19.693, 19.745, 19.793, 19.841, 19.925, 20.112, 20.44],
    [-42.404, 126.02, 19.821, 19.774, 19.711, 19.677, 19.688, 19.729, 19.778, 19.822, 19.861, 19.901, 19.972, 20.137, 20.466],
    [-42.204, 127.474, 20.005, 19.945, 19.864, 19.813, 19.811, 19.842, 19.883, 19.918, 19.95, 19.985, 20.056, 20.21, 20.521],
    [-42.035, 128.931, 20.152, 20.084, 20, 19.947, 19.943, 19.971, 20.01, 20.046, 20.08, 20.117, 20.187, 20.337, 20.61],
    [-41.833, 130.384, 20.264, 20.203, 20.133, 20.095, 20.098, 20.132, 20.178, 20.227, 20.277, 20.328, 20.396, 20.539, 20.78],
    [-41.519, 131.816, 20.338, 20.295, 20.256, 20.243, 20.26, 20.306, 20.369, 20.44, 20.514, 20.591, 20.679, 20.802, 20.981],
    [-40.989, 133.178, 20.362, 20.347, 20.339, 20.361, 20.405, 20.468, 20.55, 20.644, 20.743, 20.847, 20.955, 21.068, 21.187],
    [-40.142, 134.362, 20.339, 20.354, 20.389, 20.45, 20.525, 20.608, 20.705, 20.817, 20.938, 21.06, 21.179, 21.295, 21.407],
    [-38.975, 135.227, 20.302, 20.348, 20.42, 20.523, 20.638, 20.742, 20.84, 20.957, 21.082, 21.211, 21.336, 21.452, 21.56],
    [-37.604, 135.722, 20.294, 20.365, 20.462, 20.598, 20.755, 20.888, 20.987, 21.084, 21.196, 21.317, 21.438, 21.551, 21.66],
    [-36.153, 135.909, 20.321, 20.408, 20.52, 20.684, 20.877, 21.034, 21.129, 21.196, 21.281, 21.386, 21.496, 21.601, 21.706],
    [-34.687, 135.884, 20.356, 20.454, 20.582, 20.757, 20.957, 21.111, 21.197, 21.254, 21.33, 21.424, 21.524, 21.624, 21.725],
    [-33.229, 135.724, 20.362, 20.477, 20.618, 20.785, 20.956, 21.086, 21.173, 21.251, 21.345, 21.444, 21.539, 21.635, 21.733],
    [-31.783, 135.477, 20.33, 20.454, 20.592, 20.742, 20.885, 21.007, 21.118, 21.234, 21.35, 21.454, 21.547, 21.639, 21.734],
    [-30.348, 135.173, 20.279, 20.405, 20.542, 20.686, 20.826, 20.966, 21.103, 21.236, 21.356, 21.456, 21.546, 21.635, 21.728],
    [-28.922, 134.828, 20.248, 20.376, 20.519, 20.674, 20.832, 20.982, 21.121, 21.244, 21.349, 21.439, 21.521, 21.606, 21.695],
    [-27.503, 134.454, 20.251, 20.385, 20.536, 20.7, 20.86, 21.005, 21.126, 21.23, 21.32, 21.4, 21.475, 21.553, 21.64],
    [-26.09, 134.058, 20.281, 20.423, 20.575, 20.73, 20.873, 20.996, 21.101, 21.192, 21.277, 21.355, 21.427, 21.5, 21.587],
    [-24.682, 133.643, 20.338, 20.475, 20.613, 20.745, 20.865, 20.965, 21.057, 21.144, 21.227, 21.306, 21.379, 21.454, 21.541],
    [-23.279, 133.215, 20.406, 20.532, 20.653, 20.762, 20.855, 20.939, 21.016, 21.094, 21.173, 21.251, 21.327, 21.405, 21.493],
    [-21.879, 132.775, 20.424, 20.553, 20.67, 20.767, 20.846, 20.909, 20.974, 21.041, 21.112, 21.187, 21.262, 21.343, 21.433],
    [-20.483, 132.322, 20.337, 20.464, 20.585, 20.677, 20.756, 20.819, 20.88, 20.947, 21.016, 21.09, 21.166, 21.251, 21.348],
    [-19.09, 131.861, 20.171, 20.292, 20.402, 20.499, 20.582, 20.658, 20.733, 20.809, 20.886, 20.964, 21.044, 21.131, 21.232],
    [-17.7, 131.392, 20.011, 20.124, 20.228, 20.322, 20.412, 20.496, 20.582, 20.666, 20.749, 20.83, 20.912, 21, 21.103],
    [-16.312, 130.915, 19.887, 19.997, 20.105, 20.2, 20.29, 20.374, 20.455, 20.535, 20.615, 20.696, 20.78, 20.871, 20.979],
    [-14.927, 130.431, 19.791, 19.901, 20.012, 20.115, 20.207, 20.286, 20.357, 20.425, 20.493, 20.568, 20.65, 20.747, 20.865],
    [-13.544, 129.939, 19.726, 19.817, 19.923, 20.028, 20.125, 20.204, 20.27, 20.328, 20.386, 20.45, 20.529, 20.628, 20.754],
    [-12.165, 129.438, 19.727, 19.789, 19.855, 19.938, 20.025, 20.105, 20.173, 20.233, 20.289, 20.349, 20.424, 20.52, 20.648],
    [-10.789, 128.93, 19.806, 19.823, 19.838, 19.875, 19.932, 19.997, 20.067, 20.134, 20.198, 20.265, 20.342, 20.438, 20.557],
    [-9.414, 128.415, 19.85, 19.875, 19.866, 19.856, 19.864, 19.9, 19.962, 20.034, 20.109, 20.192, 20.28, 20.376, 20.478],
    [-8.042, 127.897, 19.812, 19.875, 19.882, 19.852, 19.822, 19.826, 19.867, 19.929, 20.006, 20.096, 20.196, 20.293, 20.385],
    [-6.671, 127.372, 19.67, 19.805, 19.857, 19.837, 19.793, 19.765, 19.776, 19.816, 19.882, 19.964, 20.064, 20.163, 20.256],
    [-5.303, 126.841, 19.491, 19.68, 19.764, 19.767, 19.73, 19.686, 19.674, 19.693, 19.736, 19.802, 19.895, 19.998, 20.101],
    [-3.937, 126.308, 19.325, 19.507, 19.599, 19.614, 19.583, 19.546, 19.532, 19.545, 19.575, 19.631, 19.715, 19.823, 19.937],
    [-2.57, 125.773, 19.175, 19.321, 19.386, 19.388, 19.36, 19.342, 19.347, 19.37, 19.402, 19.454, 19.533, 19.64, 19.759],
    [-1.204, 125.237, 19.008, 19.105, 19.14, 19.137, 19.124, 19.126, 19.144, 19.175, 19.213, 19.267, 19.345, 19.447, 19.564],
    [.161, 124.698, 18.796, 18.855, 18.877, 18.887, 18.898, 18.91, 18.931, 18.963, 19.009, 19.07, 19.146, 19.239, 19.349],
    [1.524, 124.156, 18.552, 18.612, 18.649, 18.677, 18.69, 18.692, 18.705, 18.741, 18.795, 18.86, 18.933, 19.017, 19.117],
    [2.888, 123.613, 18.245, 18.356, 18.44, 18.48, 18.481, 18.47, 18.478, 18.518, 18.575, 18.642, 18.713, 18.792, 18.888],
    [4.251, 123.069, 17.89, 18.07, 18.202, 18.262, 18.275, 18.269, 18.28, 18.315, 18.369, 18.432, 18.501, 18.578, 18.67],
    [5.613, 122.523, 17.607, 17.823, 17.991, 18.076, 18.105, 18.103, 18.106, 18.133, 18.177, 18.236, 18.302, 18.376, 18.464],
    [6.974, 121.976, 17.455, 17.671, 17.839, 17.931, 17.948, 17.932, 17.92, 17.938, 17.982, 18.041, 18.106, 18.178, 18.264],
    [8.336, 121.429, 17.378, 17.555, 17.703, 17.778, 17.778, 17.733, 17.701, 17.711, 17.763, 17.829, 17.902, 17.977, 18.062],
    [9.699, 120.885, 17.301, 17.427, 17.54, 17.591, 17.57, 17.502, 17.452, 17.46, 17.516, 17.592, 17.673, 17.755, 17.845],
    [11.062, 120.342, 17.123, 17.215, 17.3, 17.349, 17.325, 17.251, 17.191, 17.19, 17.243, 17.322, 17.407, 17.496, 17.593],
    [12.423, 119.795, 16.854, 16.922, 17.004, 17.061, 17.05, 16.979, 16.915, 16.903, 16.951, 17.026, 17.111, 17.203, 17.303],
    [13.784, 119.247, 16.598, 16.652, 16.723, 16.774, 16.758, 16.684, 16.614, 16.603, 16.644, 16.718, 16.803, 16.893, 16.994],
    [15.144, 118.695, 16.369, 16.414, 16.465, 16.491, 16.455, 16.368, 16.3, 16.286, 16.329, 16.404, 16.49, 16.58, 16.678],
    [16.502, 118.14, 16.101, 16.138, 16.175, 16.179, 16.13, 16.039, 15.974, 15.963, 16.009, 16.089, 16.181, 16.274, 16.37],
    [17.86, 117.583, 15.769, 15.808, 15.836, 15.834, 15.779, 15.699, 15.644, 15.644, 15.696, 15.782, 15.881, 15.982, 16.082],
    [19.218, 117.026, 15.446, 15.477, 15.502, 15.488, 15.434, 15.361, 15.324, 15.339, 15.4, 15.489, 15.592, 15.699, 15.805],
    [20.575, 116.469, 15.166, 15.195, 15.209, 15.184, 15.123, 15.055, 15.031, 15.059, 15.123, 15.209, 15.313, 15.423, 15.535],
    [21.931, 115.909, 14.907, 14.935, 14.945, 14.918, 14.853, 14.79, 14.772, 14.802, 14.863, 14.948, 15.047, 15.157, 15.269],
    [23.287, 115.346, 14.648, 14.683, 14.696, 14.664, 14.598, 14.537, 14.525, 14.554, 14.616, 14.696, 14.791, 14.898, 15.01],
    [24.642, 114.783, 14.403, 14.44, 14.446, 14.401, 14.33, 14.276, 14.27, 14.307, 14.367, 14.444, 14.539, 14.645, 14.756],
    [25.996, 114.219, 14.131, 14.17, 14.164, 14.111, 14.043, 14.001, 14.007, 14.05, 14.113, 14.194, 14.291, 14.398, 14.509],
    [27.351, 113.655, 13.799, 13.848, 13.843, 13.793, 13.734, 13.709, 13.726, 13.781, 13.857, 13.948, 14.053, 14.164, 14.274],
    [28.706, 113.093, 13.441, 13.5, 13.506, 13.463, 13.414, 13.402, 13.437, 13.507, 13.598, 13.703, 13.816, 13.932, 14.04],
    [30.062, 112.53, 13.064, 13.139, 13.164, 13.135, 13.1, 13.102, 13.152, 13.233, 13.334, 13.444, 13.56, 13.673, 13.782],
    [31.417, 111.968, 12.699, 12.784, 12.825, 12.819, 12.803, 12.819, 12.872, 12.953, 13.052, 13.159, 13.269, 13.378, 13.487],
    [32.772, 111.405, 12.403, 12.47, 12.508, 12.515, 12.519, 12.544, 12.595, 12.669, 12.759, 12.86, 12.963, 13.066, 13.17],
    [34.128, 110.845, 12.119, 12.17, 12.202, 12.22, 12.243, 12.276, 12.325, 12.389, 12.473, 12.566, 12.663, 12.76, 12.86],
    [35.486, 110.289, 11.786, 11.852, 11.907, 11.95, 11.988, 12.025, 12.069, 12.129, 12.203, 12.289, 12.382, 12.478, 12.578],
    [36.845, 109.734, 11.461, 11.559, 11.646, 11.713, 11.759, 11.797, 11.838, 11.894, 11.964, 12.047, 12.136, 12.231, 12.33],
    [38.205, 109.183, 11.189, 11.296, 11.403, 11.487, 11.544, 11.587, 11.632, 11.691, 11.763, 11.842, 11.922, 12.006, 12.099],
    [39.567, 108.637, 10.942, 11.05, 11.166, 11.265, 11.335, 11.391, 11.448, 11.513, 11.584, 11.654, 11.721, 11.791, 11.874],
    [40.932, 108.099, 10.742, 10.847, 10.969, 11.073, 11.158, 11.223, 11.283, 11.346, 11.411, 11.473, 11.532, 11.59, 11.657],
    [42.302, 107.573, 10.681, 10.768, 10.878, 10.965, 11.042, 11.098, 11.143, 11.189, 11.242, 11.298, 11.35, 11.397, 11.447],
    [43.674, 107.052, 10.719, 10.796, 10.87, 10.931, 10.973, 10.997, 11.012, 11.035, 11.075, 11.122, 11.166, 11.202, 11.24],
    [45.047, 106.535, 10.672, 10.772, 10.849, 10.887, 10.895, 10.878, 10.863, 10.864, 10.89, 10.921, 10.955, 10.981, 11.011],
    [46.421, 106.021, 10.472, 10.612, 10.708, 10.745, 10.743, 10.701, 10.661, 10.638, 10.643, 10.658, 10.677, 10.7, 10.73],
    [47.794, 105.503, 10.123, 10.299, 10.423, 10.479, 10.47, 10.426, 10.375, 10.343, 10.332, 10.334, 10.346, 10.37, 10.406],
    [49.167, 104.985, 9.681, 9.876, 10.032, 10.106, 10.113, 10.076, 10.034, 10.009, 9.997, 9.995, 10.006, 10.035, 10.078],
    [50.539, 104.465, 9.209, 9.389, 9.555, 9.669, 9.715, 9.701, 9.677, 9.665, 9.66, 9.661, 9.677, 9.712, 9.761],
    [51.907, 103.933, 8.755, 8.908, 9.083, 9.24, 9.32, 9.331, 9.317, 9.312, 9.315, 9.325, 9.352, 9.396, 9.453],
    [53.268, 103.385, 8.383, 8.519, 8.707, 8.887, 8.98, 8.985, 8.955, 8.941, 8.951, 8.975, 9.017, 9.076, 9.145],
    [54.62, 102.815, 8.081, 8.19, 8.369, 8.539, 8.627, 8.62, 8.574, 8.551, 8.565, 8.604, 8.665, 8.74, 8.825],
    [55.957, 102.211, 7.793, 7.869, 7.994, 8.127, 8.208, 8.208, 8.162, 8.139, 8.159, 8.214, 8.292, 8.387, 8.486],
    [57.273, 101.563, 7.502, 7.548, 7.624, 7.723, 7.792, 7.798, 7.765, 7.745, 7.775, 7.839, 7.932, 8.038, 8.14],
    [58.563, 100.864, 7.223, 7.258, 7.314, 7.387, 7.446, 7.452, 7.428, 7.423, 7.455, 7.523, 7.616, 7.716, 7.808],
    [59.817, 100.103, 6.979, 7.014, 7.058, 7.113, 7.15, 7.152, 7.144, 7.155, 7.194, 7.255, 7.332, 7.411, 7.481],
    [61.022, 99.266, 6.78, 6.811, 6.843, 6.87, 6.883, 6.882, 6.889, 6.917, 6.961, 7.015, 7.069, 7.119, 7.16],
    [62.153, 98.334, 6.639, 6.654, 6.662, 6.662, 6.654, 6.654, 6.67, 6.704, 6.747, 6.789, 6.821, 6.843, 6.857],
    [63.174, 97.284, 6.546, 6.542, 6.527, 6.506, 6.487, 6.481, 6.49, 6.511, 6.537, 6.558, 6.568, 6.564, 6.55],
    [64.026, 96.096, 6.495, 6.47, 6.436, 6.395, 6.359, 6.335, 6.322, 6.318, 6.318, 6.317, 6.308, 6.294, 6.273],
    [64.634, 94.769, 6.474, 6.429, 6.372, 6.309, 6.249, 6.199, 6.158, 6.128, 6.108, 6.094, 6.083, 6.072, 6.062],
    [64.922, 93.34, 6.471, 6.405, 6.328, 6.242, 6.158, 6.083, 6.016, 5.962, 5.925, 5.904, 5.892, 5.888, 5.899],
    [64.853, 91.883, 6.469, 6.387, 6.294, 6.191, 6.09, 5.999, 5.917, 5.842, 5.783, 5.744, 5.716, 5.697, 5.691],
    [64.448, 90.479, 6.462, 6.369, 6.268, 6.155, 6.049, 5.951, 5.861, 5.778, 5.706, 5.644, 5.588, 5.534, 5.467],
    [63.76, 89.188, 6.45, 6.352, 6.247, 6.135, 6.027, 5.927, 5.836, 5.755, 5.683, 5.615, 5.543, 5.454, 5.345],
    [62.848, 88.043, 6.437, 6.338, 6.236, 6.129, 6.023, 5.926, 5.839, 5.762, 5.694, 5.628, 5.559, 5.479, 5.377],
    [61.757, 87.065, 6.432, 6.328, 6.231, 6.132, 6.037, 5.948, 5.87, 5.799, 5.73, 5.662, 5.598, 5.531, 5.445],
    [60.524, 86.272, 6.432, 6.326, 6.231, 6.144, 6.061, 5.985, 5.914, 5.846, 5.777, 5.708, 5.636, 5.555, 5.438],
    [59.184, 85.678, 6.448, 6.339, 6.242, 6.159, 6.086, 6.018, 5.953, 5.886, 5.814, 5.738, 5.653, 5.539, 5.364],
    [57.772, 85.283, 6.485, 6.373, 6.272, 6.188, 6.117, 6.054, 5.996, 5.933, 5.865, 5.795, 5.72, 5.614, 5.425],
    [56.321, 85.07, 6.554, 6.441, 6.337, 6.246, 6.17, 6.111, 6.061, 6.006, 5.946, 5.892, 5.847, 5.777, 5.629],
    [54.855, 85.01, 6.662, 6.549, 6.442, 6.343, 6.259, 6.198, 6.148, 6.098, 6.045, 5.999, 5.954, 5.876, 5.742],
    [53.389, 85.074, 6.81, 6.699, 6.59, 6.488, 6.396, 6.324, 6.266, 6.215, 6.166, 6.12, 6.062, 5.959, 5.808],
    [51.932, 85.244, 6.993, 6.883, 6.774, 6.672, 6.58, 6.499, 6.436, 6.382, 6.34, 6.298, 6.235, 6.123, 5.961],
    [50.487, 85.498, 7.211, 7.103, 6.998, 6.897, 6.806, 6.724, 6.654, 6.604, 6.568, 6.531, 6.467, 6.344, 6.178],
    [49.055, 85.817, 7.471, 7.36, 7.259, 7.161, 7.066, 6.98, 6.907, 6.853, 6.819, 6.784, 6.717, 6.592, 6.415],
    [47.632, 86.177, 7.77, 7.657, 7.551, 7.451, 7.352, 7.256, 7.174, 7.119, 7.081, 7.047, 6.981, 6.853, 6.666],
    [46.218, 86.567, 8.099, 7.982, 7.867, 7.756, 7.646, 7.542, 7.453, 7.391, 7.351, 7.316, 7.251, 7.13, 6.938],
    [44.808, 86.974, 8.45, 8.328, 8.197, 8.067, 7.944, 7.829, 7.735, 7.669, 7.626, 7.588, 7.526, 7.401, 7.216],
    [43.4, 87.388, 8.8, 8.671, 8.529, 8.382, 8.24, 8.118, 8.019, 7.948, 7.902, 7.861, 7.796, 7.675, 7.491],
    [41.995, 87.81, 9.127, 8.992, 8.843, 8.687, 8.538, 8.408, 8.301, 8.225, 8.173, 8.13, 8.063, 7.939, 7.757],
    [40.591, 88.239, 9.428, 9.285, 9.132, 8.976, 8.828, 8.697, 8.586, 8.498, 8.434, 8.384, 8.312, 8.189, 8.014],
    [39.187, 88.665, 9.7, 9.545, 9.391, 9.241, 9.103, 8.974, 8.861, 8.761, 8.684, 8.62, 8.543, 8.419, 8.252],
    [37.784, 89.095, 9.937, 9.78, 9.625, 9.478, 9.344, 9.22, 9.103, 8.999, 8.909, 8.835, 8.75, 8.633, 8.479],
    [36.384, 89.535, 10.164, 10.014, 9.855, 9.701, 9.559, 9.43, 9.309, 9.197, 9.102, 9.024, 8.945, 8.849, 8.71],
    [34.988, 89.985, 10.402, 10.258, 10.095, 9.935, 9.787, 9.646, 9.515, 9.395, 9.295, 9.217, 9.15, 9.074, 8.959],
    [33.595, 90.446, 10.637, 10.499, 10.338, 10.181, 10.032, 9.891, 9.754, 9.628, 9.521, 9.443, 9.384, 9.32, 9.224],
    [32.205, 90.916, 10.837, 10.713, 10.57, 10.426, 10.284, 10.145, 10.011, 9.886, 9.779, 9.696, 9.635, 9.574, 9.486],
    [30.817, 91.393, 10.993, 10.901, 10.787, 10.658, 10.528, 10.397, 10.269, 10.149, 10.042, 9.955, 9.888, 9.826, 9.746],
    [29.43, 91.873, 11.121, 11.054, 10.972, 10.87, 10.759, 10.639, 10.521, 10.406, 10.299, 10.208, 10.134, 10.069, 9.993],
    [28.043, 92.352, 11.244, 11.19, 11.133, 11.06, 10.967, 10.868, 10.761, 10.649, 10.539, 10.442, 10.361, 10.29, 10.215],
    [26.655, 92.828, 11.4, 11.337, 11.287, 11.231, 11.163, 11.084, 10.986, 10.877, 10.763, 10.659, 10.573, 10.499, 10.427],
    [25.264, 93.295, 11.62, 11.526, 11.465, 11.412, 11.36, 11.293, 11.207, 11.102, 10.988, 10.881, 10.788, 10.71, 10.636],
    [23.868, 93.748, 11.943, 11.792, 11.695, 11.629, 11.58, 11.52, 11.444, 11.346, 11.237, 11.131, 11.029, 10.937, 10.853],
    [22.47, 94.191, 12.309, 12.131, 12.01, 11.924, 11.86, 11.798, 11.721, 11.632, 11.53, 11.424, 11.316, 11.206, 11.111],
    [21.067, 94.623, 12.668, 12.511, 12.383, 12.286, 12.208, 12.136, 12.052, 11.956, 11.852, 11.744, 11.643, 11.544, 11.451],
    [19.656, 95.025, 13.024, 12.898, 12.781, 12.678, 12.588, 12.501, 12.405, 12.296, 12.184, 12.083, 12.003, 11.931, 11.849],
    [18.23, 95.368, 13.44, 13.308, 13.183, 13.073, 12.973, 12.872, 12.76, 12.637, 12.519, 12.429, 12.369, 12.311, 12.221],
    [16.785, 95.621, 13.909, 13.738, 13.596, 13.477, 13.364, 13.245, 13.111, 12.97, 12.844, 12.757, 12.698, 12.64, 12.533],
    [15.324, 95.743, 14.351, 14.167, 14.015, 13.878, 13.742, 13.596, 13.435, 13.274, 13.134, 13.039, 12.973, 12.903, 12.77],
    [13.859, 95.681, 14.696, 14.535, 14.377, 14.22, 14.059, 13.89, 13.708, 13.531, 13.375, 13.265, 13.18, 13.086, 12.92],
    [12.427, 95.376, 14.978, 14.807, 14.639, 14.47, 14.3, 14.12, 13.928, 13.734, 13.561, 13.424, 13.315, 13.189, 12.993],
    [11.088, 94.783, 15.086, 14.924, 14.769, 14.612, 14.447, 14.271, 14.078, 13.875, 13.683, 13.526, 13.397, 13.243, 13.015],
    [9.916, 93.904, 15.033, 14.891, 14.749, 14.606, 14.461, 14.304, 14.129, 13.933, 13.743, 13.584, 13.447, 13.27, 13.023],
    [8.956, 92.795, 14.788, 14.656, 14.541, 14.437, 14.33, 14.209, 14.059, 13.889, 13.721, 13.581, 13.444, 13.268, 13.019],
    [8.197, 91.54, 14.585, 14.425, 14.309, 14.216, 14.125, 14.014, 13.881, 13.736, 13.608, 13.494, 13.368, 13.204, 12.956],
    [7.598, 90.2, 14.468, 14.258, 14.092, 13.974, 13.866, 13.747, 13.618, 13.5, 13.4, 13.304, 13.186, 13.022, 12.813],
    [7.126, 88.811, 14.304, 14.047, 13.837, 13.676, 13.542, 13.413, 13.295, 13.196, 13.113, 13.027, 12.917, 12.772, 12.607],
    [6.755, 87.392, 14.068, 13.769, 13.51, 13.314, 13.165, 13.039, 12.934, 12.857, 12.792, 12.727, 12.632, 12.511, 12.402],
    [6.465, 85.953, 13.817, 13.462, 13.158, 12.929, 12.767, 12.654, 12.573, 12.514, 12.475, 12.435, 12.374, 12.295, 12.229],
    [6.251, 84.502, 13.508, 13.11, 12.783, 12.533, 12.367, 12.264, 12.21, 12.179, 12.166, 12.16, 12.137, 12.107, 12.097],
    [6.1, 83.042, 13.179, 12.736, 12.385, 12.109, 11.948, 11.865, 11.832, 11.832, 11.852, 11.881, 11.908, 11.941, 11.984],
    [6.006, 81.578, 12.781, 12.353, 11.978, 11.672, 11.515, 11.449, 11.437, 11.468, 11.522, 11.587, 11.66, 11.746, 11.846],
    [5.973, 80.111, 12.406, 11.973, 11.61, 11.288, 11.128, 11.071, 11.073, 11.119, 11.194, 11.282, 11.374, 11.485, 11.62],
    [5.974, 78.644, 11.932, 11.694, 11.303, 10.982, 10.829, 10.779, 10.785, 10.831, 10.903, 10.985, 11.067, 11.157, 11.268],
    [6.004, 77.177, 11.686, 11.44, 11.02, 10.715, 10.582, 10.546, 10.561, 10.607, 10.668, 10.736, 10.799, 10.85, 10.893],
    [6.043, 75.71, 11.493, 11.195, 10.752, 10.471, 10.357, 10.339, 10.368, 10.419, 10.48, 10.545, 10.608, 10.653, 10.66],
    [6.092, 74.243, 11.305, 10.941, 10.507, 10.248, 10.151, 10.148, 10.189, 10.245, 10.306, 10.371, 10.441, 10.512, 10.544],
    [6.141, 72.777, 11.126, 10.727, 10.3, 10.059, 9.972, 9.975, 10.018, 10.073, 10.132, 10.19, 10.26, 10.349, 10.416]
];

function cycleTarget(ids, current, direction = 0, fallback = null) {
    if (!ids.length) return null;
    let i = ids.indexOf(current);
    if (i < 0) i = Math.max(0, ids.indexOf(fallback));
    const step = Math.sign(direction);
    return ids[(i + step + ids.length) % ids.length]
}

function watchState(state, current, direction = 0, order = null) {
    if (state ? .kind !== "round" || state.quick ? .waiting || state.replay) return null;
    const v = state.circuit,
        own = v.bodies[state.me ? .id];
    const live = b => !!b && !b.done && !b.away && !(b.respawnAt > v.time);
    if (live(own)) return null;
    const ids = (order ? ? Object.keys(v.bodies)).filter(id => live(v.bodies[id]));
    return {
        focus: cycleTarget(ids, current, direction, v.crown ? .carrier ? ? v.tag ? .carrier),
        count: ids.length
    }
}
var dirtLimit = 240;
var finishWindow = 40;
var laps = 2;

function drivingOrder(bodies) {
    return Object.keys(bodies).sort((a, b) => {
        const x = bodies[a],
            y = bodies[b];
        return (x.place ? ? Infinity) - (y.place ? ? Infinity) || (x.finish ? ? Infinity) - (y.finish ? ? Infinity) || y.station - x.station || x.grid - y.grid
    })
}

function dirtWatch(v, me, follow, cycle = false) {
    const order = drivingOrder(v.bodies),
        own = v.bodies[me];
    const racing = order.filter(id => v.bodies[id].finish == null && !v.bodies[id].away);
    const watching = !own || own.finish != null;
    const focus = watching ? cycleTarget(racing, follow, cycle && racing.includes(follow) ? 1 : 0) ? ? me ? ? order[0] : me;
    return {
        focus,
        watching,
        canCycle: watching && racing.length > 1,
        rank: order.indexOf(focus) + 1,
        field: order.length,
        place: own ? .finish == null ? null : own.place ? ? order.indexOf(me) + 1,
        celebrate: own ? .finish != null && v.time - own.finish < 2.6
    }
}

function finishTime(seconds) {
    const ms = Math.round(seconds * 1e3);
    return Math.floor(ms / 6e4) + ":" + String(Math.floor(ms / 1e3) % 60).padStart(2, "0") + "." + String(ms % 1e3).padStart(3, "0")
}

function finishDirt(s, now) {
    const fresh = Object.values(s.runs).filter(r => r.finish != null && r.place == null);
    if (!fresh.length) return;
    fresh.sort((a, b) => a.finish - b.finish || a.grid - b.grid);
    for (const r of fresh) r.place = ++s.dirtFinishers;
    s.until = Math.min(s.until, now + finishWindow * 1e3)
}
var lapLength = circuitLength;
var liveries = [15023144, 3516143, 15119407, 4766055, 10250478, 16741549];
var clamp = (x, a, b) => Math.max(a, Math.min(b, x));
var mix = (a, b, t) => a + (b - a) * t;
var n = roadSamples.length;
var stride2 = lapLength / n;
var widths = roadSamples.map(([x, z], i) => {
    let clearance = 5.65;
    const prev = roadSamples[(i + n - 1) % n],
        next = roadSamples[(i + 1) % n];
    const incoming = Math.atan2(x - prev[0], z - prev[1]),
        outgoing = Math.atan2(next[0] - x, next[1] - z);
    const turn = Math.abs(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming)));
    if (turn > .001) clearance = Math.min(clearance, .8 * stride2 / turn);
    for (let j = 0; j < n; j++) {
        const gap = Math.abs(i - j);
        if (Math.min(gap, n - gap) < 18) continue;
        const dx = x - roadSamples[j][0],
            dz = z - roadSamples[j][1];
        if (Math.abs(dx) < 13 && Math.abs(dz) < 13) clearance = Math.min(clearance, .5 * Math.hypot(dx, dz) - .45)
    }
    return clearance
});
for (let i = 0; i < 2 * n; i++) {
    const j = i % n;
    widths[j] = Math.min(widths[j], widths[(j + n - 1) % n] + .23 * stride2)
}
for (let i = 2 * n - 1; i >= 0; i--) {
    const j = i % n;
    widths[j] = Math.min(widths[j], widths[(j + 1) % n] + .23 * stride2)
}
var sectionIndex = station => (station / stride2 % n + n) % n;

function roadWidth(station) {
    const u = sectionIndex(station),
        i = Math.floor(u);
    return mix(widths[i], widths[(i + 1) % n], u - i)
}
var sectorLength = lapLength / 8;
var angle = a => Math.atan2(Math.sin(a), Math.cos(a));

function roadAt(distance3, lane = 0) {
    const u = (distance3 / stride2 % n + n) % n,
        i = Math.floor(u),
        f = u - i;
    const a = roadSamples[i],
        b = roadSamples[(i + 1) % n],
        prev = roadSamples[(i + n - 1) % n],
        next = roadSamples[(i + 2) % n];
    const dx = mix(b[0] - prev[0], next[0] - a[0], f),
        dz = mix(b[1] - prev[1], next[1] - a[1], f),
        norm = Math.hypot(dx, dz);
    const across = clamp(lane + 6, 0, 12),
        j = Math.min(11, Math.floor(across)),
        q = across - j;
    return {
        x: mix(a[0], b[0], f) - lane * dz / norm,
        z: mix(a[1], b[1], f) + lane * dx / norm,
        y: mix(mix(a[2 + j], a[3 + j], q), mix(b[2 + j], b[3 + j], q), f),
        yaw: Math.atan2(dx, dz)
    }
}

function dirtGrid(index2) {
    const station = -3 - 5 * Math.floor(index2 / 2),
        lane = index2 % 2 ? 1.55 : -1.55,
        at = roadAt(station, lane);
    return { ...at,
        heading: at.yaw,
        station,
        lane,
        grid: index2,
        sectors: 0,
        impact: 0,
        pitch: 0,
        roll: 0,
        steer: 0,
        slip: 0,
        drift: 0,
        rearLock: 0,
        speed: 0,
        vy: 0,
        activity: "drive"
    }
}

function driveRival(r, field, seed, t) {
    r.active = true;
    if (t < (r.reactAt ? ? 0)) return;
    r.reactAt = t + .1;
    const style = ((seed >>> 0) + r.grid * 17) % 7;
    const pace = 15.6 + style * .67,
        lead = 4 + Math.max(0, r.speed) * .32;
    const road = roadAt(r.station),
        bend = Math.abs(angle(roadAt(r.station + lead * 1.65).yaw - road.yaw));
    let lane = (r.grid % 2 ? 1 : -1) * (1.35 + .28 * Math.sin(t * .64 + style));
    for (const other of Object.values(field)) {
        const gap = ((other.station - r.station) % lapLength + lapLength) % lapLength;
        if (gap > 0 && gap < 10 && other.finish == null && Math.abs(other.lane - lane) < 1.75) {
            lane = other.lane < 0 ? 1.65 : -1.65;
            break
        }
    }
    const target = roadAt(r.station + lead, lane);
    const turn = angle(Math.atan2(target.x - r.x, target.z - r.z) - r.heading);
    const cap = Math.max(7, pace - 8 * bend - 4 * Math.abs(turn));
    r.input.x = clamp(-turn * 2.25, -1, 1);
    r.input.z = -clamp((cap - r.speed) * .55 + .42, 0, 1);
    r.input.use = r.speed > cap + 1.8
}

function driveDirt(r, i, dt, t) {
    const at = roadAt(r.station, r.lane),
        oldStation = r.station;
    const slope = (roadAt(r.station + 1.3, r.lane).y - roadAt(r.station - 1.3, r.lane).y) / 2.6;
    const throttle = -i.z,
        speed = Math.abs(r.speed);
    const frontGrip = r.airborne ? 0 : 1;
    const lock = i.handbrake && !i.use ? 1 : 0;
    r.rearLock = mix(r.rearLock, lock, 1 - Math.exp(-dt * (lock ? 17 : 10)));
    const power = Math.max(0, throttle) * (1 - r.rearLock) * (i.use ? 0 : 1);
    const demand = clamp((speed - 5) / 9, 0, 1) * clamp((Math.abs(r.steer) - .22) / .65, 0, 1);
    const wheelspin = power * demand;
    const drive = frontGrip * (i.use ? 0 : throttle * (throttle * r.speed < 0 ? 16 : throttle > 0 ? 10.8 : 4.8) * (1 - r.rearLock) * (1 - .22 * wheelspin));
    const resistance = frontGrip * ((i.use ? 22 : 7.8 * r.rearLock) + (Math.abs(throttle) < .03 ? 2.65 : .7) + Math.abs(r.drift) * 3.1) + .014 * speed * speed;
    r.speed = clamp(r.speed + (drive - (speed > .25 ? clamp(slope, -.7, .7) * 3.8 * Math.cos(r.heading - at.yaw) : 0)) * dt, -5, 25);
    r.speed -= Math.sign(r.speed) * Math.min(Math.abs(r.speed), resistance * dt);
    const steeringAngle = .57 / (1 + .0029 * speed * speed);
    r.steer = mix(r.steer, i.x, 1 - Math.exp(-dt * (i.x ? 12 : 20)));
    const velocityYaw = r.heading - r.drift;
    const countersteer = r.drift * r.steer > .006;
    const release = clamp((r.speed - 2) / 7, 0, 1);
    const rearSlip = clamp(.29 * wheelspin + .63 * r.rearLock, 0, .63);
    const target = countersteer ? 0 : -Math.tanh(2.2 * r.steer) * release * rearSlip;
    const response = countersteer || i.use || r.speed < 3 ? 10 : Math.abs(target) > Math.abs(r.drift) ? 6.8 : 4.2;
    const prior = r.drift;
    r.drift = mix(prior, target, 1 - Math.exp(-dt * response * frontGrip));
    const yawRate = -r.speed * Math.tan(r.steer * steeringAngle) / 2.282 * frontGrip * (1 + .24 * r.rearLock - .23 * wheelspin) * (countersteer ? .64 : 1);
    const mid = velocityYaw + yawRate * dt * .5;
    r.heading = angle(velocityYaw + yawRate * dt + r.drift);
    const delta = angle(mid - at.yaw),
        bodyDelta = delta + (prior + r.drift) * .5;
    const cs = Math.cos(bodyDelta),
        sn = Math.sin(bodyDelta);
    const curvature = angle(roadAt(r.station + .8).yaw - roadAt(r.station - .8).yaw) / 1.6;
    const metric = clamp(1 + r.lane * curvature, .45, 1.8);
    r.slip = -Math.sin(delta) * r.speed;
    r.station = Math.max(-25, r.station + Math.cos(delta) * r.speed * dt / metric);
    const footprint = .94 * Math.abs(cs) + 1.75 * Math.abs(sn);
    const limit = Math.max(.7, roadWidth(r.station) - footprint - .13);
    const proposed = r.lane + r.slip * dt;
    if (Math.abs(proposed) > limit && Math.sign(proposed) * r.slip > .04) {
        const tangent = Math.cos(delta) >= 0 ? at.yaw : at.yaw + Math.PI;
        const closing = Math.abs(r.slip),
            travel = r.heading - r.drift;
        r.drift *= Math.exp(-12 * dt);
        r.heading = angle(travel + angle(tangent - travel) * (1 - Math.exp(-6 * dt)) + r.drift);
        r.speed *= Math.exp(-dt * (1 + closing * 1.5));
        if (closing > 2.7 && t - r.impact > .6) r.impact = t
    }
    const lane = r.lane = clamp(proposed, -limit, limit);
    const ground2 = roadAt(r.station, lane);
    const tread = (x, z) => roadAt(r.station + (z * cs - x * sn) / metric, lane - x * cs - z * sn).y;
    const fl = tread(.855, 1.138),
        fr = tread(-.855, 1.138),
        rl = tread(.855, -1.144),
        rr = tread(-.855, -1.144);
    const height = (fl + fr + rl + rr) * .25;
    const groundRise = clamp((height - (r.groundHeight ? ? height)) / dt, -4.6, 3.7);
    r.groundHeight = height;
    r.vy -= 19.6 * dt;
    r.y += r.vy * dt;
    if (r.y <= height || speed < 7 && r.y - height < .12) {
        r.y = height;
        r.vy = groundRise
    }
    r.airborne = r.y - height > .14;
    r.pitch = mix(r.pitch, clamp(Math.atan2(rl + rr - fl - fr, 4.564), -.52, .52), 1 - Math.exp(-dt * (r.airborne ? 3 : 12)));
    const camber = Math.atan2(fl + rl - fr - rr, 3.42);
    r.roll = mix(r.roll, clamp(camber - r.steer * r.speed * .0035, -.48, .48), 1 - Math.exp(-dt * 11));
    r.x = ground2.x;
    r.z = ground2.z;
    r.progress = Math.max(0, Math.floor(r.station));
    const gate = (r.sectors + 1) * sectorLength;
    if (oldStation < gate && r.station >= gate) r.sectors++;
    if (r.sectors === 8 * laps) {
        r.finish = t - dt + dt * clamp((lapLength * laps - oldStation) / (r.station - oldStation), 0, 1);
        r.progress = Math.ceil(lapLength * laps);
        r.speed = 0;
        r.rearLock = 0;
        r.drift = 0;
        r.activity = "finish"
    }
}

function separateKarts(runs) {
    for (let i = 0; i < runs.length; i++)
        for (let j = i + 1; j < runs.length; j++) {
            const a = runs[i],
                b = runs[j];
            if (a.finish != null || b.finish != null || Math.abs(a.y - b.y) > 1.25) continue;
            let gap = (a.station - b.station) % lapLength;
            if (gap > lapLength / 2) gap -= lapLength;
            if (gap < -lapLength / 2) gap += lapLength;
            const side = a.lane - b.lane;
            if (Math.abs(gap) >= 3.65 || Math.abs(side) >= 1.82) continue;
            if (3.65 - Math.abs(gap) < 1.82 - Math.abs(side)) {
                const [front, back] = gap > 0 ? [a, b] : [b, a];
                back.station -= 3.65 - Math.abs(gap);
                back.speed = Math.min(front.speed, back.speed)
            } else {
                const direction = Math.sign(side) || (i % 2 ? 1 : -1),
                    shift = (1.82 - Math.abs(side)) * .51;
                const bound2 = r => roadWidth(r.station) - .13 - .94 * Math.abs(Math.cos(r.heading - roadAt(r.station).yaw)) - 1.75 * Math.abs(Math.sin(r.heading - roadAt(r.station).yaw));
                const aa = bound2(a),
                    bb = bound2(b);
                a.lane = clamp(a.lane + direction * shift, -aa, aa);
                b.lane = clamp(b.lane - direction * shift, -bb, bb)
            }
            for (const r of [a, b]) {
                const at = roadAt(r.station, r.lane);
                r.x = at.x;
                r.z = at.z
            }
        }
}
var events = {
    summit: {
        name: summitName,
        place: "Bigg Boss task house",
        goal: "Dodge Salman\u2019s gulal, beat the nomination cut and race for captaincy across three heats.",
        action: "Grip",
        seconds: 110,
        sky: 10669008,
        haze: 13025457,
        accent: 14974265
    },
    flood: {
        name: "High Water",
        place: "Monsoon Quarter",
        goal: "Cross the rooftops before the flood catches you. Jump between buildings and reach the rescue pad.",
        action: "Sprint",
        seconds: 85,
        sky: 8887208,
        haze: 11647936,
        accent: 16758374
    },
    freight: {
        name: "Freight Shift",
        place: "Port Meridian",
        goal: "Ride the moving containers across the docks. Time your jumps and touch the last crane pad.",
        action: "Sprint",
        seconds: 85,
        sky: 15119502,
        haze: 11969430,
        accent: 15975503
    },
    beacon: {
        name: "Whiteout Relay",
        place: "North Signal Station",
        goal: "Find and tune all five transmitters in the marked order. Hold Tune inside each light.",
        action: "Tune",
        seconds: 90,
        sky: 13753572,
        haze: 13030367,
        accent: 16753222
    },
    dive: {
        name: "Pearl Divers",
        place: "The Blue Grotto",
        goal: "Dive for pearls. Release Dive to surface and bank your haul before your air runs out.",
        action: "Dive",
        seconds: 75,
        sky: 9163216,
        haze: 6854047,
        accent: 16768908
    },
    forge: {
        name: "Last Light Foundry",
        place: "Furnace Nine",
        goal: "Jump the rotating sweep. Earn points on every clean pass. A hit sends you back to the outer ring.",
        action: "Sprint",
        seconds: 60,
        sky: 5130066,
        haze: 7693150,
        accent: 16751172
    },
    glass: {
        name: "Fault Line",
        place: "The Glass Viaduct",
        goal: "Cross the suspended glass bridge. Thin panes crack underfoot. Test the next pair and jump before a panel falls.",
        action: "Inspect",
        seconds: 85,
        sky: 8159913,
        haze: 10722475,
        accent: 10285275
    },
    vault: {
        name: "Core Heist",
        place: "Switchyard Vault",
        goal: "Carry a core back to your own lit vault. A paint hit makes the carrier drop it.",
        action: "Take / bank",
        seconds: 80,
        sky: 8622496,
        haze: 8424600,
        accent: 9365961
    },
    paint: {
        name: "Paint Rush",
        place: "Carnival Paintworks",
        goal: "Tag rivals or moving bullseyes with paint. Cover blocks shots. Rival tags are worth three.",
        action: "Paint",
        seconds: 65,
        sky: 15319206,
        haze: 13942452,
        accent: 15897513
    },
    rally: {
        name: "Switchback Rally",
        place: "Copper Mesa Raceway",
        goal: "Drive through every numbered gate in order. Steer left or right, accelerate forward and brake into turns.",
        action: "Brake",
        seconds: 90,
        sky: 15843995,
        haze: 14593932,
        accent: 16375669
    }
};
var eventIds = Object.keys(events);
events.stones = {
    name: "Stepping Stones",
    place: "Sheesh Mahal",
    goal: "Pick a side and jump across nine pairs of glass. A gold glint gives away the strong pane. One fall knocks you out.",
    action: "Jump",
    seconds: 70,
    accent: 3928027
};
events.standoff = {
    name: "Standoff",
    place: "Sunset Plaza",
    goal: "Fire once on each DRAW signal. Hits give rivals a mark. A miss or an unused shot gives you one. Fewest marks wins.",
    action: "Fire",
    seconds: 44,
    accent: 16756574
};
events.lightsout = {
    name: "Lights Out",
    place: "Midnight Studio",
    goal: "Survive the blackout. Everyone starts with a random prop. Watch the light trails and stay in the game.",
    action: "Strike",
    seconds: 75,
    accent: 6546413
};
events.royale = {
    name: "Bakchod Royale",
    place: "The Royale arenas",
    goal: "Play Nazar, Bomb Tag, Aankh Micholi, Hat King and Floor Is Lava in a random order. Everyone returns each round. Highest total wins.",
    seconds: nazarSeconds + tagSeconds + 2 * huntSeconds + crownSeconds + lavaSeconds
};
events.lava = {
    name: "Floor Is Lava",
    place: "Basalt Basin",
    goal: "Jump between crumbling rocks. Push rivals into the lava and stay above it until the clock runs out.",
    action: "Push",
    seconds: lavaSeconds,
    accent: 15901548
};
events.seek = {
    name: "Aankh Micholi",
    place: "Blackout Maze",
    goal: "Reach each marked helipad before the signal expires. Survive both rounds for the highest total.",
    action: "Flashlight",
    seconds: huntSeconds,
    accent: 12954743
};
events.hatking = {
    name: "Hat King",
    place: "Taj Chowk",
    goal: "Run into the crown to claim it. Tag the wearer to steal it. Earn one point for every second you wear it.",
    seconds: crownSeconds,
    accent: 16434520
};
events.bombtag = {
    name: "Bomb Tag",
    place: "Fuse Yard",
    goal: "Pass the bomb at close range. Survive the final blast to earn 100 points.",
    action: "Pass",
    seconds: tagSeconds,
    accent: 16738633
};
events.nazar = {
    name: "Nazar",
    place: "The Eye Court",
    goal: `Run ${nazarDistance} metres. Move on green, release on amber and freeze on red.`,
    action: "Run",
    seconds: nazarSeconds,
    sky: 9856135,
    haze: 13998457,
    accent: 15910522
};
events.village = {
    name: "Gully Clash",
    place: "Canal village",
    goal: "Each side gets two minutes to deliver the marked rival. Switch roles after a score or timeout. First to three or the highest score after six rounds wins.",
    action: "Fire",
    seconds: 120,
    sky: 12113630,
    haze: 14470584,
    accent: 16755062
};
events.mitti = {
    name: "DirtRush",
    place: "Garden buzzer",
    goal: "Complete two laps in four minutes. Once the leader finishes, the remaining drivers have up to 40 seconds.",
    action: "Brake",
    seconds: dirtLimit,
    sky: 13033194,
    haze: 13087125,
    accent: 16759392
};

function seeded(seed) {
    let state = seed >>> 0;
    return () => {
        state = Math.imul(1664525, state) + 1013904223 >>> 0;
        return state / 4294967296
    }
}

function shuffle(list, random) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]]
    }
    return result
}
var clamp2 = (n2, lo, hi) => Math.max(lo, Math.min(hi, n2));

function centre2(s, t) {
    return {
        x: s.x + (s.swing ? Math.sin(t * s.rate + s.phase) * s.swing : 0),
        z: s.z
    }
}

function floodHeight(t) {
    return -.95 + t * .084
}

function beamAngle(t) {
    return t * .94 + .0022 * t * t
}

function movingTarget(i, t) {
    return {
        x: Math.sin(t * .65 + i * 2) * 2.6 + [-8, 0, 8][i],
        z: -7 - Math.cos(t * .55 + i) * 2
    }
}

function makeCourse(key, seed, level = 0, edition = 2, mapIndex = null) {
    if (showdownKeys.includes(key) || key === "seek" || key === "lava") return {
        key,
        seed,
        seconds: events[key].seconds,
        goals: [],
        surfaces: [],
        walls: [],
        spawn: {
            x: 0,
            y: 0,
            z: 0
        }
    };
    if (key === "bombtag" || key === "hatking") return {
        key,
        seed,
        seconds: events[key].seconds,
        goals: [],
        surfaces: [],
        walls: [],
        spawn: tagSpot(0, 1)
    };
    if (key === "nazar") return nazarCourse(seed, seeded(seed));
    if (key === "village") return {
        key,
        seed,
        seconds: events.village.seconds,
        map: ["bank", "docks", "house"].includes(mapIndex) ? mapIndex : "canal",
        spawn: mapIndex === "house" ? courtyardSpawn(0) : mapIndex === "bank" ? bankSpawn(0) : mapIndex === "docks" ? dockSpawn(0) : villageSpawn(0),
        goals: [],
        surfaces: [],
        walls: []
    };
    if (key === "mitti") return {
        key,
        seed,
        seconds: dirtLimit,
        spawn: dirtGrid(0),
        goals: [],
        walls: [],
        surfaces: []
    };
    if (key === "summit" && level >= 0) return summitCourse(seed, level, edition, mapIndex);
    const random = seeded(seed),
        surfaces = [],
        goals = [],
        walls2 = [];
    const add = (x, z, y, w, d, style, extra = {}) => {
        const s = {
            x,
            z,
            y,
            w,
            d,
            style,
            ...extra,
            id: surfaces.length
        };
        surfaces.push(s);
        return s
    };
    const goal = s => {
        goals.push({
            x: s.x,
            z: s.z,
            y: s.y,
            surface: s.id
        })
    };
    const block2 = (x, z, w, d, h) => walls2.push({
        x,
        z,
        w,
        d,
        h
    });
    let spawn = {
            x: 0,
            z: 4,
            y: 0
        },
        size2 = 15;
    if (key === "summit") {
        const start2 = add(0, 4, 0, 12, 8, "stone", {
            camp: true
        });
        spawn = {
            x: start2.x,
            z: start2.z,
            y: 0
        };
        let x = 0,
            y = 0,
            z = 0;
        for (let i = 0; i < 12; i++) {
            x = clamp2(x + (random() - .5) * 4.6, -5, 5);
            z -= 3.45;
            y += 1.65 + random() * .44;
            const camp = i % 3 === 2 || i === 11,
                slab2 = add(x, z, y, camp ? 7.4 : 5.6, 3.8, "stone", {
                    step: i,
                    camp
                });
            goal(slab2);
            if (i % 4 !== 3 && i !== 11) add(x + (Math.floor(i / 4) % 2 === 0 ? 1 : -1) * (slab2.w * .5 + 1.65), z + .54, y - .69, 3.6, 3.7, "stone", {
                step: i,
                camp: i % 4 === 1,
                shoulder: true
            })
        }
        return {
            key,
            seed,
            level,
            surfaces,
            goals,
            walls: walls2,
            spawn,
            size: size2
        }
    }
    if (["flood", "freight", "glass"].includes(key)) {
        const start2 = add(0, 4, 0, 12, 8, key === "flood" ? "roof" : "deck", {
            camp: true
        });
        spawn = {
            x: start2.x,
            z: start2.z,
            y: 0
        };
        let x = 0,
            z = 0,
            y = 0;
        const count2 = {
            flood: 11,
            freight: 10,
            glass: 10
        }[key];
        for (let i = 0; i < count2; i++) {
            if (key === "glass") {
                z -= 3.9;
                const weak = Math.floor(random() * 2);
                for (let j = 0; j < 2; j++) add((j - .5) * 3.2, z, 0, 3.05, 3.3, "glass", {
                    fragile: j === weak,
                    step: i
                });
                goals.push({
                    x: 0,
                    z,
                    y: 0,
                    step: i
                });
                continue
            }
            x = clamp2(x + (random() - .5) * (key === "freight" ? 1.8 : 4.6), -5, 5);
            z -= key === "flood" ? 4.9 : 4.75;
            y += key === "flood" ? .58 + random() * .28 : 0;
            const camp = i % 3 === 2 || i === count2 - 1;
            const s = add(x, z, y, key === "flood" ? 5.3 : 4.4, 3.65, key === "flood" ? "roof" : "cargo", {
                camp,
                step: i,
                ...key === "freight" && i % 3 !== 2 ? {
                    swing: 1.25 + random() * .65,
                    rate: .58 + random() * .34,
                    phase: random() * 6.28
                } : {}
            });
            goal(s)
        }
    } else {
        const base2 = add(0, 0, key === "dive" ? -6 : 0, key === "rally" ? 56 : 31, key === "rally" ? 58 : 31, key === "forge" ? "iron" : key === "beacon" ? "snow" : key === "dive" ? "sand" : key === "rally" ? "clay" : "yard");
        spawn = {
            x: 0,
            z: 9,
            y: key === "dive" ? 0 : base2.y
        };
        size2 = key === "rally" ? 27 : 14;
        const angle2 = random() * Math.PI * 2;
        if (key === "beacon") {
            const locations = shuffle([
                [-10, -8],
                [0, -11],
                [11, -6],
                [10, 7],
                [-10, 6]
            ], random);
            for (const [x, z] of locations) goals.push({
                x,
                z,
                y: 0
            })
        }
        if (key === "dive") {
            for (let i = 0; i < 12; i++) {
                const a = angle2 + i * 2.4,
                    r = 3 + i % 4 * 2.7;
                goals.push({
                    x: Math.cos(a) * r,
                    z: Math.sin(a) * r,
                    y: -2.3 - i % 3 * 1.18
                })
            }
        }
        if (key === "rally") {
            for (let i = 0; i < 10; i++) {
                const a = i / 10 * Math.PI * 2;
                goals.push({
                    x: Math.sin(a) * 19 + (random() - .5) * 3,
                    z: Math.cos(a) * 20 + (random() - .5) * 3,
                    y: 0
                })
            }
            spawn = {
                x: -5,
                z: 18,
                y: 0
            }
        }
        if (key === "vault" || key === "paint") {
            for (const [x, z, w, d] of [
                    [-7, -3, 1.5, 5],
                    [7, 2, 1.5, 5],
                    [0, -8, 4, 1.3],
                    [-4, 5, 3, 1.4],
                    [6, -8, 3, 1.4]
                ]) block2(x, z, w, d, 2.25);
            if (key === "vault")
                for (const [x, z] of [
                        [0, 0],
                        [-4, -4],
                        [4, 4]
                    ]) goals.push({
                    x,
                    z,
                    y: 0
                })
        }
    }
    return {
        key,
        seed,
        surfaces,
        goals,
        walls: walls2,
        spawn,
        size: size2
    }
}

function spawnSpot(course, index2, total) {
    if (showdownKeys.includes(course.key)) return spawnShowdown(course.key, index2, total);
    if (course.key === "seek") return { ...course.spawn
    };
    if (course.key === "lava") return {
        x: 0,
        y: 0,
        z: 0
    };
    if (course.key === "bombtag" || course.key === "hatking") return tagSpot(index2, total);
    if (course.key === "nazar") return nazarSpot(index2, total);
    if (course.key === "village") return course.map === "house" ? courtyardSpawn(index2) : course.map === "bank" ? bankSpawn(index2) : course.map === "docks" ? dockSpawn(index2) : villageSpawn(index2);
    if (course.key === "mitti") return dirtGrid(index2);
    if (course.key === "vault" || course.key === "forge") {
        const a = index2 / Math.max(total, 1) * Math.PI * 2,
            r = course.key === "forge" ? 8.8 : 12.2;
        return {
            x: r * Math.sin(a),
            z: r * Math.cos(a),
            y: 0
        }
    }
    return {
        x: course.spawn.x + (index2 % 6 - (Math.min(6, total) - 1) / 2) * 1.04,
        z: course.spawn.z + Math.floor(index2 / 6) * .85,
        y: course.spawn.y
    }
}
var gardenButton = Object.freeze({
    x: -3.7,
    z: -11.5,
    r: .31,
    height: 1.04
});
var deathmatchButton = Object.freeze({
    x: .85,
    z: -9.35,
    r: .31,
    height: 1.04
});
var climbButton = Object.freeze({
    x: -5.85,
    z: -7.8,
    r: .31,
    height: 1.04
});
var climbCapacity = 10;
var mittiCapacity = 6;

function gameCapacity(key) {
    return key === "ascent" ? climbCapacity : key === "village" ? 10 : key === "mitti" ? mittiCapacity : Infinity
}
var pressDuration = .85;
var contactTime = .33;
var buttonCooldown = 1.45;
var pressGap = .7;

function canPressBuzzer(h, p) {
    return p.online && !p.deathmatch && !!p.actor && h.players.get(p.id) === p && !h.gardenCall && !h.houseMatch && !h.season
}

function nextMap(h, random) {
    if (!h.mapBag ? .length) {
        h.mapBag = shuffle(summitMaps.map((_, i) => i), random);
        const last = h.mapBag.length - 1;
        if (h.mapBag[last] === h.lastMap)[h.mapBag[0], h.mapBag[last]] = [h.mapBag[last], h.mapBag[0]]
    }
    return h.lastMap = h.mapBag.pop()
}

function registerBuzzer(h, starter, now, race, random = Math.random) {
    const rotate = race === "clash";
    if (rotate) race = "village";
    const map = rotate ? openingMap(h, random) : race === "summit" ? nextMap(h, random) : null;
    h.gardenCall = {
        id: h.buzzSerial,
        started: now,
        until: now + 6e4,
        race,
        map,
        seed: Math.floor(random() * 2147483647),
        entries: new Map([
            [starter.id, starter.actor]
        ]),
        declined: new Map,
        watchers: new Set,
        ranked: openRankedCall(h, now),
        arena: null
    }
}

function registerClimb(h, starter, now) {
    h.gardenCall = {
        id: h.buzzSerial,
        started: now,
        until: now + 6e4,
        race: "ascent",
        entries: new Map([
            [starter.id, starter.actor]
        ]),
        declined: new Map,
        watchers: new Set,
        arena: null
    }
}

function registerSeries(h, starter, now, random = Math.random) {
    const pool = (h.matchPool ? ? seriesPool).slice(),
        deck = drawLineup(pool, n2 => Math.floor(random() * n2));
    registerBuzzer(h, starter, now, deck[0], random);
    h.gardenCall.series = {
        deck,
        pool,
        index: 0,
        scores: new Map,
        ready: new Set
    }
}

function replyBuzzer(h, p, id, accept, now) {
    const call = h.gardenCall;
    if (!h.gardenGames || !call || call.id !== id || call.arena || now >= call.until) return "This invitation has ended.";
    if (!p.online || p.deathmatch || !p.actor || h.players.get(p.id) !== p || typeof accept !== "boolean") return "Enter the house to respond.";
    if (call.race === "ascent" && !p.houseReady) return "Enter the house to join the climb.";
    if (call.entries.has(p.id)) return accept ? null : "You are already entered in this round.";
    if (accept) {
        if (call.race === "ascent" && call.entries.size >= climbCapacity) return "Chain full \xB7 10 climbers";
        if (call.entries.size >= (call.series ? mittiCapacity : gameCapacity(call.race))) return call.race === "village" ? "Both teams are full." : "The grid is full.";
        call.entries.set(p.id, p.actor);
        call.declined.delete(p.id)
    } else {
        call.declined.set(p.id, p.actor)
    }
    return null
}

function gardenCallView(h, now) {
    if (!h.gardenGames) return null;
    const call = h.gardenCall;
    if (!call) return {
        phase: "idle"
    };
    return { ...call.race === "ascent" ? {
            capacity: climbCapacity
        } : {},
        ...call.series ? {
            count: call.series.deck.length,
            number: call.series.index + 1,
            capacity: mittiCapacity
        } : {},
        phase: call.arena ? "race" : "join",
        id: call.id,
        race: call.race ? ? "summit",
        map: call.map,
        seed: call.seed,
        left: Math.max(0, (call.until - now) / 1e3),
        joined: call.arena ? [...call.arena.players.values()].map(p => p.actor) : [...call.entries.values()],
        declined: [...call.declined.values()]
    }
}

function buttonStroke(t) {
    if (t < .27 || t > .6) return 0;
    const f = Math.min(1, (t - .27) / .06, (.6 - t) / .15);
    return f * f * (3 - 2 * f)
}
var grid = {
    "x0": -26,
    "z0": -38,
    "cell": .125,
    "width": 392,
    "depth": 536,
    "base": .16,
    "layer": .25
};
var packed = "YAsAAFEA/x82AQAAUgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x8IAAAAAwAGADgAAAADAAYACAAAAAIA/x82AQAAAgD/HwYAAAABAAYABQAHAAEABgA0AAAAAQAGAAUABwABAAYABgAAAAIA/x82AQAAAgD/HwYAAAADAAcAAQAGAAMABwA0AAAAAwAHAAEABgADAAcABgAAAAIA/x82AQAAAgD/HwUAAAABAAYAAgAHAAMABgACAAcAAQAEADIAAAABAAQAAgAHAAMABgACAAcAAQAGAAUAAAACAP8fNgEAAAIA/x8FAAAAAQAGAAEABwAEAAYAAgAHAAEABgAyAAAAAQAGAAIABwAEAAYAAQAHAAEABgAFAAAAAgD/HzYBAAACAP8fBQAAAAEABgACAAcAAwAGAAIABwABAAQAMgAAAAEABAACAAcAAwAGAAIABwABAAYABQAAAAIA/x82AQAAAgD/HwYAAAAHAAcANAAAAAcABwAGAAAAAgD/HzYBAAACAP8fBgAAAAEABgAFAAcANgAAAAUABwABAAYABgAAAAIA/x82AQAAAgD/HwgAAAABAAQAAQAGAAEABAA4AAAAAQAEAAEABgABAAQACAAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x82AQAAAgD/H04AAAACAP8fNgEAAAIA/x9OAAAAAgD/HzYBAAACAP8fTgAAAAIA/x8HAQAARAD/HwEA/z8CAP9/AwD/HxwAAAADAP8fAgD/fwEA/z9FAP8f1gAAAEQA/x8BAP8/BAD/fwEA/18BAP/fAQAAwAYAAIAOAAAABgAAgAEAAMABAP/fAQD/XwQA/38BAP8/RAD/H9YAAAACAP8fQQAAAAEA/A8BAA88AQDzewEAPn8BAAd4AQAB+AMAAOAEAADAEgAAgAQAAMADAADgAQAB+AEAB3gBAD5/AQDzewEADzwBAPwPAQBAAEAAAAACAP8f1gAAAAIA/x9BAAAAAQD4BwEA/h8BAP9/AQAffgEAA3gBAAHwAgAA4AYAAMABAACAAgAAwAEAAIACAADABAAAgAIAAMABAACAAgAAwAEAAIAGAADAAgAA4AEAAfABAAN4AQAffgEA/38BAP4fAQD4B0EAAAACAP8f1gAAAAIA/x9HAAAAAgAAIAEAAAACAABAAQAAAAEAAMABAABAAQAAAAIAAMABAAAAAgAAwAEAAAACAADAAQAAAAIAAMABAAAAAgAAwAEAAAABAABAAQAAwAEAAAACAABAAQAAAAIAACBHAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x8mAAAABwADAFQAAAAHAAMAJgAAAAIA/x/WAAAAAgD/HyYAAAAHAAMAVAAAAAcAAwAmAAAAAgD/H9YAAAACAP8fJgAAAAcAAwBUAAAABwADACYAAAACAP8f1gAAAAIA/x8mAAAABwADAFQAAAAHAAMAJgAAAAIA/x/WAAAAAgD/HyYAAAAHAAMAVAAAAAcAAwAmAAAAAgD/H9YAAAACAP8fFgAAAAgAAwAIAAAABwADAFQAAAAHAAMACAAAAAgAAwAWAAAAAgD/H9YAAAACAP8fFAAAAAYAAwABAAIABQADAAYAAAAHAAMAVAAAAAcAAwAGAAAABQADAAEAAgAGAAMAFAAAAAIA/x/WAAAAAgD/HxMAAAADAAMACAACAAMAAwAFAAAABwADAFQAAAAHAAMABQAAAAMAAwAIAAIAAwADABMAAAACAP8f1gAAAAIA/x8SAAAAAwADAAoAAgADAAMABAAAAAcAAwBUAAAABwADAAQAAAADAAMACgACAAMAAwASAAAAAgD/H9YAAAACAP8fEQAAAAMAAwANAAIAAgADAAMAAAAHAAMAVAAAAAcAAwADAAAAAgADAA0AAgADAAMAEQAAAAIA/x/WAAAAAgD/HxEAAAACAAMABQACAAQABgAFAAIAAgADAAEAAgACAAAABwADAFQAAAAHAAMAAgAAAAEAAgACAAMABQACAAQABgAFAAIAAgADABEAAAACAP8f1gAAAAIA/x8QAAAAAQACAAIAAwAEAAIAAQAGAAQABwACAAYABAACAAIAAwACAAAABwADAFQAAAAHAAMAAgAAAAIAAwAEAAIAAgAGAAQABwABAAYABAACAAIAAwABAAIAEAAAAAIA/x/WAAAAAgD/HxAAAAACAAMABAACAAEABgAGAAcAAQAGAAQAAgACAAMAAgAAAAcAAwBUAAAABwADAAIAAAACAAMABAACAAEABgAGAAcAAQAGAAQAAgACAAMAEAAAAAIA/x/WAAAAAgD/HxAAAAACAAMABAACAAMABwADAAYAAgAHAAEABgAEAAIAAQADAAIAAAAHAAMAVAAAAAcAAwACAAAAAQADAAQAAgABAAYAAgAHAAMABgADAAcABAACAAIAAwAQAAAAAgD/H9YAAAACAP8fEAAAAAIAAwADAAIAAQAGAAIABwAFAAYAAQAHAAEABgAEAAIAAQADAAIAAAAHAAMAVAAAAAcAAwACAAAAAQADAAQAAgABAAYAAQAHAAUABgACAAcAAQAGAAMAAgACAAMAEAAAAAIA/x/WAAAAAgD/HxAAAAACAAMAAwACAAEABgACAAcABQAGAAEABwABAAYABAACAAEAAwACAAAABwADAFQAAAAHAAMAAgAAAAEAAwAEAAIAAQAGAAEABwAFAAYAAgAHAAEABgADAAIAAgADABAAAAACAP8f1gAAAAIA/x8QAAAAAgADAAQAAgADAAcAAwAGAAIABwABAAYABAACAAEAAwACAAAABwADAFQAAAAHAAMAAgAAAAEAAwAEAAIAAQAGAAIABwADAAYAAwAHAAQAAgACAAMAEAAAAAIA/x/WAAAAAgD/HxAAAAACAAMABAACAAEABgAGAAcAAQAGAAQAAgACAAMAAgAAAAcAAwBUAAAABwADAAIAAAACAAMABAACAAEABgAGAAcAAQAGAAQAAgACAAMAEAAAAAIA/x/WAAAAAgD/HxAAAAABAAIAAgADAAQAAgABAAYABAAHAAIABgAEAAIAAgADAAIAAAAHAAMAVAAAAAcAAwACAAAAAgADAAQAAgACAAYABAAHAAEABgAEAAIAAgADAAEAAgAQAAAAAgD/H9YAAAACAP8fEQAAAAIAAwAFAAIABAAGAAUAAgACAAMAAQACAAIAAAAHAAMAVAAAAAcAAwACAAAAAQACAAIAAwAFAAIABAAGAAUAAgACAAMAEQAAAAIA/x/WAAAAAgD/HxEAAAADAAMADQACAAIAAwADAAAABwADAFQAAAAHAAMAAwAAAAIAAwANAAIAAwADABEAAAACAP8f1gAAAAIA/x8SAAAAAwADAAoAAgADAAMABAAAAAcAAwBUAAAABwADAAQAAAADAAMACgACAAMAAwASAAAAAgD/H9YAAAACAP8fEwAAAAMAAwAIAAIAAwADAAUAAAAHAAMAVAAAAAcAAwAFAAAAAwADAAgAAgADAAMAEwAAAAIA/x/WAAAAAgD/HxQAAAAGAAMAAQACAAUAAwAGAAAABwADAFQAAAAHAAMABgAAAAUAAwABAAIABgADABQAAAACAP8f1gAAAAIA/x8WAAAACAADAHIAAAAIAAMAFgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/H64AAAACAP8f1gAAAAIA/x+uAAAAAgD/H9YAAAACAP8frgAAAAIA/x/WAAAAAgD/HwIA//8wAP8fKgAAAFAA/x8CAP//AgD/H9YAAAABAP8fMwD//yoAAPxUAP//1gAAAAQA//8CAAEAAQD9BAMA/Q8BAP0BAgD9BwcA/Q8MAP3/AQD9CwIA/Q8BAP0LBAD9DwEA/QcBAP0DAQD9BwIA/Q8BAP0GAQAFAAEAAQAEAP//KgAADAQA//8BAAUAAwD9DwEA/QEBAP0HBgD9DwoA/f8BAP1rBQD9DwEA/QcBAP0DAQD9BwIA/Q8BAP0GAgABAAQA//8BAAEAAQAFAAEA/Q4CAP0PAQD9BQEA/QMDAP0HAQD9DQEA/Q8BAP0HAQD9xwQA/ecBAP3jBAD95wEA/ccBAP0HAQD9DwIA/QcBAP0FAQD9BwEA/QMBAP0HAgD9DwEA/QYBAAEABAD//9YAAAAEAP//AgAAAAEA/AABAPwOAQCEDwEAhAcCAAQBBgAEAwMABAIBAATiAgAE8gUABPoCAATyAQAEQgMABAIFAAQDAgAEAQEAhAUBAIQPAQD8DwEA/AYBAAQAAQAAAAIA//8BAAEAAQD//yoAAAABAP//AQABAAIA//8BAAQAAQD8DgEA/A8BAMQPCQDEAwgAxPMBAMRjAgAEAgUABAMBAAQBAQCEBwEAhA8BAPwPAQD8BgIAAAABAP//AQABAAIA//8BAAAAAQAEAAEA/AYBAPwOAQCEDwIAhAEHAAQBAQAEwwcABOMBAATBBwAEAQEAhAEBAIQHAQCEDwEA/A4BAPwGAQAAAAQA///XAAAAAQD//wEAAQAEAAAAAwAABg8AAAACAAD4EAAAAAIAAAY2AAAAAgAABgEAwAcMAMADAgDA8wQAwAMJAAAAAgAABgkAAAADAAAGDQAAAAEAAOANAAAAAgAABgMAAAABAAEAAgD//9cAAAABAP//AQABAGQAAAABAAABDgAAAAEAAAE4AAAAAQABAAIA///XAAAAAQD//wEA/QYBAPwGqgAAAAEA/AYBAP0GAgD//9cAAAABAP//AQD9DwEA/A8BAAAGqAAAAAEAAAYBAPwPAQD9DwIA///XAAAAAQD//wEA/Q8BAIQPAQAABqgAAAABAAAGAQCEDwEA/Q8CAP//1wAAAAEA//8BAP0HAQCEB6oAAAABAIQHAQD9BwIA///XAAAAAQD//wEA/QMBAAQBqgAAAAEABAEBAP0BAgD//9cAAAABAP//AQD9BwEABAFTAAAADAABAEsAAAABAAQBAQD9BwIA///XAAAAAQD//wEA/Q8BAAQDUwAAAA0AAwBKAAAAAQAEAwEA/QcCAP//1wAAAAEA//8BAP0PAQAEA1MAAAADAA8ABwALAAIADwABAAcASgAAAAEABAMBAP0PAgD//9cAAAABAP//AQD9DwEABANTAAAADQAPAEoAAAABAAQDAQD9DwIA///XAAAAAQD//wEA/Q8BAAQDUwAAAA0ADwBKAAAAAQAEAwEA/Q8CAP//1wAAAAEA//8BAP0LAQAEA1MAAAAEAA0AAgAPAAEADQABAA8ABAANAEsAAAABAAQDAQD9DwIA///XAAAAAQD//wEA/Q8BAAQCWAAAAAEAAgABAAAAAQACAA4AAAAIAAEAOQAAAAEABAMBAP0PAgD//9cAAAABAP//AQD9DwEABAJpAAAACAABADkAAAABAAQCAQD9DwIA///XAAAAAQD//wEA/fsBAAQCaQAAAAIAAQAFADEAAQABADkAAAABAAQCAQD9CwIA///XAAAAAQD//wEA/f8BAATiaQAAAAEAAQABAA8ABQA5AAEADwA5AAAAAQAEAgEA/f8CAP//1wAAAAEA//8BAP3/AQAE8mkAAAABAAEAAQAPAAUAGQABAA8AOQAAAAEABPIBAP3/AgD//9cAAAABAP//AQD9/wEABPJpAAAAAQABAAcACQA5AAAAAQAE8gEA/f8CAP//1wAAAAEA//8BAP3/AQAE+mkAAAABAAEABwAJADkAAAABAAT6AQD9/wIA///XAAAAAQD//wEA/f8BAAT6AQAA+GkAAAABAAkABQABAAEACQA5AAAAAQAE+gEA/f8CAP//1wAAAAEA//8BAP3/AQAE+gEAAPhpAAAAAQAJAAUAAQABAAkAOQAAAAEABPoBAP3/AgD//9cAAAABAP//AQD9/wEABPpqAAAAAQAJAAUAAQABAAkAOQAAAAEABPoBAP3/AgD//9cAAAABAP//AQD9/wEABPpqAAAAAQAJAAUAAQABAAkAOQAAAAEABPoBAP3/AgD//9cAAAABAP//AQD9/wEABPJqAAAAAQAJAAUAAQABAAkAOQAAAAEABPIBAP3/AgD//9cAAAABAP//AQD9/wEABPJqAAAABwABADkAAAABAATyAQD9/wIA///XAAAAAQD//wEA/f8BAARCagAAAAcAAQA5AAAAAQAE4gEA/f8CAP//1wAAAAEA//8BAP0LAQAEAmoAAAAHAAEAOQAAAAEABAIBAP37AgD//6cAAAAxAP//AQD9DwEABAJqAAAABwABADkAAAABAAQCAQD9DwIA//+mAAAAMgD//wEA/Q8BAAQDagAAAAcAAQA5AAAAAQAEAgEA/Q8CAP//pgAAAAIA//8CAAAAHgDgBw4AAAACAP//AQD9DwEABANqAAAABwABADkAAAABAAQDAQD9DwIA//+mAAAAAgD//wMAAAABAIABAwDAAwEAgAEDAAAADACAAQQAAAABAIADAgDAAwEAgAMPAAAAAgD//wEA/Q8BAAQDqgAAAAEABAMBAP0PAgD//6YAAAACAP//LgAAAAIA//8BAP0PAQAEA6oAAAABAAQDAQD9DwIA//+mAAAAAgD//yUAAAADAAEABgAAAAIA//8BAP0PAQAEA6oAAAABAAQDAQD9DwIA//+mAAAAAgD//yQAAAAFAAEABQAAAAIA//8BAP0HAQAEA6oAAAABAAQDAQD9DwIA//+mAAAAAgD//wQAAAABAAgAAgAPABUACAABAA8AAQALAAEACAAFAAAABQABAAUAAAACAP//AQD9AwEABAGqAAAAAQAEAwEA/QcCAP//pgAAAAIA//8EAAAAAQAIAAIADwAVAAgAAQAPAAEACwABAAgABQAAAAUAAQAFAAAAAgD//wEA/QEBAAQBqgAAAAEABAEBAP0DAgD//6YAAAACAP//JQAAAAQAAQAFAAAAAgD//wEA/Q8BAIQPAQAABqkAAAABAAQBAQD9AQIA//+mAAAAAgD//wQABgABAAQAKQAAAAIA//8BAP0PAQDcDwEAAAYTAAAAAQAeABMAHwABAB4AWAAAAAEAAgATAAMAAQACABMAAAABAAAGAQCEDwEA/Q8CAP//pgAAAAIA//8BAB4AAwAGAAEABAApAAAAAgD//wEA/Q4BAPwOAQAABhMAAAABAB4AEwAfAAEAHgBYAAAAAQACABMAAwABAAIAEwAAAAEAAAYBAMQPAQD9DwIA//+mAAAAAgD//wEAHgABAAYAAgAGgCgAAIACAAAAAgD//wEAfQABAAQAFAAAAAEAAgATAAMAAQACAFgAAAABAAIAEwADAAEAAgATAAAAAQAABgEA/A4BAP0OAgD//6YAAAACAP//AQAeAAEABgACAAaAKAAAgAIAAAACAP//AQABABUAAAABAAIAEwADAAEAAgBYAAAAAQACABMAAwABAAIAFAAAAAEABAABAH0AAgD//6YAAAACAP//AQAeAAMABgAqAAAABAD//xQAAAABAAIAEwADAAEAAgBYAAAAAQAeABMAHwABAB4AFQAAAAEAAQACAP//pgAAAAIA//8BAB4AAwAGACoAAAAEAP//FAAAAAEAAgATAAMAAQACAFgAAAABAB4AEwAfAAEAHgAVAAAAAQABAAIA//+mAAAAAgD//wEAHgADAAYAKgAAAAMA//8BAAEAfgAAAAMAAQAqAAAAAQABAAIA//+mAAAAAgD//wEAHgADAAYAKgAAAAQA//97AAAACgABACUAAAAEAP//pgAAAAIA//8BAB4AAwAGACsAAAABAAD8AQAADHsAAAABAAEAAgAAAAEAAgAFAAcAAQADAAMAAQAVAAAAAQAGAAQABwABAAYACAAAAAEAAQADAP//pgAAAAIA//8BAB4AAwAGACsAAAABAAD8AQAADHkAAAADAAEAAgAHAAMAAwAEAAcAAwADAAEAAQAUAAAABgAHAAgAAAABAAEAAwD//6YAAAACAP//AQAeAAMABgArAAAAAQAA/AEAAAx4AAAAAwABAAIAAwADAA8AAwAMAAEAHwACAA8AAQACAAIAAwACAAEAEQAAAAEABgACAAcAAgAGAAIABwABAAYABwAAAAQA//+mAAAAAgD//wEAHgADAAYAKwAAAAEAAPwBAAAMdQAAAAIAAQACAAAAAQADAAIABwABAAwAAQAdAAEAGQABABsAAQA7AAIAewABAH8AAgA/AAEADwABAAcAAgADAAIAAQAQAAAAAgAHAAQABgACAAcACAAAAAEAAQACAP//pgAAAAIA//8BAB4AAwAGACsAAAABAAD8AQAADHQAAAADAAEAAQAAAAIAAwABAAcAAQABAAEAHwABAD8AAQA3AAEAPwABAH8AAwDuAAEAfgABAH8AAQA/AAEAHwABAA8AAQAHAAEAAwABAAAAAQABAAEAAAABAAEADQAAAAIABwAEAAYAAgAHAAgAAAABAAEAAgD//6YAAAACAP//AQAeAAMABgArAAAAAQAA/AEAAAx0AAAAAgABAAEAAAACAAMAAQANAAIADwABAD8AAQA+AAEAfAABAPwAAQD4AAEAuAECAPgDAgD8AQEAfgABAH8AAQAfAAEADwABAAcAAQADAAQAAQAMAAAAAQAGAAIABwACAAYAAgAHAAEABgAHAAAAAQAEAAEABQACAP//pgAAAAIA//8BAB4AAwAGACsAAAABAAD8AQAADHUAAAABAAEAAQAAAAEABQABAAcAAQAPAAEAHwABAD4AAQB8AAEA+AABAPgBAQDwAQIA4AMCAOAHAgDwAwEA+AMBAPwAAQA+AAEAHwADAAcAAQADAAMAAQAMAAAAAQAGAAQABwABAAYABwAAAAEAAAYBAPwGAQD9DgIA//+mAAAAAgD//wEAHgADAAYAKwAAAAEAAPwBAAAMdAAAAAEAAQABAAMAAgAHAAEADwABAB8AAQA/AAEAfAABAPgAAQDwAQEA4AMBAMAHAQDADwMAgA8BAMAPAQDgDwEA4A4BAPAGAQD8AAEAPgACAB8AAQADAAEABwABAAMAAQABAAEAAwABAAEADAAAAAQABgAIAAAAAQAABgEA/A4BAP0PAgD//6YAAAACAP//AQAeAAMABgArAAAAAQAA/AEAAAx0AAAAAQABAAEAAwABAAcAAQAFAAEAHwABAD4AAQB8AAEA+AABAOABAQDADwEAgA8BAAAPAQAAHwIAAB4BAAAfAQAAPwEAgB8BAMAfAQDgDwEA8AcBAPgAAQA+AAIAHwACAAcAAQABAAIAAwAYAAAAAQAABgEAhA8BAP0PAgD//6YAAAACAP//AQAeAAMABgArAAAAAQAA/AEAAAx0AAAAAQABAAEAAwABAA8AAgAfAAEAfAABAPgBAQDgDwEAwD8BAIB/AgAA/gEAAPwCAAB4AgAAfAEAAD4BAAA/AQCAfwEA4A8BAPABAQD8AAEAPgABAB8AAQAPAAEABwABAAEAAgADAAEAAQAYAAAAAQCEAQEA/QUCAP//pgAAAAIA//8BAB4AAwAGACsAAAABAAD8AQAADHIAAAABAAEAAgAAAAEABwABAA8AAQA/AAEA/gEBAPgDAQDgDwEAwD8BAAB/AQAA/gEAAPwBAAD4AQAA8AIAAOACAADwAQAA+AEAAP4BAAB/AQCAfwEA4AcBAPAAAQB8AAEAPwABAB8AAQAPAAEABwABAAEAAQADABkAAAABAIQBAQD9AwIA//+mAAAAAgD//wEAHgADAAYAKwAAAAEAAPwBAAAMcgAAAAEAAQABAAAAAQADAAEADQABAD8AAQC+AAEA/AEBAPAHAQDADQEAgD8BAAD+AQAA/AEAAPABAADgAQAAwAIAAIABAADAAQAA4AEAAPABAAD4AQAA/gEAAH8BAMA/AQDgAwEA+AABAD4AAgAPAAIABwABAAMAGQAAAAEABAEBAP0DAgD//6YAAAACAP//AQAeAAMABgArAAAAAQAA/AEAAAxxAAAAAgABAAEAAAABAAMAAQAPAAEAPwABAP4BAQC4AQEA4AcBAIAfAQAAfwEAAHwBAADwAQAA4AEAAIAEAAAAAQAAgAEAAMABAADwAQAA+AEAAN4BAIAPAQDgAwEA8AABAHwAAQA/AAEAHwADAAcAGQAAAAEABAEBAP0HAgD//6YAAAACAP//AQAeAAMABgArAAAAAQAA/AEAAAxzAAAAAQAHAAEADwABAB8AAQB/AAEA/AEBAPABAQDgDwEAgB8BAAA+AQAA+AEAAOABAACABgAAAAEAAIABAADgAQAA+AEAALwBAAAfAQDABwEA8AEBAHwAAQA+AAEAPwABAB8AAwAHABgAAAABAAQBAQD9BwIA//+mAAAAAgD//wEAHgADAAYAKgAAAAQA//9yAAAAAQAHAAEADwABAD8AAQD/AAEA/AEBAPADAQDABwEAAB8BAAA8AQAA8AEAAMAIAAAAAQAAwAEAAPABAAB8AQAAHwEAwA8BAOABAQB4AAEAPgABADsAAQAdAAEADwACAAcAGAAAAAEABAEBAP0HAgD//6YAAAACAP//AQAeAAEABgACAAaAKAAAgAIAAAADAP//AQABAHAAAAACAAEAAQAHAAEADwABAD8AAQB3AAEA3AABAPADAQDABwEAAB8BAAB8AQAA8AEAAMAIAAAAAQAAgAEAAOABAAD4AQAAPgEAgA8BAOADAQD4AQEA/gABADsAAQAbAAEADwACAAcAGAAAAAEABAEBAP0HAgD//6YAAAACAP//AQAeAAEABgACAAaAKAAAgAIAAAAEAP//cAAAAAEAAQABAAMAAQAHAAEADQABAD8AAQB3AAEA3AABAPABAQDABwEAAA8BAAD8AQAA8AEAAMAIAAAAAQAAgAEAAOABAAB4AQAAPgEAgA8BAOADAQD4AwEA/gABAD8AAQAbAAEADwABAAMAGQAAAAEABAEBAP0NAgD//6YAAAACAP//AQAeAAMABgABAAQAKQAAAAQA//8BAP8PAwAPAAYABwBmAAAAAQABAAEAAwABAAcAAQAPAAEAHQABAD8AAQB8AAEA8wEBAMMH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BQADAAEAAgACAAMAGgAAAAEABOMBAP33AgD//6YAAAACAP//BQAAAAMAwAEdAAAAAwDAAQYAAAACAP//AQD9AwEABAEBAP8PAQAOAAEACwABAA8AAgAHAAMAAwABAAEAXwAAAAEAAQABAAMABAACAAQAAwADAAIABQADAAIADwABAB8AAwA/AAIAOwABABsAAQAfAAIADgABAAcABAADAAMAAgABAAMAAQABABkAAAABAATjAQD95wIA//+mAAAAAgD//wMAAAABAPwPJQD+DwEA/A8EAAAAAgD//wEA/QcBAAQBAQD/DwEADgABAAsAAQAPAAIABwADAAMAAQABAF8AAAACAAMAAwACAAQAAwADAAIABwADAAMABwADAB8AAQAPAAEADgABAA8AAQAGAAEAAgACAAMAAQACAAIAAwADAAIAAgADABkAAAABAATDAQD95wIA//+mAAAAMgD//wEA/QcBAAQDAQD/DwEADgABAAsAAQAPAAIABwADAAMAAQABAF4AAAABAAEAAQADAAQAAgAEAAMABwACAAEAAwABAAIACAADAAMABwAGAAMABAACAAEAAwABAAEAEAAAAAEABAABAAUAAQABAAUAAAABAATBAQD951oA//8vAAAAUQD//wEA/Q8BAAQDAQD/DwEADgABAAsAAQAPAAIABwADAAMAAQABAF4AAAACAAMAAwACAAIAAwALAAIABAADAAEAAgAKAAMAAgACAAIAAwADAAIAAgADAA8AAAADAAcAAgAPAAQAAAABAAQBAQD9h1oA//8vAAAAAQD//wEAAQABAAEOAQABCgEAAQ4IAAEABAD//wMAAQAmAB8AAgABAAUA//8JAAEAAQABDgEAAQoBAAEOAgABAAIA//8BAP0PAQAEAwEA/w8BAA4AAQALAAEADwACAAcAAwADAAEAAQBdAAAAAQABAAEAAwADAAIAAgADAA4AAgACAAMAAQACAAoAAwADAAIAAgADAAMAAgABAAMAAQABAA0AAAABAAIAAQAHAAIAAwABAAcAAQAPAAEADAADAAAAAQAEAQEA/QcCAP//EwAAADAA4B8TAAAAAgD//y8AAAABAP//AQABAAMAAA4GAAAABQD//wQAAAABAB8AJAAYAAEAHwADAAAABgD//wcAAAAEAAAOAQABDgIA//8BAP0PAQAEAwEA/w8DAA8ABgAHAF0AAAACAAMAAwACAAEAAwAEAAIAAgADAAMAAgADAAMAAwACAAMAAwADAAIAAgADAAMAAgACAAMABAACAAEAAwADAAIAAgADAA0AAAAFAAMAAgAPAAMAAAABAAQBAQD9DwIA//9WAAAAAgD//y8AAAABAP//AQABAAMAAA4EAAAABQD//wEAAAABAMADBAAAAAEAHwAEABgAAgD4AwkA+AcCAPgDAQAYAAEA2AEBAPgDCgD4BwEA+AMBANgBBAAYAAEAHwADAAAAAQCAAQEAwAMGAP//BQAAAAQAAA4BAAEKAgD//wEA/Q8BAAQDAQD/DwMADwAGAAcAXAAAAAEAAQABAAMAAwACAAMAAwADAAIAAwADAAIAAgADAAMAAwACAAMAAwACAAIAAwADAAMAAgADAAMAAgACAAMAAwADAAIAAQADAAEAAQAMAAAAAQACAAUAAwABAAcAAwAAAAEABAEBAP0NAgD//1YAAAACAP//LwAAAAEA//8BAAEABQAAAAUA//8BAAAAAwDgBwEAgAEDAAAAAQAfAAQAGAACAPgDAQA4BwEAOAYBABgGAwAYBAEAeAYBADgGAQA4BwIA+AMBADgAAQDYAQIA+AMCADgGAQAYBgIAGAQCAHgGAQA4BgEAeAcBAPgDAQDYAQQAGAABAB8AAwAAAAEAwAMDAOAHBgD//wUAAAACAAAOAQABDgIA//8BAP0PAQAEAwEA/w9lAAAAAgADAAMAAgADAAMAAgACAAMAAwADAAIAAwADAAIAAgADAAMAAwACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAEAAwABAAEAAQADAAMAAgACAAMADQAAAAQAAwACAAcAAwAAAAEABAEBAP0HAgD//1YAAAACAP//LwAAAAEA//8BAAEAAwAAAAUA//8BAAAAAwDwDwIA4AcEAAAAAQAfAAMAGAAEADgAAQAYAAQAOAABAHgAAwAYAAEAOAAFABgABAA4AAIAeAACABgAAwA4AAMAGAABAB8AAwAAAAEAwAMBAOAHAQDwBwMA8A8FAP//BgAAAAEAAQACAP//AQD9CwEABAMBAP8PHQAAAAIAADgBAAAIRQAAAAEAAwADAAIAAwADAAMAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAQABAAEAAwACAAIAAgADAAEAAQABAAMAAgACAAEAAwABAAEAAQADAAMAAgABAAMAAQABAAIAAwADAAIAAQADAA0AAAABAAIAAgADAAIABwAEAAAAAQAEAQEA/QcCAP//VgAAAAIA//8vAAAAAQD//wEAAQABAAAABQD//wEAAAAEAPAPAQAwDAEAIAQFAAAAAQAfAAMAGAAIADgAAgB4AAEAOAAIABgABAA4AAIAeAABADgAAQAYAAMAOAADABgAAQAfAAUAAAABADAEAQAwDAQA8A8FAP//BAAAAAEAAQACAP//AQD9DwEABAMBAP8PCAAAAAkADwALAAAABAAAOEQAAAABAAEAAQADAAMAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAQABAAEAAwACAAIAAgADAAEAAQABAAMAAgACAAEAAwABAAEAAgADAAIAAgABAAMAAQABAAEAAwACAAIABQADAAMAAgABAAMAAQABAA0AAAACAAEABgAAAAEABAEBAP0FAgD//1YAAAACAP//LwAAAAEA//8BAAEABAD//wEAAAAEAPAPAQAwDAEAEAwHAAAAAQAfAAcAGAAHADgABwAYAAgAOAAHABgAAQAfAAcAAAACADAMBADwDwUA//8CAAAAAQABAAIA//8BAP0PAQAEAgEA/w8IAAAAAwAPAAEACwACAA8AAQALAAIADwALAAAAAgAAOAEAAOgBAAA4AQAACEMAAAACAAMAAgACAAQAAwACAAIAAQADAAEAAQABAAMAAwACAAEAAwABAAEAAQADAAIAAgABAAMAAQABAAIAAwACAAIAAQADAAEAAQABAAMAAgACAAQAAwACAAIAAQADAAEAAQABAAMAAQACAAEAAwADAAIAAgADABUAAAABAAQBAQD9BwIA//8IAAAAAQACAEQAAAABAAIACAAAAAIA//8vAAAAAQD//wEAAQACAP//AQAAAAEA4AcDAPAPAQAwDAEAEAgJAAAAAQAfAAcAGAAHADgACAAYAAcAOAAHABgAAQAfAAkAAAABABAIAQAwDAMA8A8BAOAHAgD//wMAAAABAAEAAgD//wEA/Q8BAAQCAQD/DwgAAAABAAcACAAPAAsAAAAEAAA4RAAAAAEAAwADAAIAAwADAAMAAgABAAMAAQABAAEAAwADAAIAAwADAAIAAgABAAMAAQABAAEAAwACAAIAAgADAAEAAQABAAMAAgACAAEAAwABAAEAAQADAAMAAgABAAMAAQABAAEAAwABAAIAAgADAAMAAgABAAMAFQAAAAEAhAEBAP0DAgD//wYAAAAFAAMAQAAAAAUAAwAGAAAAAgD//xUAAAAaAP8fAQD//wEAAQABAAAAAQDAAwIA4AcBAPAPAgAwDAsAAAAJAB8ABQA/AAkAHwAGAD8ACQAfAAsAAAACADAMAQDwDwEA4AcBAMADBAAAAAEAAQACAP//AQD9CwEABAIBAP8PCAAAAAEABwABAAUABwAHAAwAAAABAAAIAQAAGEUAAAABAAMAAwACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAMAAwADAAIAAQADAAEAAQABAAMAAgACAAEAAwABAAEAAgADAAIAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAwACAAEAAwANAAAAAwACAAUAAAABAIQBAQD9AQIA//8FAAAAAQACAAIAAwABAAIAAwADAD4AAAADAAMAAQACAAIAAwABAAIABQAAAAIA//8VAAAAGgD/HwEA//8BAAEAAQAAAAEAwAMCAOAHAQBgBg0AAAAEABgAAQAcAAIAGAABABkAAwAbAAEAPwABAB8AAgAbAAEAGQADABgAAQAcAAIAGAABABkAAgAbAAEAOwABAD8AAgAbAAEAGQADABgAAQAcAAQAGAANAAAAAQBgBgEA4AcBAMADBAAAAAEAAQACAP//AQD9CwEABAIBAP8PCAAAAAEABwABAAUAAQAHAAEAAwACAAcAAQADAAIABwBSAAAAAQABAAEAAwADAAIAAwADAAIAAgADAAMAAwACAAMAAwADAAIAAwADAAIAAgABAAMAAQABAAEAAwADAAIAAwADAAIAAgABAAMAAQABAAEAAwADAAIAAQADAAMAAgABAAMAAQABAAsAAAAFAAIABAAAAAEAhAcBAP0HAgD//wUAAAABAAIAAQADAAMAAgACAAMAPgAAAAIAAwADAAIAAQADAAEAAgAFAAAAAgD//xUAAAACAP8fAwAAGAIABhgBAAQYEQAAGAEA/x8BAP//AQABAEwAAAABAAEAAgD//wEA/Q8BAAQCAQD/DwgAAAABAAcAAQAFAAEABwAEAAMAAgAHAFIAAAACAAMAAwACAAIAAwAEAAIAAgADAAMAAgACAAMABAACAAIAAwADAAIAAwADAAMAAgACAAMAAwACAAMAAwADAAIAAgADAAIAAgACAAMACwAAAAEAAgADAAMAAgACAAIAAAABAAAGAQCEDwEA/Q8CAP//AgAAAAMAAIABAAKAAQADgAMAAoACAAOAPgAAgAIAA4ADAAKAAQADgAEAAoADAACAAgAAAAIA//8VAAAAAgD/HwMAHxgCAAYYEgAAGAEA/x8BAP//AQABAEwAAAABAAEAAgD//wEA/e8BAAQCAQD/DwgAAAABAAcAAQAFAAEABwAEAAMAAgAHAFIAAAABAAMAAwACAAIAAwAmAAIAAgADAAMAAgABAAMACwAAAAEAAgAEAAMAAQACAAIAAAABAAAGAQD8DgEA/Q8CAP//AgAAAAQAAIAFAAOAAQACgD4AAIABAAKABQADgAQAAIACAAAAAgD//xUAAAACAP8fAgAQGAEAHxgUAAAYAQD/HwEA//8BAAEATAAAAAEAAQACAP//AQD9/wEABOIBAP8PCAAAAAMABwAEAAMAAgAHAFIAAAABAAMAAwACAAEAAwAoAAIAAQADAAMAAgABAAMACwAAAAEAAgADAAMAAgACAAMAAAABAPwGAQD9BgIA//8GAAAAAQACAAMAAwABAAIAQAAAAAEAAgADAAMAAQACAAYAAAACAP//FQAAAAIA/x8CABAYAQAfGBQAABgBAP8fAQD//wEAAQBMAAAAAQABAAIA//8BAP3/AQAE8gEA/w8DAA8ABgAHAFoAAAABAAMAAwACAAEAAwABAAIAAgADAAQAAgABAAMACgACAAIAAwAEAAIAAgADAAMAAgACAAMABAACAAIAAwADAAIAAQADAAMAAgABAAMACwAAAAUAAgAFAAAAAQABAAIA//9WAAAAAgD//xUAAAACAP8fAgAQGAEAHxgUAAAYAQD/HwEA//8BAAEATAAAAAEAAQACAP//AQD9/wEABPIBAP8PAwAPAAYABwBaAAAAAQADAAMAAgABAAMAAQACAAIAAwADAAIAAwADAAMAAgADAAMAAgACAAMAAwADAAIAAwADAAMAAgACAAMAAwACAAMAAwADAAIAAQADAAMAAgABAAMAFQAAAAEAAQACAP//VgAAAAIA//8VAAAAAgD/HwIAEBgBAB8YAwADGBEAABgBAP8fAQD//wEAAQBMAAAAAQABAAIA//8BAP3/AQAE+gEA/w8EAA8AAQAHAAQAAwAWAAAABAAAcEAAAAABAAMAAwACAAQAAwADAAIAAQADAAEAAQABAAMAAgACAAQAAwACAAIAAQADAAEAAQABAAMAAwACAAEAAwABAAEAAQADAAIAAgADAAMAAwACAAEAAwABAAEAAQADAAIAAgACAAMAAwACAAEAAwAVAAAAAQABAAIA//9WAAAAAgD//xUAAAACAP8fAQAQGAEAExgBAB8YBAADGBAAABgBAP8fAQD//wEAAQBMAAAAAQABAAIA//8BAP3/AQAE+gEA/w8BAA8AAQANAAIADwABAAcABAADABYAAAABAABwAQAA0AEAAFABAABwQAAAAAEAAwADAAIAAgADAAEAAQABAAMAAwACAAMAAwACAAIAAQADAAEAAQABAAMAAwACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAIAAwADAAIAAQADABQAAAAEAP//IgAAABIADAAiAAAAAgD//xUAAAACAP8fAQAQGAEAExgBAB8YAwABGAEAAxgQAAAYAQD/HwEA//8BAAEATAAAAAEAAQACAP//AQD9/wEABPoBAP//AQAPAAEADQACAA8AAQAHAAQAAwAWAAAAAQAAcAEAANABAABQAQAAcEAAAAABAAMAAwACAAIAAwABAAEAAQADAAIAAgADAAMAAwACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAEAAwABAAEAAQADAAIAAgACAAMAAQABAAEAAwACAAIAAQADAAEAAQABAAMAAwACAAIAAwADAAIAAQADAAwAAAACAAEABgAAAAEAAQADAP//IQAAABQADAAhAAAAAgD//xUAAAACAP8fAQAQGAEAExgBAB8YBAADGBAAABgBAP8fAQD//wEAAQBMAAAAAQABAAIA//8BAP3/AQAE+gEA/w8BAA8AAQANAAIADwABAAcABAADABYAAAAEAABwQAAAAAEAAwADAAIABAADAAIAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAQABAAEAAwADAAIAAQADAAEAAQABAAMAAgACAAEAAwABAAEAAgADAAIAAgABAAMAAQABAAEAAwACAAIAAwADAAMAAgABAAMACwAAAAEAAgACAAMAAgAHAAQAAAAEAP//IAAAABYADAAgAAAAAgD//xUAAAACAP8fAgAQGAEAHxgEAAMYDwAAGAEAABoBAP8fAQD//wEAAQJMAAAAAQABAAIA//8BAP3/AQAE+gEA/w8BAA8AAQANAAIADwABAAcABAADAFoAAAABAAMAAwACAAEAAwABAAEAAQADAAMAAgABAAMAAQABAAEAAwACAAIAAQADAAEAAQABAAMAAwACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAEAAwABAAEAAQADAAIAAgAEAAMAAgACAAEAAwABAAEAAQADAAMAAgABAAMACwAAAAQAAwACAAcAAwAAAAQA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8CABAYAQAfGBMAABgBAAAaAQD/HwEA//8BAAECTAAAAAEAAQACAP//AQD9/wEABPIBAP8PAQAPAAEADQACAA8AAQAHAAQAAwBaAAAAAQADAAMAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAQABAAEAAwADAAIAAQADAAEAAQABAAMAAgACAAEAAwABAAEAAQADAAMAAgABAAMAAQABAAEAAwADAAIAAQADAAoAAAABAAIABQADAAEABwAEAAAAAQABAAIA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8CABAYAQAfGBMAABgBAAAaAQAAHgEAAP4BAAACTAAAAAEAAQACAP//AQD9/wEABPIBAP8PAQAPAAEACQABAA8AAgAHAAQAAwBaAAAAAQADAAMAAgADAAMAAgACAAEAAwABAAEAAQADAAMAAgADAAMAAgACAAEAAwABAAEAAQADAAMAAgABAAMAAQABAAEAAwACAAIABAADAAIAAgABAAMAAQABAAEAAwACAAIABAADAAMAAgABAAMACgAAAAUAAwACAA8ABAAAAAEAAQACAP//IAAAABYADAAgAAAAAgD//xUAAAACAP8fAgAQGAEAHxgTAAAYAQAAGgEAAB4BAAD+AQAAAkwAAAABAAEAAgD//wEA/f8BAARiAQD/DwEADwABAAkAAQAPAAIABwADAAMAAQABAFoAAAABAAMAAwACAAIAAwADAAIAAwADAAIAAgADAAMAAwACAAMAAwADAAIAAwADAAIAAgADAAMAAwACAAMAAwACAAIABAADAAMAAgABAAMACgAAAAEAAgABAAcAAwADAAEADwABAA4ABAAAAAEAAQACAP//IAAAABYADAAgAAAAAgD//xUAAAACAP8fAwAfGBMAABgBAAAaAQAAHgEAAP4BAAACTAAAAAEAAQACAP//AQD9bwEABAIBAP8PAQAPAAEACQABAA8AAgAHAAQAAwBaAAAAAQADAAEABwABAB8AAQA6AAEAMwABACIAAgAyAAEAGgABABsAAgAPAAEABwACAAIAAQADAAQAAgACAAMABAACAAIAAwADAAIAAgADAAQAAgABAAMABQACAAMAAwADAAIAAQADAAsAAAADAAcAAgAPAAQAAAABAHwAAQD9AAIA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8WAAAYAQAAGgEAAB4BAAD+AQAAAkwAAAABAAEAAgD//wEA/Q8BAAQCAQD/DwEADwABAAkAAQAPAAYAAwAtAAAAAQAIACwAAAABAAMAAwACAAIAAwAFAAIAAgAHAB8AAgACAAMAAwACAAEAAwAOAAAAAQABAAQAAAABAAAGAQD8DgEA/Q8CAP//FwAAAAIAHgAGAAIAAQAAABYADAABAAAABgACAAIAHgAXAAAAAgD//xUAAAACAP8fFgAAGAEAABoBAAAeAQAA/gEAAAJMAAAAAQABAAIA//8BAP0LAQAEAgEA/w8BAA8AAQAJAAEADwAGAAMAKwAAAAEADQADAA8AAQAMACoAAAACAAMAAgACAAMAAwAEAAIAAgAHAB8AAgACAAMAAgACAAIAAwATAAAAAQAABgEAhA8BAP0PAgD//xcAAAABAB4AAQAfAAQAAgABAAMAAQACAAEAAAAWAAwAAQAAAAEAAgABAAMABAACAAEAHwABAB4AFwAAAAIA//8VAAAAAgD/HxYAABgBAAAaAQAAHgEAAP4BAAACTAAAAAEAAQACAP//AQD9CwEABAIBAP8PAQAPAAEACQABAA8ABgADACsAAAABAA0AAwAPAAEADQAqAAAAAQABAAEABwABAB8AAQA6AAEAMgABACMAAQAzAAEAMgACABoAAgAPAAEABwADAAIAAgADAAMAAgADAAMAAwACAAIAAwAEAAIAAQADAAQAAgACAAMABAACAAEAAwADAAIAAQADAAEAAQATAAAAAQAABgEAhA8BAP0PAgD//xcAAAACAB4ABgACAAEAAAADAAwAEAAPAAMADAABAAAABgACAAIAHgAXAAAAAgD//xUAAAACAP8fFgAAGAEAABoBAAAeAQAA/gEAAAJMAAAAAQABAAIA//8BAP0PAQAEAgEA/w8BAA8AAQAJAAEADwAGAAMAKwAAAAEADQADAA8AAQANACsAAAABAAcAAQAfAAEAOgABADIAAQAjAAEAMwABADIAAgAaAAEADwABAAcAAQADAAIAAgADAAMAAgACAAEABgADAAcAAgAGAAQABwACAAIAAwADAAMAAgACAAMAAwACAAIAAwADAAIAAQADABUAAAABAAQBAQD9AQIA//8XAAAAAgAeAAYAAgABAAAAAwAMAAEADwAOAAwAAQAPAAMADAABAAAABgACAAIAHgAXAAAAAgD//xUAAAACAP8fFgAAGAEAABoBAAAeAQAA/gEAAAJMAAAAAQABAAIA//8BAP0PAQAEAgEA/w8BAA8AAQAJAAEADwAGAAMAKwAAAAEADQADAA8AAQAMACsAAAABAAMAAwACAAMAAwABAAIABAADAAIAAgABAAMAAgAHAAIABgAEAAcAAgAGAAEABwABAAUAAQAHAAMABgACAAcAAQADAAIAAgADAAMAAgACAAMAAwADAAIAAQADABUAAAABAAQBAQD9BwIA//8XAAAAAgAeAAYAAgABAAAAAwAMAAEADwAOAAwAAQAPAAMADAABAAAABgACAAIAHgAXAAAAAgD//xUAAAACAP8fFgAAGAEAABoBAAAeAQAA/gEAAAJMAAAAAQABAAIA//8BAP0PAQAEAwEA/w8BAA8AAQAJAAEADwAFAAMAAQABAC0AAAABAAgALQAAAAIAAwACAAIAAwADAAEAAgADAAMAAQACAAIABgADAAcAAgAGAAEABwABAAUAAQAHAAMABgABAAcAAQAFAAEABwACAAYABAAHAAIABgADAAMAAgACAAMAAwACAAIAAgADABUAAAABAAQDAQD9BwIA//8XAAAAAQAeAAEAHwAEAAIAAQADAAEAAgABAAAAAwAMAAEADwACAB8ACgAPAAIAHwABAA8AAwAMAAEAAAABAAIAAQADAAQAAgABAB8AAQAeABcAAAACAP//FQAAAAIA/x8WAAAYAQAAGgEAAB4BAAD+AQAAAkwAAAABAAEAAgD//wEA/Q8BAAQDAQD/DwEADwABAAkAAQAPAAIABwAEAAMAWwAAAAEAAQABAAMAAgACAAMAAwABAAIAAwADAAIABgAEAAcAAgAGAAEABwABAAUAAQAHAAIABgAEAAcAAgAGAAEABwABAAUAAQAHAAIABgACAAcAAgADAAIAAgACAAMAAwACAAEAAwABAAEAFQAAAAEABAMBAP0PAgD//xcAAAABAB4AAQAfAAQAAgABAAMAAQACAAEAAAAEAAwAAgAcAAoADAACABwABAAMAAEAAAABAAIAAQADAAQAAgABAB8AAQAeABcAAAACAP//FQAAAAIA/x8WAAAYAQAAGgEA/x8BAP//AQABAkwAAAABAAEAAgD//wEA/Q8BAAQDAQD/DwEADwABAAkAAgAPAAEABwAEAAMAXAAAAAEAAwACAAIABQADAAIABwACAAYAAQAHAAEABQABAAcAAgAOAAIADwABAA0AAQAPAAIADgABAA8AAQANAAEADwADAA4AAQAPAAEADQABAAcAAgAGAAQABwACAAIAAgADAAMAAgABAAMAFgAAAAEABAMBAP0PAgD//wIAAAAVAACAAgAegAUAAoACAACAFgAMgAIAAIAFAAKAAgAegBUAAIACAAAAAgD//xUAAAACAP8fFgAAGAEAABoBAP8fAQD//wEAAQJMAAAAAQABAAIA//8BAP0PAQAEAwEA/w8BAA8AAQAJAAEADwACAAcABAADAFwAAAACAAMAAQACAAQAAwACAAcAAwAGAAEADwABAA0AAQAPAAEADgABAAoAAQALAAEACQACAAsAAgAKAAEACwABAAkAAQALAAIACgACAAsAAgAPAAIADgABAAcAAQAFAAEABwACAAYAAQACAAMAAwABAAIAAgADABYAAAABAAQDAQD9DwIA//8CAAAAHgAAgBYADIAeAACAAgAAAAIA//8VAAAAAgD/HxcAABgBAP8fAQD//wEAAQ4CAAAOSgAAAAEAAQACAP//AQD9DwEABAMBAP8PAQAPAAEACQABAA8AAgAHAAQAAwBcAAAAAQABAAEAAwABAAIAAwADAAMABwABAAYAAQAOAAIADwACAAsAAgAKAAEAGwABABkAAQAbAAIAGgAEABsAAgAaAAEAGwABAAkAAQALAAIACgABAA4AAgAPAAEABwACAAYAAQAHAAMAAwABAAIAAQADAAEAAQAWAAAAAQAEAwEA/Q8CAP//IAAAABYADAAgAAAAAgD//xUAAAACAP8fFwAAGAEA/x8BAP//AQABCgIAAA5KAAAAAQABAAIA//8BAP0PAQAEAwEA/w8BAA8AAQAJAAEADwACAAcABAADAF0AAAAEAAMAAQACAAMABwACAA4AAQALAAEACQABAAsAAwAaAAEAGwACABMAAgASAAEAEwABABEAAQATAAMAEgADABsAAQAaAAIACgABAAsAAQAPAAEADgACAAYAAQAHAAMAAwABAAIAAQADABcAAAABAAQDAQD9DwIA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8EAAAYBwAEGAwAABgBAP8fAQD//wEAAQoCAAAOSgAAAAEAAQACAP//AQD9DwEABAMBAP8PAQAPAAEACQABAA8AAgAHAAQAAwBdAAAAAwADAAEAAgABAAYAAgAHAAIADgABAAoAAQALAAIAGwABABoAAgASAAEAEwABADMAAwAyAAMAMwADADIAAgATAAEAEgACABoAAQAbAAIACwACAA4AAgAHAAEABgABAAIAAwADABcAAAABAAQCAQD9DwIA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8EAAAYAgAGGAQADhgCAAYYCwAAGAEA/x8BAP//AQABDgEAAA5LAAAAAQABAAIA//8BAP0HAQAEAQEA/w8BAA8AAQALAAIADwABAAcABAADAF4AAAACAAMAAQACAAIABgACAA8AAQAKAAMAGgACABIABAAyAAgAIgAEADIAAgASAAMAGgABAAoAAgAPAAIABgABAAIAAgADABgAAAABAAQCAQD9CwIA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8EAAAYAQAGGAIADhgCAM4YAgAOGAEABhgLAAAYAQD/HwEA//8BAAEATAAAAAEAAQACAP//AQD9BwEABAEBAP8PBAAPAAUABwBeAAAAAgADAAIABgABAA4AAQAPAAEACwACABoAAgASAAMAMgAEACIABgBiAAQAIgADADIAAgASAAIAGgABAAsAAQAPAAEADgACAAYAAgADABgAAAABAAQCAQD9/wIA//8gAAAAFgAMACAAAAACAP//FQAAAAIA/x8EAAAYAQAGGAIADhgCAM4YAgAOGAEABhgLAAAYAQD/HwEA//8BAAEAHQAAAAEAAgAGAAMAAQACACcAAAABAAEAAgD//wEA/QEBAAQBAQD/DwMADwAGAAcAXgAAAAEAAQABAAMAAgAGAAEADgABAAoAAgAbAAEAEgACADIAAQAzAAEAIwACACIAAgBiAAEAYwABAGIABABCAAEAYwAEAGIAAgAiAAMAMgABABIAAgAbAAEACgABAA4AAgAGAAEAAwABAAEAGAAAAAEABPIBAP3/AgD//xcAAAACAB4ABgACAAEAAAAWAAwAAQAAAAYAAgACAB4AFwAAAAIA//8VAAAAGgD/HwEA//8BAAEAGwAAAAwAAwAlAAAAAQABAAIA//8BAP0BAQAEAQEA/w9nAAAAAgADAAEABwACAA4AAQAKAAEAGgABABMAAQAzAAEAMgADACMAAwBiAAIAQwADAEIAAwBDAAMAQgACAGMAAQAjAAIAIgABADIAAQAzAAEAEwACABoAAgAOAAEABwACAAMAGAAAAAEABPIBAP3/AgD//xcAAAABAB4AAQAfAAQAAgABAAMAAQACAAEAAAAWAAwAAQAAAAEAAgABAAMABAACAAEAHwABAB4AFwAAAAIA//8VAAAAGgD/HwEA//8BAAEAGgAAAAYAAwACAAcABwADACMAAAABAAEAAgD//wEA/QcBAIQFAQD/D2cAAAABAAMAAQACAAEABwABAA8AAQAKAAIAGgABABIAAQAzAAMAIwABAGMAAQBiAAEAQgADAEMAAwDCAAMAwwADAEIAAQBDAAIAYwACACIAAQAjAAEAMwACABIAAQAaAAEACgABAA8AAQAHAAEAAgABAAMAAQABABcAAAABAATyAQD9/wIA//8XAAAAAgAeAAYAAgABAAAAFgAMAAEAAAAGAAIAAgAeABcAAAACAP//LwAAAAEA//8BAAEAGAAAAAUAAwAJAAcABAADACIAAAABAAEAAgD//wEA/Q8BAIQPAQD/D2YAAAABAAEAAQADAAEABgABAAcAAQAPAAEACwABABoAAQASAAIAMgACACMAAQBjAAEAYgACAEIAAQBDAAEAwQABAMMAAQDCAAEAggADAIMAAQDDAAIAwgADAEMAAgBiAAIAIwACADIAAQASAAEAGgABAAsAAQAPAAEABwABAAYAAQADAAEAAQAXAAAAAQAE+gEA/f8CAP//FwAAAAIAHgAGAAIAAQAAABYADAABAAAABgACAAIAHgAXAAAAAgD//y8AAAABAP//AQABABgAAAADAAMADAAHAAQAAwAhAAAAAQABAAIA//8BAP0PAQDEDwEA/w9mAAAAAQABAAEAAwABAAYAAQAEAAEADQABAAsAAQAaAAEAEgABADIAAgAiAAEAIwABAGMAAQBDAAEAQgACAEMAAQDBAAEAgwACAIIAAQCDAAEAgQABAIMAAgCCAAEAwgAEAEMAAQBjAAEAIwACACIAAQAyAAEAEgABABoAAQALAAEADQABAAQAAQAGAAEAAwABAAEAFwAAAAEABPoBAP3/AgD//xcAAAACAB4ABgACAAEAAAAWAAwAAQAAAAYAAgACAB4AFwAAAAIA//8vAAAAAQD//wEAAQAXAAAAAwADAAQABwAGAA8ABAAHAAMAAwABAAIAIAAAAAEAAQACAP//AQD9DgEA/AYBAP8PZgAAAAEAAQABAAMAAQAGAAEABAABAAwAAQALAAEAGwABABIAAQAyAAIAIgABAGIAAQBjAAMAQwABAEEAAQDDAAEAgwACAIIAAQCDAAEAgQABAIMAAgCCAAEAwgAEAEMAAQBjAAEAYgACACIAAQAyAAEAEgABABsAAQALAAEADAABAAQAAQAGAAEAAwABAAEAFwAAAAEABPoBAP3/AgD//xcAAAABAB4AAQAfAAQAAgABAAMAAQACAAEAAAAEAAwAAgAcAAoADAACABwABAAMAAEAAAABAAIAAQADAAQAAgABAB8AAQAeABcAAAACAP//LwAAAAEA//8BAAEAFgAAAAMAAwAEAAcACQAPAAMABwADAAMAIAAAAAEAAQACAP//AQD9AAEAdAABAP8PZgAAAAEAAQABAAMAAQAHAAEABAABAAwAAQAIAAEAGwABABMAAQAyAAMAIgABAGIAAQBCAAMAQwABAMMAAQDCAAIAggADAIMAAQCCAAEAwgABAMMAAwBDAAEAQgABAGIAAwAiAAEAMgABABMAAQAbAAEACAABAAwAAQAEAAEABwABAAMAAQABABcAAAABAAT6AQD9/wIA//8XAAAAAQAeAAEAHwAEAAIAAQADAAEAAgABAAAABAAMAAIAHAAKAAwAAgAcAAQADAABAAAAAQACAAEAAwAEAAIAAQAfAAEAHgAXAAAAAgD//y8AAAABAP//AQABABYAAAADAAMAAwAHAAsADwADAAcAAwADAB8AAAABAAEAAgD//wEAAQABAAAAAQD/D2cAAAABAAMAAQAHAAEABgABAAwAAQAIAAEAGAABABMAAQAzAAEAMgACACIAAgBiAAIAQgACAEMAAQDDAAYAhwABAMMAAgBDAAIAQgACAGIAAgAiAAEAMgABADMAAQATAAEAGAABAAgAAQAMAAEABgABAAcAAQADABgAAAABAATyAQD9/wIA//8XAAAAAgAeAAUAAgACAAAAFgAMAAIAAAAFAAIAAgAeABcAAAACAP//LwAAAAEA//8BAAEAFQAAAAEAAgACAAMAAwAHAA0ADwACAAcAAwADAB8AAAABAAEAAgD//wEAAQABAAAAAQD/D2cAAAABAAEAAQADAAEABgACAAwAAgAYAAEAEwACADMAAgAiAAIAYgADAEYAAgDGAAMAhwABAIYAAgDGAAMARgACAGIAAgAiAAIAMwABABMAAgAYAAIADAABAAYAAQADAAEAAQAYAAAAAQAE8gEA/f8CAP//IAAAABYADAAgAAAAAgD//y8AAAABAP//AQABABUAAAADAAMAAgAHAA4ADwADAAcAAgADAB8AAAABAAEAAgD//wEAAQABAAAAAQD/D2cAAAABAAEAAQADAAEABwABAAYAAQAMAAEACAABABgAAQAQAAEAEQABADMAAQAjAAEAIgABACYAAQBmAAQARgABAMYABACGAAEAxgAEAEYAAQBmAAEAJgABACIAAQAjAAEAMwABABEAAQAQAAEAGAABAAgAAQAMAAEABgABAAcAAQADAAEAAQAYAAAAAQAE8gEA/f8CAP//IAAAABYADAAgAAAAAgD//y8AAAABAP//AQABABUAAAADAAMAAgAHAA4ADwADAAcAAgADAB8AAAABAAEAAgD//wEAAQABAAAAAQD/D2cAAAACAAEAAQADAAEABgACAAwAAgAYAAEAEAABADAAAQA3AAIAJwACAGYAAwBGAAIAxgACAIYAAgDGAAMARgACAGYAAgAnAAEANwABADAAAQAQAAIAGAACAAwAAQAGAAEAAwACAAEAGAAAAAEABAIBAP3/AgD//yAAAAAWAAwAIAAAAAIA//8vAAAAAQD//wEAAQAVAAAAAgADAAMABwAOAA8AAwAHAAIAAwABAAIAHgAAAAEAAQAEAP//AQD/DwEAAAAEAAAYYgAAAAIAAQABAAMAAQAHAAEABgACAAwAAQAYAAEAHAABADQAAQA2AAIANwABACcAAQBnAAQARgAEAMYABABGAAEAZwABACcAAgA3AAEANgABADQAAQAcAAEAGAACAAwAAQAGAAEABwABAAMAAgABABgAAAABAAQCAQD9CwIA//8gAAAAFgAMACAAAAACAP//LwAAAAEA//8BAAEAFQAAAAIAAwADAAcADgAPAAMABwACAAMAAQACAB4AAAABAAEAAwD//wEAAQABAP8PAwAAOAIAABhjAAAAAgABAAEAAwACAAYAAgAMAAEAHgABAD4AAQA2AAEAFgABADYAAQA3AAIAZwADAEcABABGAAMARwACAGcAAQA3AAEANgABABYAAQA2AAEAPgABAB4AAgAMAAIABgABAAMAAgABABkAAAABAAQCAQD9DwIA//8gAAAAFgAMACAAAAACAP//LwAAAAEA//8BAAEAFQAAAAMAAwACAAcADgAPAAMABwACAAMAHwAAAAEAAQwDAP//AQABAAEAADAEAAA4AQAAGGQAAAABAAEAAgADAAEABwABAAYAAgAOAAIAHgABABYAAQAeAAIAPgACAG4AAwBPAAIARwADAE8AAgBuAAIAPgABAB4AAQAWAAIAHgACAA4AAQAGAAEABwACAAMAAQABABoAAAABAAQDAQD9DwIA//8gAAAAFgAMACAAAAACAP//LwAAAAEA//8BAAEAFQAAAAMAAwACAAcADgAPAAMABwACAAMAHwAAAAEAAQwEAP//AQAAcAIAAHgCAAA4ZgAAAAIAAQACAAMAAQAHAAIADgAEAB4AAgA6AAMAagAEAE4AAwBqAAIAOgAEAB4AAgAOAAEABwACAAMAAgABABsAAAABAAQDAQD9DwIA//8XAAAAAQAeAAEAHwAEAAIAAQADAAEAAgABAAAAFgAMAAEAAAABAAIAAQADAAQAAgABAB8AAQAeABcAAAACAP//LwAAAAEA//8BAAEAFQAAAAEAAgACAAMAAwAHAA0ADwACAAcAAwADAB8AAAABAAAMAgAA/AEAAAwBAADgAQAA8AEAANABAADwAQAAcAEAADBoAAAAAgABAAIAAwACAAsABAAfAAEAPwABAD4AAQB6AAYAagABAHoAAQA+AAEAPwAEAB8AAgALAAIAAwACAAEAHQAAAAEABAMBAP0PAgD//wIAAAAVAACAAQAegAEAH4AEAAKAAQADgAEAAoABAACAFgAMgAEAAIABAAKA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IgAAABQADAAhAAAAAgD//y8AAAABAP//AQABAEwAAAABAAEAAgD//wEAcQgBAAAISQAAAAEADwADAAcAAQADAF0AAAABAAAMAQAA/CIAAAAUAAwAIQAAAAIA//8vAAAAAQD//wEAAQBMAAAAAQABAAIA//8BAHEIAQAACEgAAAACAA8ABAADAAEAAQACAAAAAgACAFgAAAABAAAMAQAA/FcAAAACAP//LwAAAAEA//8BAAEATAAAAAEAAQACAP//AQBxCAEAAAhIAAAAAQAPAAUAAwABAAAABgACAFYAAAABAAAMAQAA/FcAAAACAP//LwAAAAEA//8BAAEATAAAAAEAAQACAP//AQBxCAEAAAhIAAAAAQAPAAUAAwABAAAAAgACAAMAAwABAAIAVgAAAAEAAAwBAAD8VwAAAAIA//8vAAAAAQD//wEAAQBMAAAAAQABAAIA//8BAHEIAQAACEgAAAACAAcABAADAAEAAAABAAIABAADAAIAAgABAAAAAgADAAEABgBRAAAAAQAADAEAAPxXAAAAAgD//y8AAAABAP//AQABAEwAAAABAAEAAgD//wEAcQgBAAAISQAAAAIABwACAAMAAgAAAAEAAgAEAAMAAwACAAIAAwACAAcAAQAEAE8AAAABAAAMAQAA/FcAAAACAP//LwAAAAEA//8BAAEATAAAAAEAAQACAP//AQBxCAEAAAgMAAAAAgABAEEAAAACAAIAAgADAAIAAgABAAAABAADAAIABwBPAAAAAQAADAEAAPxXAAAAAgD//y8AAAABAP//AQABADkAAAABAAABEgAAAAEAAQACAP//AQBxCAEAAAgIAAAACgADAD4AAAAEAAIAAQAAAAEAAgAFAAMAAQAPAE8AAAABAAAMAQAA/FcAAAACAP//LwAAAAEA//8BAAEAOQAAAAEA/wESAAAAAQABAAIA//8BAHEIAQAACAYAAAAOAAMAQQAAAAUAAwACAA8ATwAAAAEAAAwBAAD8VwAAAAIA//8vAAAAAQD//wEAAQA5AAAAAQD/ARIAAAABAAEAAgD//wEAcQgBAAAIBQAAABAAAwBBAAAAAQAHAAIAAwACAA8AAQAMAE8AAAABAAAMAQAA/FcAAAACAP//LwAAAAEA//8BAAEAOQAAAAEA/wESAAAAAQABAAIA//8BAHEIAQAACAQAAAAEAAMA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AgABAAIA//8BAHEIAQAACAEAAAAEAAMAAgA74AEAK+ABADvyAQA79wEAM/cCAANFAQADZQEAE+UBADvnAQA79wEAO3MBADtwAQAboAEAG4ADAAOAAQADAJEAAAABAABgAQAB8AIA//9WAAAAAgD//y8AAABRAP//AQBxCAEAAAgBAAAABAADAAEAM+ACADvgAQAr4AEAO+YBADvnAwAz5wEAO+cBADunAQAr4wEAK2ABADtgAQAbAAQAA4CSAAAAAQAA8AEAAfACAP//VgAAAAIA//8vAAAAUQD//wEAcQgBAAAIAgAAAAEAAwABAAOAAgADwAEAM+ACADvgAQAroAEAO6ABADuiAgA7pgEAO6IBACviAQAr4AEAO2ABADsAAQATAAQAA4CSAAAAAQAA8AEAAfACAP//VgAAAAIA//9/AAAAAQD//wEAcQgBAAAIAgAAAAIAA4ADAAPAAQAzwAMAO+ABADugAQAroAIAK+ABADvgAQA7YAEAOwABABMAAQADAAMAA4ABAACAkgAAAAEAAPABAAHwAgD//1YAAAACAP//fwAAAAEA//8BAHEIAQAACAIAAAABAACAAwADgAEAAwABAAPgAwAz4AMAO+ABADtgAQA7QAEAMwAEAAMAAQADgAEAAwATAAAABAAAgHwAAAABAADwAQAB8AIA//9WAAAAAgD//38AAAABAP//AQBxCAEAAAgCAAAAAgAAgAMAAwABAAPgAgADoAEAA+ADADMAAQATAAcAAwATAAAABgAAwAEAAIB6AAAAAQAA8AEAAfACAP//VgAAAAIA//9/AAAAAQD//wEAcQgBAAAIBQAAAAIAAwABAAPgAgADoAEAA+AKAAMAEgAAAAEAAIAKAADAAQAA4AEAAGB2AAAAAQAAYAEAAfACAP//VgAAAAIA//9/AAAAAQD//wEAcQgBAAAIBgAAAAEAAQAEAAPgCAADAAcAAAAFAAEACAAAAAQAAMAEAACAAgAAwAMAAOABAABgBgAAAAUAAQANAAAABAADABUAAAAEAAMAQQAAAAEAAeACAP//VgAAAAIA//9/AAAAAQD//wEAcQgBAAAICQAAAAgAAwAIAAAABwABAAYAAAAIAACAAgAAAAEAAMABAADgAQAAoAEAAOACAABgBAAAAAcAAQAFAAAAEAADAAwAAAAIAAMAQQAAAAEAAQACAP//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BwAQAAEA0A8BAN/vAgD//0wAAAACAP//AQD/xzAAAMABAAD8AQAADgIAAD6qAAAAAQAMYAIAD+ABAAxgPQAAAAQABQAGAA0AAgAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//0wAAAACAP//AQD/xzAAAMABAAD8AQAADgEAAB8BAAA+qgAAAAEADGACAA/gAQAMYD0AAAAEAAUABgANAAIAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9MAAAAAgD//wEA/scwAADAAQAA/AEAAA8BAAA/AQAAfqoAAAABAAxgAgAP4AEADGA9AAAAAgAHAAIABQAEAA0AAgAHAAIAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9MAAAAAgD//wEA/scwAADAAQAA/AEAAA8BAAB/AQAAfqoAAAABAAxgAgAP4AEADGA9AAAACgAEAAIAAAABABAACQAfAAEA3w8BAN/vAgD//0wAAAACAP//AQD/xzAAAMABAAD8AQAADwEAAH8BAAB+qgAAAAEADGACAA/gAQAMYEkAAAABABAAAgAfAAIAEAAEAHAAAQAQAAEA0A8BAN/vAgD//0wAAAACAP//AQD+xzAAAMABAAD8AQAADwEAAH8BAAB+qgAAAAEADGACAA/gAQAMYEkAAAABABAAAgAfAAIAEAAEAHAAAQAQAAEA0A8BAN/vAgD//0wAAAACAP//AQD+xzAAAMABAAD8AQAADwEAAH8BAAB+qgAAAAEADGACAA/gAQAMYEkAAAABABAAAgAfAAMAEAACAHAAAgAQAAEA0A8BAN/vAgD//0wAAAACAP//AQD+xzAAAMABAAD8AQAADwEAAH8BAAB+qgAAAAEADGACAA/gAQAMYEkAAAABABAAAgAfAAIAEAABAFAAAgBwAAEAUAABABAAAQDQDwEA3+8CAP//TAAAAAIA//8BAP/HMAAAwAEAAPwBAAAPAQAAPwEAAH6qAAAAAQAMYAIAD+ABAAxgSQAAAAEAEAACAB8AAgAQAAQAcAABABAAAQDQDwEA3+8CAP//TAAAAAIA//8BAP7HMAAAwAEAAPwBAAAPAQAAfwEAAH6qAAAAAQAMYAIAD+ABAAxgSQAAAAEAEAACAB8AAwAQAAIAcAACABAAAQDQDwEA3+8CAP//TAAAAAIA//8BAP/HMAAAwAEAAPwBAAAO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MAAAAAIA//8BAAEADAAAAAQADwAEAAMACgACABUAAAABAA8AAQALAAEADwABAAcABwADABEAAAACAAQACAAAAAIAAwADAAAAAgAEABMAAAACAAMAAQACAAMAAwAzAAAAAQAADAIAAPwBAAAMSQAAAAEAEAACAB8AAgAQAAQAcAABABAAAQDQDwEA3+8CAP//TQAAAAEA//8wAAAAAgD//wEAAQAMAAAABAAPAAQAAwAKAAIAFQAAAAEADwABAAsAAwAPAAIABwAEAAMAEQAAAAEABAADAAAAAQABAAIAAwADAAAAAgADAAEAAQADAAAAAgAEABIAAAAGAAMAMwAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAMAEAACAHAAAgAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAIA//8BAAEADAAAAAEADwABAAsAAgAPAAQAAwABAAAACAACABYAAAABAA8AAQALAAMADwACAAcABAADABAAAAACAAQAAwAAAAEAAQACAAMAAwAHAAEAAQACAAMAAQABAAIAAAACAAQAEgAAAAIAAwABAAIAAQADAAEAAgABAAMAMwAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zAAAAACAP//AQABAAwAAAABAA8AAQALAAIADwAEAAMAAwAAAAMAAgAZAAAAAQAPAAEACwADAA8AAgAHAAQAAwAQAAAAAgAEAAMAAAACAAMABQAHAAIAAwABAAEAAgAAAAIABAASAAAAAgADAAMAAgABAAMAMwAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zAAAAACAP//AQABAAwAAAABAA8AAQALAAIADwAEAAMAHwAAAAEADwABAAsAAwAPAAIABwAEAAMAEAAAAAIABAACAAAAAgADAAEAAQACAAcAAQAGAAIABwABAAEAAQADAAMAAAACAAQAEgAAAAIAAwABAAIAAQADAAEAAgABAAMAMwAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zAAAAACAP//AQABAAwAAAABAA8AAQALAAEADwAFAAMAHwAAAAEADwABAAsAAwAPAAIABwAEAAMAEAAAAAIABAACAAAAAQACAAEAAwABAAAABQAHAAUAAAACAAQAEAAAAAEAAQAHAAMAMwAAAAEAAAwCAAD8AQAADEkAAAACABAACAAfAAEA3w8BAN/vAgD//00AAAABAP//MAAAAAIA//8BAAEADAAAAAEADwABAAsAAQAPAAUAAwAfAAAAAQAPAAEACwACAA8ABwADABAAAAACAAQABgAAAAMABwAGAAAAAgAEABAAAAAFAAMAAwAHAAMADwAwAAAAAQAADAIAAPwBAAAMSQAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAIA//8BAAEADAAAAAMADwAFAAcAHwAAAAEADwABAAsAAQAPAAEABwAHAAMAEQAAAAEABAAFAAAABQADAAUAAAACAAQAEAAAAAQAAwACAAcAAwAPAAEACwABAA8AMAAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zAAAAACAP//AQABAAwAAAAJAAcAAwADABsAAAABAA8AAQALAAEADwAEAAcABAADABEAAAACAAQABAAAAAYAAwADAAAAAgAEABEAAAAEAAMAAQAHAAQADwABAAsAAQAPADAAAAABAAAMAgAA/AEAAAxJAAAAAQAQAAIAHwAIABAAAQAf4AIA//9NAAAAAQD//zAAAAACAP//AQABABIAAAADAAcABAADAAIABwAYAAAABgAPAAEABwAEAAMAEgAAAAIABAAEAAAAAwABAAQAAAADAAQAEQAAAAQAAwABAAcABAAPAAEACwABAA8AMAAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zAAAAACAP//AQABDBIAAAADAAcAAwADAAMABwAYAAAAAQAPAAEACQAEAA8AAQAHAAUAAwARAAAAAwAEAAkAAAADAAQAEgAAAAQAAwABAAcABAAPAAEACwABAA8AMAAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zAAAAACAP//AQABDBIAAAACAAcABAADAAMABwAYAAAAAgAPAAEACwADAA8AAgAHAAQAAwASAAAAAwAEAAcAAAADAAQAEgAAAAUAAwABAAcABAAPAAEACQABAA8AMAAAAAEAAAwCAAD8AQAADEkAAAABABAACQAfAAEA3w8BAN/vAgD//00AAAABAP//MQAAAAEAAPwBAAAMEgAAAAIABwADAA8AAwAHABYAAAADAAQAAQAFAAEADwABAAsAAwAPAAIABwAEAAMAFAAAAAoABAATAAAABgADAAMADwABAAsAAgAPADAAAAABAAAMAgAA/AEAAAxJAAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8xAAAAAQAA/AEAAAwSAAAAAQAHAAUADwACAAcAFQAAAAEAHQABAB8AAQAEAAIABwABAA8AAQALAAMADwABAAcABQADABYAAAAFAAQAFgAAAAcAAwABAAcAAQAPAAEACwABAA8AMQAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zEAAAABAAD8AQAADBEAAAABAAcAAgAPAAEACwAEAA8AAQAHABUAAAABABwAAQAfAAMABAABAA8AAQALAAIADwABAAsABwADAC8AAAAIAAMAAgAPAAEACwABAA8AMQAAAAEAAAwCAAD8AQAADEkAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zEAAAABAAD8AQAADBIAAAAHAA8AAQAHABUAAAACABwAAgAEAAEABwACAA8AAQALAAEADwABAAcABwADAC8AAAAIAAMAAgAPgAEADwABAA+AAQAAgCsAAAACAAAwAwAAIAEAACwCAAD8AQAALAcAACBCAAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8xAAAAAQAA/AEAAAwWAAAAAQAMAAIADwABAAcAAQAEAAIAAAABAAQAEQAAAAEABAACAB8AAQAEAAIABQABAA8AAQALAAEADwABAAcACAADAC0AAAAFAAMAAgAHAAMAD4ABAAuAAgAPgAIAAIAqAAAAAQAAMAEAADgDAAAgAQD8fwIA//8BAPx/BwAAIEIAAAABABAAAgAfAAcAEAABANAPAQDf7wIA//9NAAAAAQD//zEAAAABAAD8AQAADBkAAAAFAAcAAQAEABEAAAACABwAAQAEAAIAAAABAA8AAQALAAIADwABAAcABwADAC0AAAAEAAMAAgAHAAEADwADAA+AAQALgAEAD4ACAACAKgAAAAEAACADAAA4AQAYOAEAGCABAPx/AQD//wEAH+gBABxoBwAYIAcAGAA7AAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8xAAAAAQAA/AEAAAwTAAAAAgAGAAEABwADAAAABQADAAQAAAABAAcAAQAGABEAAAAEAA8AAQAHAAgAAwArAAAABQADAAEABwABAA8AAwAPgAEAC4ACAA+AAQAEACwAAAABAAAwAQAHOAEADzgBABg4AQAfIAEA/38BAP//AQAf4AEAH2AHAB8gBwAfADsAAAABABAACQAfAAEA3w8BAN/vAgD//00AAAABAP//MQAAAAEAAPwBAAAMDwAAAAEAACACAAAAAQAGAAMABwADAAAABQADAAMAAAABAAMAAwAHAAEABgAQAAAAAQAPAAEACwAEAA8AAgAHAAUAAwApAAAABgADAAEABwABAA8AAwAPgAEAC4ABAA+AAQAHgAEABwACAAQAKgAAAAEAADABAAc4AQAPOAEAGDgBAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//MQAAAAEAAPwBAAAMDQAAAAEAAGADAADwAQAGYAIABwADAAMAAgAAAAUAAwADAAAAAwADAAIABwABAAYADwAAAAIADwABAAsABAAPAAIABwAEAAMAKQAAAAYAAwABAAcAAgAPAAEAD4ABAAuAAgAPgAEABAACAAYAAQAfAAEAHAAoAAAAAQAAIAEAADgBAAc4AQAPIAEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//MQAAAAEAAPwBAAAMDAAAAAEAAGACAADwAQAAkAEAAPABAALwAQADYAUAAwABAAAABQAHAAEABAABAAAABgADABEAAAABAA8AAgALAAQADwABAAcABQADACcAAAAIAAMAAQALAAIADwABAAsAAQAPAAIABwABAAQAAQAcAAEAHwABABwAKQAAAAEAADABAAA4AQAPIAEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8AAgAQAAIAkAAEABAAAQAf4AIA//9NAAAAAQD//zEAAAABAAD8AQAADAwAAAABAABgAQAA8AMAAJgBAADwAQAD8AMAAwACAAcACAAEAAIABwAEAAMAEQAAAAIADwABAAsABAAPAAIABwAFAAMAJQAAAAUAAwADAAcAAQADAAEABwABAA8AAQALAAIADwACAAcAAQAGAAEAHgABABwAKQAAAAEAACABAAAwAQAAOAEADyABABsgAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAAAgAfAAIAEAABALAAAgDwAAEAkAABABAAAQDQDwEA3+8CAP//TQAAAAEA//8xAAAAAQAA/AEAAAwMAAAAAQAAYAEAAPABAASYAQAAiAEAAJgBAACQAQAA8AEAAwACAAcADAAEAAIABwABAAMABAAAAAEABAAOAAAAAQAPAAIACwAEAA8AAgAHAAUAAwAjAAAABQADAAIABwAHAA8AAQAAAAIABAABAAYAAQAfAAEAHAAlAAAAAgAOAAMAAgABAAI4AQAAOAEADyABABsgAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAAAgAfAAEAEAABAJABAgDwAQEA8AABANAAAQAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAMA//8MAAAAAQAAYAEABvABAAeYAQADmAEAAJgCAADwAgAHAA4ABAACAAcAAgAAAAIAAwABAAcAAQAGAA0AAAABAA4AAQAPAAEACwAFAA8AAQAHAAYAAwAhAAAABgADAAEABwAIAA8AAwAAAAEABAABABwAJgAAAAEADgABAA8AAQADAAEAAgABAAMAAQADMAEAADgBAA9gAgAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAACABAAAwAfAAIA/wEBAP8AAQDfAAEAHwABAN8PAQDf7wIA//9NAAAAAQD//zAAAAADAP//DAAAAAEABmACAAfwAwAD8AEABGATAAQAAwADAAIABwAOAAAAAgAPAAEACwAEAA8AAwAHAAYAAwAdAAAABwADAAIABwAEAA8AAQALAAIADwAsAAAAAgAOAAIAAgABAAMgAQADOAEAADgBAA9gAgAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAAAgAfAAMAEAABAJAAAwAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAMA//8MAAAAAQAHAAEAB2ADAANgAQAHYBQABAABAAcAAwADAAEABwABAAYADgAAAAgADwACAAcABgADABsAAAAHAAMAAgAHAAQADwACAAsAAQAPAC0AAAACAA4AAgACAAEAAwABAAM4AQAAOAEAD2ACAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAMA//8BAIAACwAAAAIABwADAAMAAQAHABQABAABAAcAAwADAAIABwAPAAAAAQAPAAIACwAFAA8AAQAHAAgAAwAXAAAABwADAAMABwAEAA8AAgALAAIADwAtAAAAAQAOAAEADwABAAMAAQACAAEAAyABAAMwAQAAOAEAD+ABABsgAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAAAgAfAAcAEAABANAPAwD//00AAAABAP//MAAAAAMA//8BAMABDAAAAAMAAwABAAcAFgAEAAEABwADAAMAEAAAAAIADwABAAsABQAPAAEABwAKAAMAEwAAAAgAAwACAAcABgAPAAEACwACAA8ACwAAAAEAAIAiAAAAAQAOAAEADwABAAMAAQACAAEAAwABAAM4AQAAOAEAD+ABABsgAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAAAgAfAAcAEAABAPp/AwD//00AAAABAP//MAAAAAMA//8BAMwADQAAAAIAAwABAAcABgAEAAIABMABAASADQAEAAEABwABAAMAEwAAAAIADwACAAsAAwAPAAIAAwACAAcACgADAA0AAAAKAAMAAgAHAAYADwABAAsAAgAPAAwAAAABAACAIgAAAAIADgADAAIAAQACMAEAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAHABAAAQD6bwMA//9NAAAAAQD//zAAAAADAP//AQD/Pw4AAAAGAAQAAgAEwAIABOABAAXAAQAHwAEAB4ACAAcAAQAFAAkABAAVAAAAAgAPAAIACwACAA8AAQADAAEACwACAA8AAgAHAB0AAwACAAfAAgAHAAUADwABAAsAAgAPAA0AAAABAACAJgAAAAEAACABAAAwAQAAOAEAD+ABABggAQAfIAEAHGABAB/gAQA/4AEAPGACADggBQAYIAUAGAACAB8AOwAAAAEAEAAJAB8AAQDfDwEA3+8CAP//TQAAAAEA//8wAAAAAwD//wEA/z8OAAAABgAEAAEABMABAATgAQAEYAEABWABAAdgAQAH4AEABsABAAYAAgAHAAEABQAJAAQAFQAAAAIADwACAAsABgAPAAIABwAbAAMAAQAHAAEAB8ACAA/ABAAPAAEACwADAA8ADQAAAAIAAIAnAAAAAgAAOAEAD+ABABggAQAfIAEAHGABAB/gAQA/4AEAPGACADggAQAYIAMAOCABABggBQAYAAIAHwA7AAAAAQAQAAkAHwABAN8PAQDf7wIA//9NAAAAAQD//zAAAAADAP//AQD/PwkAAAABAAYAAQAHAAMAAwABAAcABAAEAAEABMABAATgAQAEYAEABDACAAcwAQAEYAEABMABAAQAAQAGAAIABwAIAAQAAQAHAAMAAwABAAcAAQAGABEAAAAKAA8AAQAHABsAAwABAAcAAwAPwAMADwACAAsAAgAPAA4AAAADAACAJQAAAAEAACABAAAwAQAAOAEAD+ABABggAQAfIAEAHGABAB/gAQA/4AEAPGAGADggAQAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAMA//8BAD4ACQAAAAEABgABAAcAAwADAAEABwAEAAQAAQAEwAEABOABAARgAQAFMAEABxABAAYwAQAEYAEABMABAASAAQAEAAEABgABAAcACAAEAAEABwADAAMAAQAHAAEABgATAAAAAgAPAAIACwAEAA8AFgADAAMABwAEAAMAAgAPwAEAD0ACAA8AAQALAAMADwAPAAAAAgAAgCYAAAABAAAgAgAAOAEAD+ABABggAQAfIAEAHGABAB/gAQA/4AEAPGAHADggBQAYAAIAHwA7AAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8wAAAAAwD//wEA/wAJAAAAAQAGAAEABwADAAMAAQAHAAQABAABAASAAQAEwAEABGABAAUwAQAHMAEABDABAARgAQAEwAIABAABAAYAAQAHAAgABAABAAcAAwADAAEABwABAAYAFAAAAAIADwACAAsAAwAPAAEABwAFAAMABwAHAAEAAwAEAAcAAgADAAMABwADAA8AAgADAAEABwADAA8AAgALAAIADwAKAAAAAQAAQAYAAAACAACAJwAAAAIAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAPGABADggAQAYIAQAOCABABggBQAYAAIAHwA7AAAAAQAQAAIAHwAIABAAAQAf4AIA//9NAAAAAQD//zAAAAADAP//AQD/AAkAAAABAAYAAQAHAAMAAwABAAcABQAEAAEABMABAATgAQAEYAEAB2ABAAZgAQAE4AEABMACAAQAAgAHAAgABAABAAcAAwADAAEABwABAAYAFQAAAAMADwACAAsABAAPAAEABwABAAMABgAPAAgABwABAAMABgAPAAEABwADAA8AAgALAAMADwAKAAAAAwAAwAQAAAADAACAJgAAAAEAACABAAAwAQAAOAEAD+ABABggAQAfIAEAHGACAB/gAQAcYAIAGCAEADggAQAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//MAAAAAMA//8BAP8ACQAAAAEABgABAAcAAwADAAEABwAFAAQAAQAEgAIABMACAAfAAQAGwAIABAABAAYAAQAHAAEABQAIAAQAAQAHAAMAAwABAAcAAQAGABUAAAABAAQAAQAHAAMADwACAAsAEgAPAAEAAwAIAA8AAQALAAQADwAMAAAAAwAAwAQAAAADAACAJwAAAAIAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8wAAAAAwD//wEABAAOAAAACQAEAAEABIAGAAcACgAEABoAAAABAAQAAQAHAAIABAAFAA8AAQALABUADwABAAsAAQALgAEACwADAA8ADgAAAAIAAMABAABABAAAAAMAAIAiAAAAAgAOAAMAAAABAAAwAQAAOAEAD+ABABggAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAACABAACAAfAAEA3w8BAN/vAgD//00AAAABAP//CQAAAAIAAwACAAcAFgADAAMABwABAAMACQAAAAMA//8BABwADgAAAAEABwAKAAQABAAFAAkABAABAAcAAQADABkAAAAEAAQAAgAHAAEAAAAEAA8ABAALAA0ADwAFAAsAAgAPgAEADwAXAAAAAwAAgCIAAAABAA4AAQAPAAEAAwABAAIAAQADIAEAAzABAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//CQAAAAUABwAVAAMABAAHAAEAAwAIAAAAAwD//wEAHAAMAAAAAwADAAEABwAWAAQAAQAHAAIAAwAYAAAAAQAdAAEAHwABABwAAwAEAAQAAAAEAA8ABAALAAEADwAIAAsABgAPAAEADoABAAeAAQAEgAEAAIAWAAAABAAAgCEAAAABAA4AAQAPAAEAAwABAAIAAQADAAEAAzgBAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//CAAAAAEABAAFAAcAFAADAAYABwAIAAAAAwD//wwAAAABAAcAAwADAAIABwAUAAQAAgAHAAIAAwACAAcAFgAAAAMAHAABAB8AAQAcAAgAAAABAA4AEAAPAAEAAAACAAcAAQAEAAEAB4ABAASAAgAAgBUAAAAEAACAIQAAAAIADgACAAIAAQADIAEAAzABAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//CAAAAAEADgACAA8AAgAHABYAAwADAAcAAgAPAAEADAAHAAAAAwD//wEAAA4LAAAAAgAHAAMAAwABAAcAAQAEQAUABOAGAAQAAgAEgAYABAABAAcAAwADAAIABwAYAAAAAQAcAAEAHQABABwAGgAAAAEABAABAAYAAQAEAAIABIADAACAFAAAAAIAAIAjAAAAAgAOAAIAAgABAAMAAQADOAEAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8HAAAAAQAMGAEADhgBAH8cAQB/DAEABwwBADsMAQAbHAEAAzgBADsgAQAbIA4AAwABAAsgAQA7IAEAIzABABscAQA7CAEAAwwBABcMAQB/HAEADxgBAAwYBwAAAAMA//8BAAAfCwAAAAEABgACAAcAAwADAAEABOABAATwAwAEsAEABOABAATABQAEAAMABIAFAAQAAwADAAIABwABAAYANQAAAAEABAABAAYAAQAcAAEAHgABAB8AAQAcgAMAAIAQAAAABQAAgCMAAAABAA4AAQAPAAEAAwABAAIAAQADAAEAAzgBAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//BwAAAAEADBgBAAw4AQDvPwEAbxwBAIMfAQDjHQEAA34BAMN7AQBzcAEAAzAOAAMAAQADMAEAM3ABAONxAQCDfwEA4xwBAMMfAQAHHAEA7x8BAA84AQAMGAcAAAADAP//AQCAHwwAAAACAAcAAgADAAEAAMABAADgAQAEsAIABJgBAASwAQAE8AEABOAFAAQAAwAEgAQABAACAAAAAgADAAIABwA2AAAAAQAEAAEAHwADABwAAQAMAAQAAIAQAAAABAAAgCMAAAACAA4AAgACAAEAAiABAAIwAQAAOAEAD+ABABggAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAACQAfAAEA3w8BAN/vAgD//00AAAABAP//BQAAAAEAAMABAADgAQAM8AEAHPABAB/4AQAP+AEAA/gDAAN4AQADYAEAAyAPAAMAAgADYAMAA3gBAAP4AQAf+AEAH/ABABzwAQAA4AEAAMAFAAAAAwD//wEAwB8BAMAECwAAAAEABgABAAcAAgAAAAIAAOABAAOwAgAHGAEABJgBAASwAQAE4AUABAADAASAAQAEAAIABwABAAMABAAAAAEABwABAAYANwAAAAEAHAABAAwABAAAAAQAAIAJAAAAAgAAgAUAAAADAACAKAAAAAIAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8EAAAAAQAAwAEAAOABAADwAQAc8AUAH/ACAB9wAwAfAAwADwADAB8AAgAfcAIAH/ABAA/wAgAf8AEAHPABAADwAQAA4AEAAMAEAAAAAwD//wEAwB8BAMAADwAAAAEAAMABAAPgAQADsAEAA5gBAAeYAQAHuAEABLABAATgBgAEAAIABIACAAcAAgADAEQAAAAEAACACAAAAAMAAIAEAAAAAwAAgCcAAAABAAAgAQAAMAEAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAHABAAAQDQDwEA3+8CAP//TQAAAAEA//8EAAAAAQAAwAEAAOABAADwAQAIcAEAH/ADABvwAQAT8AEAE3ADABMAAgAbAAoACwACABsAAwATAAIAE3ADABvwAQAf8AEAGPACAADwAQAAwAQAAAADAP//AQDAfwEAQAAQAAAAAQAD4AEAA/ADAAOwAQAH4AEABOABAAQAAQAHAAIABgABAAcAAgAEAAEABwAFAAMAQQAAAAYAAIAKAAAAAwAAgAIAAAADAACAKAAAAAEAADABAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8ABwAQAAEA0A8BAN/vAgD//00AAAABAP//BQAAAAEAAOACAADwAQAf8AIAG/ABABNwAQATYAUAEwABABsACgALAAEAGwAFABMAAQATYAEAE3ABABtwAQAL8AEAH/ABABjwAQAA8AEAAOABAADABAAAAAMA//8BAMB/AQBAAA8AAAABAAYAAQAHwAQAA+ABAADgAQAAAAUAAwADAAAAAwADAAIABwABAAYAPAAAAAIAAMACAAAAAgAAgAEAAAACAACAAQAAwAUAAIAGAAAABAAAgAIAAMAEAACAJQAAAAIAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAIABAAAQAf4AIA//9NAAAAAQD//wIAAAABAAABAgCAAQEAAAACAADAAQAfwAUAHwABAJ8AAQDfAAEAnwACAB8ACgAPAAIAHwABAJ8AAQDfAAEAnwAEAB8AAQAPAAEAH8ACAADAAQAAAAIAAAMBAAACAgAAAAMA//8BAMB/AQBAAA8AAAABAAYAAgAHAAEAB0ABAANAAQADAAIAAAAFAAMAAwAAAAIAAwADAAcAAQAGADsAAAAEAADABQAAAAEAAIACAADAAgAAgAIAAAACAADABgAAAAEAAIADAADAAgAAAAMAAIACAAAAAwAAwB4AAAABAAAgAQAAMAEAADgBAA/gAQAYIAEAHyABABxgAgAf4AEAHGAHABggBQAYAAIAHwA7AAAAAQAQAAIAHwAIABAAAQAf4AIA//9NAAAAAQD//wIAAAABAIABAgCA/wEAgAEIAAAAAQDAAAEAwP8BAMABAQCAAA0AAAABAMABAQDA/wEAwAEIAAAAAQAAAwIAAP8BAAADAgAAAAMA//8BAMA/AQBAABEAAAABAAYAAgAHAAMAAAADAAMAAgADwAIAAMACAAAAAgAHAAEABgA9AAAABAAAwAUAAAABAACAAwAAwAIAAAADAADABwAAAAMAAMAHAAAAAwAAwB8AAAACAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACAB8AAwATAAUAEAABAB/gAgD//00AAAABAP//AgAAAAEAgAECAIADAQCAAQgAAAABAMAAAgDAAQEAgAANAAAAAwDAAQgAAAABAAADAgAABwEAAAMCAAAAAwD//wEAQH8BAEAAEgAAAAIABAADAAAAAgAHAAEAB8ACAAfgAQAE4AIAAOABAAAAAgAEAEgAAAADAADAAQAAAAEAAIABAADAAgAA4AEAAGAGAAAAAwAAwAcAAAADAADAHgAAAAEAACACAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAABABMACQAfAAEAH+ACAP//TQAAAAEA//8DAAAAAgCAAQoAAAABAMAAAQCAAA4AAAABAIAAAQDAAAEAgAAJAAAAAgAAAwMAAAADAP//AQDAfwEAwBgXAAAAAgAGAAEABsABAAbgAQAGsAEABDABAACwAQAA4AEAAMBHAAAAAwAAgAMAAMADAACAAQAAYAIAAOACAABAAwAAAAcAAMAGAACAIAAAAAEAADABAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACABMAAgASAAIAEwAEABAAAQAQ4AIA//9NAAAAAQD//zAAAAADAP//AQBAfwEAQBgZAAAAAgAA4AEAADABAAAQAQAAMAEAAOABAADARgAAAAMAAIABAAAABAAAwAEAAIAEAAAABQAAQAEAAMACAADgAQAAwCQAAAABAA4AAQAPAAEAAwABAAIAAQADAAEAAzgBAAA4AQAP4AEAGCABAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8AOwAAAAEAEAACABMAAwASAAEAEwABABIAAwAQAAEAEOACAP//TQAAAAEA//8wAAAAAwD//wEAgH8aAAAAAgAA4AEAALABAAAwAQAAsAEAAOABAADASgAAAAQAAMABAAwABQAeAAEADAABAAAAAgAAQAMAAOAlAAAAAQAOAAEADwABAAMAAQACAAEAAyABAAMwAQAAOAEAD+ABABsgAQAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfADsAAAABABAAAwATAAEAEgACABMABAAQAAEAEOACAP//TQAAAAEA//8wAAAAAwD//wEAzH8aAAAAAQAAwAUAAOABAADAPQAAAAcAAQAHAAAAAgAAwAEAHsABAB8AAQA/AAMAMwACAD8AAQAOAAEAAAABAABAAQAAYAEAAOABAABgIQAAAAIAAMACAAAAAgAOAAIAAgABAAMAAQADMAEAADgBAA/gAgAfIAEAHGACAB/gAQAcYAcAGCAFABgAAgAfAD0AAAAEAAMAAQACAAQAAAABAADgAgD//00AAAABAP//BACADwEA+A8DAPgBAQD/8QMAD/ABAA/3BAAABwEA8AcDAPAAAQD/4AQAH+ABAJ/vAwCADwEA+A8DAPgBAQD/8QQAD/ABAA/3AwAABwEA8AcEAPAAAwD//wEA/z8bAAAAAQAAwAIAAOACAADAPQAAAAEAAQAGAAMAAgABAAYAAAABAADAAQAewAEAP8ABADMAAQBxAAMAYQABAHEAAQB7AAEAPwABAB4ABAAAYAEAACAfAAAABAAAwAEAAAACAA4AAgACAAEAAyABAAM4AQAAOAEAD2ACAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8APwAAAAEAAgAGAAAAAQAA4AIA//9NAAAADgD//wQA//cBAP//AwD3/xMA//8DAP/3AQD//wQA9/8DAP//AQD/P1wAAAABAAEACQADAAEAAQABAAAAAgAAgAEAAAABAADAAQAMwAEAH8ABADPAAQBxQAIAYAACAEAAAQBgAAEAcQABAHMAAQA/AAEADGACAABwAwAAYAUAAEABAADAGQAAAAIAAMACAAAAAQAOAAEADwABAAMAAQACAAEAAwABAAMwAQAAOAEAD2ACAB8gAQAcYAIAH+ABABxgBwAYIAUAGAACAB8ARAAAAAIAABwBAAD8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AQB4HgEA8D0BAAA/AQAAPAEAAHgCAABwAQAAYAMAAOAGAADAAwAAgAQAAAABAACACwAAAAIAAwADAAIAAgADAAUAAAABAAEAAgD//9cAAAACAP//AQA4OBQAAAABAAA8AQAAfgEAA8MBAIPDAQCDgQIAw4ABAGMAAQB/AAIAPwACAB8AAgA/AAEAfwABAGMAAQDDgAEAg4ABAIOBAQADwwEAAGYBAAB+AQAAGDQAAAABAACABAAAAAEAAIADAADAAgAA4AIAAGACAABwAQAAMAIAADgBAAAYAQABHAEAYQgCAPkAAQABAAEAAQEBAPEHAQDwDwEA4B8BAMA/AQAAfwEAAHwBAAB4BAAAcAIAAOAHAADAAgAAgAMAAAACAACACwAAAAIAAwADAAIAAgADAAUAAAABAAEAAgD//9cAAAACAP//AQAeEBQAAAABAAA4AQAAfgEAAmYBAAPDAgCDgQIAw4ABAGMABgB/AAEAYwACAMOAAQCDgQEAg8MBAAPDAQAAbgEAADwcAAAAAwAAwBYAAAAEAACABQAAwAIAAOADAABgAQAAcAIAADACAAAAAwABAAIAAAACAAEAAQCADwEAAB8BAAB2AQAAbgEAAEwBAAD4AQAAcAEAADABAAA4AQAAeAMAAAABAADAAQAAAAEAAMAKAACACwAAAAMAAwABAAIAAwADAAUAAAABAAEAAgD//9cAAAACAP//AQD/ABUAAAABAAA8AQAAfgEAA8cBAAPDAgCDgQIAw4ABAMMAAQBDAAIAYwABAMMAAwDDgAEAg4EBAIPDAQADwwEAA2YBAAB+AQAAOBwAAAADAADAEwAAAAcAAIAGAADAAQAAQAMAAAACAAAgAwAAAAEAAQAHAAAAAQAAHgEAAHwBAAD8AgAA2AEAAPABAAAQAQAAMAEAAHADAAAAAQAAwAEAAIABAAAAAgAAgAEAAAAGAACADQAAAAUAAwAGAAAAAQABAAIA///XAAAAAgD//wEA/wAWAAAAAQAAfAEAAH4BAAPHAQADwwMAg4EFAMOAAQCDgAIAg4EBAIPDAQADwwEAA+cBAAB+AQAAPBUAAAACAAAYBgAAAAMAAMAPAAAADAAAgAIAAAACAABABQAAAAEAACABAABgDAAAAAEAACABAAD4AQAAuAEAALABAADwAgAAAAIAAEACAAAAAgAAgAIAAAABAACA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EwAHAAEAAwBuAAAAAQADABMABwABAIcBAQD/AQEAnwEBAAFgAgD//+cAAAABAP//AQABMAEA3wECAP8BEwAHAAEAAwBuAAAAAQADABMABwABAPcBAQD/AQEA3wEBAAEwAgD//+cAAAABAP//AQABOAEA3gABAP8BCQAHAAEAAwAKAAcAAQADAG4AAAABAAMACgAHAAEAAwAJAAcAAQD/AQEA3wABAAE4AgD//+cAAAABAP//AQD/PwIAQACYAAAAAQBIAAEAQAABAP8/AgD//+cAAAABAP//AQD/H5wAAAABAP8fAgD//+cAAAABAP//AQD/H5wAAAABAP8fAgD//+cAAAABAP//AQABPAEAzgABAN4AFAADAAEAAgBuAAAAAQACABQAAwABAN4AAQDOAAEAATwCAP//5wAAAAEA//8BAAEwAQDfAQEA/wEBAP8AEgAHAAIAAwBuAAAAAQADABMABwABAPcAAQD/AQEA3wEBAAEwAgD//+cAAAABAP//AQABcAEAnwEBAP8BAQD3ARIABwACAAMAbgAAAAEAAwATAAcAAQD3AQEA/wEBAJ8BAQABcAIA///nAAAAAQD//wEAAWABAJ8BAQD/AQEADwETAAcAAQADAG4AAAABAAMAEwAHAAEABwEBAP8BAQCfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAA8BEwAHAAEAAwBuAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAHARMABwABAAMAbgAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADAG4AAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAA8BEwAHAAEAAwBuAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAHARMABwABAAMAbgAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAJ8BAQD/AQEAjwETAAcAAQADAG4AAAABAAMAEwAHAAEAhwEBAP8BAQCfAQEAAWACAP//5wAAAAEA//8BAAEwAQCfAQIA/wETAAcAAQADAG4AAAACAAMAEgAHAAEA9wEBAP8BAQCfAQEAATACAP//5wAAAAEA//8BAAE4AQDfAAEA/wETAAcAAgADAG4AAAACAAMAEwAHAAEA/wEBAN8AAQABOAIA///nAAAAAQD//wEA/z8BAEAAAQBMAJgAAAABAEwAAQBAAAEA/z8CAP//5wAAAAEA//8BAP8fnAAAAAEA/x8CAP//5wAAAAEA//8BAP8fnAAAAAEA/x8CAP//5wAAAAEA//8BAAE8AgDMABMAAwACAAIAbgAAAAIAAgATAAMAAgDMAAEAATwCAP//5wAAAAEA//8BAAEwAQDfAAEA/wEBAPcAEwAHAAEAAwBuAAAAAQADABMABwABAPcAAQD/AQEA3wABAAEwAgD//+cAAAABAP//AQABcAEAnwECAP8BEwAHAAEAAwBuAAAAAQADABMABwABAPcBAQD/AQEAnwEBAAFwAgD//+cAAAABAP//AQABYAEAnwEBAP8BAQCPARMABwABAAMAbgAAAAEAAwATAAcAAQCHAQEA/wEBAJ8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADAG4AAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAAcBEwAHAAEAAwBuAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAPARMABwABAAMAbgAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADAG4AAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAAcBEwAHAAEAAwBuAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAnwEBAP8BAQCPARIABwACAAMAbgAAAAEAAwATAAcAAQCHAQEA/wEBAJ8BAQABYAIA///nAAAAAQD//wEAAXABAJ8BAgD/ARMABwABAAMAbgAAAAEAAwATAAcAAQD3AQEA/wEBAJ8BAQABcAIA///nAAAAAQD//wEAATgBAN8AAQD/ARQABwABAAMANAAAAAIAAgACAAMAAgACADQAAAABAAMAFAAHAAEA/wEBAN8AAQABOAIA///nAAAAAQD//wEA/z8CAMwABAAAABEAAgAxAAAAAQACAAoAAwABAAIAMQAAABEAAgAEAAAAAgDMAAEA/z8CAP//5wAAAAEA//8BAP8fRgAAAAEAAgAGAAMAAgADgAYAAwABAAIARgAAAAEA/x8CAP//5wAAAAEA//8BAP8fRQAAAAcAAwADAAKAAQAGgAcAAwBFAAAAAQD/HwIA///nAAAAAQD//wEA/z8CAMwABAAAABEAAgAtAAAABAADAAEAA4ABAAeAAgAOgAEAAoACAALAAwAOgAEAB4ABAAOABAADAAMAAAAEAAMAJgAAABEAAgAEAAAAAgDMAAEA/z8CAP//5wAAAAEA//8BAAE4AQDfAAEA/wEUAAcAAQADACwAAAABAAIAAwADAAEABwABAA6ABAAOwAEADuABAAbgBAAOwAEADoAEAAMAAQACAAIAAAABAAMAAgACAAIAAwAlAAAAAQADABQABwABAP8BAQDfAAEAATgCAP//5wAAAAEA//8BAAFwAQCfAQIA/wETAAcAAQADACwAAAADAAMAAQADgAIADoABAA7ACAAO4AEADsABAA6AAQACgAEAA4ADAAMAAQAAAAIAAwADAAIAAQADACUAAAABAAMAEwAHAAEA9wEBAP8BAQCfAQEAAXACAP//5wAAAAEA//8BAAFgAQCfAQEA/wEBAI8BEwAHAAEAAwArAAAAAQACAAIAAwABAAOAAQACgAEABoABAA7AAwAe4AEAHvADAA7wAgAe4AEADuABAAbAAgACgAEAA4ACAAMAAQACAAIAAwADAAIAAQADACUAAAABAAMAEwAHAAEAhwEBAP8BAQCfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAAcBEwAHAAEAAwAjAAAABQADAAMAAAACAAMAAQADgAEAAoABAALAAQAOwAEADuABAB7gCAAe8AEAHuABAAbgAQAOwAEABsABAAaAAQADgAIAAwABAAAAAgADAAEAAgACAAMAJQAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADACMAAAABAAMAAwACAAEAAwACAAAAAQACAAMAAwABAAKAAQAGwAIADuADAA7wBAAe+AMAHvACAA7gAQAOwAEADoADAAMAAQACAAEAAAADAAMAJgAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADACMAAAABAAMAAwACAAEAAwACAAAAAwADAAEAB4ABAA6AAQAOwAIADuABAA7wBQAe+AIAPvgBAB74AQAe8AIADuABAA7AAQAOgAEAB4ADAAMAKgAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEABwETAAcAAQADACMAAAABAAMAAwACAAEAAwACAAAAAwADAAEABoABAA6AAQAewAEAHuACAB7wAgAe+AIAHvwCAD78AQA++AEAHvgCAA7wAQAe4AEAHsABAA6AAQAGgAMAAwAqAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAPARMABwABAAMAIwAAAAUAAwACAAAAAgADAAEAA4ABAAaAAQAOwAEAHsABAB7gAQAe8AEADvABAB74AwAe/AMAPvwBAB74AgAO8AEAHuABAB7AAQAOwAEADoABAAOAAgADACoAAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQCfAQEA/wEBAI8BEwAHAAEAAwAqAAAAAgADAAEAA4ABAA6AAQAOwAEADuABAB7gAQAO8AEABvABAD74BAA+/AIAHvwBABb4AgAe8AIADuABAA7AAQACgAEAA4ACAAMAKgAAAAEAAwATAAcAAQCHAQEA/wEBAJ8BAQABYAIA///nAAAAAQD//wEAAXABAJ8BAgD/ARMABwABAAMAKgAAAAMAAwACAA6AAQAOwAEADuABAD7wAQA28AIAPvgDAD78AQAe/AEAHvgBAAb4AgAe8AEAHuABABbAAgACgAMAAwAqAAAAAQADABMABwABAPcBAQD/AQEAnwEBAAFwAgD//+cAAAABAP//AQABMAEA3wABAP8BAQD3ABMABwABAAMAKgAAAAMAAwACAAKAAQAOwAEAPuACAD7wAwA++AIAPvwCAB74AQAO+AEADvABAB7wAQAe4AEAFsACAAKAAwADACoAAAABAAMAEwAHAAEA9wABAP8BAQDfAAEAATACAP//5wAAAAEA//8BAAE8AgDMABMAAwACAAIAKgAAAAEAAgADAAMAAQACgAEABsACAD7gAgA+8AQAPvgBAB74AQAO+AIADvACAB7gAQAOwAEADoADAAMAAQACACoAAAACAAIAEwADAAIAzAABAAE8AgD//+cAAAABAP//AQD/H0IAAAADAAMAAQACgAEADsABAB7AAQA+4AEAHuABAB7wBAA+8AIAHvABAA7wAgAe4AEAHsABAA7AAQAOgAMAAwBCAAAAAQD/HwIA///nAAAAAQD//wEA/x89AAAAAwADAAIAAAACAAMAAgADgAEADoACAA7AAgAe4AEALvADAD7wAgAe8AEADuABAB7gAgAewAEADoABAAeAAQADgAIAAwBCAAAAAQD/HwIA///nAAAAAQD//wEA/z8BAEAAAQBMADoAAAACAAMAAQACAAIAAwACAAAAAwADAAEAB4ABAA6AAQAOwAEAHsABAB7gAwA+4AQAHuACAA7AAQAOgAEAB4ADAAMAQQAAAAEATAABAEAAAQD/PwIA///nAAAAAQD//wEAATgBAN8AAQD/ARMABwACAAMAJQAAAAEAAwADAAIAAQADAAIAAAABAAIAAwADAAEAB4ABAA6AAwAOwAEAHsACAB7gAQAewAMABsABAA6AAQAPgAMAAwABAAIALAAAAAEAAwAUAAcAAQD/AQEA3wABAAE4AgD//+cAAAABAP//AQABMAEAnwECAP8BEgAHAAIAAwAlAAAAAQADAAMAAgABAAMAAwAAAAQAAwABAAaAAQAGwAEAAoACAA6AAgAOwAEADoABAAaAAQACgAEAAsABAAKABAADAC0AAAABAAMAEwAHAAEA9wEBAP8BAQCfAQEAATACAP//5wAAAAEA//8BAAFgAQCfAQEA/wEBAI8BEwAHAAEAAwAlAAAAAQADAAIAAgACAAMABAAAAAMAAwADAAOAAgAOgAIADsABAA6AAQAGgAMAA4ADAAMALgAAAAEAAwATAAcAAQCHAQEA/wEBAJ8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEABwETAAcAAQADACUAAAAEAAMABgAAAAcAAwACAAOABwADAC8AAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAA8BEwAHAAEAAwAwAAAAAQACAAwAAwABAAIAMAAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADADMAAAABAAIABgADAAEAAgAzAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAHARMABwABAAMAbgAAAAEAAwATAAcAAQAHAQEA/wEBAB8BAQABYAIA///nAAAAAQD//wEAAWABAB8BAQD/AQEADwETAAcAAQADAG4AAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQCfAQEA/wEBAA8BEwAHAAEAAwBuAAAAAQADABMABwABAAcBAQD/AQEAnwEBAAFgAgD//+cAAAABAP//AQABcAEAnwEBAP8BAQD3ARMABwABAAMAbgAAAAEAAwATAAcAAQD3AQEA/wEBAJ8BAQABcAIA///nAAAAAQD//wEAATABAN8BAQD/AQEA/wATAAcAAQADAG4AAAACAAMAEgAHAAEA9wABAP8BAQDfAQEAATACAP//5wAAAAEA//8BAAE8AQDOAAEA3gAUAAMAAQACAG4AAAABAAIAFAADAAEA3gABAM4AAQABPAIA///nAAAAAQD//wEA/x+cAAAAAQD/HwIA///nAAAAAQD//wEA/x+cAAAAAQD/HwIA///nAAAAAQD//wEA/z8BAEAAAQBIAJgAAAABAEgAAQBAAAEA/z8CAP//5wAAAAEA//8BAAE4AQDeAAEA/wEMAAcAAQADAAYABwACAAMABwAAAAwAAwAIAAAADAADAAkAAAALAAMAAQACAAgAAAALAAMAAQACAAgAAAALAAMAAQACAAoAAAABAAMACwAHAAEAAwAIAAcAAQD/AQEA3wABAAE4AgD//+cAAAABAP//AQABMAEA3wECAP8BEwAHAAEAAwAHAAAAAgADAAQABwADAAMAAwAHAAgAAAADAAMABQAHAAIAAwACAAcACAAAAAQAAwAFAAcAAwADAAEAAgAHAAAAAQACAAMAAwAFAAcAAwADAAEAAgAHAAAAAQACAAIAAwAFAAcABQADAAoAAAABAAMAEwAHAAEA9wEBAP8BAQDfAQEAATACAP//5wAAAAEA//8BAAFgAQCfAQEA/wEBAI8BEwAHAAEAAwAHAAAADAAHAAgAAAABAAMACwAHAAgAAAABAAMACwAHAAEAAgAHAAAAAQADAAsABwABAAMABwAAAAEAAgALAAcAAQADAAoAAAABAAMAEwAHAAEAhwEBAP8BAQCfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAAcBEwAHAAEAAwAHAAAADAAHAAgAAAABAAMACwAHAAgAAAABAAMACwAHAAEAAgAHAAAAAQADAAsABwABAAMABwAAAAEAAgALAAcAAQADAAoAAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAA8BEwAHAAEAAwAHAAAACwAHAAEAAwAIAAAAAQADAAsABwAIAAAAAQADAAsABwABAAIABwAAAAEAAwALAAcAAQADAAcAAAABAAIACwAHAAEAAwAKAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAPARMABwABAAMABwAAAAEAAwAKAAcAAQADAAgAAAABAAMACwAHAAgAAAABAAMACwAHAAEAAgAHAAAAAQADAAsABwABAAMABwAAAAEAAgALAAcAAQADAAoAAAABAAMAEwAHAAEABwEBAP8BAQAfAQEAAWACAP//5wAAAAEA//8BAAFgAQAfAQEA/wEBAAcBEwAHAAEAAwAHAAAAAQADAAsABwAIAAAAAQADAAsABwAIAAAAAQADAAsABwABAAIABwAAAAEAAwALAAcAAQADAAcAAAABAAIACwAHAAEAAwAKAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAHwEBAP8BAQAPARMABwABAAMABwAAAAwABwAIAAAAAQADAAsABwAIAAAAAQADAAsABwABAAIABwAAAAEAAwALAAcAAQADAAcAAAABAAIACwAHAAEAAwAKAAAAAQADABMABwABAAcBAQD/AQEAHwEBAAFgAgD//+cAAAABAP//AQABYAEAnwEBAP8BAQAPARMABwABAAMABwAAAAwABwAIAAAAAQADAAsABwAIAAAAAQADAAsABwABAAIABwAAAAEAAwALAAcAAQADAAcAAAABAAIACwAHAAEAAwAKAAAAAQADABMABwABAAcBAQD/AQEAnwEBAAFgAgD//+cAAAABAP//AQABcAEAnwEBAP8BAQCHARMABwABAAMABwAAAAwABwAIAAAAAQADAAsABwAIAAAAAQADAAsABwABAAIABwAAAAEAAwALAAcAAQADAAcAAAABAAIACwAHAAEAAwAKAAAAAQADABMABwABAIcBAQD/AQEAnwEBAAFwAgD//+cAAAABAP//AQABMAEA3wEBAP8BAQD/ABMABwABAAMABwAAAAsABwABAAMACAAAAAEAAwAKAAcAAQADAAgAAAABAAMACwAHAAEAAgAHAAAAAQADAAsABwABAAMABwAAAAEAAgALAAcAAQADAAoAAAABAAMAEwAHAAEA9wABAP8BAQDfAQEAATACAP//5wAAAAEA//8BAAE4AQDOAAEA3wAVAAMABwAAAAEAAwAKAAcAAQADAAgAAAABAAMACwAHAAgAAAABAAMACwAHAAEAAgAHAAAAAQADAAsABwABAAMABwAAAAEAAgALAAcAAQADAAoAAAAVAAMAAQDfAAEAzwABAAE4AgD//+cAAAABAP//AQD/Hx4AAAABAAMACwAHAAgAAAABAAMACwAHAAgAAAABAAMACwAHAAEAAgAHAAAAAQADAAsABwABAAMABwAAAAEAAgALAAcAAQADACEAAAABAP8fAgD//+cAAAABAP//AQD/Dx4AAAAMAAcACAAAAAwABwAIAAAAAQADAAsABwABAAIABwAAAAEAAwALAAcAAQADAAcAAAABAAIACwAHAAEAAwAhAAAAAQD/DwIA///nAAAAAQD//wEAAQAPAAAAAQCAAAMAgAEBAIAACgAAAAwABwAIAAAACwAHAAEAhwEDAIABAQCAAAQAAAABAAMACwAHAAEAAgAHAAAAAQADAAkABwABAIcAAQCHAQEAgwECAIABBQAAAAEAAgALAAcAAQADAA8AAAABAIAAAwCAAQEAgAANAAAAAQABAAIA///nAAAAAQD//wEAAQAPAAAABgCAAQkAAAAMAAcACAAAAAoABwACAIcBBACAAQQAAAABAAMACwAHAAgAAAABAAMACQAHAAIAhwEBAIMBAwCAAQQAAAABAAIACwAHAAEAAwAOAAAABgCAAQEAgAAMAAAAAQABAAIA///nAAAAAQD//wEAAQAOAAAAAQCAAAYAgAEBAIAACAAAAAwABwAIAAAACQAHAAEAhwACAIcBBACAAQEAgAADAAAAAQADAAsABwAIAAAAAQADAAgABwABAIcAAgCHAQEAgwEDAIABAQCAAAQAAAALAAcAAQADAA4AAAAGAIABAQCAAAwAAAABAAEAAgD//+cAAAABAP//AQABAA4AAAABAIAABgCAAQEAgAAIAAAADAAHAAgAAAAJAAcAAQCHAAIAhwEEAIABAQCAAAMAAAABAAMACwAHAAgAAAABAAMACAAHAAEAhwACAIcBAQCDAQMAgAEBAIAABAAAAAsABwABAAMADgAAAAcAgAEMAAAAAQABAAIA///nAAAAAQD//wEAAQAOAAAAAQCAAAEAgAECAP4BAwCAAQEAgAAIAAAAAQAHAAEAhwECAAcBAQAHAwIABwIBAAcDAgAHAQEAhwEBAAcACAAAAAEABwABAIcBAgAHAQIABwMBAAcCAQAHAwEABwECAIcBAQC/AQEA/gEDAIABAQCAAAMAAAABAAMAAgCHAQEABwECAAcDAQAHAgIABwMBAAcBAQCHAQEAhwAIAAAAAQADAAEAhwABAIcBAQAHAQIABwMBAAcCAgAHAwIAhwECAP8BAwCAAQEAgAAEAAAAAQCHAAEAhwEBAAcBAgAHAwEABwICAAcDAQAHAQEAhwEBAIcAAQADAA4AAAABAIABAQC+AQEA/gEBAMABAwCAAQwAAAABAAEAAgD//+cAAAABAP//AQABAA4AAAABAIAAAQCAAQIA/gEDAIABCQAAAAMA/wEGAP8DAwD/AQgAAAABAN8AAwD/AQUA/wMDAP8BAQD+AQMAgAEEAAAAAQDfAAMA/wEFAP8DAwD/AQEATAAHAAAAAQDOAAMA/wEFAP8DAwD/AQEA/gEDAIABBAAAAAEATAADAP8BBQD/AwMA/wEBAN8ADgAAAAEAgAEBAL4BAQD+AQMAgAEBAIAADAAAAAEAAQACAP//5wAAAAEA//8BAAEADwAAAAEAgAAEAIABCgAAAAEA3wABAN8BAQCfAQYAHwEBAJ8BAQDfAQEA3wAIAAAAAQDfAAEA3wECAJ8BBQAfAQEAnwECAN8BAQDAAQIAgAEBAIAABAAAAAEAzgABAN8BAgCfAQUAHwECAJ8BAQDfAAEAQAAHAAAAAQDOAAEA3wACAJ8BBQAfAQIAnwEBAN8BAQDMAQIAgAEFAAAAAQBMAAEA3wACAJ8BBQAfAQIAnwEBAN8AAQDOAA8AAAAEAIABAQCAAA0AAAABAAEAAgD//+cAAAABAP//BgABAAEA/w8BAP8fAQABHAEAATgCAAEwCgABYAIAATABAAE4AQD/HwEA/w8CAP8fAQABOAIAATAKAAFgAgABMAEAATgCAP8fAQD/DwEA/x8BAAE4AgABMAoAAWACAAEwAQABOAIA/x8BAP8PAQD/HwEAATgCAAEwCgABYAEAAXABAAEwAQABOAEAARwBAP8fAQD/DwEA/x8BAAE4AgABMAEAAXAJAAFgAQABcAEAATACAAE4AQD/HwEA/w8BAP8fAQABHAEAATgBAAEwAQABcAoAAWACAAEwAQABOAEA/x8BAP8PAQD/HwEAARwBAAE4AgABMAoAAWACAAEwAQABOAEA/x8BAP8PAQD/BwkAAQACAP//5wAAAKEA///nAAAAoQD//x8LAAA=";
var {
    x0,
    z0,
    width: width2,
    depth,
    cell: cell4,
    base,
    layer
} = grid;
var columns = new Uint16Array(width2 * depth);
var bytes = atob(packed);
var offset = 0;
for (let i = 0; i < bytes.length; i += 4) {
    const count2 = bytes.charCodeAt(i) | bytes.charCodeAt(i + 1) << 8;
    const mask = bytes.charCodeAt(i + 2) | bytes.charCodeAt(i + 3) << 8;
    columns.fill(mask, offset, offset + count2);
    offset += count2
}
if (offset !== columns.length) throw Error("Incomplete house collision map");

function heightMask(low, high) {
    const start2 = Math.max(0, Math.floor((low - base) / layer));
    const end = Math.min(15, Math.floor((high - base) / layer));
    return start2 > end ? 0 : 2 ** (end + 1) - 2 ** start2
}
var standing = heightMask(base, 1.84);

function touchesSet(x, z, radius, mask = standing) {
    if (!mask) return false;
    const left2 = Math.max(0, Math.floor((x - radius - x0) / cell4));
    const right = Math.min(width2 - 1, Math.floor((x + radius - x0) / cell4));
    const front = Math.max(0, Math.floor((z - radius - z0) / cell4));
    const back = Math.min(depth - 1, Math.floor((z + radius - z0) / cell4));
    const r2 = radius * radius;
    for (let j = front; j <= back; j++) {
        const edge = z0 + j * cell4,
            dz = Math.max(0, edge - z, z - edge - cell4);
        for (let i = left2; i <= right; i++) {
            if (!(columns[j * width2 + i] & mask)) continue;
            const edge2 = x0 + i * cell4,
                dx = Math.max(0, edge2 - x, x - edge2 - cell4);
            if (dx * dx + dz * dz <= r2) return true
        }
    }
    return false
}
var gardenBackZ = -25;
var gymRack = {
    x: .55,
    z: gardenBackZ + 1.65
};
var rooms = [{
    id: "living",
    name: "Living room",
    x1: -11,
    x2: 11,
    z1: 0,
    z2: 15
}, {
    id: "portraits",
    name: "Room 20",
    x1: -17.3,
    x2: -11,
    z1: 0,
    z2: 4
}, {
    id: "garden",
    name: "Garden & pool",
    x1: -11,
    x2: 11,
    z1: gardenBackZ,
    z2: 0
}, {
    id: "kitchen",
    name: "Food truck kitchen",
    x1: 11,
    x2: 22,
    z1: 0,
    z2: 12
}, {
    id: "bedroom",
    name: "Bedroom",
    x1: -10,
    x2: 10,
    z1: 15,
    z2: 28
}, {
    id: "bath",
    name: "Washroom",
    x1: -21,
    x2: -11,
    z1: -15,
    z2: -2
}, {
    id: "wc",
    name: "Private washroom",
    x1: -24.2,
    x2: -21,
    z1: -13.8,
    z2: -9.8
}, {
    id: "terrace",
    name: "Garden terrace",
    x1: -11,
    x2: 11,
    z1: gardenBackZ - 7,
    z2: gardenBackZ
}, {
    id: "conference",
    name: "Conference hall",
    x1: 11,
    x2: 22,
    z1: -15,
    z2: -1
}, {
    id: "smoking",
    name: "Smoking corner",
    x1: -17,
    x2: -11,
    z1: -21,
    z2: -15
}, {
    id: "exit",
    name: "Exit courtyard",
    x1: -5,
    x2: 5,
    z1: gardenBackZ - 12,
    z2: gardenBackZ - 7
}, {
    id: "confession",
    name: "Confession room",
    x1: -17.2,
    x2: -11,
    z1: 4,
    z2: 11.6
}];
var doors = [{
    id: "ringmaster",
    name: "Garden entrance",
    a: "garden",
    b: "living",
    x: -5,
    z: 0,
    axis: "x",
    width: 3.8,
    inferred: false
}, {
    id: "truck",
    name: "Kitchen door",
    a: "living",
    b: "kitchen",
    x: 11,
    z: 5,
    axis: "z",
    width: 2.8,
    inferred: true
}, {
    id: "sleep",
    name: "Bedroom door",
    a: "living",
    b: "bedroom",
    x: -2.65,
    z: 15,
    axis: "x",
    width: 2.45,
    inferred: true
}, {
    id: "gorilla",
    name: "Washroom entrance",
    a: "garden",
    b: "bath",
    x: -11,
    z: -7,
    axis: "z",
    width: 2.7,
    inferred: false
}, {
    id: "wc",
    name: "WC door",
    a: "bath",
    b: "wc",
    x: -21,
    z: -11.65,
    axis: "z",
    width: 1.35,
    height: 2.42,
    initiallyOpen: false,
    inferred: true
}, {
    id: "confessional",
    name: "Confession room door",
    a: "living",
    b: "confession",
    x: -11,
    z: 6.6,
    axis: "z",
    width: 1.6,
    inferred: true
}, {
    id: "terrace",
    name: "Terrace arch",
    a: "garden",
    b: "terrace",
    x: -2,
    z: gardenBackZ,
    axis: "x",
    width: 5.4,
    inferred: true
}, {
    id: "hall",
    name: "Conference doors",
    a: "garden",
    b: "conference",
    x: 11,
    z: -5,
    axis: "z",
    width: 2.8,
    inferred: true
}, {
    id: "smoking",
    name: "Smoking corner door",
    a: "garden",
    b: "smoking",
    x: -11,
    z: -18,
    axis: "z",
    width: 1.9,
    inferred: true
}, {
    id: "exit-gate",
    name: "House exit gate",
    a: "terrace",
    b: "exit",
    x: 0,
    z: gardenBackZ - 7,
    axis: "x",
    width: 3.6,
    height: 3.6,
    initiallyOpen: false,
    inferred: true
}, {
    id: "room20",
    name: "Room 20 door",
    a: "living",
    b: "portraits",
    x: -11,
    z: 2.12,
    axis: "z",
    width: 2.13,
    inferred: true
}];
var initialDoors = Object.fromEntries(doors.map(door => [door.id, door.initiallyOpen ? ? true]));
var isDoorOpen = (door, state = {}) => state[door.id] ? ? initialDoors[door.id];
var gardenEntranceView = {
    id: "garden-entrance",
    room: "garden",
    name: "Ringmaster entrance from the lawn",
    reference: "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/loading-garden.webp",
    eye: [.4, 1.84, -10.9],
    aim: [-4.05, 1.39, -.15],
    fov: 52
};
var lounge = {
    x: .2,
    z: 4.94,
    radius: 3.85,
    segmentAngle: .269
};
var counterChairs = [-1.77, 0, 1.77].map((offset2, i) => ({
    id: "truck-chair-" + i,
    name: "Counter chair",
    x: 9.93,
    z: 9.45 + offset2,
    yaw: Math.PI / 2,
    room: "living"
}));
var lawnBenches = [{
    x: -6.8,
    z: -19.5,
    yaw: 0
}, {
    x: 6.8,
    z: -19.5,
    yaw: Math.PI
}];
var seats = lawnBenches.flatMap((bench, index2) => [-.76, 0, .76].map((offset2, slot) => ({
    id: "lawn-bench-" + index2 + "-" + slot,
    name: "Garden bench",
    room: "garden",
    yaw: bench.yaw,
    x: bench.x + offset2,
    z: bench.z + Math.cos(bench.yaw) * .06
})));
var gardenLounge = [{
    id: "garden-settee",
    name: "Mustard sofa",
    x: -9.92,
    z: -11.62,
    yaw: Math.PI / 2,
    width: 3.08,
    depth: .98,
    places: 3
}, {
    id: "garden-armchair",
    name: "Striped armchair",
    x: -8.9,
    z: -13.72,
    yaw: 0,
    width: .98,
    depth: .94,
    places: 1
}, {
    id: "garden-loveseat",
    name: "Pink loveseat",
    x: -9.92,
    z: -15.66,
    yaw: Math.PI / 2,
    width: 2.18,
    depth: .93,
    places: 2
}];
var gardenTree = {
    x: -9.02,
    z: -2.65,
    r: 1.48
};
var gardenTeaTable = {
    x: -.36,
    z: -4.4,
    r: .35
};
var poolTeaTable = {
    x: 9.85,
    z: -13.45,
    r: .31
};
var gardenChairs = [{
    id: "lawn-pool-north",
    name: "Poolside chair",
    x: 9.82,
    z: -14.63,
    yaw: -.94
}, {
    id: "lawn-pool-south",
    name: "Poolside chair",
    x: 9.83,
    z: -12.25,
    yaw: -2.16
}, {
    id: "lawn-wicker-east",
    name: "Wicker chair",
    x: .45,
    z: -4.03,
    yaw: -2.07
}, {
    id: "lawn-wicker-west",
    name: "Wicker chair",
    x: -1.22,
    z: -4.65,
    yaw: 1.22
}, {
    id: "veranda-chair-east",
    name: "Veranda chair",
    x: -.37,
    z: -.83,
    yaw: Math.PI - .1
}, {
    id: "veranda-chair-west",
    name: "Veranda chair",
    x: -1.35,
    z: -.81,
    yaw: Math.PI + .14
}, {
    id: "veranda-blue",
    name: "Blue lounge chair",
    x: 2.17,
    z: -.84,
    yaw: Math.PI + .16
}];
seats.push(...gardenChairs.map(chair => ({ ...chair,
    room: "garden"
})));
for (const piece of gardenLounge) {
    const spacing2 = (piece.width - .35) / piece.places;
    for (let i = 0; i < piece.places; i++) {
        const across = (i - (piece.places - 1) / 2) * spacing2;
        seats.push({
            id: piece.id + "-" + i,
            name: piece.name,
            room: "garden",
            yaw: piece.yaw,
            x: piece.x + Math.cos(piece.yaw) * across + Math.sin(piece.yaw) * .12,
            z: piece.z - Math.sin(piece.yaw) * across + Math.cos(piece.yaw) * .12
        })
    }
}
for (let n2 = 0; n2 < 12; n2++) {
    const angle2 = -1.57 + n2 * lounge.segmentAngle;
    seats.push({
        id: "sofa-" + n2,
        name: "Sofa",
        x: lounge.x + Math.sin(angle2) * lounge.radius,
        z: lounge.z + Math.cos(angle2) * lounge.radius,
        yaw: angle2 + Math.PI,
        angle: angle2,
        room: "living"
    })
}
seats.push({
    id: "throne",
    name: "Teapot throne",
    x: 1.55,
    z: 11.9,
    yaw: Math.PI,
    room: "living"
});
seats.push({
    id: "confession-chair",
    name: "Confession couch",
    x: -14.1,
    z: 9.65,
    yaw: Math.PI,
    room: "confession"
});
for (let n2 = 0; n2 < 4; n2++) {
    const angle2 = n2 * Math.PI / 2;
    seats.push({
        id: "wash-" + n2,
        name: "Velvet ottoman",
        x: -16.6 + Math.sin(angle2) * .93,
        z: -8.6 + Math.cos(angle2) * .93,
        yaw: angle2,
        room: "bath"
    })
}
for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
        seats.push({
            id: "conference-" + side + "-" + i,
            name: "Conference chair",
            room: "conference",
            x: 16.5 + side * 2.02,
            z: -11.4 + i * 1.74,
            yaw: -side * Math.PI / 2
        })
    }

function roomAt(x, z) {
    return rooms.find(r => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) ? .id ? ? null
}

function wallPieces(room) {
    const pieces = [];
    for (const [axis, fixed, start2, end] of [
            ["x", room.z1, room.x1, room.x2],
            ["x", room.z2, room.x1, room.x2],
            ["z", room.x1, room.z1, room.z2],
            ["z", room.x2, room.z1, room.z2]
        ]) {
        const gaps = doors.filter(d => (d.a === room.id || d.b === room.id) && d.axis === axis && (axis === "x" ? d.z : d.x) === fixed).map(d => ({
            c: axis === "x" ? d.x : d.z,
            w: d.width
        })).sort((a, b) => a.c - b.c);
        let cursor = start2;
        for (const g of gaps) {
            pieces.push({
                axis,
                fixed,
                start: cursor,
                end: g.c - g.w / 2
            });
            cursor = g.c + g.w / 2
        }
        pieces.push({
            axis,
            fixed,
            start: cursor,
            end
        })
    }
    return pieces.filter(s => s.end - s.start > .01)
}
var stations = [toiletStation, {
    id: "stove",
    label: "Cook at the hob",
    place: "Kitchen hob",
    room: "kitchen",
    x: 19.5,
    z: 2.28,
    yaw: Math.PI,
    clip: "cook"
}, ...[
    [-15.73, "rail-left"],
    [-13.67, "rail-right"]
].map(([x, id]) => ({
    id,
    x,
    z: -19.18,
    label: "Smoke at the rail",
    place: "Smoking corner",
    room: "smoking",
    yaw: Math.PI,
    clip: "smoke"
})), {
    id: "weights",
    label: "Lift dumbbells",
    place: "Free weights",
    room: "garden",
    x: gymRack.x,
    z: gymRack.z + .82,
    yaw: Math.PI,
    clip: "weights"
}, {
    id: "rail",
    label: "Smoke at the rail",
    place: "Smoking corner",
    room: "smoking",
    x: -14.7,
    z: -19.18,
    yaw: Math.PI,
    clip: "smoke"
}, {
    id: "mat",
    label: "Do push-ups",
    place: "Garden gym",
    room: "garden",
    x: gymRack.x,
    z: gymRack.z + 1.6,
    yaw: Math.PI / 2,
    clip: "workout"
}, {
    id: "belt",
    label: "Run on treadmill",
    place: "Treadmill",
    room: "garden",
    x: 3.05,
    z: gymRack.z + 1.5,
    standX: 2.12,
    standZ: gymRack.z + 2,
    yaw: Math.PI,
    clip: "treadmill"
}, {
    id: "basin",
    label: "Wash face",
    place: "Basin",
    room: "wc",
    x: -23.02,
    z: -10.91,
    yaw: 0,
    clip: "wash"
}, {
    id: "vanity-left",
    label: "Wash face",
    place: "Left basin",
    room: "bath",
    x: -17.06,
    z: -13.28,
    yaw: Math.PI,
    clip: "wash"
}, {
    id: "vanity-right",
    label: "Wash face",
    place: "Right basin",
    room: "bath",
    x: -15.24,
    z: -13.28,
    yaw: Math.PI,
    clip: "wash"
}, {
    id: "shower",
    label: "Take a shower",
    place: "Shower",
    room: "bath",
    x: -14.25,
    z: -3.32,
    yaw: 0,
    clip: "shower"
}];
var nearStation = (x, z, states, occupied) => nearbyFixture(stations, x, z, 1.45, states, occupied);
seats.push(...counterChairs);
var walls = rooms.flatMap(wallPieces);
var blockers = [...closets, gardenButton, deathmatchButton, climbButton, ...gardenLounge.map(p => ({
    x: p.x,
    z: p.z,
    w: p.yaw ? p.depth : p.width,
    d: p.yaw ? p.width : p.depth
})), {
    x: 16.5,
    z: -8.85,
    w: 2.7,
    d: 7.9
}, {
    x: -14.7,
    z: -20.12,
    w: 3.3,
    d: .23
}, {
    x: -7.6,
    z: gardenBackZ - 4,
    r: 1.2
}, {
    x: 7.6,
    z: gardenBackZ - 4,
    r: 1.2
}, {
    x: gymRack.x,
    z: gymRack.z,
    w: 1.57,
    d: .65
}, {
    x: 3.05,
    z: gymRack.z + 1.5,
    w: .88,
    d: 2.12
}, {
    x: -13.56,
    z: -3.19,
    w: .085,
    d: 1.62
}, {
    x: -7.26,
    z: 8.65,
    r: 2.27
}, {
    x: -6.65,
    z: 13.19,
    r: 1.42
}, {
    x: -8.74,
    z: 4.08,
    w: .91,
    d: 2.73
}, {
    x: -7.64,
    z: 4.31,
    r: .49
}, {
    x: -7.98,
    z: 5.9,
    r: .47
}, {
    x: 1.9,
    z: 1.04,
    w: 2.72,
    d: .42
}, {
    x: 1.55,
    z: 12.03,
    r: .74
}, {
    x: 3.61,
    z: 11.83,
    r: .92
}, {
    x: 4.35,
    z: 12.99,
    r: .56
}, {
    x: lounge.x,
    z: lounge.z,
    r: 1.02
}, {
    x: 5,
    z: -12.6,
    w: 6.2,
    d: 8.3,
    oval: true
}, {
    x: 5.52,
    z: -16.9,
    r: 1.52
}, gardenTree, gardenTeaTable, poolTeaTable, ...gardenChairs.map(p => ({
    x: p.x,
    z: p.z,
    r: .39
})), {
    x: 11.75,
    z: 9.45,
    w: 2.35,
    d: 5.65
}, {
    x: 21.26,
    z: 4.55,
    w: .95,
    d: 6.8
}, {
    x: 18.8,
    z: .54,
    w: 6.28,
    d: 1.06
}, {
    x: 19.5,
    z: 1.47,
    w: 1.24,
    d: .67
}, {
    x: -16.6,
    z: -8.6,
    r: 1.37
}, {
    x: -16.15,
    z: -14.34,
    w: 4.55,
    d: .97
}, {
    x: -23.95,
    z: -12.68,
    w: .42,
    d: 1.4
}, {
    x: -23.47,
    z: -12.68,
    w: .7,
    d: .5
}, {
    x: -23.02,
    z: -10.1,
    w: .88,
    d: .57
}, {
    x: 0,
    z: 22.4,
    r: 1.5
}, {
    x: 0,
    z: 27.51,
    w: 12.3,
    d: .85
}, {
    x: -14.1,
    z: 9.84,
    w: 3.86,
    d: 1.32
}];
var beds = [];
for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
        beds.push({
            x: side * 8.28,
            z: 16.4 + i * 1.89,
            yaw: side * Math.PI / 2,
            w: 2.78,
            d: 1.38
        })
    }
for (let i = 0; i < 5; i++) beds.push({
    x: -5.25 + i * 2.52,
    z: 26.44,
    yaw: 0,
    w: 1.4,
    d: 2.46
});
for (const [i, bed] of beds.entries()) {
    const reach = (Math.abs(bed.x) > 7 ? bed.w : bed.d) * .5 + .54;
    const bedId = "bed-" + i,
        yaw = bed.yaw + Math.PI;
    for (const side of [-1, 1]) {
        const offset2 = side * .31,
            dx = Math.cos(yaw),
            dz = -Math.sin(yaw);
        stations.push({
            id: side < 0 ? bedId : bedId + "-right",
            bedId,
            room: "bedroom",
            label: "Sleep",
            place: "Bed",
            clip: "sleep",
            x: bed.x + dx * offset2,
            z: bed.z + dz * offset2,
            yaw,
            standX: bed.x - Math.sin(bed.yaw) * reach + dx * offset2,
            standZ: bed.z - Math.cos(bed.yaw) * reach + dz * offset2 - (Math.abs(bed.x) > 7 && bed.z > 25 ? .92 : 0)
        })
    }
}
blockers.push(...counterChairs.map(s => ({
    x: s.x,
    z: s.z,
    r: .33
})), ...beds, ...seats.filter(s => s.id.startsWith("sofa")).map(s => ({
    x: s.x,
    z: s.z,
    r: .62
})));
var obstacles = new Map;
var segments = new Map;
var doorCells = new Map;

function bucket(map, item, x1, z1, x2, z2) {
    for (let x = Math.floor((x1 - 1) / 4); x <= Math.floor((x2 + 1) / 4); x++)
        for (let z = Math.floor((z1 - 1) / 4); z <= Math.floor((z2 + 1) / 4); z++) {
            const key = x * 1024 + z;
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(item)
        }
}
for (const w of walls)
    if (w.axis === "x") bucket(segments, w, w.start, w.fixed, w.end, w.fixed);
    else bucket(segments, w, w.fixed, w.start, w.fixed, w.end);
for (const b of blockers) {
    const rx = b.r ? ? b.w / 2,
        rz = b.r ? ? b.d / 2;
    bucket(obstacles, b, b.x - rx, b.z - rz, b.x + rx, b.z + rz)
}
for (const d of doors) {
    const half = d.width / 2,
        dx = d.axis === "x" ? half : 0,
        dz = d.axis === "z" ? half : 0;
    bucket(doorCells, d, d.x - dx, d.z - dz, d.x + dx, d.z + dz)
}
var empty = Object.freeze([]);

function wallHit(x, z, s, radius) {
    const along = s.axis === "x" ? x : z;
    const distance3 = (s.axis === "x" ? z : x) - s.fixed;
    const endpoint = along - Math.min(s.end, Math.max(s.start, along));
    return distance3 * distance3 + endpoint * endpoint < radius * radius
}

function inDoorway(door, x, z, radius = .3) {
    const c = door.axis === "x" ? door.x : door.z;
    return wallHit(x, z, {
        axis: door.axis,
        fixed: door.axis === "x" ? door.z : door.x,
        start: c - door.width / 2,
        end: c + door.width / 2
    }, radius + .08)
}

function walkable(x, z, states = {}, radius = .29, furniture = true) {
    const cell5 = Math.floor(x / 4) * 1024 + Math.floor(z / 4);
    if (!roomAt(x, z) || (radius > .9 ? walls : segments.get(cell5) ? ? empty).some(w => wallHit(x, z, w, radius + .075))) return false;
    for (const door of radius > .9 ? doors : doorCells.get(cell5) ? ? empty) {
        if (!isDoorOpen(door, states) && inDoorway(door, x, z, radius)) return false
    }
    if (furniture)
        for (const ob of radius > .9 ? blockers : obstacles.get(cell5) ? ? empty) {
            if (ob.r) {
                if ((ob.x - x) ** 2 + (ob.z - z) ** 2 < (ob.r + radius) ** 2) return false
            } else if (ob.oval) {
                if (((x - ob.x) / (ob.w / 2 + radius)) ** 2 + ((z - ob.z) / (ob.d / 2 + radius)) ** 2 < 1) return false
            } else if (Math.abs(x - ob.x) < ob.w / 2 + radius && Math.abs(z - ob.z) < ob.d / 2 + radius) return false
        }
    return !furniture || !touchesSet(x, z, radius)
}

function cameraTravel(x, y, z, dx, dy, dz, states) {
    const length = Math.hypot(dx, dy, dz);
    if (!length) return 1;
    const n2 = Math.ceil(length / .1),
        radius = .1;

    function clear(t) {
        const px2 = x + t * dx,
            py = y + t * dy,
            pz2 = z + t * dz;
        return py > radius && walkable(px2, pz2, states, radius, false) && (py > 2.82 + radius || !closets.some(c => Math.abs(px2 - c.x) < c.w / 2 + radius && Math.abs(pz2 - c.z) < c.d / 2 + radius)) && !touchesSet(px2, pz2, radius, heightMask(py - radius, py + radius))
    }
    for (let i = 1; i <= n2; i++)
        if (!clear(i / n2)) {
            let lo = (i - 1) / n2,
                hi = i / n2;
            for (let j = 0; j < 5; j++) {
                const mid = (hi + lo) / 2;
                if (clear(mid)) lo = mid;
                else hi = mid
            }
            return lo
        }
    return 1
}

function clearWalkSegment(x, z, tx, tz, states, radius = .29) {
    const steps2 = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / .12));
    for (let i = 1; i <= steps2; i++) {
        if (!walkable(x + (tx - x) * i / steps2, z + (tz - z) * i / steps2, states, radius)) return false
    }
    return true
}
var closedDoors = Object.fromEntries(doors.map(d => [d.id, false]));
for (const seat of seats) {
    const offset2 = seat.id.startsWith("sofa-") ? .34 : 0;
    seat.sitX = seat.x + Math.sin(seat.yaw) * offset2;
    seat.sitZ = seat.z + Math.cos(seat.yaw) * offset2;
    const approaches = seat.id.startsWith("lawn-bench") ? [
        [0, .94],
        [0, 1.12],
        [.32, .98],
        [-.32, .98]
    ] : [
        [0, 1.55],
        [.35, 1.55],
        [-.35, 1.55],
        [.7, 1.55],
        [-.7, 1.55],
        [2.23, 1.42],
        [-2.23, 1.42],
        [Math.PI, 1.55]
    ];
    for (const [offset3, reach] of approaches) {
        const yaw = seat.yaw + offset3;
        const x = seat.x + Math.sin(yaw) * reach,
            z = seat.z + Math.cos(yaw) * reach;
        if (roomAt(x, z) === seat.room && walkable(x, z, closedDoors)) {
            seat.standX = x;
            seat.standZ = z;
            break
        }
    }
}

function clearStandingPoint(x, z, states = {}) {
    const room = roomAt(x, z);
    if (!room) return null;
    if (walkable(x, z, states)) return {
        x,
        z
    };
    for (let distance3 = .12; distance3 <= 6; distance3 += .12) {
        const samples = Math.ceil(2 * Math.PI * distance3 / .18);
        for (let i = 0; i < samples; i++) {
            const angle2 = 2 * Math.PI * i / samples;
            const px2 = x + distance3 * Math.sin(angle2),
                pz2 = z + distance3 * Math.cos(angle2);
            if (roomAt(px2, pz2) === room && walkable(px2, pz2, states)) return {
                x: px2,
                z: pz2
            }
        }
    }
    return null
}

function moveWithCollision(x, z, dx, dz, states = {}) {
    if (![x, z, dx, dz].every(Number.isFinite)) return {
        x,
        z
    };
    if (!walkable(x, z, states)) {
        const clear = clearStandingPoint(x, z, states);
        if (!clear) return {
            x,
            z
        };
        x = clear.x;
        z = clear.z
    }
    const n2 = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .17));
    const sx = dx / n2,
        sz = dz / n2;
    for (let i = 0; i < n2; i++) {
        if (walkable(x + sx, z + sz, states)) {
            x += sx;
            z += sz;
            continue
        }
        let lo = 0,
            hi = 1;
        for (let j = 0; j < 8; j++) {
            const t = (lo + hi) / 2;
            if (walkable(x + sx * t, z + sz * t, states)) lo = t;
            else hi = t
        }
        x += sx * lo;
        z += sz * lo;
        const rx = sx * (1 - lo),
            rz = sz * (1 - lo);
        const slideX = rx !== 0 && walkable(x + rx, z, states),
            slideZ = rz !== 0 && walkable(x, z + rz, states);
        if (slideX && (!slideZ || Math.abs(rx) >= Math.abs(rz))) x += rx;
        else if (slideZ) z += rz
    }
    return {
        x,
        z
    }
}

function closest(items, x, z, range) {
    let result = null,
        best = range * range;
    for (const item of items) {
        const d = (item.x - x) ** 2 + (item.z - z) ** 2;
        if (d < best) {
            result = item;
            best = d
        }
    }
    return result
}
var nearDoor = (x, z) => closest(doors, x, z, 2.05);

function nearbyFixture(items, x, z, range, states, occupied) {
    const room = roomAt(x, z);
    let result = null,
        best = range * range;
    for (const item of items) {
        if (item.room !== room || occupied ? .has(item.id)) continue;
        const approach = item.clip === "sleep" || item.clip === "toilet";
        const distance3 = (x - (approach ? item.standX : item.x)) ** 2 + (z - (approach ? item.standZ : item.z)) ** 2;
        if (distance3 >= best) continue;
        let reachable = false;
        if (item.sitX !== void 0) {
            const length = Math.sqrt(distance3),
                t = Math.max(0, 1 - .68 / Math.max(.01, length));
            reachable = clearWalkSegment(x, z, x + (item.x - x) * t, z + (item.z - z) * t, states, .17)
        }
        if (reachable || clearWalkSegment(x, z, item.standX ? ? item.x, item.standZ ? ? item.z, states)) {
            result = item;
            best = distance3
        }
    }
    return result
}
var nearSeat = (x, z, states, occupied) => nearbyFixture(seats, x, z, 1.9, states, occupied);

function roomTransmission(a, b, states = {}) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const pending = [
            [a, 1]
        ],
        seen = new Set([a]);
    while (pending.length) {
        const [room, factor] = pending.shift();
        for (const door of doors) {
            const other = door.a === room ? door.b : door.b === room ? door.a : null;
            if (!other || seen.has(other)) continue;
            const next = factor * (isDoorOpen(door, states) ? .86 : .2);
            if (other === b) return next;
            seen.add(other);
            pending.push([other, next])
        }
    }
    return 0
}
var activityPoints = [
    [0, 2.5],
    [-4, 2.2],
    [2.05, 6.9],
    [-4.45, 13.1],
    [3.35, 13.8],
    [9.1, 3.2],
    [1, -5],
    [-7, -6],
    [.3, -15],
    [7.7, -4.4],
    [-7.8, -17],
    [8.25, -17.2],
    [13.3, 4.3],
    [16.1, 3.25],
    [19.2, 5.4],
    [-1, 17.6],
    [4, 20.2],
    [-3.6, 24.1],
    [-12.8, -8.1],
    [-18.5, -5.1],
    [-14.1, 7.35],
    [-13.55, 2.1],
    [13, -5],
    [20, -10],
    [-2, gardenBackZ - 3],
    [3, gardenBackZ - 5],
    [-13.3, -18],
    [0, gardenBackZ - 10]
].map(([x, z]) => ({
    x,
    z,
    room: roomAt(x, z)
}));

function spawnPoint(i = 0) {
    const point = activityPoints[(i % activityPoints.length + activityPoints.length) % activityPoints.length];
    return {
        x: point.x,
        z: point.z,
        yaw: i === 0 ? -.33 : i * 2.4 % (Math.PI * 2)
    }
}
export {
    seriesPool,
    seriesGuide,
    briefingMs,
    drawMs,
    seriesLength,
    seriesLead,
    validPool,
    seriesField,
    scoreLeg,
    ceremony,
    nazarDistance,
    line,
    start,
    width,
    nazarLimit,
    nazarTurnAngle,
    advanceNazar,
    nazarView,
    nazarResults,
    toiletStation,
    toiletRiseSeconds,
    toiletPose,
    toiletSoundCue,
    closets,
    withinClosetReach,
    looks,
    lookById,
    closetAvailable,
    mapNames,
    clashPoster,
    nextClashMap,
    summitEdition,
    finishOffset,
    summitFrameTime,
    summitLevels,
    summitMaps,
    summitQuota,
    obstaclePose,
    obstacleContact,
    showdownKeys,
    bridge,
    draws,
    signalDuration,
    blackoutGrace,
    showingOwnResult,
    plazaRadius,
    studio,
    cover,
    props,
    heldClose,
    clearFraction,
    nightCycle,
    stoneSpot,
    lavaWarning,
    lavaLevel,
    lavaRocks,
    rockHeight,
    startLava,
    lavaAction,
    stepLava,
    mazeLayout,
    openFloor,
    clearLine,
    flowFrom,
    pathTo,
    monsterTypes,
    startSeek,
    seekAction,
    stepSeek,
    huntScores,
    seekResults,
    seekView,
    bounds,
    roofY,
    roofs,
    ramps,
    bridges,
    pads,
    lanes,
    steps,
    piers,
    ladders,
    galleries,
    dais,
    inside,
    bridgeState,
    bridgeAt,
    floorAt,
    blocked,
    startTag,
    tagAction,
    stepTag,
    tagView,
    tagResults,
    startCrown,
    releaseCrown,
    crownAction,
    stepCrown,
    crownView,
    crownResults,
    courtyardGrid,
    courtyardFloor,
    courtyardSolid,
    courtyardMarks,
    yard,
    docks,
    blue,
    amber,
    dockMarks,
    dockFloor,
    dockSolid,
    gridSize,
    gridOrigin,
    cell3 as cell,
    villageFloor,
    villageWall,
    villageSolid,
    practiceMarks,
    jumpVillage,
    moveVillage,
    watchState,
    laps,
    drivingOrder,
    dirtWatch,
    finishTime,
    finishDirt,
    lapLength,
    liveries,
    roadWidth,
    roadAt,
    dirtGrid,
    driveRival,
    driveDirt,
    separateKarts,
    events,
    eventIds,
    seeded,
    shuffle,
    clamp2 as clamp,
    centre2 as centre,
    floodHeight,
    beamAngle,
    movingTarget,
    makeCourse,
    spawnSpot,
    buzzerDayMs,
    newBuzzerSeason,
    scoreBuzzerCall,
    tickBuzzerSeason,
    buzzerStandings,
    gardenButton,
    deathmatchButton,
    climbButton,
    mittiCapacity,
    gameCapacity,
    pressDuration,
    contactTime,
    buttonCooldown,
    pressGap,
    canPressBuzzer,
    registerBuzzer,
    registerClimb,
    registerSeries,
    replyBuzzer,
    gardenCallView,
    buttonStroke,
    gardenBackZ,
    gymRack,
    rooms,
    doors,
    initialDoors,
    isDoorOpen,
    gardenEntranceView,
    lounge,
    counterChairs,
    lawnBenches,
    seats,
    gardenLounge,
    gardenTree,
    gardenTeaTable,
    poolTeaTable,
    gardenChairs,
    roomAt,
    wallPieces,
    stations,
    nearStation,
    blockers,
    beds,
    inDoorway,
    walkable,
    cameraTravel,
    clearWalkSegment,
    clearStandingPoint,
    moveWithCollision,
    nearDoor,
    nearSeat,
    roomTransmission,
    activityPoints,
    spawnPoint
};