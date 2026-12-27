import {
    activityPoints,
    clearWalkSegment,
    doors,
    inDoorway,
    initialDoors,
    isDoorOpen,
    moveWithCollision,
    roomAt,
    rooms,
    seats,
    stations,
    walkable
} from "./shared-W3OZNMCW.js";
var step = .5;
var open = Object.fromEntries(doors.map(d => [d.id, true]));
var graph;

function build() {
    const x0 = Math.min(...rooms.map(r => r.x1)),
        z0 = Math.min(...rooms.map(r => r.z1)),
        w = Math.ceil((Math.max(...rooms.map(r => r.x2)) - x0) / step) + 1;
    const nodes = new Map;
    for (const room of rooms)
        for (let j = Math.ceil((room.z1 - z0) / step); z0 + j * step < room.z2; j++)
            for (let i = Math.ceil((room.x1 - x0) / step); x0 + i * step < room.x2; i++) {
                const x = x0 + i * step,
                    z = z0 + j * step;
                if (walkable(x, z, open, .32)) nodes.set(j * w + i, {
                    x,
                    z,
                    id: j * w + i,
                    links: []
                })
            }
    for (const n of nodes.values())
        for (const off of [1, w, 1 + w, w - 1]) {
            const b = nodes.get(n.id + off);
            if (!b || !clearWalkSegment(n.x, n.z, b.x, b.z, open, .32)) continue;
            const gate = doors.find(d => {
                const along = d.axis === "x" ? "z" : "x",
                    across = along === "z" ? "x" : "z";
                return (n[along] - d[along]) * (b[along] - d[along]) <= 0 && Math.abs((n[across] + b[across]) / 2 - d[across]) < d.width / 2
            });
            n.links.push([b, gate]);
            b.links.push([n, gate])
        }
    const capacity = Math.max(...nodes.keys()) + 1;
    return {
        nodes,
        w,
        x0,
        z0,
        queue: new Int32Array(nodes.size),
        parent: new Int32Array(capacity)
    }
}

function warmNavigation() {
    graph ? ? = build()
}

function route(from, to, states = initialDoors, avoid) {
    warmNavigation();
    const {
        nodes,
        w,
        x0,
        z0
    } = graph;
    let blocked;
    if (avoid ? .length) {
        blocked = new Set;
        for (const a of avoid) {
            if (a.seat || a.station || a.greeting || a.sparOpponent) continue;
            const col = Math.round((a.x - x0) / step),
                row = Math.round((a.z - z0) / step);
            for (let j = row - 2; j <= row + 2; j++)
                for (let i = col - 2; i <= col + 2; i++) {
                    const id = j * w + i,
                        n = nodes.get(id);
                    if (n && (n.x - a.x) ** 2 + (n.z - a.z) ** 2 < .66 ** 2) blocked.add(id)
                }
        }
    }

    function closest(p) {
        const i = Math.round((p.x - x0) / step),
            j = Math.round((p.z - z0) / step);
        let best, dist = Infinity;
        for (let dz = -2; dz <= 2; dz++)
            for (let dx = -2; dx <= 2; dx++) {
                const n = nodes.get((j + dz) * w + i + dx);
                if (!n || blocked ? .has(n.id)) continue;
                const distance = (n.x - p.x) ** 2 + (n.z - p.z) ** 2;
                if (distance < dist && clearWalkSegment(p.x, p.z, n.x, n.z, states)) {
                    best = n;
                    dist = distance
                }
            }
        return best
    }
    const first = closest(from),
        end = closest(to);
    if (!first || !end) return [];
    const {
        queue,
        parent
    } = graph;
    parent.fill(-1);
    queue[0] = first.id;
    parent[first.id] = first.id;
    let tail = 1;
    for (let i = 0; i < tail && parent[end.id] === -1; i++) {
        const current = nodes.get(queue[i]);
        for (const [next, gate] of current.links) {
            if (parent[next.id] !== -1 || blocked ? .has(next.id) || gate && !isDoorOpen(gate, states)) continue;
            parent[next.id] = current.id;
            queue[tail++] = next.id
        }
    }
    if (parent[end.id] === -1) return [];
    const path = [];
    for (let id = end.id; id !== first.id; id = parent[id]) path.push(nodes.get(id));
    if (Math.hypot(first.x - from.x, first.z - from.z) > .02) path.push(first);
    path.reverse();
    if (walkable(to.x, to.z, states)) path.push({
        x: to.x,
        z: to.z
    });
    return path
}
var destinations = ["living", "garden", "bedroom", "kitchen", "bath", "terrace", "conference", "confession", "portraits", "smoking"];
var requestKinds = ["follow", "wait", "release", "go", "sit", "call", "cook", "dishes", "workout", "alliance", "truce"];
var kitchenSink = {
    id: "npc-dishes",
    room: "kitchen",
    x: 17.54,
    z: 1.68,
    yaw: Math.PI,
    clip: "cook"
};
var gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var waypoint = s => ({
    x: s.standX ? ? s.x,
    z: s.standZ ? ? s.z
});
var station = id => id === kitchenSink.id ? kitchenSink : stations.find(s => s.id === id);
var passages = h => {
    const open2 = { ...h.doors
    };
    for (const d of doors)
        if (!["wc", "exit-gate"].includes(d.id)) open2[d.id] = true;
    return open2
};

