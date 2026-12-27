import {
    tabStore
} from "./shared-IP4JDAJU.js";
var entryKey = "bb20-arena-entry-v1";

function forgetEntry() {
    tabStore.removeItem(entryKey)
}

function rememberEntry(seat, retried = false, now = Date.now()) {
    if (!seat) return;
    const {
        code,
        id,
        actor
    } = seat;
    tabStore.setItem(entryKey, JSON.stringify({
        code,
        id,
        actor,
        retried,
        at: now
    }))
}

function recoverEntry(seat, now = Date.now()) {
    const hint = tabStore.json(entryKey, null);
    if (!hint) return null;
    if (!seat ? .code || !seat.id || !seat.actor || hint.code !== seat.code || hint.actor !== seat.actor || hint.id !== seat.id || !Number.isFinite(hint.at) || now < hint.at || now - hint.at > 18e4) {
        forgetEntry();
        return null
    }
    rememberEntry(seat, true, hint.at);
    return hint.retried ? "manual" : "auto"
}
var poster;

function prepareEntrance() {
    if (!document.querySelector("link[data-dm]")) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "/deathmatch/arena.css";
        link.dataset.dm = "";
        document.head.append(link)
    }
    if (!poster) {
        const small = matchMedia("(max-width: 1100px)").matches || navigator.connection ? .saveData;
        poster = new Image;
        poster.className = "dm-art";
        poster.alt = "";
        poster.decoding = "async";
        poster.draggable = false;
        poster.onerror = () => {
            poster ? .remove();
            poster = null
        };
        poster.src = "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/deathmatch/345e8302d28eb29e/khooni-darinda" + (small ? "-small" : "") + ".webp"
    }
    return poster
}
var letters = {
    K: "M0 0H21V39L40 0H63L38 47L65 100H41L21 57V100H0Z",
    H: "M0 0H21V39H40V0H61V100H40V59H21V100H0Z",
    O: "M12 0H49L61 12V88L49 100H12L0 88V12ZM21 20V80L24 83H37L40 80V20L37 17H24Z",
    N: "M0 0H22L43 55L41 0H61V100H40L18 44L20 100H0Z",
    I: "M0 0H21V100H0Z",
    D: "M0 0H45L61 16V84L45 100H0ZM21 18V82H34L40 76V24L34 18Z",
    A: "M-2 100L17 0H48L67 100H45L42 81H22L19 100ZM25 64H39L32 17Z",
    R: "M0 0H49L60 11V50L50 60L65 100H42L30 63H21V100H0ZM21 17V46H36L39 43V20L36 17Z"
};

function row(word) {
    let x = 0;
    return [...word].map(ch => {
        const path = '<path transform="translate(' + x + ' 0)" d="' + letters[ch] + '"/>';
        x += ch === "I" ? 28 : ch === "A" ? 71 : 68;
        return path
    }).join("")
}
var title = '<svg viewBox="0 0 497 220" aria-hidden="true" fill-rule="evenodd"><defs><linearGradient id="kd-silver" x2=".13" y2="1"><stop stop-color="#ffdfa6"/><stop offset=".23" stop-color="#fff8e7"/><stop offset=".65" stop-color="#fffce9"/><stop offset="1" stop-color="#cda770"/></linearGradient><linearGradient id="kd-gold" x2=".12" y2="1"><stop stop-color="#fff3b8"/><stop offset=".22" stop-color="#ffdb7d"/><stop offset=".57" stop-color="#ffae2c"/><stop offset=".91" stop-color="#e76b0a"/><stop offset="1" stop-color="#ffaf30"/></linearGradient><g id="kd-top">' + row("KHOONI") + '</g><g id="kd-bottom">' + row("DARINDA") + '</g></defs><g transform="translate(39 2) skewX(-10)"><g transform="scale(1.22 1)"><g class="dm-word"><use href="#kd-top" y="3.6" fill="#925527"/><use href="#kd-top" fill="url(#kd-silver)" stroke="#ffffdc" stroke-width=".65"/></g></g><g transform="translate(0 110) scale(1.048 1)"><g class="dm-word dm-gold"><use href="#kd-bottom" y="4" fill="#752404"/><use href="#kd-bottom" fill="url(#kd-gold)" stroke="#ffce78" stroke-width=".7"/></g></g></g></svg>';

