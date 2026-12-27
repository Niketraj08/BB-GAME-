import {
    gardenBackZ
} from "./shared-W3OZNMCW.js";
var stepFile = "kaal-steps-22a57f88a692.wav";
var stepLengths = [294, 290, 284, 249, 300, 255, 250, 251, 258, 295, 368];

function splitHouseSteps(ctx, bank) {
    const pcm = bank.getChannelData(0),
        hz = bank.sampleRate;
    const duration = stepLengths.reduce((sum, n) => sum + n, 0);
    if (bank.numberOfChannels !== 1 || Math.abs(pcm.length - hz * duration / 1e3) > 2) throw Error("Invalid footstep recording");
    let start = 0,
        ms = 0;
    return stepLengths.map(length => {
        ms += length;
        const end = ms === duration ? pcm.length : Math.round(ms * hz / 1e3);
        const clip = ctx.createBuffer(1, end - start, hz);
        clip.copyToChannel(pcm.subarray(start, end), 0);
        start = end;
        return clip
    })
}

function stepVariant(previous) {
    const count = stepLengths.length - 1;
    if (previous == null) return Math.floor(Math.random() * count);
    return (previous + 1 + Math.floor(Math.random() * (count - 1))) % count
}
var contacts = {
    walk: [
        [5, 36, 67, 99, 130, 161, 192, 223, 256],
        [20, 51, 83, 114, 145, 176, 208, 239, 271]
    ],
    run: [
        [8, 29, 49],
        [17, 40, 59]
    ],
    crouchWalk: [
        [14, 28, 41, 54, 67],
        [7, 21, 34, 47, 58]
    ]
};

function heelContact(state, gait, clock, clip) {
    const previous = state.footClock;
    const changed = state.footGait !== gait;
    state.footGait = gait;
    state.footClock = clock;
    if (!gait || changed || previous === void 0 || clock === previous) return null;
    const frames = clip.frames - 1;
    const direction = clock > previous ? 1 : -1;
    const now = direction * clock / clip.duration * frames,
        before = direction * previous / clip.duration * frames;
    let side = null,
        latest = before;
    for (const [i, markers] of contacts[gait].entries()) {
        for (const marker of markers) {
            const mark = direction * marker;
            const contact = mark + Math.floor((now - mark) / frames) * frames;
            if (contact > latest && contact <= now) {
                latest = contact;
                side = i
            }
        }
    }
    return side
}
var surfaces = ["carpet", "concrete", "grass", "wood"];

function surfaceAt(room, x, z) {
    if (room === "portraits") return "wood";
    if (room === "kitchen" || room === "bath" || room === "wc" || room === "confession") return "concrete";
    if (room === "terrace") {
        const slab = Math.round((gardenBackZ - .65 - z) / .9);
        if (slab >= 0 && slab < 7 && Math.abs(x) <= 1.64 && Math.abs(z - gardenBackZ + .65 + slab * .9) <= .39) return "concrete";
        return "grass"
    }
    if (room === "garden" || room === "exit") return "grass";
    return "carpet"
}
export {
    stepFile,
    splitHouseSteps,
    stepVariant,
    heelContact,
    surfaces,
    surfaceAt
};