function face(a, b, dt) {
    const delta = Math.atan2(b.x - a.x, b.z - a.z) - a.yaw;
    a.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-11 * dt))
}

function busy(h, slot, id, a) {
    return Object.values(h.actors).some(other => other !== a && (other[slot] === id || other.order ? .[slot] === id || other.goal ? .[slot] === id))
}

function conversationalDistance(a, b, states, joined = false) {
    const room = roomAt(a.x, a.z);
    return !!room && gap(a, b) <= (joined ? 3.75 : 3.2) && (room === roomAt(b.x, b.z) || !!(joined && states && clearWalkSegment(a.x, a.z, b.x, b.z, states)))
}

function routeTo(from, point, open2) {
    if (!walkable(point.x, point.z, open2)) return [];
    if (clearWalkSegment(from.x, from.z, point.x, point.z, open2)) return [point];
    const path = route(from, point, open2),
        smooth = [];
    let prev = from;
    for (let i = 0; i < path.length; i++) {
        let j = Math.min(i + 5, path.length - 1);
        while (j > i && !clearWalkSegment(prev.x, prev.z, path[j].x, path[j].z, open2, .3)) j--;
        const {
            x,
            z
        } = path[j];
        smooth.push({
            x,
            z
        });
        prev = path[j];
        i = j
    }
    return smooth
}

function meetPoint(a, leader, open2) {
    const yaw = Math.atan2(a.x - leader.x, a.z - leader.z);
    for (const offset of [0, .65, -.65, 1.3, -1.3, Math.PI]) {
        const p = {
            x: leader.x + Math.sin(yaw + offset) * 1.18,
            z: leader.z + Math.cos(yaw + offset) * 1.18
        };
        if (roomAt(p.x, p.z) === roomAt(leader.x, leader.z) && walkable(p.x, p.z, open2) && clearWalkSegment(p.x, p.z, leader.x, leader.z, open2)) return p
    }
    return {
        x: leader.x,
        z: leader.z
    }
}

function standPoint(a) {
    const point = a.seat ? seats.find(s => s.id === a.seat) : a.station ? station(a.station) : null;
    return point ? waypoint(point) : {
        x: a.x,
        z: a.z
    }
}

function cancelOrder(a) {
    if (!a ? .order) return;
    if (a.order.arrived && (a.seat || a.station)) {
        Object.assign(a, standPoint(a), {
            seat: null,
            station: null,
            activityTime: 0,
            npcActivity: 0
        })
    }
    delete a.order;
    a.speed = 0;
    a.aim = null;
    a.path = [];
    a.goal = null;
    a.timer = 2
}

function isUnavailable(a) {
    return !a || a.sparOpponent || a.greeting || a.playerTurn || a.sceneHold || a.moveTime > 0 || a.bedtime || a.closet || a.replyTime > 0 || a.station ? .startsWith("bed-")
}