function entrance(modal, signal) {
    const art = prepareEntrance();
    const screen = document.createElement("div");
    screen.className = "dm-load";
    screen.tabIndex = -1;
    screen.autofocus = true;
    screen.innerHTML = '<div class="dm-coals" aria-hidden="true"><i></i><i></i></div><div class="dm-claws" aria-hidden="true"><i></i><i></i><i></i></div><div class="dm-poster"><div class="dm-eyebrow"><svg viewBox="0 0 44 32" aria-hidden="true"><path d="M1 4l11 8L22 0l10 12 11-8-5 20H6zm5 23h32v4H6z"/></svg>Vijaya <i></i> Free for all</div><h1 aria-label="Khooni Darinda">' + title + '</h1><div class="dm-rule" aria-hidden="true"><i></i></div><p>Hold the longest streak. <b>Claim the crown.</b></p></div><div class="dm-loading"><div class="dm-line"><span role="status">Entering Vijaya</span><strong>0%</strong></div><div class="dm-progress"><i></i></div><div class="dm-keys"><span><b>WASD</b> Move</span><span><b>Space</b> Jump</span><span><b>RMB</b> Aim</span><span><b>R</b> Reload</span><span><b>1 / 2</b> Equip</span><span><b>Tab</b> Scores</span><span><b>Esc</b> Settings</span></div><div class="dm-mobile dm-fingers">Move with stick \xB7 Swipe to look \xB7 Drag fire to aim</div></div><div class="dm-strike" aria-hidden="true"></div>';
    screen.prepend(art);
    signal.addEventListener("abort", () => art.remove(), {
        once: true
    });
    modal.prepend(screen);
    const bar = screen.querySelector(".dm-progress i"),
        label = screen.querySelector("[role=status]"),
        value = screen.querySelector("strong");
    let last = 0,
        waiting = true;
    return {
        get waiting() {
            return waiting
        },
        status(text) {
            label.textContent = text
        },
        reset() {
            last = 0;
            bar.style.transform = "scaleX(0)";
            label.textContent = "Entering Vijaya";
            value.textContent = "0%";
            screen.focus({
                preventScroll: true
            })
        },
        progress(percent, stage) {
            const count = Math.max(last, Math.min(100, Math.round(percent)));
            if (count === last) return;
            last = count;
            bar.style.transform = "scaleX(" + count / 100 + ")";
            value.textContent = count + "%";
            const text = count < 20 ? "Opening the arena" : count >= 95 ? "Finding a safe entrance" : count === 60 ? "Preparing the arena" : count === 74 ? "Equipping fighters" : stage;
            if (label.textContent !== text) label.textContent = text
        },
        reveal() {
            waiting = false;
            screen.inert = true;
            screen.style.pointerEvents = "none";
            if (matchMedia("(prefers-reduced-motion: reduce)").matches || !screen.animate) {
                screen.remove();
                return
            }
            const fade = screen.animate([{
                opacity: 1
            }, {
                opacity: 0
            }], {
                duration: 135,
                easing: "ease-out",
                fill: "forwards"
            });
            fade.onfinish = fade.oncancel = () => screen.remove()
        }
    }
}
var kits = Object.fromEntries([
    ["kanika", "Switchboard", "Swap your next station with a teammate.", "Less endurance on relay legs."],
    ["aasif", "Understudy", "Borrow a rival\u2019s appearance and label for 15 seconds.", "Task actions immediately end the disguise."],
    ["qazi", "Floor Is Yours", "Bring two contribution receipts to the floor during deliberation.", "Less stamina on obstacle routes."],
    ["isha", "One More Take", "Recover a missed performance cue and replay it.", "No logic bonus."],
    ["aamrapali", "Encore", "Recover a missed ensemble beat for each teammate who answers your cue.", "Solo precision recovers only one slip."],
    ["rohed", "Message Relay", "Send your complete clue to a teammate in another room.", "No physical bonus."],
    ["love", "Audience Pulse", "See the current vote tally and change your ballot once.", "No benefit in physical trials."],
    ["mary", "Second Wind", "Refill stamina and carry a heavy load at full speed for one leg.", "No voting bonus."],
    ["yung", "Set the Tempo", "Give teammates a more forgiving beat window.", "Half effect during precision work."],
    ["scout", "IGL Read", "Show a teammate your next checkpoint and the route to it.", "No performance bonus."],
    ["arishfa", "On Record", "Publish a verified contestant receipt before voting closes.", "No strength bonus."],
    ["gullu", "Double or Nothing", "Stake two tokens on finishing in the top half of this task.", "Lose both staked tokens on a miss."],
    ["aman", "Body Double", "Perform a teammate\u2019s next stage cue at your station.", "No endurance bonus."],
    ["uditi", "Steady Frame", "Slow the placement guide for your next precision attempt.", "No strength or stamina boost."],
    ["rhiti", "Find the Beat", "Replay a sound code at half speed, with visible pulses.", "No visual-memory advantage."],
    ["mahhi", "Call Sheet", "Assign stations to your team. Every member must complete their role for the bonus.", "An unfilled role cancels the bonus."],
    ["manish", "Read Ahead", "Privately learn the next task family before committing to a partner.", "No reaction bonus."],
    ["nakul", "Go Live", "Ask the house which of two real receipts to publish.", "The minimap reveals your position while the poll runs."]
].map(([id, name, move, weak]) => [id, {
    name,
    move,
    weak
}]));
var sites = {
    kitchen: {
        x: 16,
        z: 5,
        name: "Kitchen order board"
    },
    pantry: {
        x: 15,
        z: 3,
        name: "Kitchen prep bench"
    },
    crates: {
        x: -4,
        z: -5,
        name: "Garden crates"
    },
    gate: {
        x: -6,
        z: -2,
        name: "Garden handoff"
    },
    stage: {
        x: 3,
        z: 10,
        name: "Living room stage"
    },
    counter: {
        x: 8,
        z: 5,
        name: "Serving counter"
    },
    hall: {
        x: 13,
        z: -5,
        name: "Conference desk"
    },
    lawn: {
        x: -2,
        z: -11,
        name: "Garden relay"
    }
};
var symbols = ["Ring", "Star", "Key", "Eye"];

function timingNeedle(now, start, period) {
    return (1 - Math.cos(Math.max(0, now - start) / period * Math.PI * 2)) / 2
}
export {
    forgetEntry,
    rememberEntry,
    recoverEntry,
    prepareEntrance,
    entrance,
    kits,
    sites,
    symbols,
    timingNeedle
};