function askHouse(h, owner, actor, request) {
    const {
        kind,
        room,
        who
    } = request;
    if (!requestKinds.includes(kind) || h.season || h.houseRound) return "unavailable";
    const leader = h.actors[owner],
        npc = h.actors[actor],
        players = [...h.players.values()];
    const player = players.find(p => p.actor === owner && p.online);
    if (!player || !leader || !npc || players.some(p => p.actor === actor) || gap(leader, npc) > 3.2 || !conversationalDistance(leader, npc, h.doors, true)) return "away";
    const a = kind === "call" ? h.actors[who] : npc;
    if (!a || !Object.hasOwn(h.actors, a.id) || players.some(p => p.actor === a.id)) return "human";
    if (kind === "call" && (who === actor || a.voiceFocus || a.order || a.answerIn > 0)) return "busy";
    if (a.order && a.order.owner !== owner) return "busy";
    if (kind === "release") {
        cancelOrder(a);
        return "released"
    }
    if (isUnavailable(a) || a.station && !a.order || kind === "call" && isUnavailable(npc)) return "busy";
    if (kind === "alliance" || kind === "truce") return "accepted";
    if (kind === "go" && !destinations.includes(room)) return "unavailable";
    const open2 = passages(h),
        from = standPoint(a);
    const order = {
        owner,
        player: player.id,
        kind,
        remaining: kind === "follow" ? 90 : kind === "wait" ? 35 : 65,
        delay: kind === "follow" || kind === "wait" ? 0 : 1.8,
        refresh: 0,
        stuck: 0,
        path: []
    };
    let choices;
    if (kind === "sit") {
        const base = seats.find(s => s.id === leader.seat) ? ? leader;
        choices = seats.filter(s => Number.isFinite(s.standX) && s.room === roomAt(leader.x, leader.z) && !busy(h, "seat", s.id, a)).sort((l, r) => gap(l, base) - gap(r, base)).map(s => ({
            point: waypoint(s),
            seat: s.id
        }))
    } else if (kind === "go") {
        choices = activityPoints.filter(p => p.room === room).map(point => ({
            point
        })).sort((l, r) => gap(l.point, from) - gap(r.point, from))
    } else if (["cook", "dishes", "workout"].includes(kind)) {
        const ids = kind === "workout" ? ["mat", "belt"] : kind === "cook" ? ["stove"] : ["npc-dishes"];
        choices = ids.filter(id => !busy(h, "station", id, a)).map(id => ({
            station: id,
            point: waypoint(station(id))
        }))
    } else if (kind === "call" || kind === "follow") {
        choices = [{
            point: meetPoint(from, standPoint(leader), open2)
        }]
    }
    if (choices) {
        if (!choices.length) return kind === "sit" ? "noSeat" : "busy";
        for (const choice of choices) {
            const path = routeTo(from, choice.point, open2);
            if (path.length) {
                Object.assign(order, choice, {
                    path
                });
                break
            }
        }
        if (!order.path.length) return "blocked"
    }
    Object.assign(a, from, {
        order,
        seat: null,
        station: null,
        activityTime: 0,
        npcActivity: 0,
        speed: 0,
        aim: null,
        goal: null,
        path: [],
        socialWait: 0,
        answerIn: 0
    });
    return "accepted"
}

function tickOrder(h, a, owners, dt) {
    const o = a.order,
        leader = h.actors[o.owner],
        p = owners.get(o.owner);
    if (!(dt > 0)) return true;
    if (owners.has(a.id) || !leader || !p ? .online || p.deathmatch || p.id !== o.player || p.waiting || h.season || h.houseRound || h.gardenCall ? .arena ? .players ? .has(p.id) || a.bedtime || a.sparOpponent || a.greeting || a.moveTime > 0 || (o.remaining -= dt) <= 0) {
        cancelOrder(a);
        return false
    }
    if (o.arrived) {
        a.speed = 0;
        if (a.station) {
            a.npcActivity = Math.max(0, a.npcActivity - dt);
            a.activityTime += dt;
            if (o.kind === "cook" && !o.served && a.activityTime >= 6) {
                o.served = true;
                a.meals = (a.meals || 0) + 1;
                a.lastMealAt = h.houseTime ? ? 0
            }
        }
        if (o.kind === "call") face(a, leader, dt);
        return true
    }
    if ((o.delay -= dt) > 0 || o.kind === "wait") {
        a.speed = 0;
        face(a, leader, dt);
        return true
    }
    if (o.seat && busy(h, "seat", o.seat, a) || o.station && busy(h, "station", o.station, a)) {
        cancelOrder(a);
        return false
    }
    const tracking = o.kind === "follow" || o.kind === "call",
        destination = tracking ? standPoint(leader) : leader,
        distance = gap(a, destination);
    o.refresh -= dt;
    const direct = tracking && distance < 6 && roomAt(a.x, a.z) === roomAt(destination.x, destination.z) && clearWalkSegment(a.x, a.z, destination.x, destination.z, h.doors);
    let goal, speed = 1.85;
    if (direct) {
        o.path = [];
        o.stuck = 0;
        o.refresh = 0;
        const slack = distance - 1.28;
        if (slack < (a.speed > .05 ? .045 : .12) || o.kind === "call" && distance < 1.55) {
            a.speed = 0;
            face(a, leader, dt);
            if (o.kind === "call") {
                o.arrived = true;
                o.remaining = 16
            }
            return true
        }
        goal = destination;
        speed = Math.min(4.15, 4 * slack, slack / dt)
    } else {
        if (tracking) {
            speed = Math.min(4.15, 1.65 + Math.max(0, distance - 1.6) * 1.35);
            if (o.refresh <= 0 && (!o.path.length || !o.last || gap(destination, o.last) > .45)) {
                const open2 = passages(h);
                o.point = meetPoint(a, destination, open2);
                o.path = routeTo(a, o.point, open2);
                o.last = destination;
                o.refresh = .32
            }
        }
        if (!o.path.length) {
            a.speed = 0;
            if ((o.stuck += dt) > 3) {
                cancelOrder(a);
                return false
            }
            if (o.refresh <= 0) {
                o.path = routeTo(a, o.point, passages(h));
                o.refresh = .5
            }
            return true
        }
        goal = o.path[0]
    }
    if (!direct)
        for (const door of doors) {
            if (door.id === "wc" || door.id === "exit-gate" || h.doors[door.id] || gap(a, door) > 2.2) continue;
            if (inDoorway(door, goal.x, goal.z, .55) || inDoorway(door, a.x, a.z, .95)) h.doors[door.id] = true
        }
    const d = gap(a, goal);
    const step2 = Math.min(1, Math.min(speed, a.speed + 12 * dt) * dt / Math.max(.001, d));
    const next = moveWithCollision(a.x, a.z, (goal.x - a.x) * step2, (goal.z - a.z) * step2, h.doors);
    const moved = gap(a, next);
    if (moved > 1e-4) face(a, next, dt);
    a.speed = moved / dt;
    a.x = next.x;
    a.z = next.z;
    if (direct) return true;
    if (gap(a, goal) > .055) {
        if (moved < .001) {
            o.stuck += dt;
            if (o.stuck > 2) {
                cancelOrder(a);
                return false
            }
            if (o.refresh <= 0) {
                o.path = routeTo(a, o.point, passages(h));
                o.refresh = .5
            }
        } else o.stuck = 0;
        return true
    }
    o.path.shift();
    if (o.path.length || tracking) return true;
    o.arrived = true;
    o.remaining = 12;
    a.speed = 0;
    if (o.seat) {
        const s = seats.find(s2 => s2.id === o.seat);
        Object.assign(a, {
            seat: s.id,
            x: s.sitX,
            z: s.sitZ,
            yaw: s.yaw,
            timer: 24
        });
        o.remaining = 22
    } else if (o.station) {
        const s = station(o.station);
        Object.assign(a, {
            station: s.id,
            x: s.x,
            z: s.z,
            yaw: s.yaw,
            npcActivity: 12,
            activityTime: 0
        })
    }
    return true
}
export {
    warmNavigation,
    route,
    kitchenSink,
    conversationalDistance,
    askHouse,
    tickOrder
};