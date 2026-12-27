import {
    holdButton,
    touchButtons
} from "./shared-V2PKBDPF.js";
import {
    entrance,
    forgetEntry,
    kits,
    recoverEntry,
    rememberEntry,
    symbols,
    timingNeedle
} from "./shared-K23NV7Q6.js";
import {
    arenaLook,
    circuitControls,
    circuitReplay,
    mountLoadingScreen,
    mountVillageHud,
    yieldDuringLoad
} from "./shared-FOIWSRKD.js";
import {
    signatures
} from "./shared-G7HTE7IT.js";
import {
    conversationalDistance
} from "./shared-F6JS67UG.js";
import {
    activeGames,
    briefs,
    kits as kits2,
    mainBriefs,
    quickMenu
} from "./shared-F732SKIS.js";
import {
    HouseVoice,
    editIcon,
    editName,
    editRoom,
    gameplaySamples,
    observeActivity,
    sampleBank
} from "./shared-DU7JPPXB.js";
import {
    countSignal,
    houseActions,
    micError,
    micSignals,
    playbackSignals
} from "./shared-3TUI4JOU.js";
import {
    surfaces
} from "./shared-N37QLRU7.js";
import {
    blackoutGrace,
    bridge,
    bridgeState,
    bridges,
    clashPoster,
    clearFraction,
    clearLine,
    dirtWatch,
    drawMs,
    draws,
    drivingOrder,
    events,
    finishTime,
    flowFrom,
    heldClose,
    inside,
    lapLength,
    laps,
    line,
    looks,
    makeCourse,
    mapNames,
    mazeLayout,
    pathTo,
    props,
    roadAt,
    roofY,
    roomAt,
    seriesGuide,
    showingOwnResult,
    signalDuration,
    stoneSpot,
    summitLevels,
    summitMaps,
    validPool,
    watchState
} from "./shared-W3OZNMCW.js";
import "./shared-LIYWMWTJ.js";
import {
    choiceForKey,
    enterFullscreen,
    faceForKey,
    immersiveDisplay,
    matchesKey,
    mountGameplayDisplay,
    reservedChord,
    setPhoneOrientation,
    settings,
    shortcut,
    showSettings,
    touchDisplay
} from "./shared-GUQHMXAD.js";
import {
    effectsBus,
    gameMix,
    missingMic,
    openMicrophone
} from "./shared-RXQK6WWH.js";
import {
    deviceStore,
    tabStore
} from "./shared-IP4JDAJU.js";
import {
    facePresets
} from "./shared-JOPXZGWY.js";
import {
    cast,
    dialogueName,
    dialogueText
} from "./shared-B3HP46EI.js";
var portraits = new Map(cast.map(c => [c.id, c.id === "scout" ? "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/cast/scout-quick-match.jpg" : c.portrait]));
var $ = id => document.getElementById(id);
var escape = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
var status = f => ({
    menu: "On the home screen",
    solo: "Exploring solo",
    queue: "Finding a match",
    house: "In a house",
    match: "Playing " + (briefs[f.game] ? .name ? ? "a match"),
    offline: "Offline"
})[f.status];
var portrait = user => portraits.get(user.avatar) ? ? portraits.get("scout");
var favourites = new Map(cast.map(c => [c.id, c.id === "scout" ? "Scout \xB7 Tanmay Singh" : c.id === "gullu" ? "Gullu \xB7 Kushal Tanwar" : c.name]));
var guestPortrait = () => [deviceStore.getItem("bb20-guest-avatar"), deviceStore.getItem("bb20-quick-actor"), "scout"].find(id => portraits.has(id));

function portraitPicker(selected, compact = false) {
    const name3 = escape(favourites.get(selected));
    const grid = '<fieldset class="portrait-picker"><legend>Favourite contestant</legend>' + cast.map(c => '<label title="' + escape(favourites.get(c.id)) + '"><input name="avatar" type="radio" value="' + c.id + '" aria-label="' + escape(favourites.get(c.id)) + '" ' + (selected === c.id ? "checked" : "") + '><img alt="" src="' + portraits.get(c.id) + '"></label>').join("") + "</fieldset>";
    if (compact) return '<details class="favourite-choice"><summary><img class="favourite-preview" src="' + portraits.get(selected) + '" alt=""><span>Favourite contestant<b data-favourite-name>' + name3 + '</b></span><i aria-hidden="true"></i></summary>' + grid + "</details>";
    return '<div class="favourite-edit"><div class="favourite-caption"><span>Favourite contestant</span><strong data-favourite-name aria-live="polite">' + name3 + "</strong></div>" + grid + "</div>"
}

function bindPortraitPicker(form) {
    const grid = form.querySelector(".portrait-picker");
    if (!grid) return;
    const details = grid.closest("details"),
        summary = details ? .querySelector("summary");
    const preview = details ? .querySelector("img.favourite-preview") ? ? $("social-art");
    const label3 = form.querySelector("[data-favourite-name]");
    grid.onchange = () => {
        const id = form.elements.avatar.value;
        preview.src = portraits.get(id);
        label3.textContent = favourites.get(id)
    };
    if (!details) return;
    const collapse = () => {
        details.open = false;
        summary.focus({
            preventScroll: true
        });
        summary.scrollIntoView({
            block: "nearest"
        })
    };
    details.ontoggle = () => {
        if (details.open) details.scrollIntoView({
            block: "nearest"
        })
    };
    grid.onclick = e => {
        if (e.target.matches("input") && e.detail > 0) collapse()
    };
    grid.onkeydown = e => {
        if (e.key === "Enter" || e.key === "Escape") {
            e.preventDefault();
            collapse()
        }
    }
}
var action = (key, label3, h = "", accent = "") => '<button type="button" data-action="' + key + '" data-user="' + h + '" class="friend-action ' + accent + '">' + label3 + "</button>";
async function request(op = "", data = {}, timeout = op ? 14e3 : 6e3) {
    const res = await fetch("/api/social" + (op ? "/" + op : ""), {
        cache: "no-store",
        signal: AbortSignal.timeout(timeout),
        ...op ? {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        } : {}
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) throw Object.assign(new Error(body ? .error || "Could not reach the player service."), {
        status: res.status
    });
    return body
}
var googleLoader;
async function googleButton(place, link, submit) {
    if (!googleLoader) googleLoader = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.onload = resolve;
        script.onerror = () => {
            googleLoader = null;
            reject(new Error("Google unavailable"))
        };
        document.head.appendChild(script)
    });
    await googleLoader;
    if (!place.isConnected) return;
    const {
        clientId,
        nonce
    } = await request("google-start");
    if (!place.isConnected) return;
    const sdk = window.google.accounts.id;
    sdk.initialize({
        client_id: clientId,
        nonce,
        auto_select: false,
        callback: ({
            credential
        }) => {
            if (place.isConnected && $("dialog").open) submit(credential)
        }
    });
    const slot = document.createElement("div");
    slot.className = "google-control";
    place.replaceChildren(slot);
    const text2 = link ? "continue_with" : place.closest("[data-page=register]") ? "signup_with" : "signin_with";
    let lastWidth = 0;
    const draw = () => {
        if (!slot.isConnected || !$("dialog").open) {
            observer.disconnect();
            return
        }
        const width = Math.min(400, slot.clientWidth);
        if (!width || width === lastWidth) return;
        lastWidth = width;
        slot.replaceChildren();
        sdk.renderButton(slot, {
            type: "standard",
            theme: "filled_black",
            size: "large",
            shape: "rectangular",
            logo_alignment: "center",
            text: text2,
            width
        })
    };
    const observer = new ResizeObserver(draw);
    observer.observe(slot);
    draw()
}

function createFriends({
    modal: modal2,
    back: back2,
    notify: notify2,
    roomCode,
    onLogin,
    createAndInvite,
    join
}) {
    let state = {
            me: null
        },
        page = "",
        focusUser = "",
        pending = false,
        latest = 0,
        timer, ready = false,
        returnTo = "profile";
    let retryDelay = 1e3;
    const dialog = $("dialog");
    const active2 = () => dialog.open && dialog.dataset.screen === "friends";
    const notices2 = () => state.me ? state.inbox.length + state.incoming.length : 0;

    function title() {
        const u = state.me;
        $("home-name").textContent = u ? .name || "Sign in";
        $("home-handle").textContent = u ? "@" + u.handle : deviceStore.getItem("bb20-name") || "Guest player";
        const avatar = u ? .avatar ? ? guestPortrait();
        $("home-avatar").src = portraits.get(avatar);
        $("home-avatar").title = favourites.get(avatar);
        $("home-profile").setAttribute("aria-label", u ? "My profile, " + u.name : "Sign in");
        const count = notices2(),
            badge2 = $("friend-count");
        badge2.hidden = !count;
        badge2.textContent = count > 9 ? "9+" : String(count);
        $("home-friends").setAttribute("aria-label", count ? "Friends, " + count + " new" : "Friends");
        if ($("friends-menu")) $("friends-menu").textContent = "Friends" + (count ? "  \xB7  " + count : "");
        if ($("friends-inbox")) $("friends-inbox").textContent = "Inbox" + (count ? "  " + count : "")
    }

    function setState(next, announce = false) {
        const old = state;
        state = next;
        if (announce && next.me && next.me.handle === old.me ? .handle) {
            const invite2 = next.inbox.find(i => !old.inbox.some(x => x.from === i.from));
            const added = next.incoming.find(f => !old.incoming.some(x => x.handle === f.handle));
            if (invite2 || added) {
                const text2 = invite2 ? "House invite from @" + invite2.from : "Friend request from @" + added.handle;
                if (active2()) feedback(text2 + " \xB7 Inbox");
                else notify2(text2 + " \xB7 Friends \u2192 Inbox")
            }
        }
        title();
        if (old.me ? .handle !== next.me ? .handle && ready) onLogin();
        ready = true
    }

    function feedback(msg = "", error = false, retrying = false) {
        if (!active2()) return;
        const note = $("social-note");
        note.textContent = msg;
        note.classList.toggle("bad", error);
        note.toggleAttribute("data-retrying", retrying)
    }

    function scheduleRefresh(delay2) {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (!document.hidden && (active2() || state.me || !$("entry").hidden)) void refresh()
        }, delay2)
    }

    function refreshSoon() {
        scheduleRefresh(160)
    }
    async function refresh(initial = false) {
        clearTimeout(timer);
        if (pending) {
            refreshSoon();
            return
        }
        const rev = ++latest;
        let next;
        try {
            next = await request("", {}, initial ? 2500 : 6e3);
            if (!Object.hasOwn(next, "me") || typeof next.google !== "boolean") throw Error("Invalid account response")
        } catch (error) {
            if (rev !== latest) return;
            if (error.status === 403 || error.status === 404) {
                feedback(error.status === 403 ? error.message : "Accounts are unavailable on this server.", true);
                return
            }
            const delay2 = error.status === 429 ? 6e4 : retryDelay;
            retryDelay = Math.min(3e4, retryDelay * 2);
            if (active2()) {
                const note = $("social-note");
                if (!note.textContent || note.hasAttribute("data-retrying")) feedback("Reconnecting to accounts\u2026", true, true)
            }
            scheduleRefresh(delay2);
            return
        }
        if (rev !== latest) return;
        retryDelay = 1e3;
        const changed = state.me ? .handle !== next.me ? .handle;
        if (active2() && $("social-note").hasAttribute("data-retrying")) feedback();
        setState(next, true);
        if (!active2()) return;
        if (changed && next.me && returnTo === "chat" && afterLogin) {
            const resume = afterLogin;
            afterLogin = null;
            resume()
        } else if (changed) screen2(next.me ? returnTo : "signin");
        else if (page === "friends" || page === "inbox") rows();
        else if (!next.me && next.google && $("google-signin") ? .hidden) startGoogle(false)
    }

    function screen2(view) {
        page = view;
        focusUser = "";
        const u = state.me,
            editing = view === "profile",
            inRoom = !!roomCode();
        const tabs = u ? [
            ["friends", "Friends"],
            ["inbox", "Inbox"], ...!inRoom ? [
                ["profile", "Profile"]
            ] : []
        ] : [
            ["signin", "Sign in"],
            ["register", "Create account"]
        ];
        const nav = tabs.map(([key, label3]) => '<button type="button" data-view="' + key + '"' + (key === "inbox" ? ' id="friends-inbox"' : "") + (key === view ? ' aria-current="page"' : "") + ">" + label3 + "</button>").join("");
        let body;
        if (!u) {
            const register = view === "register",
                guest = view === "guest",
                google = view === "google";
            body = '<div class="room-content auth-content"><div class="social-heading"><span class="social-kicker">' + (guest ? "Play without an account" : returnTo === "friends" ? "Play with friends" : returnTo === "chat" ? "House chat" : "Player account") + "</span><h2>" + (google ? "Choose username" : register ? "Create account" : guest ? "Guest name" : "Sign in") + "</h2></div>" + (guest ? "" : google ? "<p>Pick the name your friends will use to find you.</p>" : returnTo === "chat" ? "<p>Sign in or create an account to post. Your draft stays in chat.</p>" : "<p>See who\u2019s online and invite friends to your house.</p>") + (!guest && !google ? '<div id="google-signin" hidden></div><div class="auth-divider">or</div>' : "") + '<form id="social-auth">' + (guest ? '<div class="room-field"><label for="guest-name">Player name</label><input id="guest-name" name="guest" maxlength="28" autocomplete="nickname" required></div>' : '<div class="room-field"><label for="player-handle">Username</label><input id="player-handle" name="handle" maxlength="21" autocomplete="username" required autocapitalize="none" spellcheck="false" placeholder="' + (register ? "Choose a unique username" : "Your username") + '">' + (register || google ? "<small>3\u201320 letters, numbers or underscores. Your name, username, portrait, points and active time appear on the public leaderboard.</small>" : "") + "</div>" + (google ? "" : '<div class="room-field"><label for="player-password">Password</label><input type="password" name="password" id="player-password" minlength="8" maxlength="128" autocomplete="' + (register ? "new" : "current") + '-password" required placeholder="' + (register ? "At least 8 characters" : "Your password") + '"></div>')) + (register || guest || google ? portraitPicker(guest ? guestPortrait() : signupAvatar, true) : "") + '<button class="room-primary" type="submit">' + (register || google ? "Create account" : guest ? "Save name" : "Sign in") + "<span>\u2192</span></button></form>" + (guest ? "" : '<div class="auth-choices"><button type="button" class="social-text" data-view="guest">Play as guest</button><span><a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a> \xB7 <a href="/terms" target="_blank" rel="noopener">Terms</a></span></div>') + "</div>"
        } else {
            const count = state.friends.filter(f => f.status !== "offline").length;
            body = '<div class="social-layout"><aside class="player-card"><img id="social-art" src="' + portrait(u) + '" alt=""><div class="player-details"><span class="social-kicker">My player</span><strong id="social-name">' + escape(u.name) + '</strong><button type="button" class="social-copy" data-action="copy" title="Copy username">@' + u.handle + ' <i></i></button></div></aside><div class="social-board"><div class="social-heading"><span class="social-kicker" id="board-label">' + (editing ? "Player settings" : view === "inbox" ? "Requests & invites" : count + " online \xB7 " + state.friends.length + " friends") + "</span><h2>" + (editing ? "My profile" : view === "inbox" ? "Inbox" : "Friends") + "</h2></div>" + (editing ? '<form id="edit-player"><div class="room-field"><label for="display-name">Display name</label><input id="display-name" autocomplete="nickname" name="name" required maxlength="28"></div>' + portraitPicker(u.avatar) + '<div class="social-buttons"><button class="room-primary">Save profile <span>\u2192</span></button>' + action("logout", "Sign out") + "</div></form>" + (state.google ? state.linked ? '<span class="social-kicker">Google linked</span>' : '<button type="button" class="social-text" data-action="link-google">Link Google account</button><div id="google-signin" hidden></div>' : "") : (view === "friends" ? '<form id="add-friend"><div class="room-field"><label for="friend-handle">Add a friend</label><input id="friend-handle" name="handle" required autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="21" placeholder="@username"></div><button class="room-primary">Send request</button></form>' : "") + '<div id="friend-list" data-menu-nav></div>') + "</div></div>"
        }
        modal2('<section class="room-screen social-screen" data-mode="social" data-page="' + view + '"><header class="room-head"><span class="room-brand">BIGG BOSS <b>20</b></span><nav class="room-tabs" data-menu-nav aria-label="Players">' + nav + '</nav></header><div class="room-scene" aria-hidden="true"></div><div class="room-scroll">' + body + '</div><div class="room-foot"><button type="button" id="room-back">\u2190 Back <kbd>Esc</kbd></button><span id="social-note" role="status"></span></div></section>');
        dialog.dataset.screen = "friends";
        const el = dialog.querySelector(".social-screen");
        $("room-back").onclick = back2;
        el.onclick = e => {
            const btn = e.target.closest("button");
            if (!btn || pending) return;
            if (btn.dataset.view) {
                screen2(btn.dataset.view);
                return
            }
            if (btn.dataset.action) void run(btn.dataset.action, {
                handle: btn.dataset.user
            }, btn)
        };
        if ($("google-signin") && !editing && state.google) startGoogle(false);
        if ($("guest-name")) $("guest-name").value = deviceStore.getItem("bb20-name") || "";
        if (editing) {
            const name3 = $("display-name");
            name3.value = u.name;
            name3.oninput = () => $("social-name").textContent = name3.value.trim() || u.name
        }
        const form = el.querySelector("form");
        if (form) {
            bindPortraitPicker(form);
            if (view === "register" || view === "google") form.addEventListener("change", e => {
                if (e.target.name === "avatar") signupAvatar = e.target.value
            })
        }
        if (form) form.onsubmit = e => {
            e.preventDefault();
            if (pending) return;
            const data = Object.fromEntries(new FormData(form));
            if (view === "guest") {
                deviceStore.setItem("bb20-name", data.guest.trim());
                deviceStore.setItem("bb20-guest-avatar", data.avatar);
                title();
                back2();
                return
            }
            void run(view === "friends" ? "request" : view, data, e.submitter)
        };
        if ($("friend-list")) rows();
        title();
        if (!u && matchMedia("(pointer:fine)").matches) form.querySelector("input").focus({
            preventScroll: true
        });
        else el.querySelector("[aria-current]") ? .focus({
            preventScroll: true
        })
    }

    function rows() {
        const list = $("friend-list");
        if (!list || !state.me) return;
        const {
            friends: friends2,
            inbox,
            incoming,
            outgoing,
            blocked,
            sent
        } = state;
        const here = roomCode();
        const row = (f, line2, controls2, more = "") => '<div class="friend-row"><div class="friend-avatar" data-state="' + (f.status || "") + '"><img src="' + portrait(f) + '" alt=""></div><div class="friend-label"><b>' + escape(f.name) + "</b><small>@" + f.handle + (line2 ? " \xB7 " + escape(line2) : "") + '</small></div><div class="row-tools">' + controls2 + "</div>" + more + "</div>";
        const group = (name3, entries) => entries.length ? "<h3>" + name3 + " <span>" + entries.length + "</span></h3>" + entries.join("") : "";
        const empty = (head, copy) => '<div class="social-empty"><i></i><strong>' + head + "</strong><p>" + copy + "</p></div>";
        const section = f => {
            const h = f.handle;
            const controls2 = (here && f.together ? "" : (!here && f.joinable ? action("join", "Join", h, "lit") : "") + (sent.includes(h) ? action("cancel-invite", "Cancel invite", h) : action("invite", here ? "Invite" : "Host & invite", h, "lit"))) + '<button type="button" class="friend-action more-friend" aria-label="Manage @' + h + '" aria-expanded="' + (focusUser === h) + '" data-action="more" data-user="' + h + '">\u2022\u2022\u2022</button>';
            const extra = focusUser === h ? '<div class="friend-options"><span>Friends only \xB7 @' + h + "</span>" + action("remove", "Remove friend", h) + action("block", "Block", h, "warn") + "</div>" : "";
            return row(f, here && f.together ? "In your house" : status(f), controls2, extra)
        };
        let html;
        if (page === "friends") {
            const online = friends2.filter(f => f.status !== "offline");
            $("board-label").textContent = online.length + " online \xB7 " + friends2.length + (friends2.length === 1 ? " friend" : " friends");
            html = group("Online", online.map(section)) + group("Offline", friends2.filter(f => f.status === "offline").map(section));
            if (!html) html = empty("Bring your crew", incoming.length ? "Open Inbox to see your friend requests." : outgoing.length ? "Request sent. Track it in Inbox." : "Send a request or share your username with a friend.")
        } else {
            html = group("House invites", inbox.flatMap(inv => {
                const f = friends2.find(f2 => f2.handle === inv.from);
                if (!f) return [];
                return [row(f, (inv.private ? "Private \xB7 " : "") + inv.name, (!here ? action("join-invite", "Join house", f.handle, "lit") : "<small>Return home to join</small>") + action("dismiss", "Decline", f.handle))]
            })) + group("Friend requests", incoming.map(f => row(f, "", action("accept", "Accept", f.handle, "lit") + action("remove", "Decline", f.handle) + action("block", "Block", f.handle, "warn")))) + group("Sent", outgoing.map(f => row(f, "Pending", action("remove", "Cancel", f.handle)))) + group("Blocked", blocked.map(h => '<div class="friend-row"><b>@' + h + "</b>" + action("unblock", "Unblock", h) + "</div>"));
            if (!html) html = empty("All caught up", "New friend requests and house invites appear here.")
        }
        const focused = list.contains(document.activeElement) ? document.activeElement.dataset : null;
        if (list._html === html) return;
        list.innerHTML = html;
        list._html = html;
        if (focused)[...list.querySelectorAll("button")].find(b => b.dataset.action === focused.action && b.dataset.user === focused.user) ? .focus({
            preventScroll: true
        })
    }

    function startGoogle(link) {
        const place = $("google-signin");
        place.hidden = false;
        if (location.origin === "http://127.0.0.1:4329") {
            const a = document.createElement("a");
            a.href = "http://localhost:4329/#signin";
            a.textContent = link ? "Sign in on localhost to link Google" : "Open Google sign-in on localhost";
            place.replaceChildren(a);
            return
        }
        const loading = document.createElement("span");
        loading.textContent = "Connecting to Google\u2026";
        place.replaceChildren(loading);
        googleButton(place, link, credential => {
            if (!pending) void run("google", {
                credential,
                link
            })
        }).catch(() => {
            if (!place.isConnected) return;
            const retry = document.createElement("button");
            retry.type = "button";
            retry.textContent = "Google unavailable \xB7 Try again";
            retry.onclick = () => startGoogle(link);
            place.replaceChildren(retry)
        })
    }
    async function run(op, data, btn) {
        const target = data.handle,
            root = dialog.querySelector(".social-screen");
        if (op === "link-google") {
            btn.hidden = true;
            startGoogle(true);
            return
        }
        if (op === "more") {
            focusUser = focusUser === target ? "" : target;
            rows();
            return
        }
        if (op === "copy") {
            try {
                await navigator.clipboard.writeText("@" + state.me.handle);
                feedback("Username copied.")
            } catch {
                feedback("Your username is @" + state.me.handle)
            }
            return
        }
        if (op === "invite") {
            data.code = roomCode();
            if (!data.code) {
                createAndInvite(target);
                return
            }
        }
        pending = true;
        latest++;
        feedback();
        if (btn) btn.disabled = true;
        try {
            let next = await request(op, data);
            if (next.chooseHandle) {
                if (active2() && root.isConnected) screen2("google");
                return
            }
            if (next.code) {
                if (active2() && root.isConnected) join(next.code);
                return
            }
            if ((op === "register" || op === "google" && data.handle) && data.avatar && next.me.avatar !== data.avatar) {
                try {
                    next = await request("profile", {
                        name: next.me.name,
                        avatar: data.avatar
                    })
                } catch {
                    setState(next);
                    if (active2() && root.isConnected) {
                        screen2("profile");
                        const picker = $("edit-player").elements.avatar;
                        picker.value = data.avatar;
                        $("edit-player").querySelector(".portrait-picker").dispatchEvent(new Event("change"));
                        feedback("Account created. Select Save profile to retry your portrait.", true)
                    }
                    return
                }
            }
            setState(next);
            if (!active2() || !root.isConnected) return;
            if (op === "logout") {
                back2();
                return
            }
            if (op === "google" && data.link) {
                screen2("profile");
                feedback("Google account linked.");
                return
            }
            if (op === "register" || op === "signin" || op === "google") {
                const resume = afterLogin;
                afterLogin = null;
                if (resume) resume();
                else {
                    screen2(returnTo);
                    feedback("Signed in as @" + next.me.handle)
                }
                return
            }
            if (op === "request") $("add-friend").reset();
            if (op === "accept") {
                screen2("friends");
                feedback("Friend added.");
                return
            }
            if (op === "profile") screen2("profile");
            else rows();
            feedback({
                request: "Request sent.",
                accept: "Friend added.",
                invite: "House invite sent.",
                profile: "Profile saved.",
                block: "Player blocked.",
                remove: "Removed.",
                unblock: "Player unblocked.",
                dismiss: "Invite declined.",
                "cancel-invite": "Invite cancelled."
            }[op])
        } catch (e) {
            if (active2() && root.isConnected) feedback(e.message, true)
        } finally {
            pending = false;
            if (btn) btn.disabled = false
        }
    }
    let afterLogin, signupAvatar = "scout";

    function open(view, after) {
        afterLogin = after;
        signupAvatar = guestPortrait();
        returnTo = view;
        if (view === "chat" && state.me) {
            afterLogin = null;
            after ? .();
            return
        }
        screen2(state.me ? view : view === "chat" ? "register" : "signin");
        void refresh()
    }

    function mount() {
        $("home-profile").onclick = () => open("profile");
        $("home-friends").onclick = () => open(notices2() ? "inbox" : "friends");
        window.addEventListener("social-change", refreshSoon);
        window.addEventListener("online", refreshSoon);
        window.addEventListener("pageshow", e => {
            if (e.persisted) refreshSoon()
        });
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) refreshSoon()
        });
        setInterval(() => {
            if (!document.hidden && (active2() || !$("entry").hidden) && state.me) refreshSoon()
        }, 45e3);
        title();
        return refresh(true)
    }
    async function invite(handle, code) {
        try {
            setState(await request("invite", {
                handle,
                code
            }));
            notify2("House invite sent to @" + handle)
        } catch (e) {
            notify2(e.message)
        }
    }

    function returnToChat() {
        if (returnTo !== "chat" || !afterLogin) return false;
        const resume = afterLogin;
        afterLogin = null;
        resume();
        return true
    }
    return {
        mount,
        invite,
        open,
        refreshSoon,
        notices: notices2,
        returnToChat,
        get me() {
            return state.me
        }
    }
}
var portraits2 = new Map(cast.map(person => [person.id, person.portrait]));
var time = new Intl.DateTimeFormat(void 0, {
    hour: "numeric",
    minute: "2-digit"
});
var date = new Intl.DateTimeFormat(void 0, {
    month: "short",
    day: "numeric"
});

function node(tag, cls, text2) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text2 != null) el.textContent = text2;
    return el
}
async function api(op, query = {}, data) {
    const r = await fetch("/api/social/chat-" + op + "?" + new URLSearchParams(query), {
        cache: "no-store",
        signal: AbortSignal.timeout(9e3),
        ...data ? {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        } : {}
    });
    const result = await r.json();
    if (!r.ok) throw Object.assign(Error(result.error || "Chat unavailable."), {
        status: r.status
    });
    return result
}
var glyphs = {
    message: '<path d="M4 4.5h16c.8 0 1.5.7 1.5 1.5v9c0 .8-.7 1.5-1.5 1.5h-9.2L5 21v-4.5H4c-.8 0-1.5-.7-1.5-1.5V6c0-.8.7-1.5 1.5-1.5Z"/><path d="M7 9h10M7 12.5h6"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    send: '<path d="m3 10 18-7-6.7 18-3.1-7.9L3 10Z"/><path d="m11.2 13.1 6.2-6.3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
    channels: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'
};

function icon(name3) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + glyphs[name3] + "</svg>"
}
var markup = `
<section class="room-screen house-chat" aria-labelledby="chat-title">
  <header class="chat-top">
    <span class="room-brand">BIGG BOSS <b>20</b></span>
    <h2 id="chat-title">House chat</h2>
    <button type="button" class="chat-back" aria-label="Close chat">Close <kbd>Esc</kbd></button>
  </header>
  <main class="chat-layout">
    <button type="button" class="chat-scrim" tabindex="-1" aria-label="Close channels"></button>
    <aside class="chat-rail" id="chat-rail" aria-label="Channels">
      <div class="chat-rail-head"><h3>Channels</h3><button type="button" class="chat-dismiss" aria-label="Back to conversation">${icon("close")}</button></div>
      <button type="button" class="chat-global"><i class="chat-globe" aria-hidden="true"></i><span>Global chat</span><i class="chat-chevron" aria-hidden="true"></i></button>
      <div class="chat-rail-label"><span>Public groups</span><button type="button" class="chat-add" title="Create group" aria-label="Create group">+</button></div>
      <form class="chat-new" hidden><label>New public group<input name="name" autocomplete="off" maxlength="40" required placeholder="Group name"></label><p role="alert" hidden></p><button>Create group</button></form>
      <label class="chat-search">${icon("search")}<span class="sr-chat">Find a group</span><input type="search" placeholder="Find a group" maxlength="40"></label>
      <div class="chat-groups"></div><button type="button" class="chat-more-groups" hidden>More groups</button>
    </aside>
    <section class="chat-thread" aria-labelledby="chat-channel">
      <header class="chat-heading">
        <div class="chat-heading-tools"><button type="button" class="chat-channels" aria-controls="chat-rail" aria-expanded="false">${icon("channels")}Channels</button></div>
        <div class="chat-heading-info"><div class="chat-sub"></div><h3 id="chat-channel">Global chat</h3></div>
        <button type="button" class="chat-rename name-edit" title="Rename group" aria-label="Rename group" hidden>${editIcon}</button>
        <button type="button" class="chat-join" hidden></button>
      </header>
      <div class="chat-timeline">
        <div class="chat-scroll"><button type="button" class="chat-older" hidden>Earlier messages</button><div class="chat-feed" role="log" aria-label="Messages" aria-live="polite" aria-relevant="additions"></div>
          <div class="chat-empty" hidden><span class="chat-emblem" aria-hidden="true">${icon("message")}</span>
            <h4>Start the conversation</h4><p>Pick an opener or write your own.</p>
            <div class="chat-starters"><button type="button">Anyone up for a match?</button><button type="button">Hey, housemates!</button></div>
          </div>
          <p class="chat-loading" role="status">Loading messages\u2026</p>
        </div>
        <button type="button" class="chat-catchup" hidden>New messages \u2193</button>
      </div>
      <div class="chat-bottom"><p class="chat-status" role="status"></p>
        <form class="chat-compose"><label class="sr-chat" for="chat-draft">Message</label><input id="chat-draft" name="message" type="text" maxlength="400" placeholder="Write a message\u2026" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Send message" title="Send message">Send ${icon("send")}</button></form>
        <small class="chat-hint"></small>
      </div>
    </section>
  </main>
</section>`;

function mountChat({
    modal: modal2,
    close: close3,
    friends: friends2
}) {
    const drafts = new Map,
        tokens = new Map;
    let selected = 1,
        lastIdentity, groupName = "";

    function show(options = {}) {
        const identity = friends2.me ? .handle;
        if (lastIdentity && lastIdentity !== identity) {
            drafts.clear();
            tokens.clear();
            groupName = ""
        }
        lastIdentity = identity;
        modal2(markup);
        const dialog = document.getElementById("dialog");
        dialog.dataset.screen = "chat";
        const root = dialog.querySelector(".house-chat"),
            $3 = s => root.querySelector(s);
        const input = $3("#chat-draft"),
            feed = $3(".chat-feed"),
            scroll = $3(".chat-scroll"),
            status2 = $3(".chat-status"),
            create = $3(".chat-new");
        let closed = false,
            source, refreshTimer, groupTimer, fallback, version = 0,
            listVersion = 0,
            lastGroup = 0,
            oldest = 0,
            newest = 0,
            room2, reading = 0,
            dirty = false,
            sending = false,
            groupDirty = false;
        const active2 = () => !closed && dialog.open && root.isConnected;

        function note(s) {
            if (active2()) status2.textContent = s
        }

        function cleanup() {
            closed = true;
            source ? .close();
            clearTimeout(refreshTimer);
            clearTimeout(groupTimer);
            clearInterval(fallback);
            window.removeEventListener("game-menu-open", cleanup);
            dialog.removeEventListener("close", cleanup);
            document.removeEventListener("visibilitychange", visibility);
            phone.removeEventListener("change", onResize);
            dialog.removeEventListener("cancel", onCancel, true)
        }

        function authenticate(next = {}) {
            cleanup();
            friends2.open("chat", () => show(next))
        }
        const phone = matchMedia("(max-width:700px)");

        function drawer(open, restore = false) {
            const visible = phone.matches && open;
            root.classList.toggle("show-rail", visible);
            $3(".chat-channels").setAttribute("aria-expanded", String(visible));
            $3(".chat-thread").inert = visible;
            if (visible) $3(".chat-dismiss").focus();
            else if (restore && phone.matches) $3(".chat-channels").focus()
        }

        function onResize() {
            if (!phone.matches) drawer(false)
        }

        function onCancel(e) {
            if (!root.classList.contains("show-rail")) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            drawer(false, true)
        }
        phone.addEventListener("change", onResize);
        dialog.addEventListener("cancel", onCancel, true);

        function label3() {
            if (!room2) return;
            $3("#chat-channel").textContent = room2.id === 1 ? "Global chat" : room2.name;
            $3(".chat-rename").hidden = room2.id === 1 || room2.owner !== friends2.me ? .handle;
            $3(".chat-sub").textContent = room2.id === 1 ? "Public channel" : "Public group \xB7 " + room2.members + " member" + (room2.members === 1 ? "" : "s");
            const join = $3(".chat-join");
            join.hidden = room2.id === 1;
            join.textContent = room2.joined ? "Leave group" : "Join group";
            input.placeholder = room2.id === 1 ? "Message the house\u2026" : "Message " + room2.name + "\u2026";
            $3(".chat-hint").textContent = friends2.me ? room2.id !== 1 && !room2.joined ? "Join this public group to post." : "Posting as @" + friends2.me.handle : "Everyone can read. Sign in to post.";
            $3(".chat-global").setAttribute("aria-pressed", String(selected === 1));
            for (const btn of $3(".chat-groups").querySelectorAll("[data-room]")) btn.setAttribute("aria-pressed", String(+btn.dataset.room === selected))
        }

        function bubble(m) {
            const wrap = node("article", "chat-message" + (m.handle === friends2.me ? .handle ? " mine" : ""));
            const img = node("img", "chat-avatar");
            img.alt = "";
            img.src = portraits2.get(m.avatar) ? ? portraits2.get("scout");
            img.loading = "lazy";
            const body = node("div", "chat-copy"),
                head = node("div", "chat-by"),
                stamp = node("time", "", time.format(m.created));
            stamp.dateTime = new Date(m.created).toISOString();
            stamp.title = date.format(m.created) + " \xB7 " + stamp.textContent;
            head.append(node("b", "", m.name), node("small", "", "@" + m.handle), stamp);
            body.append(head, node("p", "", m.body));
            wrap.append(img, body);
            return wrap
        }

        function dayKey(ms) {
            return new Date(ms).toDateString()
        }

        function dateMarker(ms) {
            const day = dayKey(ms),
                today = new Date,
                yesterday = new Date(today);
            yesterday.setDate(today.getDate() - 1);
            const name3 = day === dayKey(today) ? "Today" : day === dayKey(yesterday) ? "Yesterday" : date.format(ms);
            const marker = node("div", "chat-day", name3);
            marker.dataset.day = day;
            return marker
        }

        function messageChunk(messages, older) {
            const chunk = document.createDocumentFragment();
            let previous = older ? null : feed.lastElementChild ? .dataset.day;
            const firstMarker = feed.firstElementChild;
            for (const m of messages) {
                const day = dayKey(m.created);
                if (previous !== day) chunk.append(dateMarker(m.created));
                const message = bubble(m);
                message.dataset.day = day;
                chunk.append(message);
                previous = day
            }
            if (older && messages.length && firstMarker ? .classList.contains("chat-day") && firstMarker.dataset.day === previous) firstMarker.remove();
            return chunk
        }
        async function read(older = false) {
            if (!active2()) return;
            const v = version,
                id = selected;
            if (reading === v) {
                dirty = true;
                return
            }
            reading = v;
            try {
                const result = await api("history", {
                    room: id,
                    ...older && oldest ? {
                        before: oldest
                    } : newest ? {
                        after: newest
                    } : {}
                });
                if (!active2() || v !== version) return;
                const first = !newest,
                    stick = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 72;
                room2 = result.room;
                label3();
                const height = scroll.scrollHeight,
                    chunk = messageChunk(result.messages, older);
                if (older) {
                    feed.prepend(chunk);
                    scroll.scrollTop += scroll.scrollHeight - height
                } else feed.append(chunk);
                if (result.messages.length) {
                    oldest = Math.min(oldest || Infinity, result.messages[0].id);
                    newest = Math.max(newest, result.messages.at(-1).id)
                }
                if (older || first) $3(".chat-older").hidden = !result.more;
                else if (result.more) dirty = true;
                $3(".chat-loading").hidden = true;
                $3(".chat-empty").hidden = Boolean(newest);
                root.classList.toggle("has-messages", Boolean(newest));
                if (!older && !stick && !first && result.messages.length) $3(".chat-catchup").hidden = false;
                if (!older && (stick || first)) scroll.scrollTop = scroll.scrollHeight;
                if (status2.dataset.connection) {
                    delete status2.dataset.connection;
                    note("")
                }
            } catch (e) {
                if (active2() && v === version) {
                    $3(".chat-loading").hidden = true;
                    status2.dataset.connection = "1";
                    note("Couldn\u2019t load messages. Reconnecting\u2026")
                }
            } finally {
                if (active2() && v === version) {
                    reading = 0;
                    if (dirty) {
                        dirty = false;
                        schedule()
                    }
                }
            }
        }

        function schedule() {
            clearTimeout(refreshTimer);
            refreshTimer = setTimeout(() => read(), 70)
        }
        async function list(more = false) {
            const rev = ++listVersion,
                q = $3(".chat-search input").value;
            try {
                const data = await api("groups", {
                    q,
                    ...more && lastGroup ? {
                        before: lastGroup
                    } : {}
                });
                if (!active2() || rev !== listVersion) return;
                const list2 = $3(".chat-groups");
                if (!more) list2.replaceChildren();
                for (const g of data.groups) {
                    const btn = node("button", "chat-channel-btn");
                    btn.type = "button";
                    btn.dataset.room = g.id;
                    btn.setAttribute("aria-pressed", String(g.id === selected));
                    btn.append(node("i", "", "#"), node("span", "", g.name));
                    if (g.joined) btn.append(node("small", "", "Joined"));
                    btn.onclick = () => select(g.id, g.name);
                    list2.append(btn)
                }
                lastGroup = data.groups.at(-1) ? .id ? ? 0;
                $3(".chat-more-groups").hidden = !data.more;
                if (!list2.children.length) {
                    const blank = node("div", "chat-no-groups");
                    blank.append(node("p", "", q ? "No groups match your search." : "No public groups yet."));
                    const action2 = node("button", "chat-rail-action", q ? "Clear search" : "Start a group");
                    action2.type = "button";
                    action2.onclick = () => {
                        if (q) {
                            $3(".chat-search input").value = "";
                            void list2()
                        } else $3(".chat-add").click()
                    };
                    blank.append(action2);
                    list2.append(blank)
                }
            } catch (e) {
                if (active2() && rev === listVersion) note("Couldn\u2019t load groups. Try again.")
            }
        }

        function live() {
            source ? .close();
            if (document.hidden || !active2()) return;
            source = new EventSource("/api/social/chat-live?room=" + selected);
            source.addEventListener("sync", () => {
                schedule();
                if (groupDirty) {
                    groupDirty = false;
                    void list()
                }
            });
            source.addEventListener("messages", schedule);
            source.addEventListener("groups", () => {
                void list();
                schedule()
            });
            source.onerror = () => {
                groupDirty = true
            }
        }

        function select(id, name3) {
            selected = id;
            version++;
            reading = 0;
            dirty = false;
            room2 = null;
            oldest = newest = 0;
            $3(".chat-rename").hidden = true;
            $3("#chat-channel").textContent = id === 1 ? "Global chat" : name3 || "Group chat";
            $3(".chat-join").hidden = true;
            $3(".chat-sub").textContent = "";
            feed.replaceChildren();
            $3(".chat-loading").hidden = false;
            $3(".chat-empty").hidden = true;
            $3(".chat-catchup").hidden = true;
            root.classList.remove("has-messages");
            $3(".chat-older").hidden = true;
            input.value = drafts.get(id) || "";
            showStarters();
            note("");
            drawer(false, root.classList.contains("show-rail"));
            void read();
            live()
        }

        function visibility() {
            if (document.hidden) source ? .close();
            else {
                live();
                void list()
            }
        }
        window.addEventListener("game-menu-open", cleanup);
        dialog.addEventListener("close", cleanup);
        document.addEventListener("visibilitychange", visibility);
        fallback = setInterval(() => {
            if (active2() && !document.hidden && source ? .readyState !== 1) {
                schedule();
                void list()
            }
        }, 7e3);
        $3(".chat-back").onclick = close3;
        $3(".chat-channels").onclick = () => drawer(!root.classList.contains("show-rail"));
        $3(".chat-global").onclick = () => select(1);
        $3(".chat-dismiss").onclick = $3(".chat-scrim").onclick = () => drawer(false, true);
        const starters = Array.from($3(".chat-starters").children);

        function showStarters() {
            const written = input.value.trim() && !starters.some(button => button.textContent === input.value);
            $3(".chat-starters").hidden = Boolean(written);
            $3(".chat-empty p").textContent = written ? "Send your message when you\u2019re ready." : "Pick an opener or write your own."
        }
        for (const starter of starters) {
            starter.onclick = () => {
                input.value = starter.textContent;
                input.dispatchEvent(new Event("input"));
                input.focus()
            }
        }
        $3(".chat-catchup").onclick = () => {
            scroll.scrollTop = scroll.scrollHeight;
            $3(".chat-catchup").hidden = true;
            input.focus()
        };
        scroll.onscroll = () => {
            if (scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 72) $3(".chat-catchup").hidden = true
        };
        $3(".chat-search input").oninput = () => {
            clearTimeout(groupTimer);
            groupTimer = setTimeout(() => list(), 150)
        };
        $3(".chat-more-groups").onclick = () => list(true);
        $3(".chat-older").onclick = () => read(true);

        function newGroup() {
            drawer(true);
            create.hidden = false;
            create.elements.name.value = groupName;
            create.elements.name.focus()
        }
        $3(".chat-add").onclick = () => {
            if (!friends2.me) {
                authenticate({
                    create: true
                });
                return
            }
            if (create.hidden) newGroup();
            else create.hidden = true
        };
        const issue = create.querySelector("[role=alert]");
        create.elements.name.oninput = () => {
            groupName = create.elements.name.value;
            issue.hidden = true
        };
        create.onsubmit = async e => {
            e.preventDefault();
            if (!friends2.me) {
                authenticate({
                    create: true
                });
                return
            }
            const button = create.querySelector("button");
            button.disabled = true;
            issue.hidden = true;
            try {
                const g = await api("create", {}, {
                    name: create.elements.name.value
                });
                if (active2()) {
                    groupName = "";
                    create.hidden = true;
                    $3(".chat-search input").value = "";
                    select(g.id, create.elements.name.value);
                    void list()
                }
            } catch (err) {
                issue.hidden = false;
                issue.textContent = err.message;
                create.elements.name.focus()
            } finally {
                button.disabled = false
            }
        };
        $3(".chat-rename").onclick = () => {
            const {
                id,
                name: previous
            } = room2;
            editName("group", previous, async name3 => {
                await api("rename", {}, {
                    room: id,
                    name: name3,
                    previous
                });
                if (active2() && selected === id) {
                    $3(".chat-search input").value = "";
                    void list();
                    schedule()
                }
            })
        };
        $3(".chat-join").onclick = async e => {
            if (!friends2.me) {
                authenticate({
                    focus: true
                });
                return
            }
            if (!room2) return;
            const btn = e.currentTarget,
                id = selected;
            btn.disabled = true;
            try {
                await api(room2.joined ? "leave" : "join", {}, {
                    room: id
                });
                if (active2() && selected === id) {
                    schedule();
                    void list();
                    input.focus()
                }
            } catch (err) {
                note(err.message)
            } finally {
                btn.disabled = false
            }
        };
        input.oninput = () => {
            drafts.set(selected, input.value);
            tokens.delete(selected);
            showStarters();
            note("")
        };
        $3(".chat-compose").onsubmit = async e => {
            e.preventDefault();
            const text2 = input.value.trim(),
                id = selected;
            if (!text2 || sending) return;
            if (!friends2.me) {
                authenticate({
                    focus: true
                });
                return
            }
            if (!room2) {
                note("Waiting for the channel to load.");
                return
            }
            if (room2.id !== 1 && !room2.joined) {
                note("Join this group to send your draft.");
                $3(".chat-join").focus();
                return
            }
            const nonce = tokens.get(id) ? ? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
            tokens.set(id, nonce);
            sending = true;
            const btn = e.currentTarget.querySelector("button");
            btn.disabled = true;
            try {
                await api("send", {}, {
                    room: id,
                    body: text2,
                    nonce
                });
                if (tokens.get(id) === nonce) {
                    tokens.delete(id);
                    drafts.delete(id);
                    if (active2() && id === selected) {
                        input.value = "";
                        showStarters()
                    }
                }
                if (active2() && selected === id) {
                    scroll.scrollTop = scroll.scrollHeight;
                    schedule();
                    note("");
                    input.focus()
                }
            } catch (err) {
                if (active2() && selected === id) {
                    if (err.status === 401) {
                        friends2.refreshSoon();
                        note("Your session expired. Sign in again to send.")
                    } else note(err.message)
                }
            } finally {
                sending = false;
                btn.disabled = false
            }
        };
        select(selected);
        void list();
        if (options.create && friends2.me) newGroup();
        else if (options.focus) input.focus()
    }
    return () => show()
}
var portraits3 = new Map(cast.map(c => [c.id, c.id === "scout" ? "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/cast/scout-quick-match.jpg" : c.portrait]));
var number = new Intl.NumberFormat("en-IN");
var n = value => number.format(value);

function duration(seconds) {
    const m = Math.floor(seconds / 60);
    return m >= 60 ? Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m" : m ? m + "m" : seconds + "s"
}

function makeRow(player, me) {
    const row = document.createElement("tr");
    row.innerHTML = '<td><span class="placing"></span></td><th scope="row"><div class="rank-player"><img alt=""><div><bdi></bdi><small></small></div></div></th><td></td><td></td><td></td>';
    if (player.rank <= 3 && player.rating > 0) row.dataset.medal = player.rank;
    if (me ? .handle === player.handle) row.classList.add("rank-self");
    row.querySelector(".placing").textContent = n(player.rank);
    row.querySelector("img").src = portraits3.get(player.avatar) ? ? portraits3.get("scout");
    row.querySelector("bdi").textContent = player.name;
    row.querySelector("small").textContent = "@" + player.handle + (row.classList.contains("rank-self") ? "  \xB7  You" : "");
    row.cells[2].textContent = duration(player.seconds);
    row.cells[3].textContent = n(player.points);
    row.cells[4].textContent = n(player.rating);
    return row
}

function showLeaderboard({
    modal: modal2,
    close: close3,
    friends: friends2
}, initial = "global") {
    modal2('<section class="room-screen rank-screen" data-mode="ranking"><header class="room-head"><span class="room-brand">BIGG BOSS <b>20</b></span><nav class="room-tabs" data-menu-nav aria-label="Leaderboard scope"><button data-scope="global" aria-current="page"><i></i>Global</button><button data-scope="friends"><i></i>Friends</button></nav></header><div class="room-scene" aria-hidden="true"></div><div class="room-scroll"><div class="rank-layout"><div class="rank-head"><div><div class="rank-kicker">All time <span id="rank-count"></span></div><h2>Leaderboard</h2></div><button id="rank-me" hidden title="Jump to my position"><img alt=""><span>Your rank<strong></strong></span><i></i></button></div><div id="rank-scroll" tabindex="0" role="region" aria-label="Player standings" hidden><table class="rank-table"><thead><tr><th>Rank</th><th>Player</th><th>Active time</th><th>Points</th><th>Rating</th></tr></thead><tbody></tbody></table></div><div id="rank-message" role="status"><div class="rank-trophy"></div><strong>Loading standings\u2026</strong><p></p><button class="room-primary" hidden></button></div><div class="rank-controls" hidden><span id="rank-hint"></span><nav id="rank-pages" aria-label="Leaderboard pages" hidden><button aria-label="Previous page">\u2039</button><span></span><button aria-label="Next page">\u203A</button></nav></div></div></div><div class="room-foot"><button id="room-back">\u2190 Back <kbd>Esc</kbd></button><span>Rating <b>=</b> match points <b>+</b> 1 per active minute</span></div></section>');
    const dialog = document.getElementById("dialog"),
        el = dialog.querySelector(".rank-screen");
    dialog.dataset.screen = "leaderboard";
    const $3 = s => el.querySelector(s),
        tabs = el.querySelectorAll("[data-scope]");
    const table = $3("#rank-scroll"),
        message = $3("#rank-message"),
        mine = $3("#rank-me"),
        pager = $3("#rank-pages");
    let scope = initial,
        page = 1,
        controller, timer, previous = "",
        stopped = false;
    const visible = () => dialog.open && el.isConnected && !stopped;

    function dispose() {
        stopped = true;
        clearTimeout(timer);
        controller ? .abort();
        dialog.removeEventListener("close", dispose);
        window.removeEventListener("game-menu-open", dispose)
    }
    dialog.addEventListener("close", dispose);
    window.addEventListener("game-menu-open", dispose);
    $3("#room-back").onclick = close3;

    function signIn() {
        dispose();
        const resume = () => showLeaderboard({
            modal: modal2,
            close: close3,
            friends: friends2
        }, scope);
        friends2.open("profile", resume)
    }

    function empty(title, copy, action2, fn) {
        table.hidden = mine.hidden = $3(".rank-controls").hidden = true;
        message.hidden = false;
        $3("#rank-count").textContent = "";
        $3("#rank-message strong").textContent = title;
        $3("#rank-message p").textContent = copy;
        const btn = $3("#rank-message button");
        btn.hidden = !action2;
        btn.textContent = action2 || "";
        btn.onclick = fn ? ? null
    }

    function render(data, jump) {
        if (data.signIn) return empty("Your circle", "Sign in to compare scores with your friends.", "Sign in", signIn);
        if (!data.total) return empty("Take the first spot", "Sign in and play online to start your climb.", "Sign in", signIn);
        page = data.page;
        message.hidden = true;
        table.hidden = $3(".rank-controls").hidden = false;
        $3("#rank-count").textContent = " \xB7 " + n(data.total) + (data.total === 1 ? " player" : " players");
        mine.hidden = !data.me;
        if (data.me) {
            $3("#rank-me img").src = portraits3.get(data.me.avatar) ? ? portraits3.get("scout");
            $3("#rank-me strong").textContent = "#" + n(data.me.rank)
        }
        const scroll = table.scrollTop;
        $3("tbody").replaceChildren(...data.rows.map(player => makeRow(player, data.me)));
        table.scrollTop = jump === "refresh" ? scroll : 0;
        if (jump === "me") $3(".rank-self") ? .scrollIntoView({
            block: "center",
            behavior: "instant"
        });
        const hint = $3("#rank-hint");
        hint.replaceChildren();
        if (!data.me || scope === "friends" && data.total === 1) {
            const link = document.createElement("button");
            link.textContent = data.me ? "Add friends" : "Sign in";
            link.onclick = data.me ? () => friends2.open("friends") : signIn;
            hint.append(link, data.me ? " to compare your scores." : " to save your score.")
        } else hint.textContent = scope === "global" ? "All players \xB7 Multiplayer only" : "You and your friends";
        pager.hidden = data.pages <= 1;
        pager.querySelector("span").textContent = n(page) + " / " + n(data.pages);
        pager.firstElementChild.disabled = page === 1;
        pager.lastElementChild.disabled = page === data.pages
    }
    async function load(jump) {
        clearTimeout(timer);
        controller ? .abort();
        if (!visible()) return;
        controller = new AbortController;
        const request2 = controller;
        try {
            if (document.hidden && jump === "refresh") return;
            const res = await fetch("/api/social/leaderboard?scope=" + scope + "&page=" + (jump === "me" ? "me" : page), {
                cache: "no-store",
                signal: AbortSignal.any([request2.signal, AbortSignal.timeout(7e3)])
            });
            if (!res.ok) throw Error();
            const data = await res.json();
            if (!visible() || request2 !== controller) return;
            const stamp = JSON.stringify(data);
            if (jump !== "refresh" || stamp !== previous) render(data, jump);
            previous = stamp
        } catch {
            if (!visible() || request2 !== controller) return;
            previous = "";
            if (jump === "refresh" && !table.hidden) $3("#rank-hint").textContent = "Reconnecting\u2026";
            else empty("Standings unavailable", "Check your connection and try again.", "Retry", () => load())
        } finally {
            if (visible() && request2 === controller) timer = setTimeout(() => load("refresh"), 15e3)
        }
    }

    function selectTab() {
        for (const tab of tabs) {
            if (tab.dataset.scope === scope) tab.setAttribute("aria-current", "page");
            else tab.removeAttribute("aria-current")
        }
    }
    selectTab();
    for (const tab of tabs) tab.onclick = () => {
        if (tab.dataset.scope === scope) return;
        scope = tab.dataset.scope;
        page = 1;
        selectTab();
        empty("Loading standings\u2026", "");
        void load()
    };
    mine.onclick = () => load("me");
    pager.firstElementChild.onclick = () => {
        page--;
        void load()
    };
    pager.lastElementChild.onclick = () => {
        page++;
        void load()
    };
    void load()
}
var notices = {
    wallet: ["Wallet", "Coins and gems are coming soon. All games are free to play."],
    news: ["House news", "Stepping Stones, Standoff and Lights Out join the draw. Start a Quick Match or press the garden buzzer to play a shuffled series."]
};

function creatorInvite(byId2, entry) {
    const key = "bb20-creator-invite";
    const card = byId2("creator-invite");
    if (!card ? .showModal || entry.hidden || tabStore.getItem(key) || document.querySelector("dialog[open]")) return;
    const account = byId2("home-instagram"),
        follow = byId2("creator-follow");
    follow.href = account.href;
    byId2("creator-handle").textContent = "@" + account.pathname.split("/")[1];
    const events2 = new AbortController,
        options = {
            signal: events2.signal
        };
    const dismiss = () => card.close();
    card.addEventListener("close", () => events2.abort(), {
        once: true
    });
    byId2("creator-close").addEventListener("click", dismiss, options);
    follow.addEventListener("click", dismiss, options);
    const upi = byId2("creator-upi"),
        details = byId2("creator-payment"),
        copy = byId2("creator-copy");
    const payee = new URL(upi.href).searchParams;
    const address = payee.get("pa");
    byId2("creator-id").textContent = address;
    byId2("creator-payee").textContent = payee.get("pn");
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const mobile = ios || navigator.userAgentData ? .mobile || /Android|Mobile/i.test(navigator.userAgent) || matchMedia("(pointer: coarse)").matches;
    if (mobile) byId2("creator-tip").textContent = "Choose your amount in your UPI app. If it didn\u2019t open, copy the ID below.";
    if (ios) {
        const gpay = byId2("creator-gpay");
        gpay.href = "gpay://upi/pay" + upi.search;
        gpay.hidden = false
    }

    function payment(show) {
        byId2("creator-actions").hidden = show;
        card.querySelector(".creator-icon").hidden = show;
        card.querySelector(".creator-intro").hidden = show;
        details.hidden = !show;
        card.setAttribute("aria-labelledby", show ? "creator-pay-heading" : "creator-heading");
        card.setAttribute("aria-describedby", show ? "creator-tip" : "creator-handle");
        copy.textContent = "Copy";
        (show ? byId2("creator-pay-heading") : upi).focus({
            preventScroll: true
        })
    }
    upi.addEventListener("click", event => {
        if (!mobile) event.preventDefault();
        payment(true)
    }, options);
    byId2("creator-back").addEventListener("click", () => payment(false), options);
    copy.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(address);
            copy.textContent = "Copied"
        } catch {
            const range = document.createRange();
            range.selectNodeContents(byId2("creator-id"));
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            copy.textContent = "Selected"
        }
    }, options);
    window.addEventListener("pagehide", dismiss, options);
    card.showModal();
    tabStore.setItem(key, "1")
}

function mountTitleScreen({
    modal: modal2,
    close: close3,
    browseRooms: browseRooms2,
    controls: controls2,
    friends: friends2,
    welcome
}) {
    const byId2 = id => document.getElementById(id);
    const entry = byId2("entry"),
        tiles = [...entry.querySelectorAll(".home-tile")];
    const visible = () => !entry.hidden && !document.hidden;
    const quick2 = () => {
        close3();
        byId2("quick-play").click()
    };
    byId2("home-chat").onclick = mountChat({
        modal: modal2,
        close: close3,
        friends: friends2
    });
    byId2("home-highlights").onclick = () => location.assign("/highlights");
    byId2("home-options").onclick = () => controls2();
    byId2("home-leaders").onclick = () => showLeaderboard({
        modal: modal2,
        close: close3,
        friends: friends2
    });
    byId2("home-tab").onclick = () => byId2("browse").focus();
    byId2("home-online").onclick = browseRooms2;
    if (welcome) creatorInvite(byId2, entry);
    async function showPreview(key) {
        if (key === "games") {
            const games = mainBriefs(await activeGames()).map(([id, g]) => {
                const slug = seriesGuide[id];
                return '<a href="/games/' + slug + '"><img alt="" src="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/' + g.art + '.webp"><span><b>' + g.name + '</b><span class="guide-goal">' + g.goal + "</span></span></a>"
            }).join("");
            modal2('<div class="home-dialog"><h2>Mini games</h2><nav data-menu-nav class="home-guides">' + games + '</nav><button class="room-primary" id="title-queue">Quick Match</button></div>')
        } else {
            const [title, detail] = notices[key];
            modal2('<div class="home-dialog"><h2>' + title + "</h2><p>" + detail + '</p><button class="room-primary" id="title-queue">Quick Match</button></div>')
        }
        byId2("title-queue").onclick = quick2
    }
    for (const button of entry.querySelectorAll("[data-preview]")) button.onclick = () => showPreview(button.dataset.preview);
    let selected = 0;

    function select(i, scroll) {
        selected = (i + tiles.length) % tiles.length;
        tiles.forEach((tile2, index) => tile2.classList.toggle("is-selected", index === selected));
        if (scroll) tiles[selected].scrollIntoView({
            block: "nearest",
            inline: "nearest",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
        })
    }
    tiles.forEach((tile2, i) => {
        tile2.onpointerenter = e => {
            if (e.pointerType === "mouse") select(i, false)
        };
        tile2.onfocus = () => select(i, true)
    });
    byId2("deck-prev").onclick = () => select(selected - 1, true);
    byId2("deck-next").onclick = () => select(selected + 1, true);
    const online = byId2("home-online");
    let timer, pending;
    async function refresh() {
        clearTimeout(timer);
        if (!visible() || pending) return;
        pending = new AbortController;
        const deadline = setTimeout(() => pending ? .abort(), 6500);
        try {
            const resp = await fetch("/api/rooms", {
                cache: "no-store",
                signal: pending.signal
            });
            if (!resp.ok) throw Error();
            const total = (await resp.json()).rooms.reduce((sum, room2) => sum + room2.online, 0);
            online.querySelector("span").textContent = total ? total.toLocaleString() + " in public rooms" : "Browse public rooms";
            online.classList.add("connected")
        } catch {
            online.querySelector("span").textContent = "Public rooms";
            online.classList.remove("connected")
        } finally {
            clearTimeout(deadline);
            pending = null;
            if (visible()) timer = setTimeout(refresh, 45e3)
        }
    }

    function sync() {
        if (!visible()) {
            clearTimeout(timer);
            pending ? .abort();
            return
        }
        void refresh()
    }
    new MutationObserver(sync).observe(entry, {
        attributes: true,
        attributeFilter: ["hidden"]
    });
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    sync()
}
var lead = 1480;
var cutsEnd = 6680;
var pickAt = (slot, count) => lead + (cutsEnd - lead) * slot / count;

function filmMoment(reveal, now) {
    if (!reveal) return {
        phase: "waiting",
        slot: -1
    };
    const {
        start,
        end,
        deck
    } = reveal;
    if (now >= end) return {
        phase: "over",
        slot: deck.length
    };
    const elapsed = Math.max(0, (now - start) * drawMs / (end - start));
    if (elapsed < lead) return {
        phase: "pool",
        slot: -1
    };
    if (elapsed >= cutsEnd) return {
        phase: "lineup",
        slot: deck.length
    };
    const slot = Math.min(deck.length - 1, Math.floor((elapsed - lead) * deck.length / (cutsEnd - lead)));
    return {
        phase: "clip",
        slot,
        offset: elapsed - pickAt(slot, deck.length),
        duration: (cutsEnd - lead) / deck.length
    }
}
var poster = id => "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/" + briefs[id].art + ".webp";
var number2 = i => String(i).padStart(2, "0");
var portraitFocus = {
    mitti: [26, 29, 47],
    standoff: [74, 67, 38],
    hatking: [48, 48, 52]
};
var captions = {
    hatking: "Steal the crown",
    bombtag: "Pass the bomb",
    mitti: "Win the race",
    summit: "Survive the knockout",
    nazar: "Freeze on red",
    stones: "Read the glass",
    standoff: "Fewest marks wins",
    lightsout: "Last one standing"
};

function tile(id, i) {
    const el = document.createElement("div");
    el.className = "film-tile";
    el.style.setProperty("--i", i);
    el.style.backgroundImage = 'url("' + poster(id) + '")';
    el.innerHTML = "<span></span><strong></strong>";
    el.querySelector("strong").textContent = briefs[id].name;
    return el
}

function seriesFilm() {
    let root, raf = 0,
        key = "",
        serverOffset = 0,
        info, prior, previousVideo;
    const clips = new Map;
    const get2 = q => root.querySelector(q);
    const reduced = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

    function close3() {
        cancelAnimationFrame(raf);
        raf = 0;
        for (const v of clips.values()) {
            v.pause();
            v.removeAttribute("src");
            v.load();
            v.remove()
        }
        clips.clear();
        previousVideo = null;
        prior = info = null;
        key = "";
        root ? .remove();
        root = null
    }

    function build(data, pool) {
        root = document.createElement("section");
        root.className = "draw-film";
        root.setAttribute("aria-label", "Game draw");
        root.innerHTML = `<div class="film-screen" aria-hidden="true"></div><div class="film-veil"></div>
      <div class="film-top"><span><i></i> <span class="film-mode"></span></span><span class="film-index"></span></div>
      <div class="film-pool"><header><small></small><h2></h2></header><div class="film-grid"></div></div>
      <div class="film-slug"><small></small><h2></h2><p></p></div>
      <div class="film-lineup"><small>THE DRAW</small><h2>Your lineup</h2><ol></ol></div>
      <button type="button" class="film-exit" hidden>Leave match</button>
      <footer><span class="film-hint"  role="status"></span><div class="film-meter"></div></footer>`;
        get2(".film-mode").textContent = data.garden ? "Garden series" : "Quick Match";
        get2(".film-pool header small").textContent = number2(pool.length) + " GAMES   /   " + number2(data.count) + " PICKS";
        get2(".film-pool h2").textContent = "The draw";
        get2(".film-grid").style.setProperty("--cols", pool.length <= 4 ? pool.length : Math.ceil(pool.length / 2));
        get2(".film-grid").append(...pool.map(tile));
        root.style.setProperty("--count", data.count);
        document.body.append(root)
    }

    function prime(draw) {
        const deck = draw.deck;
        get2(".film-lineup ol").replaceChildren(...deck.map((id, i) => {
            const li = document.createElement("li"),
                card = tile(id, i);
            card.querySelector("span").textContent = number2(i + 1);
            li.append(card);
            return li
        }));
        if (reduced() || navigator.connection ? .saveData) return;
        for (const id of deck) {
            const media = Object.assign(document.createElement("video"), {
                crossOrigin: "anonymous"
            });
            if (!media.canPlayType("video/mp4")) break;
            media.defaultMuted = media.muted = true;
            media.playsInline = true;
            media.preload = "auto";
            media.src = "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/draw/" + id + ".mp4";
            clips.set(id, media)
        }
    }

    function change(m) {
        const {
            phase,
            slot
        } = m, {
            reveal: draw,
            count
        } = info;
        if (previousVideo) {
            previousVideo.pause();
            previousVideo.remove();
            previousVideo = null
        }
        root.dataset.phase = phase;
        const hint = get2(".film-hint"),
            index = get2(".film-index");
        if (phase === "lineup") {
            index.textContent = number2(count) + " / " + number2(count);
            hint.textContent = briefs[draw.deck[0]].name + " starts next"
        } else if (phase === "clip") {
            const id = draw.deck[slot],
                slug = get2(".film-slug"),
                screen2 = get2(".film-screen");
            const media = clips.get(id);
            const focus = portraitFocus[id];
            screen2.style.setProperty("--focus", (focus ? .[1] ? ? 50) + "%");
            screen2.style.backgroundImage = 'url("' + poster(id) + '")';
            if (media && !reduced()) {
                previousVideo = media;
                const rate = Math.min(1.18, 1160 / m.duration);
                if (m.offset > 75 && media.readyState > 0) media.currentTime = Math.min(1.15, rate * m.offset / 1e3);
                media.playbackRate = rate;
                if (focus && matchMedia("(orientation:portrait)").matches) media.animate(focus.map(x => ({
                    objectPosition: x + "% center"
                })), {
                    duration: m.duration,
                    delay: -m.offset,
                    fill: "both"
                });
                screen2.append(media);
                media.play().catch(() => media.remove())
            }
            slug.querySelector("small").textContent = "GAME " + number2(slot + 1);
            slug.querySelector("h2").textContent = briefs[id].name;
            slug.querySelector("p").textContent = captions[id];
            index.textContent = "PICK " + number2(slot + 1) + " / " + number2(count);
            const meter = get2(".film-meter");
            meter.replaceChildren(...Array.from({
                length: count
            }, (_, i) => {
                const item = document.createElement("i");
                item.className = i <= slot ? "selected" : "";
                if (i <= slot) item.textContent = briefs[draw.deck[i]].name;
                return item
            }));
            if (!reduced()) {
                slug.animate([{
                    opacity: 0,
                    transform: "translateY(14px)"
                }, {
                    opacity: 1,
                    transform: "none"
                }], {
                    duration: 190,
                    easing: "ease-out"
                });
                screen2.animate([{
                    filter: "brightness(1.35)",
                    transform: "scale(1.08)"
                }, {
                    filter: "brightness(1)",
                    transform: "scale(1)"
                }], {
                    duration: 330,
                    easing: "ease-out"
                })
            }
            hint.textContent = briefs[id].name
        } else {
            index.textContent = phase === "waiting" ? "GETTING READY" : "TROPHY SERIES";
            hint.textContent = phase === "waiting" ? "Getting ready" : "Choosing " + count + " games"
        }
    }

    function frame() {
        raf = 0;
        if (!root) return;
        const m = filmMoment(info.reveal, performance.now() + serverOffset);
        if (m.phase === "over") {
            close3();
            return
        }
        if (!prior || prior.phase !== m.phase || prior.slot !== m.slot) change(m);
        prior = m;
        if (info.reveal) raf = requestAnimationFrame(frame)
    }

    function update(q, leave2) {
        const pool = q ? .preview ? ? q ? .reveal ? .pool;
        if (!validPool(pool) || q.number !== 1 || q.count < 2) {
            if (root) close3();
            return
        }
        const nextKey = pool.join("/") + "-" + q.garden;
        if (!root || key !== nextKey || info ? .reveal && info.reveal.start !== q.reveal ? .start) {
            close3();
            build(q, pool);
            key = nextKey
        }
        const offset = q.now - performance.now();
        if (!info ? .reveal || Math.abs(offset - serverOffset) > 160) serverOffset = offset;
        if (q.reveal && !info ? .reveal) prime(q.reveal);
        info = q;
        if (!raf) frame();
        if (root) {
            const exit = get2(".film-exit");
            exit.hidden = !leave2 || !q.waiting || q.garden;
            exit.onclick = exit.hidden ? null : leave2;
            if (q.waiting) {
                const hint = get2(".film-hint"),
                    msg = q.ready ? "Players ready   " + q.ready + " / " + q.total : "Loading the arena";
                if (hint.textContent !== msg) hint.textContent = msg
            }
        }
    }
    return {
        update,
        close: close3
    }
}
var film = seriesFilm();
var badge;
var warning;
var screen;
var disposeScene;
var warningTimer;

function removeWarning() {
    clearTimeout(warningTimer);
    warning ? .remove();
    warning = null
}

function close() {
    film.close();
    removeWarning();
    badge ? .remove();
    badge = null;
    disposeScene ? .();
    disposeScene = null;
    screen ? .remove();
    screen = null
}

function standings(info, name3, spectating = false) {
    if (!badge || !info) return;
    const text2 = "Game " + info.number + " / " + info.count + "   \xB7   " + name3 + "   \xB7   " + (spectating ? "Spectating" : info.points + " pts");
    if (badge.textContent !== text2) badge.textContent = text2
}

function leg(info, name3) {
    removeWarning();
    badge ? ? = Object.assign(document.createElement("output"), {
        className: "series-badge"
    });
    standings(info, name3);
    document.body.append(badge);
    if (info.number === info.count && !document.querySelector('link[rel=prefetch][href="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/buzzer-baazi-host.glb"]')) {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.href = "https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/buzzer-baazi-host.glb";
        document.head.append(link)
    }
}

function warn(confirm) {
    removeWarning();
    if (document.pointerLockElement) document.exitPointerLock();
    warning = document.createElement("button");
    warning.className = "series-presence";
    warning.textContent = "Still playing?  \xB7  Stay in match";
    warning.setAttribute("aria-live", "assertive");
    const dismiss = () => {
        confirm();
        removeWarning()
    };
    warning.onclick = dismiss;
    document.body.append(warning);
    warning.focus({
        preventScroll: true
    });
    warningTimer = setTimeout(removeWarning, 2e4)
}
async function award(data) {
    close();
    const overlay = document.createElement("section");
    screen = overlay;
    overlay.className = "series-podium";
    overlay.setAttribute("aria-label", "Quick Match final standings");
    overlay.innerHTML = '<div class="podium-stage" aria-hidden="true"></div><div class="podium-caption"><small>BIGG BOSS 20 &nbsp; / &nbsp; QUICK MATCH</small><h1></h1><p></p></div><ol class="podium-board"></ol>';
    if (data.garden) {
        overlay.setAttribute("aria-label", "Garden series final standings");
        overlay.querySelector("small").textContent = "BIGG BOSS 20   /   GARDEN SERIES"
    }
    const winners = data.rows.filter(row => data.winners.includes(row.id));
    overlay.querySelector("h1").textContent = winners.map(p => p.name).join(" & ");
    overlay.querySelector("p").textContent = data.reason === "forfeit" ? "Last contestant standing" : winners.length > 1 ? "Joint Bigg Boss trophy winners" : "Bigg Boss trophy winner";
    const list = overlay.querySelector("ol");
    for (const row of data.rows) {
        const item = document.createElement("li"),
            name3 = document.createElement("span"),
            score = document.createElement("strong");
        name3.textContent = row.name;
        score.textContent = row.points + " pts";
        item.append(name3, score);
        list.append(item)
    }
    document.body.append(overlay);
    try {
        const {
            playPodium
        } = await
        import ("./shared-VL3RBKK6.js");
        if (screen === overlay) disposeScene = playPodium(overlay.firstElementChild, winners, Math.max(0, data.now - data.started))
    } catch {
        overlay.classList.add("podium-static")
    }
}
var seriesUI = {
    draw: film.update,
    leg,
    standings,
    warn,
    award,
    close
};
var roomNames = {
    garden: "Garden",
    living: "Living room",
    bath: "Washroom",
    bedroom: "Bedroom"
};
var female = new Set(["mahhi", "mary", "kanika", "aamrapali", "uditi", "arishfa", "love", "isha", "rhiti"]);

function point(radius, angle) {
    return [200 + radius * Math.sin(angle), 200 - radius * Math.cos(angle)]
}

function sector(index) {
    const angle = 2 * Math.PI * index / looks.length,
        half = Math.PI / looks.length;
    const start = angle - half,
        end = angle + half;
    const arc = (r, reverse) => "A " + r + " " + r + " 0 0 " + (reverse ? 0 : 1) + " ";
    return "M " + point(194, start + .012) + " " + arc(194, false) + point(194, end - .012) + " L " + point(108, end - .023) + " " + arc(108, true) + point(108, start + .023) + " Z"
}

function showClosetPicker(modal2, close3, actor, place, worn, wear) {
    let index = Math.max(0, looks.findIndex(look => look.id === worn));
    const segments = looks.map((look, i) => {
        const [x, y] = point(151, 2 * Math.PI * i / looks.length);
        const preview = look.id === "signature" ? actor : (female.has(actor) ? "f" : "m") + "-" + look.id;
        return `<g class="closet-sector" role="radio" aria-label="${look.name}" data-look="${look.id}">
      <path d="${sector(i)}"/><image x="${x-37}" y="${y-36}" width="74" height="72" href="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/wardrobe/${preview}.webp" aria-hidden="true"/>
      ${look.id===worn?`<circle class="worn-mark" cx="${x}" cy="${y+34}" r="2.5"/>`:""}
    </g>`
    }).join("");
    modal2(`<form class="closet-picker">
    <header><span>${roomNames[place]}</span><h2 id="closet-heading">Wardrobe</h2></header>
    <div class="closet-wheel"><svg viewBox="0 0 400 400" role="radiogroup" aria-labelledby="closet-heading">
      <circle class="closet-orbit" cx="200" cy="200" r="198"/>${segments}</svg>
      <div class="closet-hub" aria-live="polite"><small></small><strong></strong><span></span></div>
    </div>
    <footer><button type="button" class="closet-back"><kbd>Esc</kbd> Back</button><button type="submit" class="closet-apply"><kbd>Enter</kbd> <span>Wear outfit</span></button></footer>
  </form>`);
    const form = document.querySelector(".closet-picker"),
        hub = form.querySelector(".closet-hub");
    form.closest("dialog").dataset.screen = "closet-picker";
    const choices = [...form.querySelectorAll("[role=radio]")];

    function select(i, focus = false) {
        index = (i + looks.length) % looks.length;
        const look = looks[index];
        choices.forEach((choice, n2) => {
            choice.setAttribute("aria-checked", String(n2 === index));
            choice.setAttribute("tabindex", n2 === index ? "0" : "-1")
        });
        if (focus) choices[index].focus({
            preventScroll: true
        });
        hub.querySelector("strong").textContent = look.name;
        hub.querySelector("small").textContent = look.type;
        hub.querySelector("span").textContent = look.id === worn ? "Equipped" : "";
        form.querySelector(".closet-apply span").textContent = look.id === worn ? "Done" : "Wear outfit"
    }
    choices.forEach((choice, i) => {
        choice.onpointerenter = event => {
            if (event.pointerType === "mouse") select(i)
        };
        choice.onclick = () => {
            select(i, true);
            form.requestSubmit()
        };
        choice.onkeydown = event => {
            const key = event.key;
            if (["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown", "Home", "End", " ", "Enter"].includes(key)) {
                event.preventDefault();
                if (key === "Enter") {
                    if (!event.repeat) form.requestSubmit()
                } else if (key === " ") select(i, true);
                else select(key === "Home" ? 0 : key === "End" ? looks.length - 1 : index + (["ArrowUp", "ArrowLeft"].includes(key) ? -1 : 1), true)
            }
        }
    });
    form.querySelector(".closet-back").onclick = close3;
    form.onsubmit = event => {
        event.preventDefault();
        wear(looks[index].id)
    };
    select(index, true)
}

function gardenHotSeat(send2, enter, restore) {
    let frame = null,
        race = null,
        ready = false;
    const post = (type, values = {}) => frame ? .contentWindow ? .postMessage({
        type,
        ...values
    }, location.origin);

    function close3() {
        if (!frame) return;
        frame.remove();
        frame = null;
        race = null;
        ready = false;
        document.getElementById("playarea").inert = false;
        restore()
    }
    window.addEventListener("message", event => {
        if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow) return;
        const message = event.data;
        if (message ? .type === "studio-mic" && micSignals.includes(message.kind)) {
            countSignal("defence." + message.kind);
            return
        }
        if (message ? .type === "studio-ready") {
            ready = true;
            post("studio-state", {
                race
            });
            if (race.quick ? .waiting) send2({
                t: "matchReady",
                epoch: race.epoch
            });
            return
        }
        if (message ? .type === "studio-leave") {
            if (race.spectating) send2({
                t: "watchBuzzer",
                id: race.epoch,
                on: false
            });
            else send2({
                t: "hotSeatInput",
                epoch: race.epoch,
                cmd: "leave",
                ...race.studio.solo ? {
                    complete: message.complete === true,
                    points: message.points,
                    won: message.won === true
                } : {}
            });
            return
        }
        if (message ? .type === "studio-input" && !race.spectating && !race.studio.solo) {
            const input = message.input;
            if (input && ["buzz", "draft", "vote", "mic", "micEnd", "pcm"].includes(input.t)) {
                send2({ ...input,
                    t: "hotSeatInput",
                    cmd: input.t,
                    epoch: race.epoch
                })
            }
        }
    });
    return {
        close: close3,
        get active() {
            return !!frame
        },
        get epoch() {
            return race ? .epoch
        },
        speech(packet) {
            if (ready && packet.epoch === race ? .epoch) post("studio-speech", {
                packet
            })
        },
        update(next) {
            if (frame && next.epoch !== race.epoch) close3();
            race = next;
            if (!frame) {
                enter();
                frame = document.createElement("iframe");
                frame.id = "garden-hot-seat";
                frame.title = "The Hot Seat";
                frame.allow = "autoplay; microphone; fullscreen";
                frame.src = "/hot-seat?garden=1";
                document.getElementById("playarea").inert = true;
                document.body.append(frame);
                frame.focus()
            } else if (ready && !race.studio.solo) {
                post("studio-state", {
                    race
                });
                if (race.quick ? .waiting) send2({
                    t: "matchReady",
                    epoch: race.epoch
                })
            }
        }
    }
}

function createPagePresence(url) {
    let screen2 = null,
        socket2 = null,
        retry = null,
        delay2 = 1e3,
        hidden = false,
        soloPlayable = false;

    function detach() {
        clearTimeout(retry);
        retry = null;
        const ws = socket2;
        socket2 = null;
        if (ws) ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null;
        return ws
    }

    function announce() {
        socket2.send(JSON.stringify({
            t: "presence",
            screen: screen2,
            ...soloPlayable ? {
                playable: true
            } : {}
        }))
    }

    function retryLater() {
        if (!screen2 || hidden || retry) return;
        retry = setTimeout(() => {
            retry = null;
            connect2()
        }, delay2 + Math.random() * delay2 * .2);
        delay2 = Math.min(3e4, delay2 * 2)
    }

    function connect2() {
        if (!screen2 || hidden || socket2 || retry) return;
        let ws;
        try {
            ws = socket2 = new WebSocket(url)
        } catch {
            retryLater();
            return
        }
        ws.onopen = () => {
            delay2 = 1e3;
            announce()
        };
        ws.onmessage = event => {
            if (event.data.startsWith('{"t":"dm",')) return;
            const {
                t,
                token
            } = JSON.parse(event.data);
            if (t === "dialogueTicket" && screen2 === "solo") window.dispatchEvent(new CustomEvent("solo-dialogue", {
                detail: token
            }));
            if (t === "socialChange") window.dispatchEvent(new Event("social-change"));
            if (t === "maintenance") location.replace(screen2 === "solo" ? "/updating?mode=roam" : "/updating")
        };
        ws.onerror = () => {};
        ws.onclose = () => {
            if (socket2 !== ws) return;
            socket2 = null;
            retryLater()
        }
    }
    window.addEventListener("pagehide", () => {
        hidden = true;
        detach() ? .close()
    });
    window.addEventListener("pageshow", () => {
        hidden = false;
        connect2()
    });
    return {
        get soloSocket() {
            return screen2 === "solo" ? socket2 : null
        },
        show(kind) {
            if (screen2 === kind) {
                connect2();
                return
            }
            screen2 = kind;
            soloPlayable = false;
            if (socket2 ? .readyState === 1) announce();
            else connect2()
        },
        dialogue() {
            if (screen2 === "solo" && socket2 ? .readyState === 1) socket2.send(JSON.stringify({
                t: "dialogueTicket"
            }))
        },
        soloReady() {
            if (screen2 !== "solo" || soloPlayable) return;
            soloPlayable = true;
            if (socket2 ? .readyState === 1) announce()
        },
        take() {
            screen2 = null;
            delay2 = 1e3;
            soloPlayable = false;
            const ws = detach();
            return ws && ws.readyState <= WebSocket.OPEN ? ws : null
        }
    }
}
var active;
var clearPoll;

function askAfterExit(send2, id) {
    const box2 = document.createElement("aside");
    box2.className = "dm-feedback";
    box2.setAttribute("aria-label", "Optional arena feedback");
    const label3 = document.createElement("span");
    label3.textContent = "Enjoyed Khooni Darinda?";
    box2.append(label3);
    let timer;
    const close3 = () => {
        clearTimeout(timer);
        box2.remove();
        if (clearPoll === close3) clearPoll = null
    };
    clearPoll = close3;
    for (const [text2, up] of [
            ["Yes", true],
            ["No", false],
            ["\xD7", null]
        ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text2;
        if (up === null) button.setAttribute("aria-label", "Dismiss");
        button.onclick = () => {
            if (up !== null) send2("rate", {
                id,
                up
            });
            close3()
        };
        box2.append(button)
    }
    for (const type of ["pointerdown", "pointerup", "click"]) box2.addEventListener(type, e => e.stopPropagation());
    document.body.append(box2);
    timer = setTimeout(close3, 12e3)
}

function arenaGestures(modal2, signal) {
    const touch = () => modal2.setAttribute("data-touch", "");
    if (document.documentElement.hasAttribute("data-touch-viewport") || matchMedia("(pointer:coarse)").matches) touch();
    else modal2.addEventListener("pointerdown", e => {
        if (e.pointerType === "touch") touch()
    }, {
        signal,
        capture: true
    })
}

function leaveDeathmatch() {
    clearPoll ? .();
    active ? .(null, true)
}

function joinDeathmatch({
    game: game2,
    actor,
    notify: notify2,
    ws,
    arenaSocket: arenaSocket2,
    parkHouse: parkHouse2,
    restoreParkedHouse: restoreParkedHouse2,
    seat,
    recovery
}) {
    if (active) return;
    clearPoll ? .();
    if (ws ? .readyState !== 1) {
        notify2("Reconnecting to the house. Try again in a moment.");
        return
    }
    const controller = new AbortController,
        {
            signal
        } = controller;
    const modal2 = document.createElement("dialog");
    modal2.id = "deathmatch";
    arenaGestures(modal2, signal);
    const phone = !!recovery || modal2.hasAttribute("data-touch") || navigator.maxTouchPoints > 1 && /Mac|iPhone|iPad/.test(navigator.platform);
    modal2.setAttribute("aria-label", "Khooni Darinda \xB7 Vijaya");
    const exit = document.createElement("button");
    exit.className = "dm-quit";
    exit.setAttribute("aria-label", "Exit to garden");
    exit.innerHTML = '<span>Exit</span><img class="dm-mobile" src="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/deathmatch/345e8302d28eb29e/pads/logout-2.svg" alt="">';
    modal2.append(exit);
    let host = game2 ? .enterArena(phone);
    game2 = null;
    let sound = host ? .sound;
    if (recovery && globalThis.AudioContext) {
        try {
            sound = new AudioContext({
                latencyHint: "interactive"
            })
        } catch {}
    }

    function unlock() {
        if (sound && sound.state !== "running" && sound.state !== "closed") sound.resume().catch(() => {})
    }
    for (const type of ["touchend", "pointerup", "keydown"]) window.addEventListener(type, unlock, {
        capture: true,
        passive: true,
        signal
    });
    let intro = entrance(modal2, signal);
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "dm-retry";
    retry.textContent = "Retry";
    retry.hidden = true;
    modal2.querySelector(".dm-loading").append(retry);
    let play, admission, flight, stopFlight, parked = !!recovery;
    let retried = !!recovery;

    function end(reason, silent = false) {
        if (signal.aborted) return;
        forgetEntry();
        const rating = !silent && !reason && play && !intro.waiting && admission;
        controller.abort();
        stopFlight ? .(!!reason);
        host ? .stopCue ? .();
        modal2.close();
        modal2.remove();
        active = null;
        if (parked) restoreParkedHouse2(sound);
        else host ? .restore();
        if (reason) notify2(reason);
        else if (rating) askAfterExit((op, data) => {
            if (ws.readyState === 1) ws.send(JSON.stringify({
                t: "dm",
                op,
                ...data
            }))
        }, rating.id)
    }
    active = end;
    modal2.addEventListener("cancel", e => {
        e.preventDefault();
        if (play && !intro.waiting) play.menu();
        else if (!phone) end()
    }, {
        signal
    });
    exit.onclick = () => end();
    window.addEventListener("pagehide", e => {
        if (e.persisted) return;
        controller.abort();
        stopFlight ? .(false, true);
        host ? .stopCue ? .()
    }, {
        signal
    });
    document.body.append(modal2);
    modal2.showModal();
    if (document.pointerLockElement) document.exitPointerLock();

    function start(compact) {
        if (signal.aborted || flight) return;
        retry.hidden = true;
        intro.reset();
        const attempt = flight = new AbortController,
            life = attempt.signal;
        let link, wait, deadline, ready = false,
            joining = false,
            building = false;

        function send2(op, data = {}) {
            if (ws ? .readyState === 1 && !life.aborted) ws.send(JSON.stringify({
                t: "dm",
                op,
                ...data
            }))
        }
        stopFlight = (failed, unloading = false) => {
            if (life.aborted) return;
            clearTimeout(wait);
            clearTimeout(deadline);
            if (!unloading && ws ? .readyState === 1 && (joining || admission)) send2("leave", {
                failed
            });
            link ? .abort();
            attempt.abort();
            if (document.pointerLockElement && modal2.contains(document.pointerLockElement)) document.exitPointerLock();
            try {
                play ? .dispose()
            } finally {
                play = admission = flight = null;
                for (const el of [...modal2.children])
                    if (el !== exit && !el.classList.contains("dm-load")) el.remove()
            }
        };

        function fail(reason) {
            if (life.aborted) return;
            if (!reason) {
                end();
                return
            }
            forgetEntry();
            stopFlight(true);
            host ? .stopCue ? .();
            if (!intro.waiting) {
                modal2.querySelector(".dm-load") ? .remove();
                intro = entrance(modal2, signal);
                modal2.querySelector(".dm-loading").append(retry)
            }
            intro.status(reason);
            retry.hidden = false;
            retry.focus({
                preventScroll: true
            })
        }

        function progress(percent, label3) {
            if (!life.aborted && intro.waiting) intro.progress(percent, label3)
        }

        function arm(ms, reason) {
            clearTimeout(deadline);
            deadline = setTimeout(() => fail(reason), ms)
        }

        function spawn() {
            if (life.aborted || !play || !admission || ready || ws ? .readyState !== 1) return;
            play.reseat(admission.id);
            progress(98, "Finding a safe entrance");
            ready = true;
            arm(16e3, "The arena did not respond.");
            send2("ready")
        }
        async function build(id) {
            building = true;
            try {
                if (phone && !parked) {
                    parked = true;
                    host = null;
                    parkHouse2();
                    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                    if (life.aborted) return
                }
                const module = await
                import ("./shared-VA4QDGY5.js");
                if (life.aborted) return;
                const run = await module.buildArena({
                    id,
                    modal: modal2,
                    signal: life,
                    send: send2,
                    end: fail,
                    progress,
                    sound,
                    compact
                });
                if (life.aborted) {
                    run ? .dispose();
                    return
                }
                play = run;
                spawn()
            } catch (error) {
                if (life.aborted) return;
                console.error("Vijaya", error);
                fail(navigator.onLine ? "Arena loading interrupted. Retry with lighter graphics." : "Connection lost. Retry when online.")
            }
        }

        function connect2() {
            if (life.aborted) return;
            const current = arenaSocket2();
            if (current ? .readyState !== 1) {
                intro.status("Reconnecting to your house\u2026");
                wait = setTimeout(connect2, 300);
                return
            }
            ws = current;
            link = new AbortController;
            ws.addEventListener("close", e => {
                link.abort();
                joining = ready = false;
                admission = null;
                if (e.code === 4001) {
                    end("Arena disconnected.");
                    return
                }
                if (!intro.waiting) {
                    fail("Connection lost. Retry to rejoin the arena.");
                    return
                }
                arm(35e3, "The house connection was lost.");
                connect2()
            }, {
                signal: link.signal
            });
            ws.addEventListener("message", ({
                data
            }) => {
                if (typeof data !== "string" || !data.startsWith('{"t":"dm",')) return;
                const m = JSON.parse(data);
                if (m.op === "exit") {
                    joining = false;
                    admission = null;
                    fail(m.reason || "The arena is unavailable.");
                    return
                }
                if (m.op === "admit") {
                    joining = false;
                    admission = m;
                    if (phone) rememberEntry(seat, retried);
                    arm(118e3, "Loading took too long.");
                    if (!building) void build(m.id);
                    else {
                        intro.status("Preparing the arena");
                        spawn()
                    }
                    return
                }
                if (!play || !admission || !ready) return;
                try {
                    play.message(m);
                    if (m.op === "spawn" && intro.waiting && !life.aborted) {
                        clearTimeout(deadline);
                        host ? .stopCue ? .();
                        intro.progress(100, "");
                        intro.reveal();
                        if (phone && seat) {
                            const stable = setTimeout(forgetEntry, 2e3);
                            life.addEventListener("abort", () => clearTimeout(stable), {
                                once: true
                            })
                        }
                    }
                } catch (e) {
                    console.error("Arena entry", e);
                    fail("The arena could not start. Please retry.")
                }
            }, {
                signal: link.signal
            });
            joining = true;
            send2("enter", {
                actor,
                touch: phone
            })
        }
        arm(18e3, "The house connection was lost.");
        connect2()
    }
    retry.onclick = () => {
        unlock();
        retried = false;
        start(true)
    };
    if (recovery === "manual") {
        intro.status("Loading was interrupted. Tap Retry to rejoin.");
        retry.hidden = false
    } else start(phone)
}
var put = (node2, value) => {
    if (node2.textContent !== value) node2.textContent = value
};

function actionKeys(key) {
    return key === "stones" ? shortcut("left") + " / " + shortcut("right") + " Choose   \xB7   " + shortcut("jump") + " Jump" : "Click / " + shortcut("pistolFire") + (key === "lightsout" ? " Strike" : " Fire") + "   \xB7   " + shortcut("run") + " Sprint   \xB7   " + shortcut("jump") + " Jump"
}

function scoreLine(key, r) {
    if (key === "stones") return r.finish != null ? r.finish.toFixed(2) + " s" : (r.steps ? r.score : r.progress) + " / " + bridge.rows + " panes";
    if (key === "standoff") {
        const marks = r.marks ? ? r.score;
        return marks + (marks === 1 ? " mark" : " marks") + "  \xB7  " + r.hits + (r.hits === 1 ? " hit" : " hits")
    }
    return (r.outAt != null ? "Out" : r.hp + " HP") + "  \xB7  " + (r.progress ? ? r.score) + " KO"
}

function showOrder(v) {
    return v.key === "stones" ? (a, b) => (a.finish ? ? Infinity) - (b.finish ? ? Infinity) || b.progress - a.progress || Number(a.outAt != null) - Number(b.outAt != null) : v.key === "standoff" ? (a, b) => a.marks - b.marks || b.hits - a.hits : (a, b) => (b.outAt ? ? Infinity) - (a.outAt ? ? Infinity) || b.progress - a.progress || b.hp - a.hp || b.hits - a.hits
}

function showHud(root, name3) {
    const box2 = document.createElement("div");
    box2.className = "sh-hud";
    box2.hidden = true;
    box2.innerHTML = `<div class="sh-status"><small></small><b></b><i></i></div>
    <div class="sh-cross"><i></i></div><div class="sh-struck"></div>
    <div class="sh-base"><b></b><span></span><i></i></div>`;
    root.append(box2);
    const $3 = q => box2.querySelector(q),
        title = $3(".sh-status small"),
        signal = $3(".sh-status b"),
        bar = $3(".sh-status i");
    const prop = $3(".sh-base b"),
        points = $3(".sh-base span"),
        health = $3(".sh-base i"),
        hit = $3(".sh-struck"),
        cross = $3(".sh-cross");
    return (state, pre) => {
        const v = state.circuit,
            h = v.showdown;
        box2.hidden = !h || state.kind !== "round" || !!pre || !!state.quick ? .waiting;
        if (box2.hidden) return;
        const me = v.bodies[state.me ? .id],
            ownResult = showingOwnResult(me, v.time);
        const id = me && (!me.done || ownResult) ? state.me.id : arenaLook.follow;
        const b = v.bodies[id] ? ? me;
        if (!b) {
            box2.hidden = true;
            return
        }
        const watch = !me || me.done,
            t = v.time;
        const stones = v.key === "stones",
            duel = v.key === "standoff";
        let head, call, first, value, amount = 0,
            tone = "idle";
        if (stones) {
            head = "Glass bridge";
            call = b.progress === bridge.rows ? "Jump to finish" : b.act === "jump" ? "In the air" : b.side === 1 ? "Right \u2192" : "\u2190 Left";
            amount = b.progress / bridge.rows;
            first = watch ? "Spectating" : "Your route";
            value = b.progress + " / " + bridge.rows;
            tone = "bridge"
        } else if (duel) {
            head = "Signal " + h.index + " / " + draws;
            const fired = h.signal >= 0 && b.fired === h.signal;
            if (fired) {
                call = b.hitAt === b.attackAt ? "Hit" : "Miss";
                tone = call === "Hit" ? "good" : "danger"
            } else if (h.signal >= 0) {
                call = "Draw";
                tone = "good";
                amount = Math.max(0, Math.min(1, (h.closes - t) / signalDuration))
            } else if (h.warning) {
                call = "Ready";
                tone = "warning"
            } else call = h.resolved != null ? "Time" : "Hold";
            first = "Revolver";
            value = (b.marks === 1 ? "1 mark" : b.marks + " marks") + "  \xB7  " + (b.hits === 1 ? "1 hit" : b.hits + " hits")
        } else {
            head = h.alive + " left";
            call = h.light === "live" ? "Live" : h.light === "warning" ? "Lights off in 1" : "Blackout";
            tone = h.light === "warning" ? "warning" : h.light === "live" ? "good" : "night";
            if (t < blackoutGrace) {
                call = "Get ready";
                amount = t / blackoutGrace
            }
            first = props[b.prop].name;
            value = b.hp + " HP";
            health.style.transform = "scaleX(" + b.hp / 100 + ")"
        }
        if (ownResult || watch && !id) {
            const finished = me ? .finish != null;
            head = finished ? "Bridge cleared" : "Out";
            call = finished ? me.finish.toFixed(2) + " s" : stones ? "Glass broke" : "Knocked out";
            first = stones ? "Your route" : first;
            tone = finished ? "good" : "danger";
            amount = 0
        } else if (watch) {
            head = me ? .finish != null ? "Finished \xB7 Watching" : me ? "Out \xB7 Watching" : "Watching";
            call = state.roster.find(p => p.id === id) ? .name || name3(id);
            amount = 0;
            tone = "idle"
        }
        if (box2.dataset.tone !== tone) box2.dataset.tone = tone;
        put(title, head);
        put(signal, call);
        put(prop, first);
        put(points, value);
        bar.style.transform = "scaleX(" + amount + ")";
        health.hidden = duel || stones;
        cross.hidden = watch || stones;
        if (!cross.hidden) {
            cross.classList.toggle("recent", t - b.hitAt < .24);
            cross.classList.toggle("waiting", duel ? h.signal < 0 || h.signal === b.fired : b.readyAt > t || t < blackoutGrace);
            cross.classList.toggle("close", heldClose(b.prop))
        }
        hit.classList.toggle("on", !stones && !watch && t - b.hurtAt < .22)
    }
}
var text = (el, value) => {
    if (el.textContent !== value) el.textContent = value
};

function chart() {
    const {
        rows
    } = mazeLayout, base = document.createElement("canvas");
    base.width = rows[0].length;
    base.height = rows.length;
    const ctx = base.getContext("2d");
    ctx.fillStyle = "#0e1516";
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.fillStyle = "#4c5a59";
    for (let z = 0; z < rows.length; z++) {
        const row = rows[z];
        let start = -1;
        for (let x = 0; x <= row.length; x++) {
            if (row[x] === "." && start < 0) start = x;
            if (row[x] !== "." && start >= 0) {
                ctx.fillRect(start, z, x - start, 1);
                start = -1
            }
        }
    }
    return base
}

function seekConsole(root, name3) {
    const panel = document.createElement("section");
    panel.className = "maze-hud";
    panel.hidden = true;
    panel.innerHTML = '<div class="maze-route"><canvas aria-label="Maze map and route to the active helipad"></canvas><div><span>Signal</span><strong></strong><time></time></div></div><div class="maze-status" role="status"><small></small><strong></strong></div><div class="maze-vitals"><div class="maze-life" role="progressbar" aria-label="Health" aria-valuemin="0" aria-valuemax="100"><i></i></div><b></b><span>HP</span><em></em><b></b><span>RDS</span></div><i class="maze-reticle"></i><div class="maze-hit"></div>';
    root.append(panel);
    const map = panel.querySelector("canvas"),
        g = map.getContext("2d"),
        [legLabel, time2] = panel.querySelectorAll(".maze-route strong,.maze-route time");
    const [small, title] = panel.querySelector(".maze-status").children, [hpBar, hp, , divider, ammo] = panel.querySelector(".maze-vitals").children;
    let state, base, field, signal = "",
        legPath = [],
        lastCell = "",
        lastDraw = 0,
        stamp = 0;
    const px = x => (x - mazeLayout.x) / mazeLayout.cell,
        pz = z => (z - mazeLayout.z) / mazeLayout.cell;

    function renderMap(v, b, t) {
        const key = Math.round(b.x * 2) + "/" + Math.round(b.z * 2);
        if (key !== lastCell) {
            lastCell = key;
            legPath = pathTo(b, v.seek.pad, field)
        }
        const span = 188,
            scale = map.width / span,
            cx = px(b.x),
            cz = pz(b.z);
        g.setTransform(scale, 0, 0, scale, map.width / 2 - cx * scale, map.height / 2 - cz * scale);
        g.fillStyle = "#0e1516";
        g.fillRect(cx - span / 2, cz - span / 2, span, span);
        g.drawImage(base, 0, 0);
        g.beginPath();
        g.moveTo(cx, cz);
        for (const p of legPath) g.lineTo(px(p.x), pz(p.z));
        g.strokeStyle = "#d5b978";
        g.lineWidth = 2.5;
        g.lineJoin = "round";
        g.stroke();
        const x = px(v.seek.pad.x),
            z = pz(v.seek.pad.z);
        g.beginPath();
        g.arc(x, z, v.seek.radius / mazeLayout.cell, 0, Math.PI * 2);
        g.fillStyle = "#315d4b";
        g.fill();
        g.strokeStyle = "#b3e5b8";
        g.lineWidth = 1.6;
        g.stroke();
        g.fillStyle = "#d5ffe0";
        g.font = "bold 10px system-ui";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("H", x, z);
        for (const m of v.seek.monsters) {
            const d = Math.hypot(m.x - b.x, m.z - b.z);
            if (d > 5) continue;
            g.globalAlpha = Math.max(.22, 1 - d / 7) * (.82 + .18 * Math.sin(t * 5));
            g.fillStyle = "#ff7357";
            g.beginPath();
            g.arc(px(m.x), pz(m.z), 3.6, 0, Math.PI * 2);
            g.fill()
        }
        g.globalAlpha = 1;
        g.save();
        g.translate(cx, cz);
        const local = b === v.bodies[state.me ? .id] && !b.done;
        g.rotate(local ? -arenaLook.angle : Math.PI - b.yaw);
        g.fillStyle = "#fff5df";
        g.strokeStyle = "#152524";
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(0, -6);
        g.lineTo(4.2, 4.5);
        g.lineTo(0, 3);
        g.lineTo(-4.2, 4.5);
        g.closePath();
        g.stroke();
        g.fill();
        g.restore();
        g.setTransform(1, 0, 0, 1, 0, 0)
    }

    function update(next) {
        const v = next ? .circuit,
            show = !!v ? .seek ? .pad && next.kind === "round" && !next.quick ? .waiting;
        state = show ? next : null;
        panel.hidden = !show;
        if (!show) {
            signal = "";
            return
        }
        stamp = performance.now();
        const token = next.epoch + "/" + v.go + "/" + v.seek.leg;
        if (signal !== token) {
            signal = token;
            if (!base) {
                base = chart();
                map.width = map.height = 220
            }
            field = flowFrom(v.seek.pad);
            lastCell = "";
            lastDraw = 0
        }
        tick()
    }

    function tick() {
        if (!state || document.hidden) return;
        const v = state.circuit,
            gs = v.seek,
            own = v.bodies[state.me ? .id],
            watching = !own || own.done || own.away;
        const id = watching ? arenaLook.follow ? ? Object.keys(v.bodies).find(k => !v.bodies[k].done && !v.bodies[k].away) : state.me.id;
        const b = v.bodies[id] ? ? own;
        const now = performance.now(),
            t = v.time + Math.min(.3, (now - stamp) / 1e3),
            left = Math.max(0, Math.ceil(gs.deadline - t));
        const safe = !!b && !b.done && b.stamped === gs.leg;
        panel.dataset.safe = String(safe);
        panel.dataset.watch = String(watching);
        panel.dataset.urgent = String(!safe && left <= 7);
        text(legLabel, gs.leg + "/3");
        text(time2, left + "s");
        const health = b ? .hp ? ? 0;
        hpBar.setAttribute("aria-valuenow", health);
        hpBar.firstChild.style.transform = "scaleX(" + health / 100 + ")";
        text(hp, String(health));
        text(ammo, String(b ? .ammo ? ? 0));
        panel.style.setProperty("--hurt", b ? String(Math.max(0, .56 - (t - b.hurtAt) * .68)) : 0);
        panel.classList.toggle("maze-confirm", !!b && t - b.hitAt < .19);
        const changed = gs.leg === 1 ? t : t - (gs.leg - 1) * 30;
        const announce = watching || changed < 3.4 || safe && t - b.stampAt < 2.5 || !safe && left <= 5;
        small.parentElement.hidden = !announce || state.now < v.go;
        if (watching) {
            text(small, [own ? .reason ? ? "Spectating", gs.heat === 1 ? "Back in round 2" : "Final round"].join("  \xB7  "));
            text(title, id ? "Watching " + (state.roster.find(p => p.id === id) ? .name ? ? name3(id)) : "Round over")
        } else {
            text(small, safe ? "CHECKED IN" : "SIGNAL " + String(gs.leg).padStart(2, "0"));
            text(title, safe ? "Stay on the pad for shelter" : left <= 5 ? "Signal closing" : "Reach the helipad")
        }
        if (b && now - lastDraw > 90) {
            lastDraw = now;
            renderMap(v, b, t)
        }
    }
    return {
        update,
        tick
    }
}

function royaleHud(root, name3) {
    const hud = document.createElement("section");
    hud.className = "tag-strip";
    hud.hidden = true;
    hud.innerHTML = '<div class="tag-fuse"><i></i><strong></strong><b></b></div><span></span>';
    const hint = document.createElement("div");
    hint.className = "tag-action";
    hint.hidden = true;
    const shade = document.createElement("div");
    shade.className = "tag-danger";
    shade.hidden = true;
    const round = document.createElement("div");
    round.className = "royale-count";
    round.hidden = true;
    root.append(shade, hud, hint, round);
    const display = hud.querySelector("strong"),
        clock = hud.querySelector("b"),
        detail = hud.querySelector("span");
    const text2 = (el, value) => {
        if (el.textContent !== value) el.textContent = value
    };
    let current = null,
        stamp = 0;

    function update(s) {
        current = s;
        stamp = performance.now();
        const v = s ? .circuit,
            g = v ? .tag,
            roundLive = s ? .kind === "round" && !s.quick ? .waiting;
        root.classList.toggle("tag-round", !!(g || v ? .crown || v ? .lava || v ? .seek) && roundLive);
        root.classList.toggle("seek-round", !!v ? .seek && roundLive);
        root.classList.toggle("royale-board", !!v ? .royale && !roundLive && !s.quick ? .waiting);
        round.hidden = !roundLive || !v ? .royale;
        if (!round.hidden) text2(round, "ROUND " + v.royale.number + " / " + v.royale.count + (s.me ? "   \xB7   " + (s.roster.find(r => r.id === s.me.id) ? .total ? ? 0) + " PTS" : "   \xB7   SPECTATING"));
        hud.classList.toggle("crown-strip", !!v ? .crown);
        if (roundLive && v ? .lava) {
            const out = v.bodies[s.me ? .id] ? .done;
            hud.hidden = shade.hidden = true;
            hint.hidden = !out;
            hint.classList.remove("ready");
            if (out) text2(hint, "Out this round  \xB7  Spectating");
            return
        }
        if (roundLive && v ? .crown) {
            const crown = v.crown,
                id2 = s.me ? .id,
                owned = !!id2 && id2 === crown.carrier;
            hud.hidden = false;
            shade.hidden = true;
            hud.classList.toggle("holding", owned);
            hud.classList.remove("critical");
            text2(display, owned ? "Your crown" : crown.carrier ? s.roster.find(p => p.id === crown.carrier) ? .name || name3(crown.carrier) : "Free crown");
            text2(detail, owned ? "Every second scores" : crown.carrier ? id2 ? "Catch the wearer to steal" : "Crown wearer" : "Run into the crown");
            const score = v.bodies[id2] ? .score;
            text2(clock, score == null ? "" : score + " pts");
            hint.hidden = true;
            return
        }
        if (!roundLive || !g) {
            shade.hidden = hint.hidden = hud.hidden = true;
            return
        }
        const id = s.me ? .id,
            b = v.bodies[id],
            carrier = g.carrier === id && !!id;
        const displayName = key => s.roster.find(row => row.id === key) ? .name || name3(key);
        const who = g.carrier ? displayName(g.carrier) : "";
        hud.hidden = false;
        shade.hidden = !carrier || s.now < v.go;
        hud.classList.toggle("holding", carrier);
        text2(display, carrier ? "YOU HAVE IT" : who || "ALL CLEAR");
        text2(detail, g.alive + " left" + (b ? .done ? "   /   Spectating" : s.spectating ? "   /   Watching" : ""));
        let msg = "";
        if (s.now >= v.go) {
            if (g.blast && v.time - g.blast.at < 1.65) msg = g.blast.id === id ? "Out this round  \xB7  0 pts" : displayName(g.blast.id) + " is out";
            else if (b ? .done) msg = v.royale ? .next ? "Back in " + events[v.royale.next].name : "Watching the survivors";
            else if (b && b.y >= roofY - .1 && bridges.some(p => p.timed && inside(p, b.x, b.z, 2.7) && bridgeState(p, v.time) === "warning")) msg = "Bridge opening  \xB7  Jump!";
            else if (carrier) msg = g.target ? "Pass to " + displayName(g.target) + "  \xB7  " + (matchMedia("(pointer:coarse)").matches ? "Tap Pass" : "Click / " + shortcut("interact")) : "Get close to pass";
            else if (g.last === id && g.protect > v.time) msg = "Passed  \xB7  Safe from a return";
            else if (b && b.boost > v.time) msg = "Speed boost"
        }
        hint.hidden = !msg;
        text2(hint, msg);
        hint.classList.toggle("ready", carrier && !!g.target)
    }

    function tick() {
        if (hud.hidden) return;
        const s = current,
            v = s.circuit,
            g = v.tag;
        if (v.crown) {
            const me2 = v.bodies[s.me ? .id],
                target = v.crown.carrier ? v.bodies[v.crown.carrier] : {
                    x: 0,
                    z: 0
                };
            const track = !!(me2 && target && me2 !== target);
            hud.classList.toggle("bearing", track);
            if (track) hud.style.setProperty("--bearing", Math.atan2(target.x - me2.x, me2.z - target.z) + arenaLook.angle + "rad");
            return
        }
        const elapsed = s.now >= v.go ? Math.min(.25, (performance.now() - stamp) / 1e3) : 0;
        const left = Math.max(0, g.until - v.time - elapsed);
        text2(clock, g.carrier ? (left < 5 ? left.toFixed(1) : Math.ceil(left)) + "s" : "");
        hud.classList.toggle("critical", !!g.carrier && left < 3);
        const me = v.bodies[s.me ? .id],
            it = v.bodies[g.carrier];
        if (it && me && it !== me && !me.done) {
            const bearing = Math.atan2(it.x - me.x, me.z - it.z) + arenaLook.angle;
            hud.style.setProperty("--bearing", bearing + "rad");
            hud.classList.add("bearing")
        } else hud.classList.remove("bearing")
    }
    return {
        update,
        tick
    }
}

function clashFeedback(emit) {
    let token = "",
        prior, highest = 0,
        lock = 0,
        sampled = 0;
    const pending = [];

    function predict(s, now) {
        const v = s ? .circuit,
            b = v ? .bodies[s.me ? .id];
        if (!prior || v ? .key !== "village" || s.kind !== "round" || s.now < v.go || !b || b.done || b.respawnAt || b.reloadAt || !b.hp) return;
        if (v.capture && (b.stun > v.time || b.away || b.captive || b.carrier || b.dropAt || v.capture.resume > v.time || v.capture.over)) return;
        if (now < lock || b.ammo <= pending.length || b.readyAt > v.time + Math.min(.1, (now - sampled) / 1e3) + .002) return;
        pending.push(now);
        lock = now + 1e3 * kits2[b.slot].delay;
        emit("fire", b)
    }

    function update(s, now) {
        const v = s ? .circuit,
            id = s ? .me ? .id;
        const key = v ? .key === "village" && s.kind === "round" && !s.replay ? [s.epoch, s.serial, id].join("/") : "";
        if (!key || key !== token || v.time < prior ? .time) {
            token = key;
            highest = 0;
            lock = 0;
            pending.length = 0;
            prior = null;
            if (!token) return
        }
        const me = v.bodies[id],
            last = prior ? .bodies[id];
        sampled = now;
        if (v.capture ? .round !== prior ? .capture ? .round) {
            pending.length = 0;
            lock = 0
        }
        while (pending.length && now - pending[0] > 550) pending.shift();
        if (prior) {
            for (const [other, b] of Object.entries(v.bodies)) {
                const old = prior.bodies[other];
                if (!old || b.shotsFired <= old.shotsFired) continue;
                if (other !== id) {
                    emit("remote", b, me);
                    continue
                }
                const count = b.shotsFired - old.shotsFired;
                const predicted = pending.splice(0, count).length;
                if (count > predicted) emit("fire", b)
            }
            if (me && last) {
                if (me.respawnAt || me.slot !== last.slot || me.reloadAt) {
                    pending.length = 0;
                    lock = 0
                }
                if (me.slot !== last.slot) emit("swap", me);
                if (me.reloadAt && !last.reloadAt) emit("reload", me);
                if (!me.reloadAt && last.reloadAt && me.ammo > last.ammo && !me.respawnAt && me.slot === last.slot) emit("ready", me);
                if (me.hp < last.hp || me.stun > last.stun) emit("hurt", me)
            }
        }
        let confirm = "";
        for (const trace of v.traces ? ? []) {
            if (trace.id <= highest) continue;
            highest = trace.id;
            if (prior && trace.by === id && trace.hit) confirm = trace.scored ? "score" : confirm || "hit"
        }
        if (me && last && me.score > last.score) confirm = v.capture ? "delivery" : "score";
        if (confirm) emit(confirm, me);
        prior = v
    }
    return {
        predict,
        update
    }
}
var limit = x => Math.max(-1, Math.min(1, x));

function drawMusic(context) {
    let track, request2, ready, buffer, owner, go;

    function stop() {
        request2 ? .abort();
        request2 = null;
        if (track) {
            track.stop();
            track = null
        }
        go = null
    }

    function update(q) {
        const ctx = context();
        if (!(q ? .reveal || q ? .preview) || !ctx || document.hidden) {
            if (track || request2) stop();
            return
        }
        if (ctx !== owner) {
            stop();
            owner = ctx;
            buffer = null
        }
        if (!buffer && !request2 && Date.now() > (ready ? ? 0)) {
            const job = request2 = new AbortController;
            fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/mix/draw.mp3", {
                signal: job.signal
            }).then(r2 => {
                if (!r2.ok) throw Error("Draw unavailable");
                return r2.arrayBuffer()
            }).then(b => ctx.decodeAudioData(b)).then(b => {
                if (owner === ctx) buffer = b
            }).catch(() => {
                if (!job.signal.aborted) ready = Date.now() + 3e4
            }).finally(() => {
                if (request2 === job) request2 = null
            })
        }
        const r = q.reveal;
        if (!r || !buffer || go === r.start || ctx.state !== "running") return;
        const offset = Math.max(0, (q.now - r.start) / 1e3);
        if (offset >= buffer.duration) return;
        const mix = gameMix(ctx),
            source = ctx.createBufferSource(),
            env = ctx.createGain();
        source.buffer = buffer;
        source.connect(env).connect(mix.music);
        env.gain.setValueAtTime(.001, ctx.currentTime);
        env.gain.linearRampToValueAtTime(.52, ctx.currentTime + .026);
        source.onended = () => {
            source.disconnect();
            env.disconnect();
            if (track === source) track = null
        };
        source.start(0, offset);
        track = source;
        go = r.start
    }
    return {
        update,
        stop
    }
}

function showdownCues(context, permitted) {
    const bank = sampleBank(context, permitted);
    const voices = new Set,
        strides = new Map;
    let prev, token = "",
        serial = 0,
        stepNumber = 0;
    const reset = () => {
        prev = null;
        token = "";
        serial = 0;
        strides.clear();
        bank.stop();
        for (const o of voices) o.stop();
        voices.clear()
    };

    function update(s, follow, angle = 0) {
        const v = s ? .circuit,
            h = v ? .showdown,
            ctx = context();
        if (!h || s.kind !== "round" || s.quick ? .waiting || s.quick ? .reveal || !permitted() || document.hidden || ctx ? .state !== "running") {
            if (token) reset();
            return
        }
        const round = s.epoch + "/" + v.go;
        if (token !== round) {
            reset();
            token = round;
            bank.warm(v.key)
        }
        const id = follow ? ? s.me ? .id,
            b = v.bodies[id],
            prior = prev;
        prev = v;
        if (!b || !prior || s.now < v.go || prior.time >= v.time || v.time - prior.time > .38) return;
        const mix = gameMix(ctx),
            t = v.time,
            last = prior.showdown,
            me = v.bodies[s.me ? .id],
            own = prior.bodies[s.me ? .id];
        const dark = h.light === "dark",
            duel = v.key === "standoff";

        function sweep(start, end, duration2, level, pan = 0, shape = "sine", delay2 = 0) {
            if (voices.size >= 18 || !level) return;
            const at = ctx.currentTime + delay2,
                o = ctx.createOscillator(),
                env = ctx.createGain(),
                stereo = ctx.createStereoPanner();
            stereo.pan.value = limit(pan);
            o.type = shape;
            o.frequency.setValueAtTime(start, at);
            o.frequency.exponentialRampToValueAtTime(end, at + duration2 * .84);
            env.gain.setValueAtTime(1e-4, at);
            env.gain.linearRampToValueAtTime(level, at + .009);
            env.gain.exponentialRampToValueAtTime(1e-4, at + duration2);
            o.connect(env).connect(stereo).connect(mix.effects);
            voices.add(o);
            o.onended = () => {
                voices.delete(o);
                o.disconnect();
                stereo.disconnect();
                env.disconnect()
            };
            o.start(at);
            o.stop(at + duration2 + .01)
        }

        function locate(p) {
            const x = p.x - b.x,
                z = p.z - b.z,
                d = Math.hypot(x, z);
            const behind = h.light && clearFraction(p, b) < 1;
            return {
                d,
                pan: (x * Math.cos(angle) - z * Math.sin(angle)) / Math.max(1.55, d),
                gain: (behind ? .3 : 1) / (1 + d * .26)
            }
        }
        if (me && own) {
            if (!own.done && me.done && me.finish != null) mix.cue("finish", .43);
            if (me.outAt != null && own.outAt == null) {
                sweep(156, 35, .76, .43);
                bank.play("fall", .37)
            }
            if (me.hurtAt !== own.hurtAt) {
                sweep(124, 59, .32, .23);
                bank.play("push", .38, 0, .78)
            }
        }
        if (h.broken) {
            if (h.glint && (!last.glint || last.front !== h.front)) {
                const p = locate(stoneSpot(h.front + 1, h.glint));
                sweep(988, 989, .42, .195 * p.gain, p.pan);
                sweep(1479, 1482, .53, .16 * p.gain, p.pan, "sine", .075)
            }
            h.broken.forEach((time2, i) => {
                if (time2 == null || last.broken[i] != null) return;
                const p = locate(stoneSpot(i + 1, -h.open[i]));
                bank.play("glass", .69 * p.gain, p.pan, .73);
                bank.play("rubble", .36 * p.gain, p.pan, 1.48);
                for (let j = 0; j < 4; j++) sweep(2350 + j * 457, 800 + j * 350, .24, .078 * p.gain, p.pan, "sine", j * .032)
            });
            for (const [pid, r] of Object.entries(v.bodies)) {
                if (!prior.bodies[pid]) continue;
                if (r.outAt != null) {
                    if (prior.time < r.outAt + .826 && t >= r.outAt + .826) {
                        const p2 = locate(r);
                        bank.play("splash", .48 * p2.gain, p2.pan, .79)
                    }
                    continue
                }
                if (r.landed === prior.bodies[pid].landed) continue;
                const p = locate(r);
                bank.play("land", p.gain * .27, p.pan);
                if (pid === id) sweep(438 + r.progress * 18, 443 + r.progress * 18, .28, .14)
            }
            if (b.act === "jump" && prior.bodies[id] ? .act !== "jump") mix.cue("vault", .27);
            return
        }
        if (duel) {
            if (h.warning && !last.warning) {
                bank.play("latch", .42, 0, .8);
                sweep(314, 251, .17, .095)
            }
            if (h.signal !== last.signal && h.signal >= 0) {
                bank.play("bell", .39, 0, 1.21);
                sweep(784, 784, .24, .17);
                sweep(1047, 1047, .29, .16, 0, "triangle", .052)
            } else if (last.signal >= 0 && h.signal < 0) {
                bank.play("latch", .29, 0, .7);
                if (me && me.fired !== last.signal) sweep(202, 86, .39, .21)
            }
        } else if (h.light !== last.light) {
            bank.play("latch", .29, 0, h.light === "live" ? 1.06 : .72);
            if (h.light === "warning") {
                sweep(494, 464, .16, .11, 0, "triangle");
                sweep(494, 464, .18, .108, 0, "triangle", .34)
            } else {
                sweep(dark ? 382 : 47, dark ? 37 : 434, .68, .26, 0, "triangle");
                sweep(dark ? 192 : 92, dark ? 33 : 576, .59, .153)
            }
        }
        for (const it of h.events) {
            if (it.serial <= serial) continue;
            serial = it.serial;
            if (t - it.at > .34) continue;
            const {
                pan,
                gain
            } = locate(it), close3 = heldClose(it.prop);
            if (close3) {
                const high = it.prop === "blade";
                sweep(high ? 810 : 394, high ? 146 : 74, .22, .17 * gain, pan, "triangle");
                bank.play(it.to ? "push" : high ? "metal" : "wood", (it.to ? .47 : .22) * gain, pan, high ? 1.41 : .89)
            } else {
                bank.play(duel ? "metal" : "latch", .32 * gain, pan, duel ? .69 : 1.24);
                sweep(duel ? 209 : 984, duel ? 46 : 154, duel ? .34 : .21, .34 * gain, pan, "triangle");
                sweep(duel ? 110 : 320, 50, .26, .22 * gain, pan)
            }
            if (it.to && it.by === id) mix.cue("mark", .24, 0, 1.21);
            if (!it.to && duel && it.by === id) sweep(201, 72, .41, .22)
        }
        let count = 0;
        for (const [pid, r] of Object.entries(v.bodies)) {
            const past = prior.bodies[pid];
            if (!past || r.done) continue;
            const self2 = pid === id;
            if (!self2 && !h.light) continue;
            const p = locate(r);
            if (p.d > 10) continue;
            if (past.act === "jump" && r.act !== "jump") {
                bank.play("land", .23 * p.gain, p.pan);
                continue
            }
            if (r.act === "jump") continue;
            const dist = Math.hypot(r.x - past.x, r.z - past.z);
            if (!dist || dist > 2.3) continue;
            const stride = (strides.get(pid) ? ? 0) + dist;
            strides.set(pid, stride % 1.63);
            if (stride >= 1.63 && (self2 || count++ < 2)) {
                bank.play(++stepNumber % 2 ? "step1" : "step2", p.gain * (self2 ? .14 : dark ? .3 : .14), p.pan, .85 + stepNumber % 5 * .06)
            }
        }
    }
    return {
        update,
        stop: reset
    }
}

function seekSound(context) {
    const files2 = ["tension", "signal", "shriek", "call-open", "call-final", "call-warn", ...Array.from({
        length: 6
    }, (_, i) => "step-" + i)];
    const decoded = new Map,
        active2 = new Set,
        feet = new Map,
        sight = new Map;
    let voice2 = null,
        intro = false,
        spokenWarning = false,
        token = "",
        session2 = 0,
        bed = null,
        bedPending = false,
        last = null,
        focus = null,
        leg2 = 0,
        lastShriek = -10,
        warning2 = false;

    function audioFile(c, name3) {
        if (!decoded.has(name3)) decoded.set(name3, fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/maze/" + name3 + ".ogg").then(async r => {
            if (!r.ok) throw Error(r.status);
            return c.decodeAudioData(await r.arrayBuffer())
        }).catch(() => {
            decoded.delete(name3);
            return null
        }));
        return decoded.get(name3)
    }

    function stop() {
        if (!token) return;
        token = "";
        session2++;
        for (const src of active2) {
            try {
                src.stop()
            } catch {}
        }
        active2.clear();
        feet.clear();
        sight.clear();
        voice2 = null;
        intro = spokenWarning = false;
        bed = null;
        bedPending = false;
        last = null;
        focus = null;
        leg2 = 0;
        warning2 = false;
        lastShriek = -10
    }

    function wire(c, src, volume, pan = 0, cutoff = 1e4) {
        const gain = c.createGain(),
            panner = c.createStereoPanner(),
            filter = c.createBiquadFilter();
        panner.pan.value = pan;
        filter.type = "lowpass";
        filter.frequency.value = cutoff;
        gain.gain.value = volume;
        src.connect(filter).connect(panner).connect(gain).connect(effectsBus(c));
        active2.add(src);
        src.onended = () => {
            active2.delete(src);
            src.disconnect();
            filter.disconnect();
            panner.disconnect();
            gain.disconnect()
        };
        return {
            gain,
            filter
        }
    }
    async function cue(c, key, volume, offset = 0, duration2 = .4, pan = 0, cutoff = 11e3, rate = 1) {
        const epoch = session2,
            when = c.currentTime,
            buffer = await audioFile(c, key);
        if (!buffer || !token || epoch !== session2 || document.hidden || c.currentTime - when > .25) return;
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = rate;
        const {
            gain
        } = wire(c, src, volume, pan, cutoff), len = Math.min(duration2, buffer.duration - offset);
        if (len <= 0) return;
        const at = c.currentTime,
            end = at + len / rate;
        gain.gain.setValueAtTime(1e-4, at);
        gain.gain.linearRampToValueAtTime(volume, at + .012);
        gain.gain.setValueAtTime(volume, Math.max(at + .014, end - .09));
        gain.gain.exponentialRampToValueAtTime(1e-4, end);
        src.start(at, offset, len)
    }
    async function announce(c, key) {
        if (!settings.dialogue) return;
        const epoch = session2,
            buffer = await audioFile(c, "call-" + key);
        if (!buffer || epoch !== session2 || !settings.dialogue || document.hidden) return;
        if (voice2) {
            try {
                voice2.stop()
            } catch {}
        }
        const src = c.createBufferSource();
        src.buffer = buffer;
        wire(c, src, .63, 0, 5100);
        voice2 = src;
        const ended = src.onended;
        src.onended = () => {
            ended();
            if (voice2 === src) voice2 = null
        };
        src.start()
    }

    function tone(c, from, to, duration2, volume, type = "sine", pan = 0, delay2 = 0) {
        const s = c.createOscillator(),
            at = c.currentTime + delay2;
        s.type = type;
        const {
            gain
        } = wire(c, s, volume, pan, 3200);
        s.frequency.setValueAtTime(from, at);
        s.frequency.exponentialRampToValueAtTime(to, at + duration2);
        gain.gain.setValueAtTime(1e-4, at);
        gain.gain.linearRampToValueAtTime(volume, at + .006);
        gain.gain.exponentialRampToValueAtTime(1e-4, at + duration2);
        s.start(at);
        s.stop(at + duration2 + .012)
    }
    async function startBed(c) {
        const epoch = session2;
        bedPending = true;
        const buffer = await audioFile(c, "tension");
        if (epoch !== session2) return;
        bedPending = false;
        if (!buffer || !token || document.hidden) return;
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const env = wire(c, src, 1e-4, 0, 950);
        bed = { ...env,
            src
        };
        src.start()
    }

    function update(state, follow, angle = 0) {
        const v = state ? .circuit;
        if (!v ? .seek || state.kind !== "round" || state.quick ? .waiting || document.hidden) {
            stop();
            return
        }
        const c = context();
        if (!c || c.state !== "running") return;
        const key = state.epoch + "/" + v.go;
        if (token !== key) {
            stop();
            token = key;
            session2++;
            for (const f of files2) audioFile(c, f)
        }
        if (!bed && !bedPending) startBed(c);
        const id = watchState(state, follow) ? .focus ? ? state.me ? .id,
            ear = v.bodies[id];
        if (!ear) return;
        const me = state.me ? .id,
            own = v.bodies[me],
            previousOwn = last ? .bodies[me];
        if (own ? .done && previousOwn && !previousOwn.done && v.time >= last.time && v.time - last.time < .9) {
            cue(c, "shriek", .23, 1.45, .84, 0, 1900, .83);
            tone(c, 83, 33, .33, .18)
        }
        const gs = v.seek,
            t = v.time,
            cut = focus !== id || !last || t < last.time || t - last.time > 1.15;
        focus = id;
        if (cut) {
            feet.clear();
            sight.clear()
        }
        const view = state.me ? .id === id ? angle : ear.yaw + Math.PI;
        const space = (p, key2) => {
            const x = p.x - ear.x,
                z = p.z - ear.z,
                d = Math.hypot(x, z);
            let cache = sight.get(key2);
            if (!cache || t - cache.t > .24) {
                cache = {
                    t,
                    open: d < .9 || clearLine(ear, p)
                };
                sight.set(key2, cache)
            }
            return {
                d,
                pan: Math.max(-.84, Math.min(.84, (Math.cos(view) * x - Math.sin(view) * z) / Math.max(1, d))),
                volume: (cache.open ? 1 : .28) / (1 + d * .34),
                filter: cache.open ? 1e4 : 740
            }
        };
        if (leg2 !== gs.leg) {
            leg2 = gs.leg;
            warning2 = false;
            cue(c, "signal", .24, 2.4, 1.75)
        }
        const left = gs.deadline - t;
        if (!settings.dialogue && voice2) {
            try {
                voice2.stop()
            } catch {}
            voice2 = null
        }
        if (!intro && state.now >= v.go) {
            intro = true;
            if (t < 3) announce(c, gs.heat === 1 ? "open" : "final")
        }
        if (!spokenWarning && left <= 5 && left > 2 && ear.stamped !== gs.leg && !ear.done && id === state.me ? .id) {
            spokenWarning = true;
            announce(c, "warn")
        }
        if (left < 6 && !warning2 && ear.stamped !== gs.leg) {
            warning2 = true;
            cue(c, "signal", .25, 14.2, 2.65)
        }
        let pressure = 0;
        for (const m of gs.monsters) {
            const a = space(m, m.type);
            pressure = Math.max(pressure, Math.max(0, 1 - a.d / 9) * (a.filter < 1e3 ? .43 : 1));
            const old = last ? .seek.monsters.find(n2 => n2.type === m.type);
            if (!cut && old && (old.swipeAt !== m.swipeAt || old.hitAt !== m.hitAt) && t - lastShriek > 2.2 && a.d < 10) {
                lastShriek = t;
                cue(c, "shriek", .26 * a.volume, .86, 1.23, a.pan, a.filter, .86 + (m.type === "smile" ? .23 : 0))
            }
        }
        if (bed) {
            bed.gain.gain.setTargetAtTime((.105 + pressure * .13 + (left < 10 && ear.stamped !== gs.leg ? .035 : 0)) * (voice2 ? .6 : 1), c.currentTime, voice2 ? .11 : .56);
            bed.filter.frequency.setTargetAtTime(1200 + pressure * 3800, c.currentTime, .55)
        }
        for (const [pid, b] of Object.entries(v.bodies)) {
            if (b.done || b.away) continue;
            const old = last ? .bodies[pid],
                self2 = pid === id,
                dx = old ? Math.hypot(b.x - old.x, b.z - old.z) : 0;
            const a = self2 ? {
                volume: 1,
                pan: 0,
                filter: 11e3
            } : space(b, pid);
            if (a.d > 9) continue;
            let f = feet.get(pid);
            if (!f) {
                f = {
                    next: 0,
                    i: Math.abs(pid.charCodeAt(0)) % 6
                };
                feet.set(pid, f)
            }
            if (!cut && dx > 0 && dx < 1.6 && b.speed > .22) {
                f.next -= dx;
                if (f.next <= 0) {
                    f.next = b.crouched ? .66 : b.speed > 3.5 ? 1.51 : 1.2;
                    f.i = (f.i + 1) % 6;
                    cue(c, "step-" + f.i, (b.crouched ? .105 : b.speed > 3.5 ? .31 : .23) * a.volume, 0, .32, self2 ? f.i % 2 ? .11 : -.11 : a.pan, a.filter, b.speed > 3.5 ? 1.08 : .96)
                }
            }
            if (!cut && old && b.shotsFired > old.shotsFired) {
                tone(c, 146, 39, .18, .43 * a.volume, "triangle", a.pan);
                tone(c, 985, 140, .062, .27 * a.volume, "sawtooth", a.pan);
                if (self2 && b.hitAt !== old.hitAt) tone(c, 310, 170, .09, .095)
            }
        }
        const prior = last ? .bodies[id];
        if (!cut && prior) {
            if (prior.lamp !== ear.lamp) tone(c, 760, 260, .032, .06, "triangle");
            if (ear.stampAt !== prior.stampAt) {
                tone(c, 375, 475, .145, .12);
                tone(c, 555, 655, .22, .095, "sine", 0, .1)
            }
            if (ear.hp < prior.hp) tone(c, 82, 43, .24, .22)
        }
        last = v
    }
    return update
}

function tickSpacing(left) {
    const u = Math.max(0, Math.min(1, left / 11));
    return .116 + .68 * u ** 1.26
}

function tagCues(context) {
    let buffer, token = "",
        lastBlast = -1,
        lastPass = 0,
        nextTick = 0,
        lastLaunch = -1,
        lastBoost = 0,
        turn = -1;
    const live = new Set;

    function stop() {
        for (const src of live) src.stop();
        live.clear();
        token = "";
        turn = -1
    }

    function effect(duration2, cutoff, level, attack = .002, delay2 = 0, band = 0, pan = 0) {
        const c = context();
        if (!c || c.state !== "running" || document.hidden) return;
        if (!buffer || buffer.sampleRate !== c.sampleRate) {
            buffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        }
        const src = c.createBufferSource(),
            gain = c.createGain(),
            filter = c.createBiquadFilter(),
            at = c.currentTime + delay2;
        src.buffer = buffer;
        filter.type = band ? "bandpass" : "lowpass";
        filter.Q.value = band || .78;
        filter.frequency.setValueAtTime(cutoff, at);
        filter.frequency.exponentialRampToValueAtTime(cutoff * (band ? .72 : .19), at + duration2);
        gain.gain.setValueAtTime(1e-4, at);
        gain.gain.exponentialRampToValueAtTime(level, at + attack);
        gain.gain.exponentialRampToValueAtTime(1e-4, at + duration2);
        const stereo = pan && c.createStereoPanner ? .();
        src.connect(filter).connect(gain);
        if (stereo) {
            stereo.pan.value = pan;
            gain.connect(stereo).connect(effectsBus(c))
        } else gain.connect(effectsBus(c));
        src.onended = () => {
            src.disconnect();
            filter.disconnect();
            gain.disconnect();
            if (stereo) stereo.disconnect();
            live.delete(src)
        };
        live.add(src);
        src.start(at, Math.random() * .1, duration2)
    }
    return (s, follow, angle = 0) => {
        const v = s ? .circuit,
            g = v ? .tag;
        if (!g || s.kind !== "round" || s.quick ? .waiting || s.now < v.go || document.hidden) {
            if (token) stop();
            return
        }
        const key = s.epoch + "/" + s.serial,
            t = v.time,
            me = v.bodies[s.me ? .id];
        if (token !== key) {
            stop();
            token = key;
            lastBlast = -1;
            lastPass = g.passes;
            lastLaunch = -1;
            lastBoost = 0
        }
        if (g.blast && g.blast.at !== lastBlast) {
            lastBlast = g.blast.at;
            if (t - lastBlast < .5) {
                effect(.84, 330, 1.35, .01);
                effect(.28, 4800, .31)
            }
        }
        if (g.passes !== lastPass) {
            lastPass = g.passes;
            const close3 = g.carrier === s.me ? .id || g.last === s.me ? .id;
            effect(.15, 2900, close3 ? .32 : .105, .018);
            effect(.098, 490, close3 ? .75 : .19, .003, .038)
        }
        if (me ? .launch >= 0 && me.launch !== lastLaunch) {
            lastLaunch = me.launch;
            if (t - lastLaunch < .35) effect(.41, 1200, .42, .065)
        }
        if (me ? .boost > t) {
            if (t > lastBoost) effect(.35, 1800, .29, .055);
            lastBoost = me.boost
        }
        const it = v.bodies[g.carrier];
        if (!it || t >= g.until) return;
        if (g.turn !== turn || nextTick < t - .09) {
            nextTick = t;
            turn = g.turn
        }
        const listener = v.bodies[follow] ? ? (me && !me.done ? me : it);
        const dx = it.x - listener.x,
            dz = it.z - listener.z,
            d = Math.hypot(dx, dz);
        const pan = .72 * (dx * Math.cos(angle) - dz * Math.sin(angle)) / Math.max(2, d);
        const locality = listener === it ? 1 : Math.max(.115, .83 / (1 + d * .22));
        while (nextTick <= t + .092 && nextTick < g.until - .025) {
            const left = g.until - nextTick,
                heat = 1 - Math.min(1, left / 8);
            const delay2 = Math.max(0, nextTick - t),
                loud = locality * (.66 + heat * .34);
            effect(.041, 5800 + heat * 1800, .45 * loud, 7e-4, delay2, 2.1, pan);
            effect(.082, 1580, .38 * loud, .001, delay2 + .011, 3.7, pan);
            effect(.113, 385, .7 * loud, .002, delay2, 0, pan);
            if (left < 3) effect(.083, 252, .85 * loud * heat, .002, delay2 + .024, 0, pan);
            nextTick += tickSpacing(left)
        }
    }
}
var GREEN_SFX = "red-light.mp3";
var nazarCues = {
    release: [0, .81, .39],
    turn: [1, .75, .54],
    lock: [2, .71, .37],
    laser: [3, .92, .68],
    safe: [4, .83, .4]
};

function nazarPitch(z) {
    const near = Math.min(1, Math.max(0, 1 - (z - line) / 40));
    return 1 + .55 * near * near * (3 - 2 * near)
}

function nazarMix(s, prior, follow, angle = 0) {
    const v = s.circuit,
        {
            signal,
            bodies,
            time: time2
        } = v;
    const me = s.me ? .id,
        own = bodies[me];
    const id = follow ? ? (own && !own.done ? me : Object.keys(bodies).find(k => !bodies[k].done));
    const listener = bodies[id] ? ? own;
    const rate = listener ? nazarPitch(listener.z) : 1;
    const same = prior ? .epoch === s.epoch && prior.serial === s.serial && prior.circuit.go === v.go;
    const before = same ? prior.circuit : null;
    const events2 = [];
    if (time2 - signal.since < .3 && (!before || before.signal.since !== signal.since)) {
        events2.push({
            cue: signal.light === "amber" ? "turn" : signal.light === "red" ? "lock" : "release",
            rate,
            late: Math.max(0, time2 - signal.since)
        })
    }
    if (before && own ? .finish != null && before.bodies[me] ? .finish == null && time2 - own.finish < .4) {
        events2.push({
            cue: "safe"
        })
    }
    let best = 0,
        pan = 0;
    for (const [key, body] of Object.entries(bodies)) {
        if (body.outAt == null || time2 - body.outAt > .36 || before ? .bodies[key] ? .outAt != null) continue;
        const dx = body.x - (listener ? .x ? ? 0),
            dz = body.z - (listener ? .z ? ? 0);
        const distance = Math.hypot(dx, dz);
        const level = key === me ? 1 : key === id ? .9 : .67 / (1 + distance * .042);
        if (level > best) {
            best = level;
            pan = key === me ? 0 : Math.max(-.85, Math.min(.85, (dx * Math.cos(angle) - dz * Math.sin(angle)) / Math.max(distance, 5)))
        }
    }
    if (best) events2.push({
        cue: "laser",
        level: best,
        pan
    });
    const pressure = Math.min(1, Math.max(0, 1 - (s.until - s.now) / 3e4));
    const air = signal.light === "red" ? .065 : signal.light === "amber" ? .18 : .245;
    return {
        events: events2,
        rate,
        air: listener ? .done ? 0 : air * (1 + .23 * pressure)
    }
}
var grass = surfaces.indexOf("grass");

function grassContact({
    foot,
    dx,
    dz,
    own,
    angle,
    speed
}, variant) {
    const distance = Math.hypot(dx, dz);
    const pan = own ? foot ? .085 : -.085 : (dx * Math.cos(angle) - dz * Math.sin(angle)) / (distance + 1);
    const gain = own ? .65 : .27 / (1 + .09 * distance * distance);
    return {
        offset: (grass * 5 + variant) * .85,
        pan,
        level: gain * Math.min(1, speed / 3.2),
        rate: .98 + .013 * variant + .01 * foot
    }
}

function nazarSound(context) {
    let bank, pending, raw, retryAt = 0,
        bus, prior, steps, stepJob, stepRetry = 0;
    let greenBuffer, greenJob;

    function load(ctx) {
        if (ctx && GREEN_SFX && !greenJob) {
            greenJob = fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/" + encodeURIComponent(GREEN_SFX)).then(r => {
                if (!r.ok) throw Error("HTTP " + r.status);
                return r.arrayBuffer()
            }).then(bytes => ctx.decodeAudioData(bytes)).then(buffer => {
                greenBuffer = buffer
            }).catch(error => console.warn("Nazar green sound unavailable", GREEN_SFX, error))
        }
        if (ctx && !steps && !stepJob && performance.now() >= stepRetry) {
            stepJob = fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/steps/footfalls.wav").then(r => {
                if (!r.ok) throw Error("Footsteps unavailable");
                return r.arrayBuffer()
            }).then(bytes => ctx.decodeAudioData(bytes)).then(b => {
                steps = b
            }).catch(() => {
                stepRetry = performance.now() + 5e3
            }).finally(() => {
                stepJob = null
            })
        }
        if (bank || performance.now() < retryAt) return;
        raw ? ? = fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/audio/nazar-court.wav?v=stereo1").then(r => {
            if (!r.ok) throw Error("Nazar effects unavailable");
            return r.arrayBuffer()
        }).catch(() => {
            raw = null;
            retryAt = performance.now() + 5e3;
            return null
        });
        if (ctx && !pending) {
            pending = raw.then(bytes => bytes && ctx.decodeAudioData(bytes)).then(buffer => {
                bank = buffer
            }).catch(() => {
                retryAt = performance.now() + 5e3
            }).finally(() => {
                pending = raw = null
            })
        }
    }

    function start(ctx) {
        const output = ctx.createGain(),
            air = ctx.createGain(),
            loop = ctx.createBufferSource();
        output.gain.value = .8;
        output.connect(effectsBus(ctx));
        air.gain.value = 0;
        air.connect(output);
        loop.buffer = bank;
        loop.loop = true;
        loop.loopStart = 5;
        loop.loopEnd = 9;
        const shelf = ctx.createBiquadFilter();
        shelf.type = "highshelf";
        shelf.frequency.value = 325;
        shelf.gain.value = 10;
        loop.connect(shelf).connect(air);
        loop.start(ctx.currentTime, 5);
        return {
            ctx,
            output,
            air,
            loop,
            sources: new Set,
            variants: new Map,
            level: 0,
            rate: 1
        }
    }

    function stopGreen() {
        if (!bus.green) return;
        bus.green.stop();
        bus.green = null
    }

    function updateGreen({
        signal,
        time: time2
    }, listening) {
        const {
            light,
            since,
            turnSeconds,
            until
        } = signal;
        const backFacing = light === "green" && time2 >= since + (turnSeconds ? ? .64) && time2 < until;
        if (!listening || !backFacing) {
            stopGreen();
            return
        }
        if (!greenBuffer || bus.greenSince === since) return;
        stopGreen();
        const length = Math.min(greenBuffer.duration, until - time2);
        if (!(length > .015)) return;
        const {
            ctx,
            output
        } = bus, t = ctx.currentTime;
        const src = ctx.createBufferSource(),
            gain = ctx.createGain();
        src.buffer = greenBuffer;
        src.connect(gain).connect(output);
        const fade = Math.min(.012, length / 3);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(.56, t + fade);
        gain.gain.setValueAtTime(.56, t + length - fade);
        gain.gain.linearRampToValueAtTime(0, t + length);
        bus.greenSince = since;
        bus.green = src;
        src.onended = () => {
            src.disconnect();
            gain.disconnect();
            if (bus ? .green === src) bus.green = null
        };
        src.start(t, 0, length)
    }

    function stop() {
        prior = null;
        if (!bus) return;
        stopGreen();
        const {
            output,
            ctx,
            loop,
            sources
        } = bus;
        bus = null;
        const t = ctx.currentTime;
        output.gain.setTargetAtTime(0, t, .005);
        loop.onended = () => output.disconnect();
        loop.stop(t + .03);
        for (const src of sources) src.stop(t + .03)
    }

    function footfall({
        detail
    }) {
        if (!bus || !steps || document.hidden || prior ? .circuit.signal.light === "red" || bus.ctx.state !== "running") return;
        if (!detail.own && bus.sources.size >= 9) return;
        const variant = ((bus.variants.get(detail.id) ? ? 0) + 1 + Math.floor(Math.random() * 4)) % 5;
        bus.variants.set(detail.id, variant);
        const step = grassContact(detail, variant);
        play(step, steps, [step.offset, .84, 1])
    }

    function play({
        cue,
        late = 0,
        level = 1,
        pan = 0,
        rate = 1
    }, sample = bank, [offset, duration2, volume] = nazarCues[cue]) {
        const {
            ctx,
            output,
            sources
        } = bus, t = ctx.currentTime;
        const src = ctx.createBufferSource(),
            gain = ctx.createGain();
        src.buffer = sample;
        src.playbackRate.value = rate;
        gain.gain.value = volume * level;
        src.connect(gain);
        const stereo = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        if (stereo) {
            stereo.pan.value = pan;
            gain.connect(stereo).connect(output)
        } else gain.connect(output);
        sources.add(src);
        src.onended = () => {
            sources.delete(src);
            src.disconnect();
            gain.disconnect();
            stereo ? .disconnect()
        };
        const length = cue === "turn" ? Math.min(duration2, (duration2 - late) * rate) : duration2;
        if (length < duration2) {
            const end = t + length / rate;
            gain.gain.setValueAtTime(volume * level, end - .022);
            gain.gain.linearRampToValueAtTime(0, end)
        }
        src.start(t, offset, length)
    }

    function update(s, follow, angle) {
        if (!s || s.kind !== "round" || s.circuit ? .key !== "nazar" || s.replay || document.hidden) {
            stop();
            return
        }
        const ctx = context();
        load(ctx);
        if (!bank || ctx ? .state !== "running" || s.quick ? .waiting || s.now < s.circuit.go) {
            stop();
            return
        }
        if (bus && (bus.ctx !== ctx || prior ? .epoch !== s.epoch || prior ? .serial !== s.serial || prior ? .circuit.go !== s.circuit.go)) stop();
        bus ? ? = start(ctx);
        const {
            air,
            events: events2,
            rate
        } = nazarMix(s, prior, follow, angle);
        prior = s;
        updateGreen(s.circuit, air > 0);
        if (rate !== bus.rate) {
            bus.loop.playbackRate.setTargetAtTime(rate, ctx.currentTime, .12);
            bus.rate = rate
        }
        if (air !== bus.level) {
            bus.air.gain.setTargetAtTime(air, ctx.currentTime, air < bus.level ? .035 : .14);
            bus.level = air
        }
        for (const event of events2) play(event)
    }
    return {
        update,
        stop,
        footfall
    }
}

function clashSound(context, enabled) {
    let active2, master;
    const cache = new Map;

    function sample(audio, type, slot, indoor) {
        const shot = type === "fire",
            key = shot ? slot + "/" + indoor : type;
        if (cache.has(key)) return cache.get(key);
        const duration2 = shot ? [.33, .24, .49][slot] : type === "reload" ? .34 : .15;
        const rate = audio.sampleRate,
            buffer = audio.createBuffer(1, Math.ceil(duration2 * rate), rate);
        const data = buffer.getChannelData(0);
        let fast = 0,
            slow = 0,
            prev = 0;
        for (let i = 0; i < data.length; i++) {
            const t = i / rate,
                n2 = Math.random() * 2 - 1;
            fast += (n2 - fast) * .45;
            slow += (n2 - slow) * .042;
            const edge = n2 - prev;
            prev = n2;
            const pulse = (at, fall) => t < at ? 0 : Math.exp(-(t - at) * fall);
            if (shot) {
                const decay = [24, 34, 16][slot],
                    punch = [.7, .56, .95][slot];
                data[i] = Math.tanh((.76 * edge * pulse(0, 210) + 1.2 * fast * pulse(.002, 66) + 4.7 * slow * pulse(0, decay) + .24 * edge * pulse(.032, 155)) * punch)
            } else if (type === "score" || type === "hit") {
                data[i] = edge * (.39 * pulse(0, 114) + .26 * pulse(.025, 170)) + (type === "score" ? 2.25 * slow * pulse(.019, 28) : 0)
            } else if (type === "hurt") {
                data[i] = Math.tanh(3.6 * slow * pulse(0, 21) + fast * pulse(0, 51))
            } else {
                data[i] = .31 * edge * (pulse(0, 185) + pulse(type === "reload" ? .25 : .042, 140)) + .73 * fast * pulse(.012, type === "reload" ? 13 : 34)
            }
            data[i] *= Math.min(1, (data.length - i) / 180)
        }
        if (shot)
            for (let i = data.length - 1; i >= 0; i--) {
                const r = i - Math.round(rate * (indoor ? .043 : .081)),
                    q = i - Math.round(rate * (indoor ? .087 : .128));
                data[i] += (data[r] ? ? 0) * (indoor ? .21 : .095) + (data[q] ? ? 0) * .09
            }
        cache.set(key, buffer);
        return buffer
    }
    return (type, b, listener, angle, indoor) => {
        if (!enabled() || document.hidden) return;
        const audio = context();
        if (!audio || audio.state === "closed") return;
        if (active2 !== audio) {
            active2 = audio;
            cache.clear();
            master = audio.createDynamicsCompressor();
            master.threshold.value = -13;
            master.ratio.value = 5;
            master.attack.value = .002;
            master.release.value = .14;
            master.connect(effectsBus(audio))
        }
        const remote2 = type === "remote",
            id = remote2 ? "fire" : type;
        const src = audio.createBufferSource(),
            gain = audio.createGain();
        src.buffer = sample(audio, id, b.slot, indoor);
        src.playbackRate.value = .97 + Math.random() * .06;
        let pan = null;
        if (remote2) {
            const x = b.x - (listener ? .x ? ? 0),
                z = b.z - (listener ? .z ? ? 0),
                distance = Math.max(1, Math.hypot(x, z));
            gain.gain.value = .5 / (1 + distance * .19);
            if (audio.createStereoPanner) {
                pan = audio.createStereoPanner();
                pan.pan.value = .86 * (x * Math.cos(angle) - z * Math.sin(angle)) / distance
            }
        } else gain.gain.value = id === "fire" ? .65 : id === "score" ? .59 : id === "hit" ? .48 : .34;
        src.connect(gain);
        if (pan) gain.connect(pan).connect(master);
        else gain.connect(master);
        src.onended = () => {
            src.disconnect();
            gain.disconnect();
            pan ? .disconnect()
        };
        src.start()
    }
}
var files;

function loadLoops() {
    return files ? ? = Promise.all(["idle", "load"].map(async id => {
        const res = await fetch("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/mitti-" + id + ".wav");
        if (!res.ok) throw Error("Engine sample " + res.status);
        return res.arrayBuffer()
    })).catch(err => {
        files = null;
        throw err
    })
}
var clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

function motor(ctx, buffers, master) {
    const output = ctx.createGain(),
        pan = ctx.createStereoPanner(),
        presence2 = ctx.createBiquadFilter();
    presence2.type = "highshelf";
    presence2.frequency.value = 650;
    presence2.gain.value = 4;
    output.gain.value = 0;
    output.connect(presence2).connect(pan).connect(master);
    const channels = buffers.map(buffer => {
        const source = ctx.createBufferSource(),
            gain = ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.value = 0;
        source.connect(gain).connect(output);
        source.start();
        return {
            source,
            gain
        }
    });
    return {
        update(b, level, balance) {
            const at = ctx.currentTime,
                speed = Math.abs(b.speed),
                load = Math.abs(b.throttle ? ? 0);
            const spin = Math.abs(b.drift || 0) * load * (1 - (b.rearLock || 0));
            const blend = clamp(speed / 23 * .64 + load * .58 + spin * .5, 0, 1);
            const rates = [.9 + speed * .022 + load * .2, .95 + speed * .022 + load * .19 + spin * .42];
            for (let i = 0; i < 2; i++) {
                channels[i].source.playbackRate.setTargetAtTime(rates[i], at, .13);
                channels[i].gain.gain.setTargetAtTime(i ? Math.sin(blend * Math.PI * .5) : Math.cos(blend * Math.PI * .5), at, .1)
            }
            pan.pan.setTargetAtTime(balance, at, .11);
            output.gain.setTargetAtTime(level, at, .065)
        },
        stop() {
            for (const {
                    source,
                    gain
                } of channels) {
                source.stop();
                source.disconnect();
                gain.disconnect()
            }
            output.disconnect();
            presence2.disconnect();
            pan.disconnect()
        }
    }
}

function dirtSound() {
    const voices = new Map;
    let ctx = null,
        buffers, pending, retryAfter = 0,
        master, road, roadGain, roadFilter, thud, hitAt;

    function stop() {
        for (const voice2 of voices.values()) voice2.stop();
        voices.clear();
        hitAt = void 0;
        if (road) {
            road.stop();
            road.disconnect();
            roadGain.disconnect();
            roadFilter.disconnect();
            road = null
        }
        if (master) {
            master.disconnect();
            master = null
        }
    }

    function update(audio, v, me) {
        if (!v || !me) {
            stop();
            return
        }
        if (!audio || audio.state !== "running") {
            loadLoops().catch(() => {});
            stop();
            return
        }
        if (ctx !== audio) {
            stop();
            ctx = audio;
            buffers = pending = null
        }
        if (!buffers) {
            if (!pending && performance.now() > retryAfter) {
                const owner = ctx;
                pending = loadLoops().then(rows => Promise.all(rows.map(data => owner.decodeAudioData(data.slice(0))))).then(result => {
                    if (owner === ctx) buffers = result
                }).catch(() => {
                    retryAfter = performance.now() + 5e3
                }).finally(() => {
                    if (owner === ctx) pending = null
                })
            }
            return
        }
        if (!master) {
            master = ctx.createDynamicsCompressor();
            master.threshold.value = -12;
            master.ratio.value = 3;
            master.connect(effectsBus(ctx));
            const noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 1.5), ctx.sampleRate),
                samples = noise.getChannelData(0);
            let seed = 407,
                low = 0;
            for (let i = 0; i < samples.length; i++) {
                seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
                const n2 = seed / 2147483648 - 1;
                low = .76 * low + .24 * n2;
                samples[i] = .67 * low + .33 * n2
            }
            thud = noise;
            road = ctx.createBufferSource();
            road.buffer = noise;
            road.loop = true;
            roadGain = ctx.createGain();
            roadGain.gain.value = 0;
            roadFilter = ctx.createBiquadFilter();
            roadFilter.type = "bandpass";
            roadFilter.Q.value = .55;
            road.connect(roadFilter).connect(roadGain).connect(master);
            road.start()
        }
        const own = v.bodies[me];
        if (!own) {
            stop();
            return
        }
        const ordered = Object.entries(v.bodies).map(([id, b]) => ({
            id,
            b,
            d: Math.hypot(b.x - own.x, b.z - own.z)
        })).filter(e => e.id === me || e.d < 34 && !e.b.done).sort((a, b) => a.d - b.d).slice(0, 4);
        const wanted = new Set(ordered.map(e => e.id));
        for (const [id, voice2] of voices)
            if (!wanted.has(id)) {
                voice2.stop();
                voices.delete(id)
            }
        for (const {
                id,
                b,
                d
            } of ordered) {
            let voice2 = voices.get(id);
            if (!voice2) {
                voice2 = motor(ctx, buffers, master);
                voices.set(id, voice2)
            }
            const lateral = -(b.x - own.x) * Math.cos(own.yaw) + (b.z - own.z) * Math.sin(own.yaw);
            const level = id === me ? .36 : .19 / (1 + .12 * d) ** 1.4;
            voice2.update(b, level, id === me ? 0 : clamp(lateral / Math.max(3, d), -.9, .9))
        }
        const at = ctx.currentTime,
            speed = Math.abs(own.speed);
        const scrub = clamp(Math.abs(own.drift || 0) * 2.3 + (own.rearLock || 0) * .65, 0, 1) * Math.min(1, speed / 7);
        roadGain.gain.setTargetAtTime(own.airborne ? 0 : Math.min(.29, speed * .005 + scrub * .2 + (own.braking && speed > 2 ? .075 : 0)), at, .075);
        roadFilter.frequency.setTargetAtTime(390 + speed * 43 + scrub * 1360, at, .1);
        road.playbackRate.setTargetAtTime(.67 + speed * .036, at, .12);
        if (own.impact > 0 && hitAt !== void 0 && own.impact !== hitAt) {
            const tail = ctx.createBufferSource(),
                filter = ctx.createBiquadFilter(),
                gain = ctx.createGain();
            tail.buffer = thud;
            filter.type = "lowpass";
            filter.frequency.setValueAtTime(1600, at);
            filter.frequency.exponentialRampToValueAtTime(130, at + .16);
            gain.gain.setValueAtTime(.7, at);
            gain.gain.exponentialRampToValueAtTime(.002, at + .19);
            tail.connect(filter).connect(gain).connect(master);
            tail.start(at);
            tail.stop(at + .2);
            tail.onended = () => {
                tail.disconnect();
                filter.disconnect();
                gain.disconnect()
            }
        }
        hitAt = own.impact
    }
    return {
        update,
        stop
    }
}
var motifs = {
    coronation: [
        [554, 0, .16],
        [831, .055, .18],
        [1109, .15, .26]
    ],
    mark: [
        [523, 0, .07],
        [784, .09, .12]
    ],
    hit: [
        [150, 0, .12],
        [104, .035, .16]
    ],
    vaar: [
        [415, 0, .09],
        [622, .15, .13]
    ],
    vote: [
        [440, 0, .08],
        [660, .07, .13]
    ],
    power: [
        [330, 0, .11],
        [495, .06, .16],
        [828, .15, .2]
    ],
    finish: [
        [392, 0, .12],
        [494, .1, .14],
        [659, .21, .15],
        [784, .34, .25]
    ],
    count: [
        [480, 0, .09]
    ],
    go: [
        [860, 0, .22]
    ]
};

function arenaAudio(context) {
    let lastCrown = null,
        mix, track = "",
        slideAt = -Infinity;
    const score = {
        stones: .39,
        standoff: .36,
        lightsout: .4,
        mitti: .26,
        hatking: .29,
        bombtag: .24,
        summit: .3,
        nazar: .21
    };

    function stopTrack() {
        track = "";
        mix ? .stopAll();
        slideAt = -Infinity
    }

    function soundtrack(s) {
        const audio = context(),
            v = s ? .circuit,
            key = v ? .key;
        if (!Object.hasOwn(score, key) || s.kind !== "round" || s.quick ? .reveal || s.quick ? .waiting || !(inDirt ? dirtEnabled : enabled) || document.hidden || audio ? .state !== "running") {
            if (track) stopTrack();
            return
        }
        mix ? ? = gameMix(audio);
        if (track !== key) {
            stopTrack();
            track = key
        }
        mix.warm();
        mix.speech();
        let volume = s.now < v.go ? .075 : score[key];
        if (v.signal) volume = v.signal.light === "green" ? 0 : v.signal.light === "amber" ? .085 : .21;
        if (s.now >= v.go) {
            if (v.tag) {
                const left = v.tag.until - v.time;
                if (!v.tag.carrier) volume *= .4;
                else if (left < 3) volume *= .47;
                else if (v.tag.carrier === s.me ? .id) volume *= 1.12
            }
            if (v.crown) {
                const c = v.crown;
                if (c.grabbedAt != null && v.time - c.grabbedAt < .68) volume *= .58;
                else if (c.carrier === s.me ? .id) volume *= 1.1;
                else if (!c.carrier) volume *= .72
            }
        }
        const show = v.showdown;
        if (show && s.now >= v.go) {
            if (show.light === "dark") volume *= .56;
            if (show.signal >= 0 || show.warning) volume *= .44;
            if (show.glint) volume *= .65;
            if (show.resolved != null) volume *= .39
        }
        mix.loop("score", key, volume);
        if (show) {
            const urgent = s.until - s.now < 12e3 || key === "lightsout" && show.alive <= 2;
            mix.shade("score", show.light === "dark" ? 830 : show.warning ? 1700 : show.signal >= 0 ? 2880 : 15100, urgent ? 1.083 : 1)
        }
    }
    let enabled = true,
        dirtEnabled = true,
        inDirt = false,
        previous = null,
        lastCue = -1,
        lastCount = "";
    try {
        enabled = localStorage.getItem("bb20-arena-cues") !== "off";
        dirtEnabled = localStorage.getItem("bb20-mitti-audio") !== "off"
    } catch {}

    function play(name3) {
        const audio = context();
        if (!(inDirt ? dirtEnabled : enabled) || !audio || audio.state !== "running" || document.hidden) return;
        if (gameMix(audio).cue(name3, name3 === "finish" ? .52 : name3 === "count" ? .29 : .38)) return;
        if (!motifs[name3]) return;
        const at = audio.currentTime;
        for (const [frequency, delay2, length] of motifs[name3]) {
            const osc = audio.createOscillator(),
                gain = audio.createGain(),
                start = at + delay2;
            osc.type = name3 === "hit" ? "triangle" : "sine";
            osc.frequency.setValueAtTime(frequency, start);
            gain.gain.setValueAtTime(1e-4, start);
            gain.gain.exponentialRampToValueAtTime(.052, start + .012);
            gain.gain.exponentialRampToValueAtTime(1e-4, start + length);
            osc.connect(gain).connect(effectsBus(audio));
            osc.start(start);
            osc.stop(start + length + .02);
            osc.onended = () => {
                osc.disconnect();
                gain.disconnect()
            }
        }
    }
    const samples = gameplaySamples(context, () => inDirt ? dirtEnabled : enabled, () => track ? mix : null);
    const clash = clashSound(context, () => enabled);
    const film2 = drawMusic(context),
        extra = showdownCues(context, () => enabled);
    const dirt = dirtSound();
    const nazar = nazarSound(context),
        tag = tagCues(context),
        seek = seekSound(context);
    document.getElementById("viewport").addEventListener("nazar-footfall", nazar.footfall);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopTrack();
            film2.stop();
            extra.stop();
            samples.stop();
            dirt.stop();
            nazar.stop();
            tag(null);
            seek(null)
        }
    });

    function update(s, follow, angle) {
        inDirt = s ? .circuit ? .key === "mitti";
        const sound = inDirt ? dirtEnabled : enabled;
        film2.update(sound ? s ? .quick : null);
        if (s ? .quick ? .preview || s ? .quick ? .reveal) s = null;
        soundtrack(s);
        extra.update(enabled ? s : null, follow, angle);
        seek(enabled ? s : null, follow, angle);
        tag(enabled ? s : null, follow, angle);
        nazar.update(enabled ? s : null, follow, angle);
        const p = s ? .circuit.bodies[s.me ? .id],
            v = s ? .circuit,
            prior = previous;
        if (v ? .crown && s.kind === "round") {
            if (lastCrown ? .round === v.go && v.crown.changes !== lastCrown.changes && v.crown.carrier) play("coronation");
            lastCrown = {
                round: v.go,
                changes: v.crown.changes
            }
        } else lastCrown = null;
        samples.update(v ? .showdown ? null : s, follow, angle);
        if (dirtEnabled && !document.hidden && inDirt && s.kind === "round") dirt.update(context(), v, follow ? ? s.me ? .id);
        else dirt.stop();
        previous = p && s.kind === "round" ? {
            p,
            epoch: s.epoch,
            serial: s.serial,
            shot: v.hostShot ? .start,
            pass: v.tag ? .passes,
            blast: v.tag ? .blast ? .at
        } : null;
        if (v ? .showdown || !previous || prior ? .epoch !== s.epoch || prior ? .serial !== s.serial || s.quick ? .waiting || s.now < v.go || v.key === "village" || v.lava || v.seek) return;
        if (v.signal) {
            if (p.finish != null && prior.p.finish == null) play("finish");
            return
        }
        if (v.tag) {
            if (v.tag.passes !== prior.pass && (v.tag.carrier === s.me.id || v.tag.last === s.me.id)) play("pass");
            if (v.tag.blast && prior.blast !== v.tag.blast.at && v.time - v.tag.blast.at < .45) play("blast")
        }
        if (track && !p.done && p.act === "jump" && prior.p.act !== "jump") play("vault");
        if (v.tag || v.crown) return;
        if (inDirt && Math.abs(p.drift) > .29 && Math.abs(prior.p.drift) <= .29 && v.time - slideAt > 1 && p.speed > 5) {
            play("drift");
            slideAt = v.time
        }
        const b = prior.p;
        if (p.done && !b.done && !p.away) play("finish");
        else if (p.signature > b.signature) play("power");
        else if (p.hit && !b.hit) play("hit");
        else if (v.hostShot ? .target === s.me ? .id && v.time < v.hostShot.impact && prior.shot !== v.hostShot.start) play("vaar");
        else if (v.key === "mitti") {
            if (p.lap > b.lap) play("mark")
        } else if ((p.progress > b.progress || p.score > b.score && ["vault", "dive", "paint", "village"].includes(v.key)) && performance.now() - lastCue > 450) {
            play("mark");
            lastCue = performance.now()
        }
    }
    return {
        update,
        play,
        clash,
        get enabled() {
            return inDirt ? dirtEnabled : enabled
        },
        toggle() {
            if (inDirt) dirtEnabled = !dirtEnabled;
            else enabled = !enabled;
            const on = inDirt ? dirtEnabled : enabled;
            if (!on) {
                stopTrack();
                film2.stop();
                extra.stop();
                samples.stop();
                dirt.stop();
                nazar.stop();
                tag(null);
                seek(null)
            }
            try {
                localStorage.setItem(inDirt ? "bb20-mitti-audio" : "bb20-arena-cues", on ? "on" : "off")
            } catch {}
            if (on) play("vote")
        },
        countdown(token, number3) {
            if (token === lastCount) return;
            lastCount = token;
            if (number3 >= 0 && number3 <= 3) play(number3 === 0 ? "go" : "count")
        }
    }
}
var villageTitle = (v, tag) => v.key === "village" ? mapNames[v.map] + "   /   " + tag : tag;
var ordinal = n2 => n2 + (["th", "st", "nd", "rd"][n2] ? ? "th");
var castById = new Map(cast.map(p => [p.id, p]));
var name = id => castById.get(id) ? .name ? ? id;
var label = (node2, text2) => {
    if (node2.textContent !== text2) node2.textContent = text2
};
var timeText = n2 => Math.floor(n2 / 60) + ":" + String(n2 % 60).padStart(2, "0");
var instructions = {
    stones: ["Pick a side and jump. A gold glint reveals strong glass.", ["left", "Left"],
        ["right", "Right"],
        ["jump", "Jump"]
    ],
    standoff: ["Fire on DRAW. Miss or skip and you get a mark. Win with the fewest marks.", ["pistolFire", "Fire / click"],
        ["run", "Sprint"],
        ["jump", "Jump"]
    ],
    lightsout: ["Survive with a random loadout. Use cover and listen in the dark.", ["pistolFire", "Strike / click"],
        ["run", "Sprint"],
        ["jump", "Jump"]
    ],
    nazar: ["Run on green. Stop on amber. Freeze on red.", ["forward", "Run"],
        ["left", "Left"],
        ["right", "Right"]
    ],
    bombtag: ["Get close and pass it before the fuse runs out.", ["interact", "Pass"],
        ["run", "Sprint"],
        ["jump", "Jump"],
        ["crouch", "Slide"]
    ],
    hatking: ["Tag the crown holder. Every second you wear it scores.", ["run", "Sprint"],
        ["jump", "Jump"],
        ["crouch", "Slide"]
    ],
    summit: ["Beat the cut. Stay on the course through all three heats.", ["jump", "Jump"],
        ["dive", "Dive"],
        ["arenaUse", "Grip"],
        ["grab", "Grab"]
    ],
    mitti: ["Race two laps. Follow the flags through every checkpoint.", ["accelerate", "Gas"],
        ["steerLeft", "Steer"],
        ["brake", "Brake"],
        ["handbrake", "Drift"]
    ]
};

function briefControls(key, node2, talk) {
    const touch = matchMedia("(pointer:coarse)").matches;
    const [, ...actions] = instructions[key];
    if (talk) actions.push(["voice", settings.voiceMode === "hold" ? "Hold to talk" : "Mic"]);
    node2.replaceChildren();
    if (touch) {
        const hint = {
            stones: "Tap a jump button to choose your side",
            standoff: "Swipe to aim \xB7 Tap Fire on DRAW",
            lightsout: "Swipe to look \xB7 Tap Strike \xB7 Full stick to sprint",
            nazar: "Push the stick to run \xB7 Release to stop",
            mitti: "Push up to accelerate \xB7 Steer left or right \xB7 Handbrake to drift",
            hatking: "Full stick to sprint \xB7 Run into the wearer to steal",
            bombtag: "Full stick to sprint \xB7 Tap Pass near a rival",
            summit: "Steer with the stick \xB7 Jump, dive and grab"
        }[key];
        node2.textContent = hint + (talk ? " \xB7 Mic to talk" : "");
        return
    }
    for (const [id, action2] of actions) {
        const item = document.createElement("span"),
            kbd = document.createElement("kbd");
        kbd.textContent = shortcut(id) + (id === "steerLeft" ? " / " + shortcut("steerRight") : "");
        item.append(kbd, action2);
        node2.append(item)
    }
}
var shotGames = ["paint", "vault", "summit", "village"];
var shorts = {
    nazar: "Red Light, Green Light",
    village: "Attack & defend",
    mitti: "Two laps \xB7 Follow the course flags",
    summit: "Reach the summit",
    flood: "Escape the flood",
    freight: "Cross the docks",
    beacon: "Tune five transmitters",
    dive: "Surface and bank pearls",
    forge: "Jump the furnace sweep",
    glass: "Cross the glass bridge",
    vault: "Steal and bank cores",
    paint: "Tag rivals or targets",
    rally: "Clear every gate"
};
var metric = {
    nazar: "m",
    village: "eliminations",
    mitti: "m",
    summit: "ledges",
    flood: "roofs",
    freight: "crossings",
    glass: "crossings",
    beacon: "signals",
    rally: "gates",
    dive: "pearls",
    vault: "cores",
    paint: "paint pts",
    forge: "survival pts"
};
var boardCompare = (a, b) => Number(b.played ? ? false) - Number(a.played ? ? false) || b.score - a.score || (a.finish ? ? Infinity) - (b.finish ? ? Infinity) || (a.falls ? ? 0) - (b.falls ? ? 0);
var ranked = (rows, compare) => {
    rows.sort(compare);
    let rank = 1;
    return rows.map((row, i) => {
        if (i && compare(rows[i - 1], row) !== 0) rank = i + 1;
        return { ...row,
            rank
        }
    })
};

function mountCircuit(send2, host, reset, context, openGameMenu2) {
    const root = document.createElement("section");
    root.id = "circuit-hud";
    root.hidden = true;
    root.setAttribute("aria-label", "Tournament");
    root.innerHTML = `
    <header class="race-top"><div class="dirt-hud-splits" hidden><div><small data-split-first>POS</small><strong data-rank></strong><span data-field></span></div><div><small data-split-second>LAP</small><strong data-lap></strong><span data-limit>/ 3</span></div></div><div class="race-info"><small></small><h2></h2><p></p><span class="race-rule" hidden></span><section class="nazar-light" hidden role="status"><i></i><strong></strong><span></span></section></div>
      <div class="race-clock"><span class="summit-cut" hidden></span><time></time><button hidden data-c="mic" aria-pressed="false">Mic</button><button hidden data-c="view"><kbd>V</kbd> View</button><button data-c="scores" title="Standings" aria-expanded="false">Standings</button><button data-c="house-return" hidden>Back to house</button><button data-c="guide" aria-controls="dialog" aria-haspopup="dialog" aria-label="Game menu" title="Game menu">Menu</button></div></header>
    <section class="series-intro" hidden aria-label="Starting game">
      <div class="series-timer"><b></b></div>
      <div class="series-copy"><small></small><h3></h3><p></p><div class="series-keys"></div></div>
    </section>
    <div class="garden-brief" hidden><small></small><strong></strong><p></p><span></span></div>
    <div class="race-start" role="status" hidden><strong></strong><span></span><button type="button" data-c="grid-retry" hidden>Retry loading</button></div>
    <section class="race-desk" hidden>
      <aside class="race-kit" hidden><div class="kit-art"></div><div class="kit-copy"><small>YOUR CONTESTANT</small><h3></h3><b></b><p></p><span></span></div></aside>
      <section class="race-card" hidden><header><div><small class="card-kicker"></small><h3></h3></div><button data-c="closeboard" aria-label="Close standings">\xD7</button></header><ol></ol>
      <div class="result-actions"><button data-c="replay" hidden>Watch replay</button><button data-c="rematch" hidden>Play again</button></div></section>
      <section class="race-ballot" hidden aria-label="Next arena rule"><div class="ballot-art"><small></small><h3></h3></div>
        <div class="ballot-body"><h4>Choose the house rule</h4><div class="rule-choices"></div><small class="vote-state" aria-live="polite"></small></div></section>
    </section>
    <div class="replay-strip" hidden><div><small>ROUND REPLAY</small><strong></strong></div><button data-c="return">Back to results</button></div>
    <aside class="dirt-result" role="status" hidden><small>FINISH</small><strong></strong><time></time></aside>
    <div class="dirt-watch" hidden><small></small><strong></strong></div>
    <div class="race-bottom"><div class="dirt-speed" hidden><span class="dirt-slip" hidden></span><strong>0</strong><small>KM/H</small></div><div class="race-meter"><span></span><progress max="100" aria-label="Remaining resource"></progress></div>
      <div class="race-buttons"><button data-c="focus" aria-pressed="false" hidden>Focus</button><button data-c="seek-vision" aria-pressed="false" hidden>Night vision</button><button data-c="crouch" hidden>Crouch</button><button data-c="reload" hidden>Reload</button><button data-c="jump">Jump</button><button data-c="dive" hidden>Dive</button><button data-c="use"></button><button data-c="handbrake" hidden>Handbrake</button><button data-c="rope">Grab rival</button><button data-c="fire"></button><button data-c="signature" class="signature-control"><kbd>R</kbd><span></span></button><button data-c="follow">Next player</button></div>
      <small class="race-signal" role="status"></small><small class="race-keys"></small></div>
    <div class="race-stick" aria-label="Move"><i></i></div>`;
    document.getElementById("playarea").append(root);
    const overview = document.createElement("div"),
        menuTime = document.createElement("time");
    overview.className = "match-overview";
    overview.innerHTML = `
    <div class="match-art"><span class="guide-course"></span></div>
    <p class="guide-goal"></p>
    <div class="match-actions" data-menu-nav>
      <button data-c="dirt-ranks">Standings</button>
      <button data-c="sound" aria-pressed="true"></button>
      <button data-c="dirt-camera">Switch view</button>
      <button data-c="dirt-restart">Restart</button>
      <button data-c="watch-exit">Back to house</button>
      <a data-c="dirt-exit" href="/mini-game">All games</a>
    </div>
    <details class="match-help"><summary>How to play</summary>
      <p class="guide-rule"></p><p class="guide-kit"></p>
    </details>
    <details class="match-credits"><summary>Credits</summary><small class="seek-credit" hidden>Maze, hunters, helipad, sidearm and audio \xB7 <a href="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/maze/credits.txt" target="_blank" rel="noopener">Asset credits</a></small><small class="lava-credit" hidden><a href="https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/lava/credits.txt" target="_blank" rel="noopener">Lava model and sound credits</a></small><small class="tag-credit" hidden><a href="https://sketchfab.com/3d-models/round-bomb-2148b02dd8c948f797903f75988d8717" target="_blank" rel="noopener">Round Bomb</a> by Rectus \xB7 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Textures compressed, scaled and lit for play.</small><small class="village-credit"  hidden>Pistol by <a href="https://sketchfab.com/3d-models/low-poly-9mm-hand-gun-fb6414897d944ab1ac396ee89df167ba" target="_blank" rel="noopener">Duane\u2019s Mind</a>. Village by <a href="https://sketchfab.com/3d-models/slum-area-village-lowpoly-b6877a2e54b844c5b96bc5eab80f2512" target="_blank" rel="noopener">00amza</a> \xB7 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Adapted for play.</small><small class="guide-host-credit" hidden>Salman model by <a href="https://sketchfab.com/3d-models/salman-khan-3d-model-tiger-zinda-hai-sketchfab-d4b6274063ee4420893c655cac58c26c" target="_blank" rel="noopener">sunnykhude</a> \xB7 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Textures adapted and posed in game.</small><small class="dirt-credit" hidden>XP Turbo S \xB7 Dirt and sky by <a href="https://polyhaven.com/a/brown_mud">Poly Haven</a>. Engine loops by <a href="https://opengameart.org/content/racing-car-engine-sound-loops">domasx2</a>. Track by <a href="https://sketchfab.com/3d-models/motocross-track-6efea36bd8ac4f8db5b4a9d766d23da9">mobilexcopter</a> &middot; <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Track adapted for racing.</small></details>`;
    const elements = new Map;
    const el = q => {
        if (!elements.has(q)) elements.set(q, root.querySelector(q) ? ? overview.querySelector(q));
        return elements.get(q)
    };
    const btn = k => el('[data-c="' + k + '"]');
    const hud = Object.fromEntries([".race-desk", ".race-card", ".race-ballot", ".race-clock time", ".race-info small", ".race-info h2", ".race-info p", ".race-rule", ".race-start", ".race-signal", ".race-keys", ".race-meter", ".race-bottom", ".race-stick", ".vote-state", ".replay-strip"].map(k => [k, el(k)]));
    const desk = hud[".race-desk"],
        card = hud[".race-card"],
        ballot = hud[".race-ballot"],
        ticker = hud[".race-start"];
    const audio = arenaAudio(context),
        royal = royaleHud(root, name);
    let s, phase = "",
        offset = 0,
        course, board = false,
        rowKey = "",
        offerKey = "",
        readyAt = 0,
        oldFollow = null,
        replayOpen = false,
        playingAt = 0;
    const mazeHud = seekConsole(root, name),
        show = showHud(root, name);
    const controls2 = circuitControls(document.getElementById("viewport"), hud[".race-stick"], () => s && !board ? s : null, data => {
        if (data.cmd === "fire" && s.circuit.key === "village") feedback.predict(s, performance.now());
        send2({
            t: "competition",
            epoch: s.epoch,
            round: s.serial,
            action: "arena",
            ...data
        })
    });
    const updateVillage = mountVillageHud(root, controls2, name);
    const feedback = clashFeedback((event, body, listener) => {
        if (document.hidden) return;
        if (event === "fire") arenaLook.impulse++;
        updateVillage.effect(event, body);
        audio.clash(event === "delivery" ? "score" : event, body, listener, arenaLook.angle, ["bank", "house"].includes(s ? .circuit.map))
    });
    btn("crouch").onclick = () => controls2.toggleCrouch();
    btn("reload").onclick = () => controls2.action("reload");
    for (const key of ["jump", "dive", "fire", "signature"]) btn(key).onclick = () => controls2.action(s ? .circuit.key === "stones" && key === "jump" ? "leftPane" : s ? .circuit.seek && key === "fire" ? "mazeFire" : (s ? .circuit.tag || s ? .circuit.crown) && key === "dive" ? "slide" : key);
    btn("view").onclick = () => controls2.changeView();
    const viewport = document.getElementById("viewport");
    btn("grid-retry").onclick = () => {
        viewport.dataset.retryGrid = "1"
    };
    const touchControls = matchMedia("(pointer:coarse)").matches;
    const resetTaps = touchControls && touchButtons(root, {
        selector: ["jump", "dive", "fire", "focus", "seek-vision", "crouch", "reload", "signature", "view", "follow"].map(key => 'button[data-c="' + key + '"]').join(","),
        immediate: button => ["jump", "dive", "fire"].includes(button.dataset.c),
        enabled: () => !root.hidden
    });
    const mic = btn("mic");
    const releaseMic = holdButton(mic, () => window.dispatchEvent(new Event("race-mic-down")), () => window.dispatchEvent(new Event("race-mic-up")));
    const grab = btn("rope");
    const releaseGrab = holdButton(grab, () => s ? .circuit.knockout ? .edition >= 4 ? controls2.holdGrab(true) : controls2.action("rope"), () => {
        if (s ? .circuit.knockout ? .edition >= 4) controls2.holdGrab(false)
    });
    grab.onclick = e => {
        if (e.detail === 0) controls2.action("rope")
    };
    const focus = btn("focus");
    focus.onclick = () => {
        if (!arenaLook.panel) arenaLook.zoom = !arenaLook.zoom;
        focus.setAttribute("aria-pressed", String(arenaLook.zoom))
    };
    const handbrake = btn("handbrake");
    const releaseBrake = holdButton(handbrake, () => controls2.handbrake(true), () => controls2.handbrake(false));
    const use = btn("use");
    const releaseUse = holdButton(use, () => {
        if (s ? .circuit.showdown) {
            controls2.action(s.circuit.key === "stones" ? "rightPane" : "fire");
            return
        }
        if (s ? .circuit.lava) {
            controls2.action("push");
            return
        }
        if (s ? .circuit.tag) {
            controls2.action("pass");
            return
        }
        controls2.use(true);
        if (s ? .circuit.key === "paint" || s ? .circuit.key === "village") controls2.action("fire")
    }, () => controls2.use(false));

    function releasePads() {
        if (resetTaps) resetTaps();
        releaseMic();
        releaseGrab();
        releaseBrake();
        releaseUse()
    }
    window.addEventListener("game-menu-open", releasePads);
    window.addEventListener("blur", releasePads);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) releasePads()
    });
    use.onkeydown = e => {
        if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            if (s ? .circuit.showdown) controls2.action(s.circuit.key === "stones" ? "rightPane" : "fire");
            else controls2.use(true)
        }
    };
    use.onkeyup = use.onblur = () => controls2.use(false);
    btn("house-return").onclick = () => send2({
        t: "watchBuzzer",
        id: s.epoch,
        on: false
    });

    function spectator(direction = 0) {
        if (!s || board || replayOpen || document.hidden || document.querySelector("dialog[open]") || arenaLook.panel) return null;
        return watchState(s, arenaLook.follow, direction, s.circuit.key === "mitti" ? drivingOrder(s.circuit.bodies) : null)
    }

    function cycleView(direction) {
        const watch = spectator(direction);
        if (!watch) return false;
        if (watch.focus) arenaLook.follow = watch.focus;
        return true
    }
    btn("follow").onclick = () => cycleView(1);
    viewport.addEventListener("pointerdown", e => {
        if (!e.target.closest ? .("button,a") && e.pointerType === "mouse" && (e.button === 0 || e.button === 2) && spectator()) e.stopImmediatePropagation()
    }, true);
    viewport.addEventListener("mousedown", e => {
        if (!e.target.closest ? .("button,a") && (e.button === 0 || e.button === 2) && cycleView(e.button === 0 ? 1 : -1)) {
            e.preventDefault();
            e.stopImmediatePropagation()
        }
    }, true);
    btn("rematch").onclick = () => send2({
        t: "rematch"
    });
    const dialog = document.getElementById("dialog");

    function dismissRoundMenu() {
        if (dialog.open && dialog.querySelector(".round-settings")) dialog.close()
    }

    function openMenu() {
        if (!s || dialog.open) return;
        board = false;
        updateVillage.close();
        drawDesk();
        openGameMenu2()
    }
    btn("guide").onclick = openMenu;

    function showArtwork(v) {
        const art = v.key === "village" ? clashPoster(v.map) : briefs[v.key] ? .art ? ? v.key;
        if (overview.dataset.art === art) return;
        overview.dataset.art = art;
        el(".match-art").style.backgroundImage = 'url("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/' + art + '.webp")'
    }

    function roundMenu() {
        if (!s || s.kind !== "round") return null;
        const v = s.circuit,
            brief2 = briefs[v.key];
        showArtwork(v);
        btn("dirt-restart").hidden = btn("dirt-exit").hidden = !s.practice;
        if (s.practice) {
            const back2 = document.querySelector("#practice-bar a");
            btn("dirt-exit").href = back2 ? .href ? ? "/mini-game";
            label(btn("dirt-exit"), back2 ? .textContent.replace(/^\u2190\s*/, "") || "All games")
        }
        for (const detail of overview.querySelectorAll("details")) detail.open = false;
        label(menuTime, hud[".race-clock time"].textContent);
        return {
            tag: !!(v.tag || v.crown || v.lava || v.showdown),
            firstOnly: !!v.seek,
            practice: !!s.practice,
            title: brief2 ? .name ? ? events[v.key] ? .name ? ? "Game",
            time: menuTime,
            overview,
            mode: s.practice ? "Practice" : s.quick ? .garden ? "Garden series" : s.quick ? "Quick Match" : s.spectating ? "Spectating" : s.gardenRace ? "Garden buzzer" : "Round"
        }
    }
    btn("seek-vision").onclick = () => controls2.action("flashlight");
    btn("sound").onclick = () => {
        audio.toggle();
        soundLabel()
    };

    function soundLabel() {
        label(btn("sound"), audio.enabled ? "Sound on" : "Sound off");
        btn("sound").setAttribute("aria-pressed", String(audio.enabled))
    }
    btn("scores").onclick = () => {
        dismissRoundMenu();
        if (s ? .kind === "round" && s.circuit.key === "village") {
            btn("scores").blur();
            updateVillage.scores();
            return
        }
        if (!board) {
            controls2.clear();
            if (document.pointerLockElement) document.exitPointerLock()
        }
        board = !board;
        drawDesk()
    };
    btn("dirt-ranks").onclick = () => btn("scores").click();
    btn("dirt-camera").onclick = () => {
        dismissRoundMenu();
        controls2.changeView();
        viewport.focus({
            preventScroll: true
        })
    };
    btn("watch-exit").onclick = () => {
        dismissRoundMenu();
        btn("house-return").click()
    };
    btn("dirt-restart").onclick = () => document.querySelector("#practice-bar button") ? .click();
    document.addEventListener("race-menu-toggle", () => {
        if (!s || s.kind !== "round") return;
        if (updateVillage.close()) return;
        if (board) {
            board = false;
            drawDesk();
            viewport.focus({
                preventScroll: true
            });
            return
        }
        openMenu()
    });
    window.addEventListener("keydown", e => {
        if (s ? .kind !== "round" || reservedChord(e) || e.repeat || document.querySelector("dialog[open]") || e.target.closest ? .("input,select,textarea,[contenteditable=true]")) return;
        if (s.circuit.key === "village" && !(matchesKey("follow", e.code) && spectator())) return;
        if (s.circuit.key === "mitti" && !board && matchesKey("camera", e.code)) {
            const driver = s.circuit.bodies[s.me ? .id];
            if (!driver || driver.done) {
                e.preventDefault();
                controls2.changeView()
            }
            return
        }
        if (matchesKey("standings", e.code)) {
            e.preventDefault();
            btn("scores").click()
        } else if (matchesKey("follow", e.code) && !board && !btn("follow").hidden) {
            e.preventDefault();
            btn("follow").click()
        }
    });
    btn("closeboard").onclick = () => {
        board = false;
        drawDesk();
        btn("guide").focus({
            preventScroll: true
        })
    };

    function returnLive() {
        circuitReplay.stop();
        if (replayOpen) arenaLook.follow = oldFollow;
        oldFollow = null;
        replayOpen = false;
        root.classList.remove("watching-replay");
        hud[".replay-strip"].hidden = true
    }
    btn("return").onclick = () => {
        returnLive();
        drawDesk()
    };
    btn("replay").onclick = () => {
        const highlight = circuitReplay.highlight;
        if (!highlight || !circuitReplay.start(performance.now())) return;
        replayOpen = true;
        playingAt = performance.now();
        oldFollow = arenaLook.follow;
        arenaLook.follow = highlight.id;
        label(el(".replay-strip strong"), name(highlight.id) + " \xB7 " + highlight.title);
        hud[".replay-strip"].hidden = false;
        root.classList.add("watching-replay");
        drawDesk()
    };

    function drawBallot(v) {
        const offer = v.ballot;
        ballot.hidden = !offer || replayOpen || board;
        if (ballot.hidden) return;
        const key = s.epoch + "/" + offer.index + "/" + offer.options.map(o => o.id).join("/");
        if (offerKey !== key) {
            offerKey = key;
            const event = events[offer.key];
            const art = el(".ballot-art");
            art.style.backgroundImage = 'linear-gradient(0deg,#10191eef,transparent 90%),url("https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/' + offer.key + '.webp")';
            label(art.querySelector("small"), "UP NEXT   /   ROUND " + String(offer.index + 1).padStart(2, "0"));
            label(art.querySelector("h3"), event.name);
            el(".rule-choices").replaceChildren(...offer.options.map(option => {
                const b = document.createElement("button"),
                    title = document.createElement("b"),
                    description = document.createElement("span");
                b.type = "button";
                b.dataset.rule = option.id;
                title.textContent = option.name;
                description.textContent = option.description;
                b.append(title, description);
                b.onclick = () => {
                    if (s ? .circuit.ballot ? .eligible) {
                        send2({
                            t: "competition",
                            action: "ruleVote",
                            choice: option.id,
                            epoch: s.epoch,
                            round: s.serial
                        });
                        audio.play("vote")
                    }
                };
                return b
            }))
        }
        for (const b of el(".rule-choices").children) {
            b.disabled = !offer.eligible;
            b.setAttribute("aria-pressed", String(b.dataset.rule === offer.mine))
        }
        const mine = offer.options.find(o => o.id === offer.mine);
        label(hud[".vote-state"], mine ? "Your vote \xB7 " + mine.name + "   \xB7   You can change it" : offer.eligible ? "Private vote \xB7 Choose before the round starts" : "The contestants are voting")
    }

    function drawDesk() {
        if (!s) return;
        const v = s.circuit,
            interval = s.kind === "intermission",
            results = s.kind === "results" || interval,
            final = s.kind === "end";
        card.hidden = replayOpen || !(board || results || final);
        drawBallot(v);
        const person = castById.get(s.me ? .id),
            kit = signatures[s.me ? .id],
            portrait2 = el(".race-kit");
        portrait2.hidden = !(s.kind === "house" && !ballot.hidden && person && kit);
        if (!portrait2.hidden && portrait2.dataset.actor !== person.id) {
            portrait2.dataset.actor = person.id;
            el(".kit-art").style.backgroundImage = 'url("' + person.portrait + '")';
            label(el(".kit-copy h3"), person.name);
            label(el(".kit-copy b"), kit.name);
            label(el(".kit-copy p"), kit.detail);
            label(el(".kit-copy span"), shortcut("signature") + " or tap to activate   \xB7   " + kit.cooldown + "s cooldown")
        }
        desk.hidden = card.hidden && ballot.hidden;
        desk.classList.toggle("paired", !ballot.hidden && (!card.hidden || !portrait2.hidden));
        btn("scores").setAttribute("aria-expanded", String(!card.hidden || arenaLook.panel === "scores"));
        btn("scores").hidden = results || final || replayOpen || !!v.signal && !v.royale;
        if (card.hidden) return;
        btn("closeboard").hidden = results || final;
        label(el(".card-kicker"), s.quick && results ? !s.quick ? "PRACTICE   /   " + events[v.key].place : "GAME " + s.quick.number + " / " + s.quick.count + "   \xB7   " + (interval ? "NEXT ROUND" : s.quick.number === s.quick.count ? "TROPHY CEREMONY" : "NEXT GAME") + " IN " + Math.max(0, Math.ceil((s.until - s.now) / 1e3)) + "s" : s.gardenRace ? results ? "GARDEN BUZZER   /   RESULTS" : events[v.key].name.toUpperCase() : final ? "FIVE-DAY TOURNAMENT" : results ? "ROUND " + String(v.index + 1).padStart(2, "0") + "  /  RESULTS" : s.kind === "house" ? "HOUSE" : "ROUND " + String(v.index + 1).padStart(2, "0"));
        label(el(".race-card h3"), final ? s.champions.length ? s.champions.map(name).join(" & ") + (s.champions.length === 1 ? " wins" : " share the win") : "Tournament complete" : results ? events[v.key].name : "Standings");
        if (v.royale && results) {
            const countdown = Math.max(0, Math.ceil((s.until - s.now) / 1e3));
            const winners = s.champions.map(id => s.roster.find(r => r.id === id) ? .name || name(id));
            label(el(".card-kicker"), interval ? "ROUND " + v.royale.number + " / " + v.royale.count + "    \xB7    " + events[v.key].name.toUpperCase() + "    /    EARNED + TOTAL" : "BAKCHOD ROYALE    /    " + (s.quick ? "PUBLIC HOUSE" : "BACK TO HOUSE") + " IN " + countdown + "s");
            label(el(".race-card h3"), interval ? events[v.royale.next].name + " in " + countdown + "s" : !winners.length ? "No points scored" : winners.length > 1 ? "Shared victory" : winners[0] + " wins")
        }
        if (v.key === "mitti" && results) {
            const own = v.results.find(r => r.id === s.me ? .id);
            if (own) label(el(".race-card h3"), ordinal(own.rank) + " place  \xB7  " + (own.finish != null ? finishTime(own.finish) : "Time up"))
        }
        if (v.key === "village" && results) {
            const [a, b] = v.teamScores;
            const winner = a === b ? "Draw" : v.capture ? a > b ? "Red wins" : "Blue wins" : a > b ? "Blue team wins" : "Amber team wins";
            label(el(".race-card h3"), v.practiceMarks ? "Practice complete" : winner + (v.capture ? "  \xB7  " + a + " \u2013 " + b : ""))
        }
        const score = r => {
            if (v.showdown) return scoreLine(v.key, r);
            if (v.key === "mitti" && r.finish != null) return finishTime(r.finish);
            if (v.signal) return r.finish != null ? r.finish.toFixed(2) + " s" : r.outAt != null ? "Out" : results ? "Time up" : r.progress.toFixed(1) + " m";
            if (v.capture) return r.score + (r.score === 1 ? " delivery" : " deliveries");
            const unit = metric[v.key] ? ? "pts";
            return r.finish != null ? r.finish.toFixed(1) + " s" : r.score + " " + (r.score === 1 ? unit.replace(/s$/, "") : unit)
        };
        let rows;
        if (results && v.royale) rows = v.results.map(r => [r.id, r.rank, interval ? "+" + r.rounds.at(-1) : r.rounds.join(" + ") || "Last player", r.score + " pts"]);
        else if (v.crown && s.kind === "round") rows = ranked(Object.entries(v.bodies).map(([id, b]) => ({
            id,
            ...b
        })), (a, b) => b.score - a.score).map(r => [r.id, r.rank, r.score + " pts", v.crown.carrier === r.id ? "Wearing the crown" : ""]);
        else if (v.royale && s.kind === "round") rows = ranked(s.roster.filter(p => p.status === "active"), (a, b) => b.total - a.total).map(r => [r.id, r.rank, r.total + " pts", v.bodies[r.id] ? .outAt != null ? "Out" : ""]);
        else if (v.seek && s.kind === "round") rows = ranked(Object.entries(v.bodies).map(([id, b]) => ({
            id,
            ...b
        })), (a, b) => Number(a.done) - Number(b.done)).map(r => [r.id, r.rank, r.done ? "Out" : r.seeker ? "Seeking" : "Hiding", ""]);
        else if (v.showdown && s.kind === "round") rows = ranked(Object.entries(v.bodies).map(([id, b]) => ({
            id,
            ...b
        })), showOrder(v)).map(r => [r.id, r.rank, score(r), ""]);
        else if (v.lava && s.kind === "round") rows = ranked(Object.entries(v.bodies).map(([id, b]) => ({
            id,
            ...b
        })), (a, b) => Number(a.done) - Number(b.done)).map(r => [r.id, r.rank, r.done ? "Out" : "Surviving", ""]);
        else if (v.tag && s.kind === "round") rows = ranked(Object.entries(v.bodies).map(([id, b]) => ({
            id,
            ...b
        })), (a, b) => Number(a.done) - Number(b.done)).map(r => [r.id, r.rank, r.done ? "Out" : v.tag.carrier === r.id ? "Carrying" : "Running", ""]);
        else if (results) rows = v.results.map(r => [r.id, r.rank, score(v.key === "village" ? v.bodies[r.id] ? ? r : r), "+" + r.award + " pts"]);
        else if (s.kind === "round") rows = ranked(Object.entries(v.bodies).map(([id, b]) => ({
            id,
            ...b
        })), v.key === "mitti" ? (a, b) => (a.place ? ? Infinity) - (b.place ? ? Infinity) || boardCompare(a, b) : v.signal ? (a, b) => Number(a.outAt != null) - Number(b.outAt != null) || boardCompare(a, b) : boardCompare).map(r => [r.id, r.rank, score(r), ""]);
        else rows = ranked(s.roster.filter(p => p.status === "active"), (a, b) => b.total - a.total || b.wins - a.wins).map(r => [r.id, r.rank, r.total + " pts", r.wins ? r.wins + " won" : ""]);
        const hash = JSON.stringify([s.me ? .id, rows, (v.signal || v.crown || v.tag || v.lava || v.showdown || v.seek || v.key === "mitti") && s.roster.map(p => p.name)]);
        if (hash !== rowKey) {
            rowKey = hash;
            el(".race-card ol").replaceChildren(...rows.map(([id, rank, value, award2]) => {
                const li = document.createElement("li"),
                    n2 = document.createElement("span"),
                    who = document.createElement("span"),
                    amount = document.createElement("b");
                n2.className = "place";
                n2.textContent = String(rank).padStart(2, "0");
                const playerName = (v.signal || v.crown || v.tag || v.lava || v.showdown || v.seek || v.key === "mitti") && s.roster.find(p => p.id === id) ? .name;
                const display = playerName || name(id);
                who.textContent = display + (s.me ? .id === id && display !== "You" ? " \xB7 You" : "");
                amount.textContent = value + (award2 ? "   /   " + award2 : "");
                li.classList.toggle("mine", s.me ? .id === id);
                li.append(n2, who, amount);
                return li
            }))
        }
        btn("rematch").hidden = !final || !host();
        btn("replay").hidden = interval || !!v.royale || !results || !circuitReplay.highlight
    }

    function update(next) {
        mazeHud.update(next);
        royal.update(next);
        updateVillage(next);
        feedback.update(next, performance.now());
        const villageRound = next ? .circuit ? .key === "village" && next.kind === "round";
        const leavingChase = (s ? .circuit.signal || s ? .circuit.tag || s ? .circuit.crown || s ? .circuit.lava || s ? .circuit.showdown || s ? .circuit.seek) && s.kind === "round" && !(next ? .circuit.key === s.circuit.key && next.kind === "round");
        if ((leavingChase || !villageRound && document.body.classList.contains("in-village")) && document.pointerLockElement === viewport) document.exitPointerLock();
        root.classList.toggle("village-round", villageRound);
        document.body.classList.toggle("in-village", villageRound);
        if (s ? .kind === "round" && (!next || next.kind !== "round" || s.epoch !== next.epoch || s.serial !== next.serial)) {
            releasePads();
            dismissRoundMenu()
        }
        if (!next) {
            returnLive();
            arenaLook.follow = null;
            circuitReplay.reset();
            s = null;
            root.hidden = true;
            controls2.clear();
            phase = offerKey = rowKey = "";
            audio.update(null);
            document.body.classList.remove("in-circuit", "circuit-play", "mitti-driving", "in-hurdang");
            return
        }
        s = next;
        const v = s.circuit,
            knockout = v.knockout,
            level = knockout && summitLevels[knockout.level],
            id = s.me ? .id,
            b = v.bodies[id],
            spec = events[v.key],
            house = s.kind === "house",
            active2 = s.kind === "round" && !!b && !b.done;
        const dirt = v.key === "mitti",
            nazar = !!v.signal,
            tagGame = !!(v.tag || v.crown || v.lava || v.showdown);
        root.classList.toggle("sh-round", !!v.showdown && s.kind === "round");
        root.classList.toggle("nazar-round", nazar && s.kind === "round");
        const lamp = el(".nazar-light");
        lamp.hidden = !nazar || s.kind !== "round" || s.now < v.go || s.quick ? .waiting === true;
        if (nazar) {
            const light = v.signal.light;
            lamp.dataset.light = light;
            label(lamp.querySelector("strong"), light === "green" ? "Run" : light === "amber" ? "Stop" : "Freeze");
            label(lamp.querySelector("span"), b ? .done ? b.outAt != null ? "Out" : "Safe" : s.spectating ? "Watching" : "")
        }
        const driving = dirt && s.kind === "round";
        const obstacle = !!level && s.kind === "round",
            raceMenu = driving || obstacle || nazar && s.kind === "round";
        root.classList.toggle("dirt-race", driving);
        document.body.classList.toggle("mitti-driving", driving);
        document.body.classList.toggle("in-hurdang", obstacle);
        el(".dirt-hud-splits").hidden = !raceMenu || nazar;
        el(".dirt-speed").hidden = !driving || !b;
        btn("dirt-camera").hidden = !driving && !((villageRound || tagGame) && active2);
        btn("watch-exit").hidden = !s.spectating;
        if (raceMenu) {
            label(el("[data-split-first]"), driving ? "POS" : "HEAT");
            label(el("[data-split-second]"), driving ? "LAP" : knockout ? .level === 2 ? "FINISHED" : "QUALIFIED")
        }
        if (obstacle) {
            label(el("[data-rank]"), String(knockout.level + 1));
            label(el("[data-field]"), "/ " + summitLevels.length);
            label(el("[data-lap]"), String(knockout.crossed));
            label(el("[data-limit]"), "/ " + knockout.quota)
        }
        if (!driving && !replayOpen && s.kind === "round") {
            const observed = watchState(s, arenaLook.follow);
            arenaLook.follow = observed ? .focus ? ? null
        }
        const watch = driving ? dirtWatch(v, id, phase === s.epoch + "/" + s.serial ? arenaLook.follow : null) : null;
        const banner = el(".dirt-result"),
            watchBar = el(".dirt-watch");
        banner.hidden = !watch ? .celebrate;
        watchBar.hidden = !watch ? .watching;
        if (driving) {
            const driver = v.bodies[watch.focus],
                rank = watch.rank;
            arenaLook.follow = watch.watching ? watch.focus : null;
            const splits = el(".dirt-hud-splits");
            splits.hidden = !driver || !!driver.done;
            el(".dirt-speed").hidden = !driver || !!driver.done;
            label(el("[data-split-first]"), watch.watching ? "LIVE POS" : "POS");
            label(el("[data-rank]"), String(rank));
            label(el("[data-field]"), "/ " + watch.field);
            label(el("[data-lap]"), String(driver ? .lap ? ? 1));
            label(el(".dirt-speed strong"), String(Math.round(Math.abs(driver ? .speed ? ? 0) * 3.6)));
            label(el("[data-limit]"), "/ " + laps);
            if (watch.celebrate) {
                label(el(".dirt-result strong"), ordinal(watch.place) + " place");
                label(el(".dirt-result time"), finishTime(b.finish))
            }
            if (watch.watching) {
                const who = s.roster.find(p => p.id === watch.focus) ? .name || name(watch.focus);
                label(el(".dirt-watch small"), watch.place && !watch.celebrate ? "Finished " + ordinal(watch.place) + "   /   " + finishTime(b.finish) : "DirtRush");
                label(el(".dirt-watch strong"), driver && !driver.done && !driver.away ? "Watching " + who : "Waiting for results")
            }
            const slip = el(".dirt-slip"),
                slide = Math.abs(b ? .drift ? ? 0);
            slip.hidden = !active2 || b.airborne || b.speed < 3 || slide < (slip.hidden ? .16 : .09) && b.rearLock < .4;
            if (!slip.hidden) label(slip, slide >= .09 ? "Drift" : "Handbrake")
        }
        const tag = obstacle ? [summitMaps[knockout.mapIndex] ? .name, level.name].filter(Boolean).join(" \xB7 ") : villageRound ? mapNames[v.map] : nazar ? "Red Light, Green Light" : briefs[v.key] ? .tag ? ? spec ? .place ? ? "";
        label(el(".guide-course"), tag);
        if (villageRound && dialog.open && menuTime.isConnected) showArtwork(v);
        const village = v.key === "village";
        focus.hidden = !village || !active2;
        if (village) focus.setAttribute("aria-pressed", String(arenaLook.zoom));
        btn("seek-vision").hidden = !(v.seek && active2);
        btn("seek-vision").setAttribute("aria-pressed", String(!!b ? .lamp));
        label(btn("seek-vision"), (matchMedia("(pointer:coarse)").matches ? "" : shortcut("seekVision") + " \xB7 ") + "Light " + (b ? .lamp ? "on" : "off"));
        btn("reload").hidden = !village || !active2;
        btn("crouch").hidden = !(village || v.seek) || !active2;
        btn("crouch").setAttribute("aria-pressed", String(!!b ? .crouched));
        label(btn("scores"), village && matchMedia("(pointer:fine)").matches ? "Tab  \xB7  Scores" : "Standings");
        el(".village-credit").hidden = !village;
        el(".dirt-credit").hidden = !dirt;
        btn("view").hidden = !driving && !((village || tagGame) && active2);
        label(btn("view").querySelector("kbd"), shortcut("camera"));
        btn("view").setAttribute("aria-label", village || tagGame ? "Change view" : settings.camera === "first" ? "Switch to chase camera" : "Switch to cockpit camera");
        mic.hidden = s.practice || document.getElementById("speak") ? .dataset.connected !== "true" || settings.voiceMode === "off";
        if (!mic.hidden) {
            const on = document.getElementById("speak") ? .classList.contains("active");
            mic.setAttribute("aria-pressed", String(on));
            label(mic, touchControls ? on ? "On air" : "Mic" : on ? "Speaking" : (settings.voiceMode === "hold" ? "Hold mic" : "Mic") + " \xB7 " + shortcut("voice"));
            mic.setAttribute("aria-label", settings.voiceMode === "hold" ? "Hold to talk" : "Toggle microphone")
        }
        root.classList.toggle("summit-race", !!knockout && s.kind === "round");
        offset = s.now - Date.now();
        root.hidden = false;
        root.dataset.phase = s.kind;
        document.body.classList.add("in-circuit");
        document.body.classList.toggle("circuit-play", !house);
        const token = [s.epoch, s.serial].join("/");
        if (token !== phase) {
            returnLive();
            phase = token;
            board = false;
            controls2.clear();
            if (!house) {
                reset();
                if (document.pointerLockElement && !(village && v.capture ? .round > 1)) document.exitPointerLock()
            }
            if (spec) course = makeCourse(v.key, v.seed, knockout ? .level ? ? -1, knockout ? .edition ? ? 1, knockout ? .mapIndex ? ? v.map)
        }
        circuitReplay.record(s);
        audio.update(s, arenaLook.follow, arenaLook.angle);
        const rule = v.rule,
            kit = signatures[id],
            ability = v.self ? .signature;
        label(hud[".race-info small"], s.quick ? .garden ? "GARDEN SERIES" : s.quick ? "QUICK MATCH" : dirt ? "GARDEN BUZZER   /   DIRT CIRCUIT" : level && s.kind === "round" ? (summitMaps[knockout.mapIndex] ? .name ? ? "BIGG BOSS 20") + "   /   HEAT 0" + (knockout.level + 1) + " OF 03" : s.gardenRace ? "GARDEN BUZZER   /   RESULTS" : s.houseGame ? "DAY " + s.houseDay + "  /  HOUSE MINIGAME" : s.practice ? "MINIGAME PRACTICE" : house ? "BIGG BOSS 20   /   HOUSE" : s.kind === "end" ? "BIGG BOSS 20   /   FINAL" : "DAY " + s.day + "   /   ROUND " + String(v.index + 1).padStart(2, "0") + " OF 10");
        label(hud[".race-info h2"], house ? "House gathering" : s.kind === "end" ? "Final standings" : level ? .name ? ? spec.name);
        label(hud[".race-info p"], house ? "Two arenas each day. Highest total wins." : s.kind === "round" ? shorts[v.key] : spec.place);
        if (v.seek) {
            label(hud[".race-info small"], "BLACKOUT MAZE \xB7 " + v.seek.heat + "/2");
            label(hud[".race-info p"], "")
        }
        if (tagGame) {
            label(hud[".race-info small"], v.lava ? v.lava.alive + " left" : spec.place.toUpperCase());
            label(hud[".race-info p"], "")
        }
        if (nazar && s.kind === "round") {
            label(hud[".race-info h2"], "Nazar")
        }
        if (v.capture) {
            label(hud[".race-info small"], !b ? "SPECTATING" : b.team ? "BLUE TEAM" : "RED TEAM");
            label(hud[".race-info p"], "Red " + v.teamScores[0] + "  /  " + v.teamScores[1] + " Blue")
        } else if (village) {
            label(hud[".race-info small"], v.practiceMarks ? "SOLO PRACTICE" : b ? b.team === 0 ? "BLUE TEAM" : "AMBER TEAM" : "SPECTATING");
            label(hud[".race-info p"], v.practiceMarks ? "Shoot the range targets" : "Blue " + v.teamScores[0] + "  /  " + v.teamScores[1] + " Amber")
        }
        el(".race-info").classList.remove("dirt-warning");
        if (dirt && active2) {
            const lane = roadAt(b.progress),
                next2 = roadAt(b.progress + Math.max(12, Math.abs(b.speed) * 1.25));
            const bend = Math.atan2(Math.sin(next2.yaw - lane.yaw), Math.cos(next2.yaw - lane.yaw));
            const hint = Math.cos(b.yaw - lane.yaw) < -.35 ? "Wrong way" : Math.abs(bend) > .52 ? bend < 0 ? "Right bend ahead" : "Left bend ahead" : "Follow the course flags";
            el(".race-info").classList.toggle("dirt-warning", hint === "Wrong way");
            label(hud[".race-info p"], b.done ? "Finished" : hint)
        }
        const counter = el(".summit-cut");
        counter.hidden = !level || s.kind !== "round";
        if (!counter.hidden) {
            label(counter, knockout.level === 2 ? "CAPTAINCY FINAL" : knockout.clockQualifier ? "BEAT THE CLOCK" : knockout.crossed + " / " + knockout.quota + " QUALIFIED");
            const plate = b && course.switches ? .find(p => b.z < p.z + 9 && b.z > p.z - 9);
            const open = plate ? (v.switchTimes ? .[plate.id] ? .until ? ? 0) - v.time : 0;
            const forkHint = plate && (open > 0 ? "Fast lane open \xB7 " + Math.ceil(open) + "s" : "Copper plate opens the fast lane");
            const shot = v.hostShot,
                marked = shot && shot.target === id && v.time < shot.impact;
            const dodged = shot ? .outcome === "dodged" && shot.target === id && v.time < shot.impact + .75;
            root.classList.toggle("vaar-warning", !!marked && active2);
            label(hud[".race-info p"], !b ? s.spectating ? "Spectating" : "Eliminated \xB7 Spectating" : b.done ? knockout.level === 2 ? "Finished" : "Qualified" : marked ? "Gulal incoming \xB7 sidestep or jump" : dodged ? "Clean dodge" : forkHint || (knockout.clockQualifier ? "Beat the clock" : level.name))
        }
        hud[".race-rule"].hidden = obstacle || !rule || s.kind !== "round";
        if (rule) label(hud[".race-rule"], rule.name);
        const newCourse = knockout ? .edition >= 4;
        el(".guide-host-credit").hidden = !nazar && (!course ? .host || !level);
        el(".lava-credit").hidden = !v.lava;
        el(".seek-credit").hidden = !v.seek;
        el(".tag-credit").hidden = !v.tag;
        el(".match-credits").hidden = !v.lava && !v.seek && !v.tag && !nazar && !dirt && !village && (!course ? .host || !level);
        label(el(".guide-goal"), level ? level.goal : village && v.practiceMarks ? "Hit the practice targets. Each hit adds one point." : nazar ? "Run on green. Stop on amber and stay still on red. Cross the finish line before time runs out." : briefs[v.key] ? .goal ? ? spec ? .goal ? ? "Vote on the opening rule while everyone joins.");
        const throttle = shortcut(dirt ? "accelerate" : "forward") + "/" + shortcut(dirt ? "reverse" : "back");
        const steer = shortcut(dirt ? "steerLeft" : "left") + "/" + shortcut(dirt ? "steerRight" : "right");
        const driveKeys = throttle + " throttle / reverse \xB7 " + steer + " steer \xB7 " + shortcut("handbrake") + " handbrake \xB7 " + shortcut("brake") + " brake \xB7 " + shortcut("camera") + " camera";
        label(el(".guide-rule"), v.showdown ? briefs[v.key].detail : v.lava ? briefs.lava.detail : v.crown ? briefs.hatking.detail : v.seek ? briefs.seek.detail : tagGame ? "Hold " + shortcut("run") + " to sprint, " + shortcut("jump") + " to jump, " + shortcut("crouch") + " to slide and " + shortcut("camera") + " to switch view. Click or press " + shortcut("interact") + " near a rival to pass. On touch, push the stick fully to sprint." : village ? (v.capture ? "Players have 100 HP. At zero, respawn in 3 seconds. The marked player has 5 seconds to be lifted or rescued instead. Hold " + shortcut("arenaDoor") + " to pick up, drop or rescue. Deliver inside your home ring for a point. Stop the carrier to free your teammate. " : "") + (v.doors ? shortcut("arenaDoor") + " opens and closes nearby doors. " : "") + "Hold Tab for scores. " + shortcut("arenaMap") + " opens the map. Hold " + shortcut("kitWheel") + ", move the mouse and release to switch. " + shortcut("jump") + " jumps, " + shortcut("crouch") + " crouches, " + shortcut("reload") + " reloads. Click to fire. Hold right mouse to focus. " + shortcut("camera") + " changes view. On touch, tap the radar or loadout." : dirt ? driveKeys : level ? shortcut("jump") + " jumps, " + shortcut("dive") + " dives, " + shortcut("arenaUse") + " grips and " + shortcut("grab") + " grabs. " + (newCourse ? "Green lights mark checkpoints." : "Beat the buzzer.") + (rule ? " " + rule.description : "") : rule ? rule.name + " \xB7 " + rule.description : "");
        label(el(".guide-kit"), v.showdown ? actionKeys(v.key) + "   \xB7   " + shortcut("camera") + " View" : v.lava ? shortcut("jump") + " jumps. Click or press " + shortcut("interact") + " to push." : v.crown ? shortcut("run") + " sprints, " + shortcut("jump") + " jumps, " + shortcut("crouch") + " slides. Ladders, springs and rooftop bridges give you escape routes." : v.seek ? "Follow the route on the minimap. " + shortcut("seekVision") + " toggles the flashlight. Click to slow a hunter. The pad protects you while you stand inside. After elimination, left-click for the next player or right-click for the previous one." : tagGame ? "The fuse never resets. You get 1.5 seconds of protection after passing. Run into an orange ladder to climb. Round pads launch you. Arrows give a short boost. Jump the gap when the bridge turns red." : nazar ? "Click the field or swipe to look around. You can turn safely on red. Only finishers score." : !dirt && !village && kit ? kit.name + " \xB7 " + kit.detail : dirt ? briefs.mitti.detail : "");
        soundLabel();
        btn("jump").hidden = !!v.seek || nazar || !active2 || ["dive", "rally", "mitti"].includes(v.key);
        label(btn("jump"), v.key === "stones" ? "Jump left" : "Jump");
        btn("dive").hidden = !!v.showdown || !!v.lava || !active2 || !level && !tagGame;
        label(btn("dive"), tagGame ? "Slide" : "Dive");
        handbrake.hidden = !active2 || !driving;
        use.hidden = !!v.seek || nazar || !active2 || !!v.tag && v.tag.carrier !== id || !!v.crown;
        label(use, v.key === "stones" ? "Jump right" : spec ? .action ? ? "Action");
        btn("rope").hidden = !active2 || v.key !== "summit";
        label(btn("rope"), newCourse ? "Hold grab" : b ? .rope ? "Drop rival" : "Grab rival");
        btn("fire").hidden = !active2 || !(v.seek ? true : ["summit", "vault"].includes(v.key));
        label(btn("fire"), v.seek ? "Fire" : v.key === "summit" ? "Chalk shot" : "Paint shot");
        btn("house-return").hidden = !s.spectating;
        label(btn("follow"), driving ? "Next driver" + (settings.bindings.follow.length && !matchMedia("(pointer:coarse)").matches ? "  \xB7  " + shortcut("follow") : "") : "Next player");
        btn("follow").hidden = (watchState(s, arenaLook.follow) ? .count ? ? 0) < 2;
        const signature = btn("signature");
        signature.hidden = !!v.seek || nazar || tagGame || village || dirt || !active2 || !ability || !kit;
        if (!signature.hidden) {
            signature.disabled = !ability.ready;
            signature.title = kit.detail;
            label(signature.querySelector("span"), ability.repeat || kit.name + (ability.wait > 0 ? " \xB7 " + Math.ceil(ability.wait) + "s" : ""));
            signature.setAttribute("aria-label", kit.name + (ability.ready ? " ready" : ", cooldown " + Math.ceil(ability.wait) + " seconds"))
        }
        label(hud[".race-signal"], active2 && ability ? .hint ? ability.hint : "");
        hud[".race-stick"].hidden = !active2 || v.key === "stones";
        hud[".race-bottom"].hidden = s.kind !== "round";
        const m = hud[".race-meter"],
            prog = m.querySelector("progress");
        m.hidden = !!v.seek || tagGame || nazar || !b || !v.self;
        if (!v.seek && !tagGame && !nazar && b && v.self) {
            prog.setAttribute("aria-label", "Remaining resource");
            const self2 = v.self;
            let str = "",
                value = null;
            switch (v.key) {
                case "mitti":
                    str = "Lap " + b.lap + " / " + laps + "   \xB7   " + Math.round(Math.abs(b.speed) * 3.6) + " km/h";
                    value = b.progress / (lapLength * laps) * 100;
                    prog.setAttribute("aria-label", "Race distance");
                    break;
                case "summit":
                    str = (knockout ? .edition >= 5 ? "STAGES CLEARED   " : "CHECKPOINT   ") + b.progress + " / " + course.goals.length + (b.rope ? "   \xB7   Holding " + name(b.rope) : "");
                    value = b.progress / course.goals.length * 100;
                    prog.setAttribute("aria-label", "Course progress");
                    break;
                case "dive":
                    str = b.score + " banked   \xB7   " + self2.bag.length + " carried   \xB7   Air " + self2.air + "%";
                    value = self2.air;
                    break;
                case "beacon":
                    str = "Signal " + Math.min(course.goals.length, b.progress + 1) + " / " + course.goals.length;
                    value = self2.charge / .8 * 100;
                    break;
                case "forge":
                    str = b.score + " survival pts   \xB7   " + self2.falls + " hits";
                    break;
                case "village":
                    str = b.score + (v.capture ? " deliveries" : v.practiceMarks ? " hits" : " eliminations");
                    break;
                case "paint":
                    str = b.score + " paint pts";
                    break;
                case "vault":
                    str = b.score + " cores banked" + (b.carrying >= 0 ? "   \xB7   Return to your vault" : "");
                    break;
                case "glass":
                    if (self2.inspect) {
                        str = "Sound pane \xB7 " + self2.inspect;
                        break
                    }
                default:
                    str = b.progress + " / " + course.goals.length + " " + metric[v.key]
            }
            label(m.querySelector("span"), b.done ? "Finished \xB7 waiting for rivals" : str);
            prog.hidden = value === null;
            if (value !== null) prog.value = value
        }
        const movement = throttle + " \xB7 " + steer + " Move";
        const hints = village ? [movement, "Mouse look", "Click to fire", shortcut("crouch") + " crouch", shortcut("reload") + " reload"] : v.key === "rally" ? [throttle + " throttle", steer + " steer", shortcut("arenaUse") + " brake"] : [movement, "Right-drag look", shortcut("arenaUse") + " " + (spec ? .action ? ? "Action")];
        if (level) hints.push(shortcut("dive") + " Dive", shortcut("grab") + " Grab");
        if (!village && shotGames.includes(v.key)) hints.push(shortcut("fire") + " Fire");
        if (!["dive", "rally", "village"].includes(v.key)) hints.push(shortcut("jump") + " Jump");
        if (!village) hints.push(shortcut("signature") + " Signature");
        label(hud[".race-keys"], active2 ? v.showdown ? v.time > 9 ? "" : actionKeys(v.key) : v.seek ? v.time > 9 ? "" : shortcut("run") + " Sprint  \xB7  " + shortcut("crouch") + " Crouch  \xB7  Click to fire" : v.lava ? v.time > 9 ? "" : shortcut("jump") + " Jump   \xB7   Click / " + shortcut("interact") + " Push" : tagGame ? v.time > 9 ? "" : shortcut("run") + " Sprint    \xB7    " + shortcut("jump") + " Jump    \xB7    " + shortcut("crouch") + " Slide" + (v.tag ? "    \xB7    " + shortcut("interact") + " / Click to pass" : "") : nazar ? movement + "   \xB7   Release to stop" : dirt ? driveKeys : hints.join(" \xB7 ") : "");
        label(btn("signature").querySelector("kbd"), shortcut("signature"));
        drawDesk();
        clock()
    }

    function clock() {
        if (!s) return;
        mazeHud.tick();
        royal.tick();
        const now = Date.now() + offset,
            v = s.circuit,
            remain = Math.max(0, Math.ceil((s.until - now) / 1e3)),
            pre = Math.max(0, Math.ceil((v.go - now) / 1e3));
        show(s, pre);
        if (replayOpen && (!circuitReplay.playing || performance.now() - playingAt > 7e3)) {
            returnLive();
            drawDesk()
        }
        label(hud[".race-clock time"], s.kind === "end" ? "Final" : s.kind === "house" ? s.roster.length + " in house" : timeText((v.signal || v.lava || v.showdown) && pre ? Math.ceil((s.until - v.go) / 1e3) : remain));
        if (dialog.open && menuTime.isConnected) label(menuTime, hud[".race-clock time"].textContent);
        hud[".race-clock time"].classList.toggle("urgent", s.kind === "round" && !pre && remain <= 10);
        const dirtRound = v.key === "mitti" && s.kind === "round";
        const loading = dirtRound && viewport.dataset.dirtReady !== String(s.epoch);
        const failed = loading && !!viewport.dataset.raceError;
        const grid = dirtRound && v.waitingGrid && !loading;
        root.classList.toggle("loading-dirt", loading);
        ticker.classList.toggle("grid-wait", grid);
        const intro = el(".garden-brief"),
            introGame = briefs[v.key];
        const showIntro = !!(introGame && s.gardenRace && !s.quick && !s.spectating && s.kind === "round" && !failed && !v.knockout ? .level && (pre > 1 || grid || loading));
        if (showIntro === intro.hidden) intro.hidden = !showIntro;
        if (showIntro) {
            if (intro.dataset.key !== v.key || intro.dataset.map !== String(v.map)) {
                intro.dataset.key = v.key;
                intro.dataset.map = String(v.map);
                const art = v.key === "village" ? clashPoster(v.map) : introGame.art;
                intro.style.setProperty("--poster", "url('https://bb20-static-951631113412-aps1.s3.ap-south-1.amazonaws.com/v/d15dbc2d88aa/assets/arenas/cards/" + art + ".webp')");
                label(intro.querySelector("small"), villageTitle(v, introGame.tag));
                label(intro.querySelector("strong"), introGame.name);
                label(intro.querySelector("p"), introGame.goal + " " + introGame.detail.replace("the interaction key", shortcut("arenaDoor")).replace("the handbrake", matchMedia("(pointer:coarse)").matches ? "Handbrake" : shortcut("handbrake") + " for the handbrake"))
            }
            label(intro.querySelector("span"), loading ? "Preparing " + (viewport.dataset.dirtLoading ? ? "the grid") + "\u2026" : grid ? "Waiting for drivers" : "Starting in " + pre)
        }
        const cue = el(".series-intro");
        const briefing = !!((s.quick || v.showdown) && instructions[v.key] && s.kind === "round" && !failed && (s.quick ? .waiting || pre > 0));
        if (cue.hidden === briefing) cue.hidden = !briefing;
        if (briefing) {
            const key = [v.key, s.epoch, v.knockout ? .level, mic.hidden, settings.voiceMode, shortcut("voice")].join("/");
            if (cue.dataset.game !== key) {
                cue.dataset.game = key;
                label(cue.querySelector("h3"), introGame.name);
                label(cue.querySelector("p"), instructions[v.key][0]);
                briefControls(v.key, cue.querySelector(".series-keys"), !mic.hidden)
            }
            const waiting = s.quick ? .waiting;
            const stage = v.knockout ? "  \xB7  HEAT " + (v.knockout.level + 1) + " / 3" : "";
            label(cue.querySelector("small"), waiting ? "GETTING READY  \xB7  " + s.quick.ready + " / " + s.quick.total : !s.quick ? "PRACTICE   /   " + events[v.key].place : "GAME " + s.quick.number + " / " + s.quick.count + stage + (s.quick.bots ? "  \xB7  " + s.quick.bots + " AI" : ""));
            label(cue.querySelector("b"), waiting ? "\xB7\xB7\xB7" : String(Math.min(5, pre)));
            cue.style.setProperty("--time", waiting ? "36deg" : Math.min(360, Math.max(0, (v.go - now) * .072)) + "deg");
            cue.classList.toggle("preparing", waiting)
        }
        ticker.hidden = briefing || showIntro || s.kind !== "round" || !pre && !loading && !grid;
        btn("grid-retry").hidden = !failed;
        if (!ticker.hidden) {
            const title = loading ? "DirtRush" : grid ? "Grid ready" : v.signal && pre > 3 ? "Ready" : String(pre);
            const subtitle = failed ? "The track could not load." : loading ? "Preparing " + (viewport.dataset.dirtLoading ? ? "starting grid") + "\u2026" : grid ? "Waiting for drivers" : v.lava ? "Stay on the rocks" : v.crown ? "Run into the crown to claim it" : v.seek ? "Follow the signal to the helipad" : v.tag ? "Run from the carrier  \xB7  Pass before zero" : v.signal ? "Run on green  \xB7  Stop on amber" : v.knockout ? v.knockout.eliminated.includes(s.me ? .id) ? "ELIMINATED \xB7 SPECTATING" : v.knockout.level > 0 ? "QUALIFIED \xB7 NEXT HEAT" : "RACE TO QUALIFY" : dirtRound ? matchMedia("(pointer:coarse)").matches ? "Tap Handbrake to drift" : shortcut("handbrake") + " handbrake  \xB7  " + shortcut("brake") + " brake" : v.rule ? v.rule.name + " \xB7 " + v.rule.description : "Get ready";
            label(ticker.querySelector("strong"), title);
            label(ticker.querySelector("span"), subtitle)
        }
        if (v.signal && s.kind === "round" && !pre && !s.quick ? .waiting) el(".nazar-light").hidden = false;
        if (grid && v.needsGrid && now > readyAt) {
            readyAt = now + 500;
            send2({
                t: "competition",
                epoch: s.epoch,
                round: s.serial,
                action: "arena",
                cmd: "gridReady"
            })
        }
        if (s.kind === "round" && !s.quick ? .reveal && !s.quick ? .waiting && !loading && !grid && now - v.go < 550 && (!v.signal || pre > 0)) audio.countdown(phase + "/" + pre, pre);
        if (s.kind === "house" && !v.ready && document.getElementById("viewport").dataset.rigReady === "1" && now > readyAt) {
            readyAt = now + 800;
            send2({
                t: "competition",
                action: "ready",
                round: s.serial,
                epoch: s.epoch
            })
        }
        controls2.move()
    }
    return {
        update,
        clock,
        roundMenu
    }
}
var props2 = [{
    name: "Red shoe",
    color: "#df5550",
    height: 2
}, {
    name: "Toaster",
    color: "#b7bfbd",
    height: 2
}, {
    name: "Red rocket",
    color: "#e15745",
    height: 4
}, {
    name: "Cactus",
    color: "#88ae70",
    height: 3
}, {
    name: "Rubber duck",
    color: "#f5c75e",
    height: 1
}, {
    name: "Disco lamp",
    color: "#8bbcc8",
    height: 4
}];
var phoneColors = ["Amber", "Mint", "Ruby", "Blue"];

function cakeOffset(now, from, layer, width, steady) {
    const t = Math.max(0, now - from) / 1e3,
        rate = 1.35 + layer * .23 + (58 - width) * .012;
    return Math.sin(t * rate + layer * .7) * (steady ? 4 : 12 + layer * 1.6)
}
var inks = ["#ebb05e", "#71c9ac", "#f27878", "#76acdb"];

function path(c, points, x, y, size, fill) {
    if (!points ? .length) return;
    c.beginPath();
    points.forEach(([u, v], i) => c[i ? "lineTo" : "moveTo"](x + u / 100 * size, y + v / 100 * size));
    if (fill) {
        c.fillStyle = fill;
        c.fill()
    }
    c.stroke()
}

function label2(c, str, x, y, size, color = "#f9efdd") {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.font = "bold " + size + "px system-ui";
    c.fillText(str, x, y)
}

function box(c, x, y, w, h, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill()
}

function product(c, id, x, y, flip) {
    c.save();
    c.translate(x, y);
    if (flip) c.scale(-1, 1);
    const color = props2[id].color;
    c.strokeStyle = "#19272b";
    c.lineWidth = 2;
    if (id === 0) {
        path(c, [
            [0, 57],
            [10, 25],
            [35, 30],
            [55, 52],
            [90, 58],
            [96, 72],
            [0, 72]
        ], -38, -40, 78, color)
    }
    if (id === 1) {
        box(c, -32, -14, 64, 39, 10, color);
        box(c, -22, -17, 42, 5, 2, "#34383c");
        box(c, 22, 0, 5, 10, 2, "#bc5835")
    }
    if (id === 2) {
        path(c, [
            [50, 0],
            [69, 29],
            [68, 59],
            [83, 78],
            [59, 71],
            [50, 96],
            [42, 71],
            [22, 79],
            [34, 55],
            [33, 30],
            [50, 0]
        ], -40, -40, 80, color);
        box(c, -5, -9, 10, 10, 5, "#d2e3dc")
    }
    if (id === 3) {
        box(c, -8, -32, 16, 56, 8, color);
        box(c, -24, -10, 18, 9, 4, color);
        box(c, -24, -22, 8, 17, 4, color);
        box(c, 7, -17, 15, 8, 4, color);
        box(c, -16, 17, 32, 14, 3, "#c78969")
    }
    if (id === 4) {
        box(c, -32, 0, 58, 26, 13, color);
        box(c, 1, -19, 27, 30, 14, color);
        box(c, 21, -8, 15, 6, 3, "#de8150");
        box(c, 16, -12, 5, 5, 3, "#1b2630")
    }
    if (id === 5) {
        box(c, -3, -3, 6, 31, 2, "#afaa99");
        box(c, -21, 23, 42, 7, 3, color);
        box(c, -22, -36, 44, 43, 20, color);
        c.strokeStyle = "#41636f";
        for (let i = -12; i <= 12; i += 12) {
            c.beginPath();
            c.moveTo(i, -30);
            c.lineTo(i, 0);
            c.stroke()
        }
    }
    c.restore()
}

function resultArt(canvas, key, row) {
    canvas.width = 150;
    canvas.height = 65;
    const c = canvas.getContext("2d");
    box(c, 0, 0, 150, 65, 4, "#28393e");
    if (key === "drawing") {
        c.lineWidth = 1.8;
        c.strokeStyle = "#e9bf7f";
        path(c, row.stroke, 47, 4, 56)
    } else if (key === "product") {
        row.items.forEach((item, i) => {
            if (!item) return;
            c.save();
            c.translate(25 + i * 49, 32);
            c.scale(.52, .52);
            product(c, item.prop, 0, 0, item.flip);
            c.restore()
        })
    }
}

function paintSet(canvas, v, now, local) {
    const c = canvas.getContext("2d"),
        W = 640,
        H = 326;
    if (canvas.width !== W) {
        canvas.width = W;
        canvas.height = H
    }
    c.clearRect(0, 0, W, H);
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1b2930");
    bg.addColorStop(1, "#10171d");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 20; i++) {
        c.fillStyle = "#ffffff08";
        c.fillRect(i * 36, 0, 1, H);
        c.fillRect(0, i * 36, W, 1)
    }
    if (v.key === "drawing") {
        box(c, 185, 17, 270, 270, 14, "#f6efdb");
        c.strokeStyle = "#303a3b";
        c.lineWidth = 4;
        c.lineJoin = "round";
        c.lineCap = "round";
        const points = v.target ? ? local.stroke ? ? v.stroke;
        path(c, points, 185, 17, 270, v.target ? "#384548" : null);
        label2(c, v.target ? "STUDY THE SILHOUETTE" : v.locked ? "STROKE SEALED" : "DRAW ON THE PAPER", 320, 307, 14)
    } else if (v.key === "auction") {
        const prize = v.pot ? ? 0;
        for (let i = 0; i < 4; i++) {
            box(c, 85 + i * 14, 155 - i * 10, 196, 40, 18, ["#8c553a", "#b3734e", "#d69961", "#efbb79"][i])
        }
        label2(c, "LOT " + String(v.heat + 1).padStart(2, "0"), 215, 108, 25);
        label2(c, String(prize), 432, 139, 82, "#f2c781");
        label2(c, "POINTS ON THE BLOCK", 432, 205, 13);
        label2(c, v.phase === "reveal" ? "BIDS OPEN" : v.bid ? "YOUR BID IS SEALED" : "SEALED AUCTION", 320, 274, 15, "#a7b9b7")
    } else if (v.key === "suitcase") {
        for (const [i, color] of ["#d9ac77", "#7baca1"].entries()) {
            const x = 84 + i * 251;
            box(c, x + 68, 79, 66, 21, 8, "#93887b");
            box(c, x, 93, 204, 115, 12, color);
            box(c, x, 132, 204, 6, 2, "#29353a");
            for (const dx of [35, 152]) box(c, x + dx, 125, 17, 21, 3, "#eadcb9");
            label2(c, i ? "RIGHT CASE" : "LEFT CASE", x + 102, 178, 13, "#313a39")
        }
        label2(c, v.second ? "THE DECISION" : "MATCH THE SEALS", 320, 259, 20)
    } else if (v.key === "phones") {
        for (let i = 0; i < 6; i++) {
            const x = 52 + i % 3 * 184,
                y = 38 + Math.floor(i / 3) * 122,
                n2 = v.phones ? .[i];
            box(c, x, y, 164, 100, 12, "#33434a");
            box(c, x + 17, y + 13, 130, 19, 8, "#a59a81");
            box(c, x + 14, y + 21, 30, 13, 5, "#dfcfaf");
            box(c, x + 119, y + 21, 30, 13, 5, "#dfcfaf");
            label2(c, i + 1 + "  " + (phoneColors[n2] ? ? "\u2014"), x + 82, y + 67, 18, inks[n2] ? ? "#9ba4a3")
        }
    } else if (v.key === "product") {
        for (let i = 0; i < 3; i++) {
            const x = 128 + i * 192;
            box(c, x - 72, 208, 144, 33, 6, "#927d65");
            label2(c, ["LEFT", "CENTRE", "RIGHT"][i], x, 263, 13);
            const item = v.items ? .[i];
            if (item) product(c, item.prop, x, 168, item.flip);
            else label2(c, "+", x, 163, 32, "#7d8b89")
        }
    } else if (v.key === "applause") {
        const dt = Math.max(0, now - v.from),
            period = dt < 8 * v.pace ? v.pace : Math.round(v.pace * .77),
            cycle = (dt < 8 * v.pace ? dt : dt - 8 * v.pace) % period / period;
        c.strokeStyle = "#88cbb5";
        c.lineWidth = 6;
        c.beginPath();
        c.arc(320, 145, 35 + (1 - cycle) * 72, 0, 2 * Math.PI);
        c.stroke();
        label2(c, String(v.streak), 320, 145, 56);
        label2(c, "BANKED  " + v.bank, 320, 271, 18)
    } else if (v.key === "tower") {
        box(c, 103, 244, 434, 16, 6, "#b3a393");
        v.layers.forEach((l, i) => box(c, 320 + l.x * 3 - l.width * 2, 222 - i * 25, l.width * 4, 23, 8, inks[i % 4]));
        label2(c, "TILT  " + (v.tilt < 0 ? "\u2190" : "\u2192"), 320, 286, 19)
    } else if (v.key === "floor") {
        v.values.forEach((value, i) => {
            const x = 58 + i % 2 * 262,
                y = 43 + Math.floor(i / 2) * 119;
            box(c, x, y, 240, 96, 8, inks[i]);
            label2(c, value + "  /  " + v.tiles.filter(k => k.tile === i).length, x + 120, y + 48, 28, "#202b30")
        })
    } else if (v.key === "trolley" && v.cart) {
        [-1, 0, 1].forEach((n2, i) => {
            let x = 106 + i * 146;
            box(c, x, 40, 134, 235, 8, "#34474c");
            if (n2 === v.cart.corner) label2(c, "\u2191", x + 67, 82, 49, "#e4bd80");
            if (n2 === v.cart.lane) {
                box(c, x + 22, 183, 91, 39, 8, "#84b6ae");
                label2(c, "EGGS " + v.cart.eggs, x + 67, 202, 14, "#27363a")
            }
        })
    }
}
var names = Object.fromEntries(cast.map(c => [c.id, c.name]));
var slots = ["Left", "Centre", "Right"];
var lanes = ["Left", "Centre", "Right"];
var how = {
    auction: "Choose one of your five chips. Each chip can be spent once. Your table opens every bid together.",
    trolley: "The driver picks a lane. Pedals set the speed. Brake before each marker. In a trio, switches can move the safe lane.",
    phones: "Share a line from your desk. Compare the colours. The caller disconnects the line where the two records disagree.",
    suitcase: "Choose a seal before halftime. Matching seals raise the pot to 100. Both split shares it. One steal takes it all. Two steals pay zero.",
    floor: "Pick a tile and watch the crowd. You can move again before blackout. Its points are divided among everyone still on it.",
    drawing: "Study the outline for three seconds. Then use your mouse or finger to trace it in one continuous stroke on the paper.",
    product: "Select a shelf slot, choose a prop, and set its facing. Meet all three conditions to earn full points.",
    applause: "Tap when the ring closes. Bank before you miss the next beat. Listen for the tempo change after eight beats.",
    tower: "Slide the aim and time your drop as the guide moves. You get two layers per width. Watch the tilt direction."
};
var practice = {
    auction: ["Try a 2-chip bid", "Your 2 finishes second against 4 and 1. You would win this lot."],
    trolley: ["Try the brake", "Braking lets the trolley keep its eggs on a sharp turn."],
    suitcase: ["Try splitting", "Two splits share a 100-point pot. Each player gets 50."],
    phones: ["Compare line 3", "Caller says Mint. The log says Ruby. Line 3 is the liar."],
    floor: ["Try the 100 tile", "Two people on the 100 tile would earn 50 points each."],
    drawing: ["Preview a practice stroke", "Hold and drag on the paper, then release to seal your drawing."],
    product: ["Try a flipped rocket", "A rocket facing left can meet all three conditions in a matching brief."],
    applause: ["Try a beat", "Two clean taps bank 6 points. A missed beat loses the unbanked streak."],
    tower: ["Try a centred layer", "A wide, centred base gives the next layer more support."]
};

function element(tag, cls, text2) {
    const n2 = document.createElement(tag);
    if (cls) n2.className = cls;
    if (text2) n2.textContent = text2;
    return n2
}

function mountShow(submit, board, reset) {
    const root = document.createElement("section");
    root.id = "show-arena";
    root.hidden = true;
    root.setAttribute("aria-label", "Season game");
    root.innerHTML = '<header><span class="show-channel"></span><time></time><button type="button" data-board>House board</button><button type="button" data-menu>Menu</button></header><div class="show-layout"><div class="show-set"><canvas aria-label="Game surface"></canvas></div><section class="show-console"><small class="show-set-name"></small><h2></h2><p class="show-rule"></p><div class="show-role"></div><p class="show-status" aria-live="polite"></p><div class="show-metronome" hidden><i></i></div><div class="cake-guide" hidden><i></i></div><div class="show-choices"></div><div class="show-evidence"></div><div class="show-results"></div></section></div>';
    document.getElementById("playarea").append(root);
    const el = cls => root.querySelector(cls),
        canvas = el("canvas"),
        choices = el(".show-choices"),
        evidence = el(".show-evidence"),
        results = el(".show-results");
    let state, view, round = "",
        offset = 0,
        local = {},
        controlKey = "",
        logKey = "",
        revealKey = "",
        lastPaint = "",
        lastArt = 0,
        lastBeat = "",
        audio;
    root.querySelector("[data-board]").onclick = board;
    root.querySelector("[data-menu]").onclick = () => document.getElementById("game-menu").click();

    function updateText(cls, value) {
        const n2 = el(cls);
        if (n2.textContent !== value) n2.textContent = value
    }
    const send2 = (cmd, value, extra) => submit("show", {
        heat: view.heat,
        cmd,
        value,
        ...extra
    });

    function unlock() {
        try {
            audio ? ? = new AudioContext;
            if (audio.state === "suspended") audio.resume().catch(() => {})
        } catch {}
    }
    root.addEventListener("pointerdown", unlock, {
        passive: true
    });

    function tone(freq) {
        if (audio ? .state !== "running") return;
        const o = audio.createOscillator(),
            g = audio.createGain(),
            t = audio.currentTime;
        o.frequency.value = freq;
        g.gain.setValueAtTime(.075, t);
        g.gain.exponentialRampToValueAtTime(.001, t + .09);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + .1);
        o.onended = () => {
            o.disconnect();
            g.disconnect()
        }
    }

    function renderControls() {
        const v = view,
            buttons = [],
            notes = [];
        const add = (label3, cmd, value, selected = false, disabled = false, extra) => buttons.push({
            label: label3,
            cmd,
            value,
            selected,
            disabled,
            extra
        });
        if (v.phase === "practice") {
            if (v.playing) add(v.practiced ? "Practice complete" : practice[v.key][0], "practice", null, false, v.practiced);
            if (v.practiced) notes.push(practice[v.key][1])
        } else if (v.phase === "play" && v.playing) {
            if (v.slip) {
                add(v.slip.sent ? "Slip shared" : "Share " + v.slip.mine + " slip", "slip", null, false, v.slip.sent);
                notes.push(v.slip.sentBy.length + " / " + v.pod.length + " slips shared")
            }
            if (!v.locked) switch (v.key) {
                case "auction":
                    v.chips.forEach(n2 => add("Bid " + n2, "bid", n2));
                    break;
                case "trolley":
                    (v.role === "Pedals" ? ["Brake", "Cruise", "Sprint"] : lanes).forEach((n2, i) => {
                        const cmd = v.role === "Pedals" ? "pedal" : v.role === "Steering" ? "steer" : "switch",
                            val = cmd === "pedal" ? i : i - 1;
                        add(n2, cmd, val, val === v.cart[{
                            steer: "lane",
                            pedal: "throttle",
                            switch: "gate"
                        }[cmd]])
                    });
                    break;
                case "floor":
                    v.values.forEach((n2, i) => add(n2 + " pts \xB7 " + v.tiles.filter(k => k.tile === i).length, "tile", i, i === v.tile));
                    break;
                case "suitcase":
                    if (v.role === "Predictor")[0, 1, 2].forEach(n2 => add(n2 + " steal" + (n2 === 1 ? "" : "s"), "predict", n2));
                    else if (v.second) {
                        add("Split", "decide", "split");
                        add("Steal", "decide", "steal")
                    } else ["Sun", "Moon", "Star"].forEach((name3, i) => {
                        add(name3 + " seal", "seal", i, v.seal === i, v.seal !== void 0);
                        add("Suggest " + name3, "suggest", i)
                    });
                    break;
                case "phones":
                    v.phones.forEach((n2, i) => {
                        if (n2 !== null) add("Share " + (i + 1) + " \xB7 " + phoneColors[n2], "signal", i, false, v.shared.some(e => e.id === state.me.id && e.index === i && e.group === (v.role === "Caller desk" ? "claim" : "log")))
                    });
                    if (v.role === "Caller desk" && !v.cut)
                        for (let i = 0; i < 6; i++) add("Cut line " + (i + 1), "cut", i);
                    break;
                case "product":
                    slots.forEach((n2, i) => add(n2, "slot", i, i === local.slot));
                    add(local.flip ? "Facing left" : "Facing right", "flip", !local.flip, local.flip);
                    props2.forEach((p, i) => add(p.name, "place", i, v.items[local.slot] ? .prop === i, v.items.some((x, slot) => slot !== local.slot && x ? .prop === i), {
                        slot: local.slot,
                        flip: local.flip
                    }));
                    add("Submit display", "submit", null, false, !v.items.every(Boolean));
                    break;
                case "applause":
                    add("Tap beat", "tap");
                    add("Bank " + v.streak + "\xD7 streak", "bank", null, false, v.streak === 0);
                    break;
                case "tower":
                    [24, 40, 58].forEach((n2, i) => {
                        const left = 2 - v.layers.filter(l => l.width === n2).length;
                        add(["Narrow", "Medium", "Wide"][i] + " \xD7" + left, "width", n2, local.width === n2, !left)
                    });
                    add("Place layer", "layer", null);
                    add("Stop stacking", "stop", null, false, !v.layers.length);
                    break
            }
        }
        if (state.duel && state.finalists) notes.push("First to two wins \xB7 " + state.finalists.map(id => names[id] + " " + (state.wins ? .[id] ? ? 0)).join(" / "));
        if (state.kind === "wild" && state.me ? .status === "out" && v.playing) notes.push(state.wildcardCount === 1 ? "Average at least 40 to return to the house." : "Highest wildcard score earns the return seat.");
        if (state.kind === "save") notes.push("The lower event score is evicted.");
        if (v.key === "product") {
            notes.push("\u2022 Include a red prop", "\u2022 " + slots[v.brief.slot] + " prop taller than the toaster", "\u2022 " + props2[v.brief.prop].name + " facing left")
        }
        if (v.key === "suitcase")
            for (const row of v.suggestions ? ? []) notes.push(names[row.id] + " suggests " + ["Sun", "Moon", "Star"][row.value]);
        if (v.key === "phones" && v.shared) notes.push(...v.shared.map(e => (names[e.id] ? ? e.id) + " \xB7 " + e.text));
        if (v.preview) notes.push(Array.isArray(v.preview) ? "Next lanes \xB7 " + v.preview.map(i => lanes[i + 1]).join(" / ") : v.preview);
        if (state.me ? .message) notes.push(state.me.message);
        if (state.me ? .replay ? .length) notes.push("Replay \xB7 " + state.me.replay.join(" / "));
        if (v.closer) notes.push("Closer \xB7 " + names[v.closer] + " must act after halftime for +10.");
        const timedSlider = v.key === "tower" && v.playing && !v.locked && v.phase === "play";
        const signature = JSON.stringify([buttons, timedSlider]);
        if (signature !== controlKey) {
            controlKey = signature;
            const focus = choices.contains(document.activeElement) ? document.activeElement.dataset.control : null;
            choices.replaceChildren(...buttons.map((b, i) => {
                const btn = element("button", "show-button", b.label);
                btn.type = "button";
                btn.disabled = !!b.disabled;
                btn.dataset.control = b.cmd + "-" + String(b.value);
                btn.dataset.cmd = b.cmd;
                btn.classList.toggle("picked", !!b.selected);
                btn.onclick = () => {
                    if (b.cmd === "width" || b.cmd === "slot" || b.cmd === "flip") {
                        local[b.cmd] = b.value;
                        renderControls()
                    } else if (b.cmd === "layer") send2("layer", local.x, {
                        width: local.width
                    });
                    else send2(b.cmd, b.value, b.extra)
                };
                return btn
            }));
            if (timedSlider) {
                const label3 = element("label", "show-slider", "Layer centre "),
                    input = element("input");
                input.type = "range";
                input.min = -40;
                input.max = 40;
                input.value = local.x;
                input.dataset.control = "slider";
                input.oninput = () => {
                    local.x = +input.value
                };
                label3.append(input);
                choices.prepend(label3)
            }
            if (focus)[...choices.querySelectorAll("[data-control]")].find(b => b.dataset.control === focus) ? .focus({
                preventScroll: true
            })
        }
        const nk = JSON.stringify(notes);
        if (nk !== logKey) {
            logKey = nk;
            evidence.replaceChildren(...notes.map(n2 => element("p", "", n2)))
        }
    }

    function reveal() {
        const rows = [...view.reveal ? ? []].filter(row => view.key !== "auction" || !view.playing || row.table === view.table).sort((a, b) => b.points - a.points);
        const sig = JSON.stringify([round, view.phase, rows]);
        if (sig === revealKey) return;
        revealKey = sig;
        results.replaceChildren();
        if (!rows.length) return;
        const details = element("details");
        details.open = view.phase === "reveal";
        details.append(element("summary", "", view.phase === "reveal" ? "Heat results" : "Previous heat"));
        for (const row of rows) {
            const li = element("div", "show-result");
            li.append(element("strong", "", names[row.id] ? ? row.id), element("span", "", row.label), element("b", "", "+" + row.points));
            if (row.stroke ? .length || row.items) {
                const thumb = element("canvas", "show-thumb");
                thumb.setAttribute("aria-label", row.stroke ? "Submitted outline" : "Submitted shelf");
                resultArt(thumb, view.key, row);
                li.append(thumb)
            }
            details.append(li)
        }
        results.append(details)
    }

    function update(s) {
        const v = s ? .show;
        if (!v) {
            if (!root.hidden) {
                root.hidden = true;
                document.body.classList.remove("in-show");
                root.classList.remove("with-stage")
            }
            view = null;
            round = "";
            return
        }
        state = s;
        view = v;
        offset = s.now - Date.now();
        el(".cake-guide").hidden = v.key !== "tower" || v.phase !== "play" || !v.playing || v.locked;
        el(".show-metronome").hidden = v.key !== "applause" || v.phase !== "play";
        root.hidden = false;
        document.body.classList.add("in-show");
        root.dataset.key = v.key;
        root.dataset.view = v.view;
        const key = [s.epoch, s.serial, v.key, v.heat].join("/");
        if (key !== round) {
            if (!round || round.split("/")[1] !== String(s.serial)) {
                reset();
                if (document.pointerLockElement) document.exitPointerLock ? .()
            }
            round = key;
            local = {
                width: 40,
                x: 0,
                slot: 0,
                flip: false
            };
            controlKey = logKey = revealKey = lastPaint = ""
        }
        root.classList.toggle("with-stage", v.view === "3d" && document.getElementById("viewport").dataset.set === v.key);
        updateText(".show-channel", (s.practice ? "PRACTICE" : "DAY 0" + s.day) + "  /  HEAT " + (v.heat + 1) + " OF " + v.count);
        if (v.key === "tower" && v.layers.filter(l => l.width === local.width).length >= 2) local.width = [58, 40, 24].find(w => v.layers.filter(l => l.width === w).length < 2) ? ? 40;
        updateText(".show-set-name", (s.duel ? "Final duel \xB7 " : s.kind === "save" ? "Eviction siren \xB7 " : s.kind === "wild" ? "Wildcard day \xB7 " : "") + v.set);
        updateText("h2", v.name);
        updateText(".show-rule", v.phase === "practice" ? how[v.key] : v.rule);
        updateText(".show-role", v.role ? v.pod.map(k => (k.id === s.me ? .id ? "You" : names[k.id]) + " \xB7 " + k.role).join("  /  ") : v.key === "auction" && v.playing ? "Table " + v.table : "");
        let prompt = v.phase === "practice" ? "Practice \xB7 no points" : v.phase === "reveal" ? "Judging complete" : !v.playing ? "Watching the contenders" : v.locked ? "Locked in" : v.role ? ? "Your move";
        if (v.key === "tower") prompt += " \xB7 Tilt " + (v.tilt < 0 ? "\u2190 left" : "right \u2192");
        if (v.phase === "play" && v.playing) {
            if (v.key === "trolley") prompt += " \xB7 " + Math.floor(v.cart.distance) + " m \xB7 " + v.cart.eggs + " eggs \xB7 " + lanes[v.cart.corner + 1] + " in " + Math.ceil(6 - v.cart.distance % 6) + " m";
            if (v.key === "drawing" && !v.locked) prompt = v.target ? "Memorise the silhouette" : "Draw one stroke on the paper";
            if (v.key === "suitcase" && v.role !== "Predictor" && !v.locked) prompt = v.second ? "Split or steal?" : v.seal !== void 0 ? "Seal set \xB7 decision at halftime" : "Pick a seal"
        }
        updateText(".show-status", prompt + (v.playing ? "  \xB7  Score " + v.score : ""));
        renderControls();
        reveal();
        lastPaint = "";
        clock()
    }

    function clock() {
        if (!view) return;
        const now = Date.now() + offset,
            v = view,
            end = v.phase === "practice" ? v.from : v.phase === "reveal" ? v.next : v.close;
        if (v.key === "tower" && v.phase === "play" && v.playing && !v.locked) {
            const token = el(".cake-guide i"),
                pos = local.x + cakeOffset(now, v.from, v.layers.length, local.width, v.steady);
            token.style.width = local.width * .6 + "%";
            token.style.left = 50 + Math.max(-50, Math.min(50, pos)) * .62 + "%"
        }
        if (state.me ? .replay ? .length && v.phase === "play") {
            const replay = state.me.replay,
                step = Math.floor((now - v.from) / ((v.pace ? ? 500) * 2)),
                tag = round + "/replay/" + step;
            if (local.replayTag !== tag) {
                local.replayTag = tag;
                tone([330, 415, 494, 622][
                    ["Ring", "Star", "Key", "Eye"].indexOf(replay[Math.max(0, step) % replay.length])
                ] ? ? 330)
            }
        }
        const seconds = Math.max(0, Math.ceil((end - now) / 1e3));
        updateText("time", seconds + "s");
        if (v.key === "applause" && v.phase === "play") {
            const dt = Math.max(0, now - v.from),
                f = v.pace,
                n2 = dt < 8 * f ? Math.floor(dt / f) : 8 + Math.floor((dt - 8 * f) / Math.round(f * .77)),
                id = round + "/" + n2;
            const cycle = dt < 8 * f ? dt / f : (dt - 8 * f) / Math.round(f * .77);
            el(".show-metronome i").style.transform = "scaleX(" + (1 - cycle % 1) + ")";
            if (lastBeat !== id) {
                lastBeat = id;
                tone(n2 % 4 === 0 ? 630 : 470);
                root.style.setProperty("--pulse", n2 % 2 ? "#9bccb6" : "#eeb57a")
            }
        }
        const live = v.key === "applause" && v.phase === "play";
        if (!root.classList.contains("with-stage") && (!lastPaint || live && now - lastArt > 32)) {
            paintSet(canvas, v, now, local);
            lastPaint = "drawn";
            lastArt = now
        }
    }

    function point2(e) {
        const r = canvas.getBoundingClientRect();
        return [((e.clientX - r.left) * 640 / r.width - 185) / 2.7, ((e.clientY - r.top) * 326 / r.height - 17) / 2.7].map(n2 => Math.max(0, Math.min(100, Math.round(n2))))
    }
    canvas.onpointerdown = e => {
        if (view ? .key !== "drawing" || view.phase !== "play" || !view.playing || view.target || view.locked || local.drag != null) return;
        local.drag = e.pointerId;
        local.stroke = [point2(e)];
        canvas.setPointerCapture(e.pointerId);
        lastPaint = "";
        clock()
    };
    canvas.onpointermove = e => {
        if (local.drag !== e.pointerId) return;
        const pos = point2(e);
        if (local.stroke.at(-1).join() === pos.join()) return;
        if (local.stroke.length >= 128) local.stroke = local.stroke.filter((_, i) => i % 2 === 0);
        local.stroke.push(pos);
        lastPaint = "";
        clock()
    };
    canvas.onpointerup = e => {
        if (local.drag !== e.pointerId) return;
        local.drag = null;
        if (local.stroke.length >= 3) send2("stroke", local.stroke)
    };
    canvas.onpointercancel = () => {
        local.drag = null;
        local.stroke = null
    };
    return {
        update,
        clock
    }
}
var name2 = id => cast.find(c => c.id === id) ? .name ? ? id ? ? "";
var byId = id => document.getElementById(id);
var brief = ["", "Play the opening game. Its top two qualify for the captaincy trial.", "Work with your team. Complete your private objective, then nominate a rival.", "New partners, new tasks. Check the receipt before you promise your vote.", "The evicted play for one return while the house competes for semifinal seats.", "Earn one of two tickets. The first finalist to win two duels takes \u20B969 crore."];

function mountSeason(send2, host, resetInput, setCamera, openGameMenu2) {
    const panel = byId("season-hud"),
        sheet = byId("season-sheet");
    let state, offset = 0,
        selectedCamera, near = false,
        cameraId, previousKey = "",
        lastRoster = "",
        clockFrame = 0;
    const ui = id => byId("season-" + id);

    function text2(id, str) {
        const el = ui(id);
        if (el.textContent !== str) el.textContent = str
    }

    function submit(action2, data = {}) {
        if (state) send2({
            t: "competition",
            action: action2,
            epoch: state.epoch,
            round: state.serial,
            ...data
        })
    }
    const arena = mountShow(submit, showBoard, resetInput),
        circuit = mountCircuit(send2, host, resetInput, () => audio, openGameMenu2);

    function choice(id, values) {
        const select = ui(id),
            key = values.join("/");
        if (select.dataset.options === key) return;
        const prev = select.value;
        select.replaceChildren(...values.map(v => new Option(name2(v), v)));
        if (values.includes(prev)) select.value = prev;
        select.dataset.options = key
    }

    function board() {
        if (!state) return;
        const s = state,
            m = s.me,
            self2 = m ? .id,
            live = s.roster.filter(k => k.status === "active"),
            pool = live.filter(k => k.id !== self2).map(k => k.id);
        choice("target", pool);
        choice("second", s.kind === "captain" ? live.map(k => k.id) : pool);
        if (ui("second").value === ui("target").value && ui("second").options.length > 1) ui("second").selectedIndex = (ui("target").selectedIndex + 1) % ui("second").options.length;
        const isVote = s.kind === "ballot" && m ? .status === "active",
            isCaptain = s.kind === "captain" && s.captain === self2;
        ui("nominate").hidden = !isVote;
        ui("nominate").disabled = !!m ? .vote && !m.revise;
        text2("nominate", m ? .vote ? "Nominated " + name2(m.vote) : "Nominate");
        ui("assign").hidden = !isCaptain;
        ui("second").hidden = !(isCaptain || self2 === "qazi" && ["debate", "ballot"].includes(s.kind));
        ui("use").hidden = !m || m.status !== "active";
        ui("use").disabled = !m ? .canPower || ["kanika", "rohed", "aman", "scout"].includes(self2) && !m.targets.includes(ui("target").value);
        text2("use", m ? .used ? "Ability used today" : m ? .power.name ? ? "Ability");
        text2("kit", m ? (m.powerHint || m.power.move) + " " + m.power.weak : "");
        ui("quick").hidden = m ? .status !== "active";
        ui("target").hidden = !m || m.status !== "active";
        text2("private", m ? .objective ? (m.objectiveDone ? "Completed \xB7 " : "Private objective \xB7 ") + m.objective : "");
        text2("receipt", m ? .ownReceipt ? "Your receipt \xB7 " + m.ownReceipt : "");
        text2("evidence", s.exhibit ? ? "");
        text2("inbox", m ? .message ? ? "");
        ui("poll").hidden = !s.poll;
        if (s.poll) {
            for (const [i, b] of [...ui("poll").children].entries()) {
                b.textContent = s.poll.choices[i];
                b.disabled = s.poll.voted
            }
        }
        ui("rematch").hidden = s.kind !== "end" || !host();
        ui("camera").hidden = !watching();
        if (watching()) choice("camera", s.roster.filter(r => r.status === "active" || r.playing).map(r => r.id));
        text2("table-title", s.kind === "ballot" ? "Nominate one rival" : "Danger board \xB7 lowest at risk");
        text2("scoring", s.show ? "Your event score is the mean of your heats. Ties go to fewer misses, then earliest final input." : s.duel || s.kind === "save" || s.kind === "tie" ? "Most correct moves wins. Ties go to fewer misses, then earliest finish." : "First contribution per task +1 \xB7 Win +2 \xB7 Private objective +1 \xB7 Each nomination \u22122 danger points");
        const liveVotes = s.openVotes ? Object.entries(s.openVotes).map(([k, v]) => name2(k) + " \u2192 " + name2(v)).join(" \xB7 ") : "";
        text2("open-votes", liveVotes);
        const boardKey = JSON.stringify([s.roster, s.tally]);
        if (lastRoster !== boardKey) {
            lastRoster = boardKey;
            ui("standings").replaceChildren(...s.roster.map(k => {
                const li = document.createElement("li"),
                    who = document.createElement("strong"),
                    detail = document.createElement("span");
                who.textContent = name2(k.id) + (k.id === self2 ? " \xB7 You" : "");
                detail.textContent = k.status === "withdrawn" ? "Withdrew" : k.status === "out" ? "Evicted" : k.tokens + " tokens \u2212 2 \xD7 " + k.votes + " = " + k.danger + "  \xB7  Team " + (k.team + 1) + (s.kind === "ballot" && s.tally ? .[k.id] ? " \xB7 " + s.tally[k.id] + " votes" : "");
                li.append(who, detail);
                return li
            }))
        }
    }

    function showBoard() {
        if (!state) return;
        resetInput();
        board();
        if (!sheet.open) sheet.showModal()
    }
    ui("target").onchange = board;
    ui("board").onclick = showBoard;
    ui("close").onclick = () => sheet.close();
    ui("power").onclick = showBoard;
    ui("use").onclick = () => submit("power", {
        target: ui("target").value,
        second: ui("second").value
    });
    ui("nominate").onclick = () => submit("vote", {
        target: ui("target").value
    });
    ui("assign").onclick = () => submit("team", {
        target: ui("target").value,
        second: ui("second").value
    });
    ui("quick").onclick = e => {
        if (e.target.dataset.msg) submit("quick", {
            target: ui("target").value,
            value: e.target.dataset.msg
        })
    };
    ui("poll").onclick = e => {
        if (e.target.tagName === "BUTTON") submit("poll", {
            value: [...ui("poll").children].indexOf(e.target)
        })
    };
    ui("rematch").onclick = () => send2({
        t: "rematch"
    });
    ui("camera").onchange = () => {
        selectedCamera = ui("camera").value;
        updateCamera()
    };

    function watching() {
        return state && (!state.me || state.me.status === "out" && !state.me.task && !state.show ? .playing || state.kind === "end")
    }

    function updateCamera() {
        const live = state.roster.filter(k => k.status === "active" || k.playing);
        const next = watching() ? live.find(k => k.id === selectedCamera) ? .id ? ? state.champion ? ? live[0] ? .id : state.me.id;
        if (next && cameraId !== next) {
            cameraId = next;
            setCamera(next)
        }
    }

    function play(value) {
        const t = state ? .me ? .task;
        if (!t || !near || sheet.open || t.type === "wait") return;
        submit("task", {
            value,
            stamp: t.stamp,
            type: t.type,
            source: t.source
        })
    }
    ui("do").onclick = () => play();
    ui("symbols").onclick = e => {
        if (e.target.dataset.index !== void 0) play(Number(e.target.dataset.index))
    };

    function keys(e) {
        if (!state || state.mode === "circuit" || e.repeat || document.querySelector("dialog[open]") || reservedChord(e)) return;
        if (matchesKey("seasonBoard", e.code) || matchesKey("seasonPower", e.code)) {
            e.preventDefault();
            showBoard()
        } else if (matchesKey("interact", e.code) && state.me ? .task ? .type !== "code") play();
        else if (state.me ? .task ? .type === "code" && choiceForKey(e.code) >= 0) play(choiceForKey(e.code))
    }
    window.addEventListener("keydown", keys);

    function world(x, z) {
        const t = state ? .me ? .task;
        if (!t) return;
        const d = Math.hypot(x - t.point.x, z - t.point.z);
        near = d <= 1.8;
        text2("where", t.point.name + (near ? " \xB7 In reach" : " \xB7 " + Math.ceil(d) + " m"));
        ui("do").hidden = !near || ["wait", "code"].includes(t.type);
        ui("do").disabled = !near || t.type === "wait";
        for (const b of ui("symbols").children) b.disabled = !near
    }

    function update(s) {
        state = s;
        if (s.mode === "circuit") {
            panel.hidden = true;
            if (sheet.open) sheet.close();
            document.body.classList.add("in-season");
            const target = s.me ? .status === "active" ? s.me.id : s.roster.find(r => r.status === "active") ? .id;
            if (target && cameraId !== target) {
                cameraId = target;
                setCamera(target)
            }
            circuit.update(s);
            if (!clockFrame) clockFrame = requestAnimationFrame(clock);
            return
        }
        arena.update(s);
        if (!clockFrame) clockFrame = requestAnimationFrame(clock);
        offset = s.now - Date.now();
        panel.hidden = false;
        document.body.classList.add("in-season");
        updateCamera();
        const m = s.me,
            t = m ? .task,
            key = s.epoch + "/" + s.serial,
            changed = key !== previousKey;
        previousKey = key;
        text2("day", s.houseGame ? "DAY " + s.houseDay + "  /  HOUSE MINIGAME" : s.practice ? "MINIGAME PRACTICE" : "DAY 0" + s.day + " / 05");
        text2("title", s.kind === "end" ? name2(s.champion) + " wins \u20B969 crore" : s.title);
        const summary = t ? t.label : s.kind === "brief" ? brief[s.day] : s.kind === "ballot" ? "Choose one rival on the house board." : s.kind === "end" ? "Sole champion \xB7 Bigg Boss 20" : s.kind === "captain" ? name2(s.captain) + " chooses tomorrow\u2019s teams." : watching() ? "Watching the house" : s.roster.some(k => k.playing) ? "Watch the contenders." : s.news || "Open the house board.";
        text2("objective", summary);
        text2("twist", s.rule ? s.rule.join(" \xB7 ") : "");
        const scores = s.duelScores ? .map(([k, n2]) => name2(k) + " " + n2).join(" \xB7 ");
        const wildcard = s.kind === "wild" && m ? .status === "out" && s.show ? .playing ? s.wildcardCount === 1 ? "Qualify with a score of 40" : "Highest score wins the wildcard seat" : m ? .family === "wild" ? (s.wildcardCount === 1 ? "Qualify with 4 correct moves" : "Highest score earns the return") + " \xB7 " + (m.progress ? ? 0) + " correct" : "";
        text2("score", scores || wildcard || (s.finalists && s.wins && s.day === 5 ? s.finalists.map(k => name2(k) + " " + (s.wins[k] ? ? 0)).join(" \u2014 ") : t ? "Your contributions \xB7 " + m.progress : ""));
        text2("bulletin", s.drawOrder ? "If both forfeit \xB7 " + s.drawOrder.map(name2).join(" / ") : s.news || "");
        text2("feedback", m ? .note || "");
        text2("message", m ? .message || "");
        text2("meter-label", t ? .type === "aim" ? "Stop in gold" : t ? .type === "beat" ? "Tap on the beat" : "");
        const me = s.roster.find(r => r.id === m ? .id);
        ui("risk").hidden = !!s.houseGame;
        text2("risk", me ? (me.status === "out" ? "Evicted" : me.danger + " danger pts" + (s.teamTask ? " \xB7 Team " + (me.team + 1) : "")) + (s.day >= 2 && s.day <= 4 ? " \xB7 " + s.seats + " seats" : "") : "Spectating");
        text2("power", m ? .used ? "Power used" : m ? .power.name ? ? "");
        ui("power").hidden = !m || s.duel || s.kind === "end";
        ui("power").disabled = m ? .used ? ? true;
        ui("where").hidden = !t;
        ui("meter").hidden = !t || !["aim", "beat"].includes(t.type);
        if (t) {
            ui("meter").style.setProperty("--lo", 100 * (t.center - t.margin) + "%");
            ui("meter").style.setProperty("--hi", 100 * (t.center + t.margin) + "%")
        }
        ui("do").hidden = !t || !near || ["wait", "code"].includes(t.type);
        text2("do", "Interact \xB7 " + shortcut("interact"));
        ui("symbols").hidden = t ? .type !== "code";
        text2("clue", t ? .clue ? .length ? t.clue.map(n2 => symbols[n2]).join(" \u2192 ") : m ? .hint || "");
        if (!t) near = false;
        panel.dataset.kind = s.kind;
        if (changed && s.kind === "save") {
            tone("Ring");
            setTimeout(() => tone("Eye"), 180);
            setTimeout(() => tone("Ring"), 410)
        }
        if (changed && s.kind === "end") {
            if (sheet.open) sheet.close();
            setTimeout(() => {
                if (state ? .kind === "end" && state.epoch === s.epoch) showBoard()
            }, 1e4)
        }
        if (changed && s.kind === "ballot" && m ? .status === "active") showBoard();
        if (changed && sheet.open && s.kind !== "ballot" && s.kind !== "end") sheet.close();
        text2("board-heading", s.kind === "end" ? name2(s.champion) + " \xB7 Champion" : "House board");
        text2("board-line", s.kind === "end" ? "\u20B969 crore \xB7 Winner takes all" : s.title + " \xB7 Day " + s.day);
        if (sheet.open) board()
    }
    let audio = null,
        lastCue = "",
        lastAudioCheck = 0;

    function unlock() {
        try {
            audio ? ? = new(window.AudioContext ? ? window.webkitAudioContext)({
                latencyHint: "interactive"
            });
            if (audio.state !== "running") audio.resume().catch(() => {})
        } catch {}
    }
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("pointerup", unlock, true);
    window.addEventListener("keydown", unlock, true);

    function tone(symbol) {
        if (audio ? .state !== "running") return;
        const sound = audio.createOscillator(),
            gain = audio.createGain(),
            at = audio.currentTime;
        sound.frequency.value = [330, 415, 494, 622][Math.max(0, symbols.indexOf(symbol))];
        gain.gain.setValueAtTime(1e-4, at);
        gain.gain.exponentialRampToValueAtTime(.055, at + .015);
        gain.gain.exponentialRampToValueAtTime(1e-4, at + .18);
        sound.connect(gain).connect(effectsBus(audio));
        sound.start(at);
        sound.stop(at + .2);
        sound.onended = () => {
            sound.disconnect();
            gain.disconnect()
        }
    }

    function clock() {
        if (state ? .mode === "circuit") {
            circuit.clock();
            clockFrame = requestAnimationFrame(clock);
            return
        }
        if (state) {
            arena.clock();
            const now = Date.now() + offset,
                seconds = Math.max(0, Math.ceil((state.until - now) / 1e3));
            text2("clock", state.until ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "Final");
            const t = state.me ? .task;
            if (t && !ui("meter").hidden) ui("needle").style.left = 100 * timingNeedle(now, t.start, t.period) + "%";
            const replay = state.me ? .replay;
            if (t && now - lastAudioCheck > 40) {
                lastAudioCheck = now;
                const values = replay ? .length ? replay : t.clue ? .map(n2 => symbols[n2]);
                if (values ? .length && (replay ? .length || t.type === "beat" || t.type === "learn" && state.me.family === "clue")) {
                    const index = Math.floor((now - t.start) / (replay ? .length ? 800 : t.type === "beat" ? t.period : 470));
                    const symbol = values[index % values.length],
                        key = state.serial + "/" + t.stamp + "/" + index;
                    if (key !== lastCue) {
                        tone(symbol);
                        lastCue = key
                    }
                    if (replay ? .length) text2("clue", symbol)
                }
            }
        }
        clockFrame = state ? requestAnimationFrame(clock) : 0
    }
    return {
        update,
        world,
        roundMenu: circuit.roundMenu,
        get state() {
            return state
        },
        get camera() {
            return cameraId
        },
        clear() {
            circuit.update(null);
            arena.update(null);
            state = null;
            cancelAnimationFrame(clockFrame);
            clockFrame = 0;
            cameraId = null;
            selectedCamera = null;
            panel.hidden = true;
            previousKey = "";
            if (sheet.open) sheet.close();
            document.body.classList.remove("in-season")
        }
    }
}
var replyTail = .42;
var pairFlag = 128;

function currentMicFrame(packet, now) {
    if (packet instanceof ArrayBuffer) return packet;
    if (packet ? .audio instanceof ArrayBuffer && now - packet.at <= .35) return packet.audio
}

function voiceLevel(samples) {
    let top = 0,
        second = 0;
    for (let i = 0; i < 512; i += 128) {
        let energy = 0;
        for (let j = i; j < i + 128; j++) energy += samples[j] * samples[j];
        if (energy > top) {
            second = top;
            top = energy
        } else if (energy > second) second = energy
    }
    return Math.sqrt(second / 128)
}

function reduce(samples, stride, out) {
    for (let i = 0; i < out.length; i++) {
        let sum = 0;
        for (let j = i * stride; j < (i + 1) * stride; j++) sum += samples[j];
        out[i] = sum / stride
    }
}
var ReplyGuard = class {
    constructor() {
        this.history = new Float32Array(65536);
        this.frame = new Float32Array(64);
        this.noise = 60;
        this.reset()
    }
    reset() {
        this.until = -Infinity;
        this.begin = Infinity;
        this.history.fill(0);
        this.clearInput()
    }
    clearInput() {
        this.candidate = [];
        this.open = false;
        this.last = -Infinity;
        this.floor = 22;
        this.softLast = -Infinity;
        this.softPrevious = 0;
        this.softEarlier = 0;
        this.liftUntil = -Infinity;
        this.gain = 1
    }
    levelQuietMic(pcm, level, now) {
        this.floor += (Math.min(level, 225) - this.floor) * (level < this.floor ? .18 : .006);
        const quiet = level >= Math.max(60, this.floor * 3) && level < 225;
        if (now - this.softLast > .12 || !quiet) {
            this.softEarlier = this.softPrevious = 0;
            this.liftUntil = -Infinity;
            this.gain = 1
        }
        this.softLast = now;
        if (!quiet) return level;
        const a = this.softEarlier,
            b = this.softPrevious;
        this.softEarlier = b;
        this.softPrevious = level;
        if (a && Math.max(a, b, level) >= 1.3 * Math.min(a, b, level)) this.liftUntil = now + .16;
        if (now > this.liftUntil) {
            this.gain = 1;
            return level
        }
        let peak = 0,
            crossings = 0;
        for (let i = 0; i < pcm.length; i++) {
            peak = Math.max(peak, Math.abs(pcm[i]));
            if (i && pcm[i] < 0 !== pcm[i - 1] < 0) crossings++
        }
        if (crossings < 4 || crossings > 155 || peak >= 24e3) {
            this.gain = 1;
            return level
        }
        const target = Math.min(4.5, 24e3 / peak, 650 / level);
        const from = Math.min(this.gain, 24e3 / peak);
        for (let i = 0; i < pcm.length; i++) pcm[i] = Math.round(pcm[i] * (from + (target - from) * Math.min(1, i / 96)));
        this.gain = target;
        return voiceLevel(pcm)
    }
    schedule(pcm, at, rate = 24e3) {
        if (at > this.until + replyTail) {
            this.reset();
            this.begin = at
        }
        const stride = rate / 2e3,
            samples = new Float32Array(Math.floor(pcm.length / stride));
        reduce(pcm, stride, samples);
        const start = Math.round(at * 2e3);
        for (let i = 0; i < samples.length; i++) this.history[start + i & 65535] = samples[i];
        this.until = at + pcm.length / rate
    }
    echo(input, now) {
        const f = this.frame,
            h = this.history;
        reduce(input, 8, f);
        let mean = 0,
            energy = 0;
        for (let i = 0; i < 64; i++) mean += f[i] / 64;
        for (let i = 0; i < 64; i++) {
            f[i] -= mean;
            energy += f[i] * f[i]
        }
        if (energy < 1) return false;
        const first = Math.max(Math.floor(this.begin * 2e3), Math.floor((now - .55) * 2e3));
        const last = Math.floor(Math.min(this.until, now) * 2e3) - 64;
        if (last < first) return false;
        let sum = 0,
            power = 0;
        for (let i = 0; i < 64; i++) {
            const x = h[first + i & 65535];
            sum += x;
            power += x * x
        }
        for (let k = first; k <= last; k++) {
            const ref = power - sum * sum / 64;
            if (ref > 1) {
                let dot = 0;
                for (let j = 0; j < 64; j++) dot += f[j] * h[k + j & 65535];
                if (dot * dot > energy * ref * .68 * .68) return true
            }
            const drop = h[k & 65535],
                add = h[k + 64 & 65535];
            sum += add - drop;
            power += add * add - drop * drop
        }
        return false
    }
    capture(buffer, now, send2) {
        const pcm = new Int16Array(buffer),
            level = voiceLevel(pcm);
        if (now > this.until + replyTail || this.open) {
            if (level < 225) this.noise += (level - this.noise) * .06;
            this.candidate.length = 0;
            const input = now > this.until + replyTail ? this.levelQuietMic(pcm, level, now) : level;
            send2(buffer);
            return input
        }
        if (now - this.last > .1) this.candidate.length = 0;
        this.last = now;
        if (level > 200 && this.echo(pcm, now)) {
            this.candidate.length = 0;
            return 0
        }
        this.candidate.push({
            buffer,
            strong: level >= Math.max(560, this.noise * 4)
        });
        if (this.candidate.length > 6) this.candidate.shift();
        if (this.candidate.reduce((n2, f) => n2 + Number(f.strong), 0) < 5) return 0;
        this.open = true;
        for (const f of this.candidate) send2(f.buffer);
        this.candidate.length = 0;
        return level
    }
};

function createBackupCapture(ctx, receive) {
    const processor = ctx.createScriptProcessor(1024, 1, 1);
    const rate = ctx.sampleRate;
    let enabled = false,
        wide = false,
        block, full, count, size, phase, sum;

    function reset() {
        count = size = phase = sum = 0;
        block = new Int16Array(512);
        full = wide ? new Float32Array(Math.ceil(rate * .032) + 1) : null
    }
    processor.onaudioprocess = ({
        inputBuffer,
        outputBuffer,
        playbackTime
    }) => {
        outputBuffer.getChannelData(0).fill(0);
        if (!enabled) return;
        const input = inputBuffer.getChannelData(0);
        const at = Math.min(ctx.currentTime, playbackTime ? ? ctx.currentTime);
        for (let i = 0; i < input.length; i++) {
            if (full) full[size++] = input[i];
            let left = 16e3;
            while (left > 0) {
                const weight = Math.min(left, rate - phase);
                sum += input[i] * weight;
                phase += weight;
                left -= weight;
                if (phase < rate) continue;
                block[count++] = Math.round(32767 * Math.max(-1, Math.min(1, sum / rate)));
                sum = phase = 0;
                if (count === block.length) {
                    const packet = {
                        at: at - (input.length - i - 1) / rate,
                        audio: block.buffer
                    };
                    if (full) {
                        packet.full = full;
                        packet.size = size
                    }
                    reset();
                    receive(packet);
                    if (!enabled) return
                }
            }
        }
    };
    return {
        processor,
        setGate(on, record) {
            enabled = on;
            wide = on && record;
            reset()
        },
        close() {
            enabled = false;
            processor.onaudioprocess = null;
            processor.disconnect()
        }
    }
}
var get = id => document.getElementById(id);
var reasons = {
    unavailable: "Live voice is unavailable. Choose a reply instead.",
    limit: "Daily voice time used. You can still choose replies.",
    busy: "The conversation is full. Try again shortly.",
    disabled: "Live voice is off. Choose a reply instead.",
    away: "Conversation ended \xB7 out of reach",
    idle: "Conversation ended \xB7 quiet for 20s",
    permission: "Allow microphone access in your browser, then try again.",
    unsupported: "This browser couldn\u2019t start voice processing. Try a different browser.",
    disconnect: "Voice disconnected. Try talking again.",
    missingMic,
    denied: "Microphone unavailable. Choose a reply instead."
};
var mutedByDefault = () => !settings.dialogue || !settings.castVoice;
var playerReasons = {
    absent: "This player isn\u2019t available for AI chat.",
    busy: "Already in a conversation. Try again in a moment.",
    disabled: "AI conversations are off.",
    denied: "Microphone unavailable.",
    unavailable: "AI voice is unavailable.",
    limit: "AI voice time used for today."
};
var rms = data => {
    let sum = 0;
    for (let i = 0; i < data.length; i += 8) sum += data[i] * data[i];
    return Math.min(1, Math.sqrt(sum * 8 / data.length) / 4200)
};

function createHouseDialogue({
    endpoint,
    state,
    requestTicket,
    notify: notify2,
    scripted,
    name: name3,
    unlockCursor
}) {
    const panel = get("cast-live"),
        consent = get("cast-consent"),
        label3 = get("cast-status"),
        badge2 = get("cast-source"),
        title = get("cast-voice-name"),
        ear = get("cast-nearby"),
        micState = get("cast-mic"),
        bars = Array.from(panel.querySelectorAll("i"));
    const playing = new Map,
        reactions = new Map,
        guard = new ReplyGuard;
    const playbackReport = playbackSignals();
    let socket2, ready = false,
        enabled = true,
        target = "",
        localId = "",
        joined = false,
        live = false,
        nextAttempt = 0,
        context, source, mic, node2, gate = false,
        pauseUntil = 0,
        worklet, session2 = 0,
        inputLevel = 0,
        speaker = "",
        waiting = 0,
        opening = 0,
        noticeTime = 0,
        checkMicAt = 0;
    let positions, doorState, heading = 0,
        pressed = false,
        retryUntil = 0,
        retryHint = "";
    let retries = 0,
        retryAt = 0,
        recoverReason = "",
        lastRecovery = -Infinity;
    let playerId = "",
        pairs = false,
        replyTo = "",
        replyUntil = 0,
        lastMutes = "";
    const share = get("cast-connect");

    function prompt() {
        unlockCursor();
        get("cast-script").hidden = !!playerId;
        get("cast-who").textContent = "Talk to " + name3(target);
        get("cast-audience").textContent = state().solo ? "Only you hear this live in solo." : playerId ? "AI answers for this player. Nearby players can hear both sides." : "Nearby players can hear you and the reply.";
        consent.showModal()
    }
    const owner = id => state().players ? .find(p => p.actor === id && p.online !== false);
    const pairedWith = (from, to) => playerId && (localId === from && target === to || localId === to && target === from);
    const mutedIds = () => Array.from(state().voice ? .muted ? ? []);
    const onRadio = () => playerId && (owner(target) ? .speaking || owner(localId) ? .speaking);

    function characterPrompt(id) {
        if (ready && (!pairs || !enabled) || mutedByDefault() || settings.voiceMode === "off" || !state().active) return;
        const player = owner(id);
        if (!player ? .houseReady || muted(id)) return;
        const direct = replyTo === id && performance.now() < replyUntil;
        return {
            player: player.id,
            label: (direct ? "Talk back to " : "Talk to ") + name3(id),
            context: "Cloud AI \xB7 Nearby can hear your mic",
            direct
        }
    }
    const send2 = m => {
        if (ready && socket2 ? .readyState === 1) socket2.send(JSON.stringify(m))
    };

    function unlock() {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        try {
            context ? ? = new Audio({
                latencyHint: "interactive"
            });
            if (context.state === "suspended" || context.state === "interrupted") context.resume().catch(() => {})
        } catch {}
    }
    const onGesture = () => {
        const s = state();
        if ((s.active || s.players ? .length && !s.solo) && !mutedByDefault()) unlock()
    };
    window.addEventListener("pointerdown", onGesture, {
        passive: true
    });
    window.addEventListener("keydown", onGesture);

    function stop(id) {
        if (target === id || playerId && localId === id) guard.reset();
        reactions.delete(id);
        const p = playing.get(id);
        if (!p) return;
        clearTimeout(p.tail);
        for (const src of p.sources) {
            src.onended = null;
            src.stop();
            src.disconnect()
        }
        p.gain.disconnect();
        p.pan.disconnect();
        playing.delete(id)
    }
    const stopAll = () => {
        for (const id of playing.keys()) stop(id);
        reactions.clear()
    };

    function position(id, p) {
        const a = positions ? .get(id),
            self2 = positions ? .get(state().actor);
        if (!a || !self2) return;
        const relative = a === self2 ? 0 : Math.atan2(a.x - self2.x, a.z - self2.z) - heading;
        p.pan.pan.setTargetAtTime(-Math.sin(relative) * .78, context.currentTime, .055)
    }
    const muted = id => state().voice ? .muted.has(owner(id) ? .id);

    function syncReaction(p) {
        while (p ? .cues ? .length && p.cues[0].at <= context.currentTime) {
            const cue = p.cues.shift();
            p.expression = cue.expression;
            p.start = cue.at
        }
    }

    function play(packet) {
        if (!context && !mutedByDefault() && state().active && navigator.userActivation ? .hasBeenActive) unlock();
        if (!context || context.state !== "running" || mutedByDefault() || packet.byteLength <= 3 || document.hidden) return;
        const [index, weight, tag, actor] = new Uint8Array(packet, 0, 4);
        const pair = !!(tag & pairFlag),
            offset = pair ? 4 : 3,
            npc = tag & ~pairFlag;
        const id = cast[index] ? .id,
            from = pair && cast[actor] ? .id,
            to = cast[npc] ? .id;
        if (packet.byteLength <= offset || (packet.byteLength - offset) % 2) return;
        if (pair && (!from || !to || !owner(from) || !owner(to) || muted(from) || muted(to))) return;
        if (!id || muted(id) || !state().active) return;
        const reply = npc === index,
            rate = reply ? 24e3 : 16e3;
        const own = pair ? pairedWith(from, to) : to === target && !playerId;
        if (pair && own && (pressed || state().voice ? .pressed || onRadio())) return;
        if (pair && to === state().actor && !own) {
            replyTo = from;
            replyUntil = performance.now() + 12e3
        }
        const data = new Int16Array(packet.slice(offset)),
            now = context.currentTime;
        const cue = reply && reactions.get(id);
        let p = playing.get(id);
        if (p && (p.isNPC !== reply || p.from !== from || p.to !== to)) {
            stop(id);
            p = null
        }
        if (!p) {
            const gain = context.createGain(),
                pan = context.createStereoPanner();
            gain.connect(pan).connect(context.destination);
            p = {
                gain,
                pan,
                sources: new Set,
                next: 0,
                levels: [],
                start: now,
                isNPC: reply,
                from,
                to,
                weight,
                pair
            };
            playing.set(id, p);
            position(id, p)
        }
        clearTimeout(p.tail);
        if (p.next > now + (reply ? 16 : .32)) return;
        if (!reply && id === speaker) noticeTime = performance.now() + 390;
        const buf = context.createBuffer(1, data.length, rate),
            dst = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) dst[i] = data[i] / 32768;
        const src = context.createBufferSource();
        src.buffer = buf;
        src.connect(p.gain);
        p.gain.gain.setTargetAtTime(weight / 255, now, .02);
        const at = p.next > now + .001 ? p.next : now + .055;
        if (cue && cue.from === from) {
            reactions.delete(id);
            p.cues ? ? = [];
            p.cues.push({
                expression: cue.expression,
                at
            })
        }
        for (let i = 0; i < data.length; i += rate * .025) p.levels.push([at + i / rate, rms(data.subarray(i, i + rate * .025))]);
        p.sources.add(src);
        p.next = at + buf.duration;
        if (own && (reply || pair) || pair && to === state().actor) guard.schedule(data, at, rate);
        src.onended = () => {
            p.sources.delete(src);
            src.disconnect();
            if (p.sources.size || playing.get(id) !== p) return;
            const drain = () => {
                if (!p.sources.size && playing.get(id) === p) stop(id)
            };
            if (reply) p.tail = setTimeout(drain, replyTail * 1e3);
            else drain()
        };
        src.start(at);
        if (own && reply && id === target) playbackReport.chunk(now, p.next);
        if (own) waiting = 0
    }

    function mouth(id) {
        if (id === localId && joined && gate && !playing.get(id) ? .isNPC) return inputLevel;
        const p = playing.get(id);
        if (!p) return 0;
        const now = context.currentTime;
        while (p.levels.length > 1 && p.levels[1][0] <= now) p.levels.shift();
        return p.levels[0] ? .[0] <= now && p.next > now ? p.levels[0][1] : 0
    }

    function reaction(id) {
        const p = playing.get(id);
        if (!p || !p.isNPC) return;
        syncReaction(p);
        return {
            expression: p.expression,
            age: context.currentTime - p.start
        }
    }

    function gateMic() {
        if (!node2) return;
        const enabled2 = joined && !pressed && !state().voice ? .pressed && !onRadio() && performance.now() >= pauseUntil;
        if (gate !== enabled2) {
            gate = enabled2;
            micState.hidden = !gate;
            node2.setGate(gate, false);
            for (const track of mic ? .getTracks() || []) track.enabled = gate;
            if (!gate) {
                inputLevel = 0;
                guard.clearInput()
            }
        }
    }

    function pause(held = pressed) {
        pressed = held;
        if (held && playerId) {
            stop(localId);
            stop(target);
            waiting = 0
        }
        pauseUntil = performance.now() + 360;
        gateMic()
    }

    function end(reason = "", remote2 = false) {
        playbackReport.stop();
        const id = target,
            wasPair = !!playerId;
        if (!id) return;
        if (wasPair) {
            stop(localId);
            replyTo = "";
            playerId = ""
        }
        retries = retryAt = 0;
        recoverReason = "";
        lastRecovery = -Infinity;
        guard.reset();
        session2++;
        opening = 0;
        noticeTime = 0;
        target = "";
        joined = false;
        live = false;
        speaker = "";
        inputLevel = 0;
        waiting = retryUntil = 0;
        panel.hidden = micState.hidden = true;
        if (consent.open) consent.close();
        if (!remote2) send2({
            type: "leave"
        });
        state().solo ? .focusVoice(id, null);
        node2 ? .close();
        node2 = null;
        source ? .disconnect();
        source = null;
        mic ? .getTracks().forEach(track => track.stop());
        mic = null;
        gate = false;
        stop(id);
        if (wasPair) {
            const text2 = playerReasons[reason] || reasons[reason];
            if (text2) notify2(text2 + (playerReasons[reason] ? " Use " + shortcut("voice") + " for player voice." : ""));
            return
        }
        if (reasons[reason]) notify2(reasons[reason]);
        if (["unavailable", "limit", "disabled", "denied", "missingMic"].includes(reason) && state().active && !document.hidden) scripted(id)
    }

    function reset() {
        end();
        stopAll();
        socket2 ? .close();
        socket2 = null;
        ready = pairs = false;
        nextAttempt = 0;
        replyTo = "";
        ear.hidden = true
    }

    function request2() {
        if (socket2 || performance.now() < nextAttempt || !state().active || mutedByDefault()) return;
        nextAttempt = performance.now() + 2500;
        requestTicket()
    }

    function join() {
        if (!node2 || !target || joined || live || !ready || performance.now() < retryAt) return;
        if (document.hidden || document.querySelector("dialog[open]") || !state().active || mutedByDefault() || settings.voiceMode === "off") return end();
        if (playerId && !pairs) return end("absent");
        if (!enabled) return end("disabled");
        if (opening && performance.now() >= opening) return end(recoverReason || "unavailable");
        const loc = where();
        if (!loc) return end("away");
        retryAt = 0;
        live = true;
        send2({
            type: "join",
            target,
            actor: localId,
            room: loc,
            player: playerId || void 0
        })
    }

    function where() {
        const a = positions ? .get(localId),
            b = positions ? .get(target);
        if (!a || !b || state().actor !== localId) return;
        if (playerId) {
            const other = owner(target);
            if (!other ? .houseReady || other.id !== playerId || muted(target)) return
        } else if (state().players ? .some(p => p.actor === target)) return;
        return conversationalDistance(a, b, doorState, joined) ? roomAt(a.x, a.z) : null
    }

    function waitForPair(reason) {
        if (!playerId || !node2 || !target || document.hidden || document.querySelector("dialog[open]") || !state().active || mutedByDefault() || settings.voiceMode === "off" || !where()) return false;
        const now = performance.now();
        if (joined) {
            if (reason === "away") {
                const a = positions.get(localId),
                    b = positions.get(target);
                if (!conversationalDistance(a, b, doorState, false) || a.greeting || b.greeting || a.sparOpponent || b.sparOpponent) return false;
                reason = "disconnect"
            }
            if (now - lastRecovery < 1e4 || !["disconnect", "unavailable"].includes(reason)) return false;
            lastRecovery = now;
            joined = false;
            gateMic();
            playbackReport.stop();
            stop(localId);
            stop(target);
            guard.reset();
            speaker = "";
            waiting = noticeTime = retryUntil = 0;
            opening = now + 7200
        }
        if (!opening || now >= opening || retries >= 4) return false;
        if (reason === "busy" && retries > 0) return false;
        if (!["absent", "busy", "disconnect", "unavailable"].includes(reason)) return false;
        const delay2 = reason === "busy" ? 1150 : [480, 950, 1500, 1850][retries];
        if (now + delay2 >= opening) return false;
        recoverReason = reason;
        retryAt = now + delay2;
        retries++;
        live = false;
        return true
    }

    function ticket(token) {
        if (socket2 || !state().active || mutedByDefault() || document.hidden) return;
        let ws;
        try {
            ws = socket2 = new WebSocket(endpoint)
        } catch {
            nextAttempt = performance.now() + 1e4;
            if (target && !consent.open) end("unavailable", true);
            return
        }
        ws.binaryType = "arraybuffer";
        ws.onopen = () => {
            if (ws !== socket2 || ws.readyState !== 1) return;
            const muted2 = mutedIds();
            lastMutes = muted2.join(",");
            ws.send(JSON.stringify({
                type: "auth",
                token,
                listen: true,
                pairs: true,
                muted: muted2
            }))
        };
        ws.onclose = () => {
            if (ws !== socket2) return;
            socket2 = null;
            ready = pairs = false;
            nextAttempt = performance.now() + 1200;
            stopAll();
            replyTo = "";
            ear.hidden = true;
            if (!target || consent.open) return;
            if (playerId && (!node2 || waitForPair("disconnect"))) return;
            end("unavailable", true)
        };
        ws.onmessage = ({
            data
        }) => {
            if (ws !== socket2) return;
            if (typeof data !== "string") return play(data);
            const m = JSON.parse(data);
            if (m.type === "ready" || m.type === "policy") {
                ready = true;
                enabled = m.enabled;
                if (m.type === "ready") pairs = m.pairs === true;
                if (!enabled && target) return end("disabled");
                join();
                return
            }
            if (m.type === "pairEnd") {
                if (replyTo === m.target) replyTo = "";
                reactions.delete(m.target);
                if (playing.get(m.target) ? .pair) stop(m.target);
                return
            }
            const involved = m.pair ? pairedWith(m.speaker, m.target) : !playerId && m.target === target;
            if (m.type === "cut") {
                const old = playing.get(m.target);
                if (!m.pair || old ? .pair && old.from === m.speaker) stop(m.target);
                reactions.delete(m.target);
                if (involved) {
                    waiting = 0;
                    playbackReport.stop()
                }
                return
            }
            if (m.type === "reaction") {
                if (!muted(m.target) && (!m.pair || !muted(m.speaker))) {
                    reactions.set(m.target, {
                        from: !!m.pair && m.speaker,
                        expression: m.expression
                    })
                }
                return
            }
            if (!target) return;
            if (m.type === "joined" || m.type === "left" || m.type === "retry" || m.type === "thinking") {
                if (m.target !== target) return
            } else if (!involved) return;
            if (m.type === "thinking" && joined) {
                checkMicAt = retryUntil = 0;
                waiting = performance.now() + 9e3;
                return
            }
            if (m.type === "retry" && joined) {
                waiting = noticeTime = checkMicAt = 0;
                retryUntil = performance.now() + 5500;
                retryHint = m.reason === "unclear" ? "Didn\u2019t catch that \xB7 Speak again" : "No reply \xB7 Try speaking again";
                return
            }
            if (m.type === "left") {
                if (live && !waitForPair(m.reason)) end(m.reason, true);
                return
            }
            if (m.type === "order" && joined && state().solo) {
                const result = state().solo.request(target, m.request);
                send2({
                    type: "outcome",
                    token: m.token,
                    result
                });
                return
            }
            if (m.type === "joined") {
                if (!!playerId !== !!m.pair) return end("away");
                if (!live || joined) return;
                if (!where() || !state().active || document.hidden || document.querySelector("dialog[open]") || mutedByDefault() || settings.voiceMode === "off") return end();
                const recovered = !!retries;
                retries = retryAt = 0;
                recoverReason = "";
                joined = true;
                opening = 0;
                replyTo = "";
                checkMicAt = performance.now() + 4200;
                if (recovered) {
                    retryHint = "Connected \xB7 Speak now";
                    retryUntil = performance.now() + 1600
                }
                gateMic();
                state().solo ? .focusVoice(target, localId)
            }
            if (m.type === "floor" || m.type === "joined") {
                if (m.type === "floor") retryUntil = 0;
                speaker = m.speaker || "";
                if (m.type === "floor") {
                    playbackReport.stop();
                    noticeTime = performance.now() + 400;
                    if (speaker !== localId) waiting = 0
                }
            }
            if (m.type === "answer") {
                waiting = 0;
                if (m.speaker === localId) playbackReport.start(context ? .state === "running");
                else playbackReport.stop()
            }
        }
    }

    function loadProcessor() {
        if (!context ? .audioWorklet || !window.AudioWorkletNode) return false;
        if (!worklet) worklet = Promise.resolve().then(() => context.audioWorklet.addModule("/house-mic-worklet.js")).then(() => true, () => {
            worklet = null;
            return false
        });
        let timer;
        return Promise.race([worklet, new Promise(resolve => {
            timer = setTimeout(() => resolve(false), 2300)
        })]).finally(() => clearTimeout(timer))
    }

    function capture(useWorklet, receive) {
        if (useWorklet) {
            try {
                const processor = new AudioWorkletNode(context, "house-capture", {
                    processorOptions: {
                        timed: true
                    }
                });
                processor.port.onmessage = ({
                    data
                }) => receive(data);
                return {
                    processor,
                    setGate(on, record) {
                        processor.port.postMessage(on && record ? {
                            enabled: true,
                            record: true
                        } : on)
                    },
                    close() {
                        processor.port.onmessage = null;
                        processor.port.close();
                        processor.disconnect()
                    }
                }
            } catch {}
        }
        return createBackupCapture(context, receive)
    }
    async function start() {
        if (!target || !consent.open) return;
        countSignal("ai.attempt");
        const mine = session2;
        consent.close();
        panel.hidden = false;
        label3.textContent = "Connecting\u2026";
        unlock();
        request2();
        if (!navigator.mediaDevices ? .getUserMedia || !context) return end("unsupported");
        if (settings.voiceMode === "toggle" && state().voice ? .pressed) state().voice.release();
        let stream;
        try {
            stream = await openMicrophone({
                channelCount: 1,
                autoGainControl: true
            })
        } catch (error) {
            if (mine !== session2) return;
            if (error.message === missingMic) countSignal("ai.missing");
            else micError("ai", error);
            return end(error.message === missingMic ? "missingMic" : error.name === "NotAllowedError" ? "permission" : "denied")
        }
        if (mine !== session2) {
            stream.getTracks().forEach(track => track.stop());
            return
        }
        mic = stream;
        for (const track of stream.getAudioTracks()) track.enabled = false;
        if (document.hidden || document.querySelector("dialog[open]")) return end();
        try {
            unlock();
            mic.getAudioTracks()[0].onended = () => {
                if (session2 === mine) {
                    countSignal("ai.lost");
                    end("denied")
                }
            };
            const useWorklet = await loadProcessor();
            if (mine !== session2) return;
            if (document.hidden || document.querySelector("dialog[open]") || !state().active) return end();
            const sendFrame = b => {
                socket2.send(b)
            };
            node2 = capture(useWorklet, data => {
                if (!gate || !joined || session2 !== mine || state().voice ? .pressed || !state().active || document.hidden || document.querySelector("dialog[open]") || socket2 ? .readyState !== 1 || socket2.bufferedAmount > 12e3) return;
                const now = context.currentTime,
                    frame = currentMicFrame(data, now);
                if (!frame) return;
                const level = guard.capture(frame, now, sendFrame);
                inputLevel = Math.min(1, level / 4200);
                if (level >= 225) {
                    checkMicAt = retryUntil = 0;
                    noticeTime = performance.now() + 380
                }
            });
            source = context.createMediaStreamSource(mic);
            source.connect(node2.processor);
            node2.processor.connect(context.destination);
            countSignal("ai.ready");
            opening = performance.now() + 7200;
            join()
        } catch (error) {
            if (mine !== session2) return;
            micError("ai", error);
            end("unsupported")
        }
    }

    function interact(id, player = "") {
        if (target) {
            end();
            return
        }
        if (player) {
            if (characterPrompt(id) ? .player !== player) return;
            localId = state().actor;
            target = id;
            playerId = player;
            session2++;
            if (!where()) return end("away");
            title.textContent = name3(id);
            badge2.textContent = badge2.dataset.role = "AI chat";
            get("cast-key").textContent = shortcut("interact");
            ear.hidden = true;
            return prompt()
        }
        if (!state().solo && state().players ? .some(p => p.actor === id)) return;
        if (ready && !enabled) {
            notify2(reasons.disabled);
            return scripted(id)
        }
        if (!state().active || mutedByDefault() || settings.voiceMode === "off" || !navigator.mediaDevices ? .getUserMedia) return scripted(id);
        localId = state().actor;
        target = id;
        session2++;
        if (!where()) {
            end();
            return scripted(id)
        }
        state().solo ? .focusVoice(id, localId);
        title.textContent = name3(id);
        badge2.textContent = badge2.dataset.role = "AI";
        get("cast-key").textContent = shortcut("interact");
        request2();
        prompt()
    }
    get("cast-connect").onclick = start;
    get("cast-script").onclick = () => {
        countSignal("ai.script");
        const id = target;
        end();
        scripted(id)
    };
    get("cast-cancel").onclick = () => end();
    consent.addEventListener("cancel", e => {
        e.preventDefault();
        end()
    });
    get("cast-leave").onclick = () => end();
    window.addEventListener("keydown", e => {
        if (!target || consent.open || !matchesKey("interact", e.code)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) end()
    }, true);
    window.addEventListener("solo-dialogue", e => ticket(e.detail));
    window.addEventListener("blur", () => {
        pressed = false;
        if (joined || live) end()
    });
    window.addEventListener("pagehide", reset);
    window.addEventListener("game-menu-open", () => end());
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && !consent.open) reset()
    });

    function showNearby() {
        let audible;
        if (!target && context ? .state === "running") {
            for (const [id2, p2] of playing) {
                if (!p2.pair || p2.next <= context.currentTime) continue;
                const score = p2.weight + Number(p2.to === state().actor) * 256;
                if (!audible || score > audible.score) audible = {
                    id: id2,
                    p: p2,
                    score
                }
            }
        }
        ear.hidden = !audible;
        if (!audible) return;
        const {
            id,
            p
        } = audible;
        const speakerName = p.isNPC ? name3(id) : owner(id) ? .name || name3(id);
        const role = p.isNPC ? "AI" : "Mic";
        if (ear.dataset.role !== role) ear.dataset.role = role;
        if (ear.firstElementChild.textContent !== role) ear.firstElementChild.textContent = role;
        const handle = ear.querySelector("strong");
        if (handle.textContent !== speakerName) handle.textContent = speakerName
    }

    function spatial(actors, yaw, doors) {
        doorState = doors;
        positions = actors;
        heading = yaw || 0;
        if (document.hidden && consent.open) return;
        if (!state().active || mutedByDefault() || document.hidden) {
            if (socket2 || target) reset();
            return
        }
        if (!state().solo || target) request2();
        if (pairs) {
            const ids = mutedIds(),
                key = ids.join(",");
            if (key !== lastMutes) {
                lastMutes = key;
                send2({
                    type: "muted",
                    ids
                })
            }
        }
        for (const [id, p] of playing) {
            const own = actors.get(state().actor),
                a = actors.get(id);
            if (!own || !a || Math.hypot(own.x - a.x, own.z - a.z) > 13.8 || muted(id) || p.pair && (!owner(p.to) || !owner(p.from) || muted(p.from) || muted(p.to))) stop(id);
            else {
                position(id, p);
                syncReaction(p)
            }
        }
        showNearby();
        if (!target) return;
        if (!where()) return end("away");
        if (consent.open) return;
        if (document.querySelector("dialog[open]") || settings.voiceMode === "off") return end();
        const now = performance.now();
        if (opening && now >= opening && !joined) return end(recoverReason || "unavailable");
        if (retryAt && now >= retryAt) join();
        gateMic();
        const responder = playerId && speaker === target ? localId : target;
        const playback = playing.get(responder);
        const answering = !!playback ? .isNPC,
            other = speaker && speaker !== localId && noticeTime > now;
        const person = owner(speaker);
        const pending = retries ? "Reconnecting\u2026" : "Connecting\u2026";
        const paused = playerId && owner(target) ? .speaking ? "Waiting for house mic" : "House mic \xB7 AI paused";
        const text2 = !joined ? pending : !gate ? paused : answering ? "Speaking" : other ? (person ? .name || name3(speaker)) + " speaking" : now < noticeTime && speaker === localId ? "You\u2019re speaking" : waiting > now ? "Thinking\u2026" : context ? .state !== "running" ? "Tap to resume audio" : now < retryUntil ? retryHint : checkMicAt && now >= checkMicAt ? "No voice yet \xB7 Check mic" : "Listening";
        if (playerId) {
            const actor = answering ? name3(responder) : other ? person ? .name || name3(speaker) : name3(target);
            const kind = answering ? "AI" : other ? "Mic" : "AI chat";
            if (title.textContent !== actor) title.textContent = actor;
            if (badge2.textContent !== kind || badge2.dataset.role !== kind) badge2.textContent = badge2.dataset.role = kind
        }
        if (label3.textContent !== text2) label3.textContent = text2;
        const level = answering ? mouth(responder) : other ? mouth(speaker) : inputLevel;
        bars.forEach((bar, i) => bar.style.transform = "scaleY(" + (.12 + level * (.5 + .5 * Math.sin(i * 2.1 + now / 105))) + ")")
    }
    return {
        interact,
        characterPrompt,
        ticket,
        spatial,
        reset,
        pause,
        mouth,
        reaction,
        end,
        get active() {
            return !!target
        }
    }
}

function installMenuNavigation() {
    const selector = "button:not(:disabled),a[href]";
    const arrows = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0]
    };
    document.addEventListener("keydown", event => {
        if (event.code.startsWith("Numpad")) return;
        if (!arrows[event.key] && !["Home", "End"].includes(event.key)) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest ? .("input,textarea,select,[contenteditable=true]")) return;
        const dialog = document.querySelector("dialog[open]");
        const target = event.target.closest ? .("[data-menu-nav]");
        if (!target && event.target.closest ? .("button,a[href],label,summary")) return;
        const scope = target ? ? (dialog ? .querySelector("[data-menu-nav]") || !dialog && !document.body.classList.contains("in-game") && document.querySelector("#entry:not([hidden]) [data-menu-nav],#lobby:not([hidden]) [data-menu-nav]"));
        if (!scope || dialog && !dialog.contains(scope)) return;
        const choices = [...scope.querySelectorAll(selector)].filter(el => !el.closest("[hidden]") && el.getClientRects().length);
        if (!choices.length) return;
        const current = document.activeElement;
        const index = choices.indexOf(current);
        let next = null;
        if (event.key === "End") next = choices.at(-1);
        else if (event.key === "Home" || index < 0) next = choices[0];
        else {
            const [dx, dy] = arrows[event.key];
            const box2 = current.getBoundingClientRect();
            const byRow = dy !== 0 && scope.hasAttribute("data-menu-rows");
            let best = Infinity;
            for (const item of choices) {
                if (item === current) continue;
                const b = item.getBoundingClientRect(),
                    x = b.x + b.width / 2 - box2.x - box2.width / 2,
                    y = b.y + b.height / 2 - box2.y - box2.height / 2;
                const forward = x * dx + y * dy,
                    side = Math.abs(x * dy - y * dx);
                if (forward < 2 || !byRow && side > forward * 1.1) continue;
                const score = byRow ? forward : forward + side * 4;
                if (score < best) {
                    best = score;
                    next = item
                }
            }
        }
        event.preventDefault();
        event.stopPropagation();
        next ? .focus()
    }, true)
}
installMenuNavigation();
var loader = mountLoadingScreen();
mountGameplayDisplay();
var $2 = id => document.getElementById(id);
var people = new Map(cast.map(c => [c.id, c]));
var $dialog = $2("dialog");
var cname = id => people.get(id) ? .name || "Housemate";
var params = new URLSearchParams(location.search);
var adminFormat = location.pathname === "/admin/tournament" || params.get("mode") === "tournament" ? "circuit" : location.pathname === "/admin/match" || params.get("mode") === "match" ? "match" : null;
var sessionKey = adminFormat || params.get("via") === "admin" ? "bb20-admin-session-v1" : "bb20-session-v1";
var socket;
var networkGreeting = null;
var supportsGreetings = false;
var supportsKick = false;
var supportsPeerSpar = false;
var self;
var session;
var room;
var voice;
var game;
var gameLoad;
var latestFrame;
var picks = [];
var inviteUrl = "";
var remote = false;
var practiceMode = /^\/mini-game\/?$/.test(location.pathname);
var houseEndpoint = (location.protocol === "https:" ? "wss:" : "ws:") + "//" + location.host + "/house";
var presence = createPagePresence(houseEndpoint);
var practice2;
var quick = null;
var arenaReady = false;
var arrivalNotice = "";
var friends = createFriends({
    modal,
    back,
    notify,
    roomCode: () => sharedRoamRoom() ? room.code : null,
    onLogin() {
        if (!session && !matchmaking.active && !freeRoam) {
            presence.take() ? .close();
            presence.show("menu")
        }
    },
    createAndInvite(handle) {
        if (session || !friends.me) return;
        close2();
        enterFromPlayGesture();
        voice || = makeVoice();
        void voice.unlock().catch(() => {});
        connect({
            t: "hello",
            name: friends.me.name,
            create: true,
            format: "house",
            visibility: "private"
        }, handle)
    },
    join(code) {
        if (session || !friends.me) return;
        presence.take() ? .close();
        close2();
        enterFromPlayGesture();
        voice || = makeVoice();
        void voice.unlock().catch(() => {});
        connect({
            t: "hello",
            code,
            name: friends.me.name
        })
    }
});
var matchmaking = quickMenu({
    modal,
    close: close2,
    send,
    account: () => friends.me,
    start(packet) {
        enterFromPlayGesture();
        voice || = makeVoice();
        voice.unlock().catch(() => {});
        connect(packet)
    },
    cancel() {
        arrivalSequence++;
        if (socket ? .readyState === WebSocket.OPEN) send({
            t: "cancelSearch"
        });
        else cancelSearch()
    }
});

function cancelSearch() {
    if (session) return;
    const old = socket;
    socket = null;
    old ? .close();
    matchmaking.finish();
    presence.show("menu")
}
$2("quick-play").onclick = matchmaking.open;
var seasonUI = mountSeason(send, () => !!room ? .players.find(p => p.id === self) ? .host, () => game ? .resetInput(), id => game ? .setActor(id), openGameMenu);
var rendererGeneration = 0;
var houseParked = false;
var returnAudio;

function parkHouse() {
    if (houseParked || !game) return;
    houseParked = true;
    rendererGeneration++;
    const old = game;
    game = null;
    gameLoad = null;
    old.dispose(true)
}

function restoreParkedHouse(sound) {
    if (!houseParked || closing || !room) {
        sound ? .close().catch(() => {});
        return
    }
    houseParked = false;
    returnAudio = sound;
    redraw()
}

function arenaSocket() {
    if (solo) return presence.soloSocket;
    return !closing && !reconnecting && !firstRoster && room ? .phase === "live" && room.format === "house" ? socket : null
}

function arenaSeat(actor) {
    return !solo && !adminFormat && session ? .code && self && actor ? {
        code: session.code,
        id: self,
        actor
    } : null
}

function enterGardenArena(actor, recovery = null) {
    joinDeathmatch({
        game,
        actor,
        notify,
        ws: arenaSocket(),
        arenaSocket,
        parkHouse,
        restoreParkedHouse,
        seat: arenaSeat(actor),
        recovery
    })
}
var entering;

function retireRenderer() {
    houseParked = false;
    leaveDeathmatch();
    returnAudio ? .close().catch(() => {});
    returnAudio = null;
    rendererGeneration++;
    entering ? .abort();
    entering = null
}
var freeRoam = params.get("mode") === "roam";
var attemptedFullscreen = false;
void setPhoneOrientation(settings.orientation);

function enterFromPlayGesture() {
    if (attemptedFullscreen || !touchDisplay() || !settings.autoFullscreen) return;
    attemptedFullscreen = true;
    void enterFullscreen()
}
for (const id of ["viewport", "stick"]) $2(id).addEventListener("pointerup", enterFromPlayGesture);
for (const event of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(event, () => {
    if (document.body.classList.contains("in-game")) attemptedFullscreen = true
});
var solo;
var dayVote = null;
var ackedHouseReady = false;
var selectedHousemate = null;
var liveChat = createHouseDialogue({
    endpoint: houseEndpoint + "/dialogue",
    state: () => ({
        solo,
        voice,
        actor: room ? .players.find(p => p.id === self) ? .actor,
        players: room ? .players,
        active: !!game && !practice2 && !quick && !adminFormat && !seasonUI.state && !reconnecting && !$2("playarea").hidden && room ? .phase === "live" && (!!solo || room.format === "house" && ackedHouseReady)
    }),
    requestTicket: () => solo ? presence.dialogue() : send({
        t: "dialogueTicket"
    }),
    notify,
    scripted: openReplies,
    name: dialogueName,
    unlockCursor: () => game ? .releaseReplyCursor()
});
var phaseNames = {
    gather: "Gather in the house",
    game: "Minigame",
    voting: "Nominations",
    reveal: "Eviction",
    finale: "Finale",
    end: "Match complete"
};
var firstRoster = false;
var reconnectTimer = null;
var reconnecting = false;
var delay = 500;
var closing = false;
var clockSkew = 0;
var toastTimeout;
var invitePending = false;
var actionNow = null;
try {
    if (!practiceMode) session = JSON.parse(tabStore.getItem(sessionKey))
} catch {}
if (params.get("house") && session ? .code !== params.get("house")) session = null;
var checkArenaEntry = !!session && !freeRoam && !adminFormat && !practiceMode;
if (!checkArenaEntry) forgetEntry();

function esc(value) {
    const s = document.createElement("span");
    s.textContent = value;
    return s.innerHTML
}

function notify(msg) {
    $2("toast").textContent = msg;
    $2("toast").hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => $2("toast").hidden = true, 3800)
}
var backToGameMenu = false;
var activeCloset = null;

function releaseCloset() {
    if (!activeCloset) return;
    const target = activeCloset;
    activeCloset = null;
    send({
        t: "act",
        action: "closet-close",
        target
    })
}

function syncCloset(actor, place, outfit) {
    if (!place) {
        activeCloset = null;
        if ($dialog.open && $dialog.dataset.screen === "closet-picker") close2();
        return
    }
    if (seasonUI.state || $dialog.open) {
        send({
            t: "act",
            action: "closet-close",
            target: place
        });
        return
    }
    showClosetPicker(modal, close2, actor, place, outfit, look => {
        if (activeCloset !== place) return;
        send({
            t: "act",
            action: "closet-wear",
            target: look
        })
    });
    activeCloset = place
}

function modal(html) {
    releaseCloset();
    closeReplies();
    window.dispatchEvent(new Event("game-menu-open"));
    delete $dialog.dataset.screen;
    backToGameMenu = false;
    game ? .resetInput();
    voice ? .release();
    $2("dialog-inner").innerHTML = html;
    const title = $2("dialog-inner").querySelector("h2");
    if (title) {
        if (!title.id) title.id = "dialog-title";
        $dialog.setAttribute("aria-labelledby", title.id)
    } else $dialog.removeAttribute("aria-labelledby");
    if (!$dialog.open) $dialog.showModal();
    const first = $2("dialog-inner").querySelector("input:not([type=hidden]),button:not(:disabled):not([hidden]),a[href],select");
    first ? .focus({
        preventScroll: true
    })
}

function close2() {
    releaseCloset();
    backToGameMenu = false;
    if ($dialog.open) $dialog.close()
}

function back() {
    if ($dialog.dataset.screen === "friends" && friends.returnToChat()) return;
    if ($dialog.dataset.screen === "friends" && sharedRoamRoom()) return openGameMenu();
    if ($dialog.dataset.screen === "quick") return matchmaking.back();
    if ($dialog.dataset.screen === "room-from-browser") browseRooms();
    else if (backToGameMenu) openGameMenu();
    else if ($dialog.dataset.screen === "game-settings" && !$2("playarea").hidden) resumeGame();
    else close2()
}
$2("close").onclick = back;
$dialog.addEventListener("cancel", e => {
    e.preventDefault();
    back()
});
$dialog.addEventListener("click", e => {
    if (e.target === $dialog) {
        const r = $dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) back()
    }
});

function controls(session2) {
    showSettings(modal, () => {
        game ? .applySettings();
        updateHudKeys();
        if (!settings.dialogue) {
            clearTimeout(hideCaption);
            $2("house-caption").hidden = true;
            closeReplies();
            if (actionNow ? .kind === "talk") {
                actionNow = null;
                $2("interact").hidden = true
            }
        }
        if (!freeRoam && !speak.classList.contains("active")) updateTalkLabel(false)
    }, freeRoam, session2)
}

function resumeGame() {
    close2();
    const viewport = $2("viewport");
    viewport.focus({
        preventScroll: true
    });
    if (!matchMedia("(pointer:fine)").matches || !game || seasonUI.state ? .show || document.body.classList.contains("circuit-play")) return;
    try {
        viewport.requestPointerLock ? .() ? .catch ? .(() => {})
    } catch {}
}

function confirmLeave() {
    modal('<h2>Leave this house?</h2><div class="menu-list" data-menu-nav><button class="menu-row" id="keep-playing">Keep playing</button><button class="menu-row" id="confirm-leave">Leave house</button></div>');
    backToGameMenu = true;
    $2("keep-playing").onclick = openGameMenu;
    $2("confirm-leave").onclick = leave
}

function sharedRoamRoom() {
    return !freeRoam && !practiceMode && room ? .format === "house" && !room.adminOnly
}

function updateRoomShare() {
    const panel = $dialog.querySelector(".room-menu-head");
    if (!panel) return;
    const link = panel.querySelector("[data-copy=link]");
    link.disabled = !remote || !inviteUrl;
    link.title = link.disabled ? "The internet invite is currently unavailable." : "";
    panel.querySelector(".room-share-fallback").value = link.disabled ? "" : inviteUrl
}

function mountRoomShare() {
    const panel = $dialog.querySelector(".room-menu-head");
    panel.querySelector(".room-access").textContent = room.visibility === "public" ? "Public room" : "Private room";
    panel.querySelector("h2").textContent = room.roomName || "Room menu";
    const rename = panel.querySelector(".room-rename");
    rename.innerHTML = editIcon;
    rename.onclick = () => editRoom("room", room.roomName || "", socket);
    const code = panel.querySelector(".room-share-code"),
        link = panel.querySelector(".room-share-fallback");
    code.value = room.code;
    updateRoomShare();
    panel.onclick = async e => {
        const kind = e.target.closest("[data-copy]") ? .dataset.copy;
        if (!kind) return;
        const field = kind === "code" ? code : link,
            feedback = panel.querySelector(".room-share-feedback");
        try {
            await navigator.clipboard.writeText(field.value);
            feedback.textContent = kind === "code" ? "Room code copied." : "Invite link copied.";
            link.hidden = true
        } catch {
            field.hidden = false;
            field.focus();
            field.select();
            feedback.textContent = "Selected for copying."
        }
    }
}

function updateRoomRoster() {
    const roster = $dialog.querySelector(".room-roster");
    if (!$dialog.open || !roster || !sharedRoamRoom()) return;
    const me = room.players.find(p => p.id === self);
    const panel = $dialog.querySelector(".room-menu-head");
    panel.querySelector("h2").textContent = room.roomName || "Room menu";
    panel.querySelector(".room-rename").hidden = !me ? .host || !!quick;
    const focused = document.activeElement ? .dataset;
    const players = roster.querySelector(".room-players"),
        ais = roster.querySelector(".room-ai");
    roster.querySelector(".player-count").textContent = room.players.length;
    roster.querySelector(".ai-count").textContent = room.available.length;
    players.replaceChildren(...room.players.map(p => {
        const row = document.createElement("li"),
            label3 = document.createElement("div");
        const name3 = document.createElement("strong"),
            details = document.createElement("small");
        name3.textContent = p.name + (p.id === self ? " (you)" : "");
        details.textContent = [p.actor ? cname(p.actor) : "Choosing a contestant", p.host ? "Host" : "", p.online ? "" : "Reconnecting"].filter(Boolean).join(" \xB7 ");
        label3.append(name3, details);
        row.append(label3);
        if (p.id !== self) {
            const mute = document.createElement("button");
            mute.type = "button";
            mute.className = "room-mute";
            mute.dataset.player = p.id;
            const sync = () => {
                mute.textContent = voice.muted.has(p.id) ? "Unmute" : "Mute";
                mute.setAttribute("aria-label", mute.textContent + " " + p.name)
            };
            mute.onclick = () => {
                if (voice.muted.has(p.id)) voice.muted.delete(p.id);
                else voice.muted.add(p.id);
                sync()
            };
            sync();
            row.append(mute)
        }
        return row
    }));
    ais.replaceChildren(...room.available.map(id => {
        const row = document.createElement("li");
        if (me && !me.actor) {
            const pick = document.createElement("button");
            pick.type = "button";
            pick.dataset.pick = id;
            pick.textContent = cname(id);
            pick.setAttribute("aria-label", "Play as " + cname(id));
            pick.onclick = () => enterHouseAs(id);
            row.append(pick)
        } else row.textContent = cname(id);
        return row
    }));
    if (focused ? .player || focused ? .pick) {
        const replacement = [...roster.querySelectorAll("button")].find(b => focused.player ? b.dataset.player === focused.player : b.dataset.pick === focused.pick);
        (replacement || roster).focus({
            preventScroll: true
        })
    }
}

function boardSummary(board) {
    if (!board.started) return "Press the garden buzzer to start Day 1.";
    if (!board.final) return "Day " + board.day + " of 5";
    const names2 = board.rows.filter(row => board.winners.includes(row.id)).map(row => row.name);
    return names2.length ? (names2.length === 1 ? "Bigg Boss winner \xB7 " : "Joint Bigg Boss winners \xB7 ") + names2.join(" & ") : "Season finished \xB7 No points earned"
}

function updateBuzzerBoard() {
    const board = room ? .leaderboard,
        table = $dialog.querySelector("[data-buzzer-board]");
    if (!table || !board) return;
    table.caption.textContent = boardSummary(board);
    const body = table.tBodies[0];
    let previous = null,
        place = 0;
    body.replaceChildren(...board.rows.map((p, i) => {
        if (!previous || p.points !== previous.points || p.wins !== previous.wins) place = i + 1;
        previous = p;
        const row = document.createElement("tr");
        if (p.id === self) row.className = "own-score";
        for (const value of [place, p.name, p.points, p.wins]) row.insertCell().textContent = String(value);
        return row
    }))
}

function mountBuzzerBoard(body) {
    body.innerHTML = '<table class="house-leaderboard" data-buzzer-board><caption></caption><thead><tr><th scope="col">Rank</th><th scope="col">Housemate</th><th scope="col">Points</th><th scope="col">Wins</th></tr></thead><tbody></tbody></table>';
    updateBuzzerBoard()
}

function openGameMenu(tab) {
    liveChat.end();
    const shared = sharedRoamRoom(),
        choosing = shared && !$2("lobby").hidden;
    if (hotSeatScreen.active || loader.active || !choosing && $2("playarea").hidden || $2("house-results").open || $2("season-sheet").open) return;
    const round = seasonUI.roundMenu();
    if (round && document.pointerLockElement) document.exitPointerLock();
    const buttons = [];
    if (shared && latestFrame ? .gardenCall ? .phase === "race" && !seasonUI.state) {
        const id = latestFrame.gardenCall.id;
        buttons.push([latestFrame.gardenCall.race === "hot-seat" ? "Spectate The Hot Seat" : latestFrame.gardenCall.race === "royale" ? "Spectate Bakchod Royale" : latestFrame.gardenCall.race === "nazar" ? "Spectate Nazar" : "Spectate race", () => {
            close2();
            send({
                t: "watchBuzzer",
                id,
                on: true
            })
        }])
    }
    if (!$2("house-games").hidden) buttons.push([$2("house-games").textContent, async () => {
        await $2("house-games").onclick()
    }]);
    if (shared && friends.me) buttons.push(["Friends" + (friends.notices() ? "  \xB7  " + friends.notices() : ""), () => friends.open(friends.notices() ? "inbox" : "friends"), "friends-menu"]);
    if (!shared && !freeRoam && !practiceMode) buttons.push(["Housemates", playerSettings]);
    if (!seasonUI.state && game ? .chooseFace) buttons.push(["Expression", () => game.chooseFace()]);
    const destination = practiceMode ? document.querySelector("#practice-bar a") ? .href : freeRoam ? $2("exit-roam").href : null;
    if (destination) buttons.push([practiceMode ? "Leave minigame" : "Return to title", () => location.assign(destination)]);
    else if (!practiceMode) buttons.push(["Leave house", confirmLeave]);
    controls({
        round,
        initial: round ? "match" : tab === "audio" ? "audio" : shared ? "house" : "camera",
        leaderboard: shared && room ? .leaderboard ? mountBuzzerBoard : null,
        backLabel: choosing ? "Back" : "Resume",
        mount(body) {
            body.innerHTML = shared ? $2("room-menu-template").innerHTML : '<div class="menu-list" data-menu-nav></div>';
            if (shared) {
                mountRoomShare();
                updateRoomRoster()
            }
            const list = $dialog.querySelector(".menu-list");
            for (const [label3, action2, buttonId] of buttons) {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "menu-row";
                button.textContent = label3;
                if (buttonId) button.id = buttonId;
                button.onclick = async () => {
                    await action2();
                    if ($dialog.open && $dialog.dataset.screen !== "game-settings") backToGameMenu = true
                };
                list.append(button)
            }
            if (room ? .match && room.match.phase !== "end") {
                const note = document.createElement("p");
                note.className = "session-note";
                note.textContent = "The match clock is running.";
                list.after(note)
            }
        }
    });
    $dialog.dataset.screen = "game-settings"
}
$2("game-menu").onclick = openGameMenu;
$2("lobby-room-menu").onclick = openGameMenu;
window.addEventListener("keydown", e => {
    if (e.key !== "Escape" && !matchesKey("menu", e.code) || reservedChord(e) || e.repeat || document.querySelector("dialog[open]") || e.target.closest ? .("input,textarea,select,[contenteditable=true]")) return;
    if ($2("playarea").hidden && ($2("lobby").hidden || !sharedRoamRoom())) return;
    if (seasonUI.state ? .mode === "circuit" && seasonUI.state.kind === "round") {
        document.dispatchEvent(new Event("race-menu-toggle"));
        e.preventDefault();
        e.stopImmediatePropagation();
        return
    }
    if (game ? .closeBackpack ? .() || game ? .closeGreetings ? .()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return
    }
    if (speakingWith) closeReplies(true);
    else if ($2("house-map").getAttribute("aria-expanded") === "true") {
        $2("house-map").click()
    } else openGameMenu();
    e.preventDefault();
    e.stopImmediatePropagation()
}, true);
$2("guide").onclick = () => controls();
$2("hud-guide").onclick = openGameMenu;

function roomScreen(mode, title, content, fromBrowser = false) {
    const modes = [
        ["browse", "Browse"],
        ["create", "Create"],
        ["join", "Join"]
    ];
    const tabs = adminFormat ? "" : '<nav class="room-tabs" aria-label="Room menu" data-menu-nav>' + modes.map(([id, name3]) => '<button type="button" data-room-tab="' + id + '"' + (mode === id ? ' aria-current="page"' : "") + ">" + name3 + "</button>").join("") + "</nav>";
    modal('<section class="room-screen" data-mode="' + mode + '"><header class="room-head"><span class="room-brand">BIGG BOSS <b>20</b></span>' + tabs + '</header><div class="room-scene" aria-hidden="true"></div><div class="room-scroll"><div class="room-content"><h2>' + title + "</h2>" + content + '</div></div><div class="room-foot"><button type="button" id="room-back"><span aria-hidden="true">\u2190</span> Back <kbd>Esc</kbd></button></div></section>');
    $dialog.dataset.screen = fromBrowser ? "room-from-browser" : "room-entry";
    $2("room-back").onclick = back;
    for (const tab of $dialog.querySelectorAll("[data-room-tab]")) {
        tab.onclick = () => {
            const next = tab.dataset.roomTab;
            if (next === mode) return;
            if (next === "browse") browseRooms();
            else entryForm(next === "create", "", null, mode === "browse" || fromBrowser)
        }
    }
}

function entryForm(create, code = "", listedRoom = null, fromBrowser = false) {
    const title = create ? adminFormat === "circuit" ? "Create tournament" : adminFormat ? "Create house match" : "Create a room" : listedRoom ? "Join " + esc(listedRoom.name) : "Join with a code";
    const nickname = friends.me ? .name ? ? $2("nickname") ? .value ? ? deviceStore.getItem("bb20-name") ? ? "";
    const codeField = !create && !listedRoom ? '<div class="room-field"><label for="codeinput">Room code</label><input id="codeinput" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX XXXX XXXX" aria-describedby="code-help" required><small id="code-help">Paste a 12-character code or house invite link.</small></div>' : "";
    roomScreen(create ? "create" : "join", title, '<form id="entryform">' + codeField + '<div class="room-field"><label for="nickname">Player name</label><input id="nickname" name="nickname" autocomplete="nickname" placeholder="Housemate" maxlength="28" required></div>' + (create && !adminFormat ? '<fieldset class="room-field"><legend>Visibility</legend><div class="room-access"><label><input name="access" type="radio" value="public" checked><span>Public</span></label><label><input name="access" type="radio" value="private"><span>Private</span></label></div><small id="access-hint">Listed in the public room browser.</small></fieldset><div class="room-field"><label for="room-name">Room name <small>Optional</small></label><input id="room-name" maxlength="28" placeholder="Your house"></div>' : "") + '<p class="room-error" id="entry-error" role="alert" hidden></p><button class="room-primary" type="submit">' + (create ? "Create room" : "Join room") + '<span aria-hidden="true">\u2192</span></button></form>', fromBrowser || !!listedRoom);
    $2("nickname").value = nickname;
    $2("nickname").readOnly = !!friends.me;
    if (matchMedia("(pointer:fine)").matches) $2(codeField && !code ? "codeinput" : "nickname").focus({
        preventScroll: true
    });
    for (const input of $2("entryform").querySelectorAll('[name="access"]')) input.onchange = () => {
        $2("access-hint").textContent = input.value === "public" ? "Listed in the public room browser." : "Guests need your room code or invite link."
    };
    if (codeField) {
        const input = $2("codeinput");
        input.value = code;
        input.oninput = () => input.setCustomValidity("");
        input.addEventListener("paste", event => {
            const parsed = readRoomCode(event.clipboardData ? .getData("text") ? ? "");
            if (parsed) {
                event.preventDefault();
                input.value = parsed;
                input.setCustomValidity("")
            }
        })
    }
    $2("entryform").onsubmit = async e => {
        e.preventDefault();
        const name3 = $2("nickname").value.trim() || "Housemate";
        if (!friends.me) deviceStore.setItem("bb20-name", name3);
        const data = {
            t: "hello",
            name: name3,
            create,
            format: adminFormat || "house",
            visibility: e.currentTarget.elements.namedItem("access") ? .value || "private",
            roomName: $2("room-name") ? .value.trim(),
            code: create ? void 0 : listedRoom ? .code || readRoomCode($2("codeinput").value)
        };
        const form = e.currentTarget;
        if (!create && !data.code) {
            const input = $2("codeinput");
            input.setCustomValidity("Enter a 12-character room code or paste the house invite.");
            input.reportValidity();
            return
        }
        const submit = form.querySelector("button[type=submit]");
        const error = form.querySelector(".room-error");
        error.hidden = true;
        submit.disabled = true;
        if (!create && !listedRoom) {
            try {
                const result = await fetch("/admit", {
                    method: "POST",
                    body: new URLSearchParams({
                        code: data.code
                    }),
                    redirect: "manual"
                });
                if (result.type !== "opaqueredirect" && !result.ok) {
                    countSignal("login.inviteError");
                    error.textContent = await result.text();
                    error.hidden = false;
                    submit.disabled = false;
                    return
                }
            } catch {
                countSignal("login.inviteError");
                error.textContent = "Could not reach the house server.";
                error.hidden = false;
                submit.disabled = false;
                return
            }
        }
        if (!$dialog.open || !form.isConnected) return;
        if (!create && !listedRoom) presence.take() ? .close();
        close2();
        enterFromPlayGesture();
        voice || = makeVoice();
        voice.unlock().catch(() => {});
        connect(data)
    }
}

function readRoomCode(text2) {
    let value = text2.trim();
    if (/^https?:\/\//i.test(value)) {
        try {
            const url = new URL(value);
            if (url.origin !== location.origin) return null;
            value = url.searchParams.get("house") ? ? url.searchParams.get("invite") ? .split(".")[0] ? ? ""
        } catch {
            return null
        }
    }
    const code = value.replace(/[\s-]/g, "").toUpperCase();
    return /^[A-F0-9]{12}$/.test(code) ? code : null
}
$2("create").onclick = () => entryForm(true);

function browseRooms() {
    roomScreen("browse", "Public rooms", '<p id="rooms-state" role="status">Finding rooms\u2026</p><div class="menu-list" id="rooms-list" data-menu-nav></div><div class="room-actions"><button id="rooms-create" class="room-primary">Create a room <span aria-hidden="true">\u2192</span></button><button id="rooms-refresh" class="room-refresh">Refresh</button></div>');
    const list = $2("rooms-list"),
        status2 = $2("rooms-state"),
        refresh = $2("rooms-refresh");
    const active2 = () => $dialog.open && list.isConnected;
    let update;
    async function load() {
        if (!active2() || refresh.disabled) return;
        clearTimeout(update);
        refresh.disabled = true;
        try {
            const res = await fetch("/api/rooms", {
                cache: "no-store",
                signal: AbortSignal.timeout(8e3)
            });
            if (!res.ok) throw Error();
            const {
                rooms
            } = await res.json();
            if (!active2()) return;
            const remaining = new Map([...list.children].map(b => [b.dataset.code, b]));
            for (const r of rooms) {
                let button = remaining.get(r.code);
                if (!button) {
                    button = document.createElement("button");
                    button.type = "button";
                    button.className = "menu-row room-choice";
                    button.dataset.code = r.code;
                    button.append(document.createElement("span"), document.createElement("small"));
                    list.append(button)
                }
                button.onclick = () => entryForm(false, r.code, r);
                remaining.delete(r.code);
                button.firstChild.textContent = r.name;
                button.lastChild.textContent = r.online + " / " + r.capacity;
                button.title = r.available + " open seats"
            }
            for (const b of remaining.values()) b.remove();
            status2.dataset.state = rooms.length ? "ready" : "empty";
            status2.textContent = rooms.length ? rooms.length + " open " + (rooms.length === 1 ? "room" : "rooms") : "No public rooms open."
        } catch {
            if (active2()) {
                status2.dataset.state = "offline";
                status2.textContent = "Room list unavailable. Refresh to try again."
            }
        } finally {
            refresh.disabled = false;
            if (active2()) update = setTimeout(load, 6e3)
        }
    }
    refresh.onclick = load;
    $2("rooms-create").onclick = () => entryForm(true, "", null, true);
    void load()
}
$2("browse").onclick = browseRooms;
$2("join").onclick = () => entryForm(false, params.get("house") || "");

function makeVoice() {
    const v = new HouseVoice(send, notify);
    v.onChange = on => {
        liveChat.pause();
        $2("speak").classList.toggle("active", on);
        updateTalkLabel(on)
    };
    return v
}

function send(m) {
    if (practice2) return practice2.send(m);
    if (m.t === "act" && houseActions.includes(m.action)) countSignal("act." + m.action);
    if (solo) return solo.dispatch(m);
    if (socket ? .readyState !== WebSocket.OPEN) return;
    if (socket.bufferedAmount > 64e3 && (m.t === "audio" || m.t === "move" && m.axis ? .some(Boolean))) return;
    socket.send(JSON.stringify(m))
}

function resumeConnection() {
    if (!session || closing || !reconnecting || socket ? .readyState === WebSocket.CONNECTING || socket ? .readyState === WebSocket.OPEN) return;
    connect({
        t: "hello",
        resume: session.token,
        code: session.code,
        name: session.name
    })
}
window.addEventListener("online", resumeConnection);
var arrivalSequence = 0;

function connect(first, inviteFriend) {
    const serial = ++arrivalSequence;
    if (adminFormat || first.resume || first.code || !first.quick && !first.create) return openHouseSocket(first, inviteFriend);
    void reserveOpening(first, serial, inviteFriend)
}
async function holdRequested() {
    try {
        const r = await fetch("/arrival-v1.json", {
            cache: "no-store",
            signal: AbortSignal.timeout(2800)
        });
        if (!r.ok) return false;
        const state = await r.json();
        const age = Date.parse(r.headers.get("date")) / 1e3 - state.stamp;
        return state.hold === true && age >= -1 && age < 25
    } catch {
        return false
    }
}
async function reserveOpening(first, serial, inviteFriend) {
    const active2 = () => serial === arrivalSequence && !session && (!first.quick || matchmaking.active);
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    let held = false;
    while (active2()) {
        const busy = await holdRequested();
        if (!active2()) return;
        if (!busy) {
            if (held) await wait(Math.random() * 3600);
            if (!active2()) return;
            openHouseSocket(first, inviteFriend);
            return
        }
        const msg = "The house is busy. Retrying in a few seconds\u2026";
        if (first.quick) {
            const status2 = document.getElementById("qm-status");
            if (status2) status2.textContent = msg
        } else {
            if (held) {
                notify("House is still busy. Please try creating a room again shortly.");
                return
            }
            notify(msg)
        }
        held = true;
        await wait(5500 + Math.random() * 4500);
        if (!first.quick && (document.hidden || document.querySelector("dialog[open]") || freeRoam)) return
    }
}

function openHouseSocket(first, inviteFriend) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
    closing = false;
    networkGreeting = null;
    supportsGreetings = false;
    supportsKick = false;
    supportsPeerSpar = false;
    if (socket) {
        socket.onclose = null;
        socket.close()
    }
    let ws;
    try {
        ws = presence.take() ? ? new WebSocket(houseEndpoint)
    } catch {
        socket = null;
        if (!session) {
            if (matchmaking.active) matchmaking.finish();
            if (!adminFormat) presence.show("menu");
            notify("This browser blocked the room connection. Allow network access and try again.")
        } else {
            reconnecting = true;
            reconnectTimer = setTimeout(resumeConnection, delay);
            delay = Math.min(15e3, delay * 2)
        }
        return
    }
    socket = ws;
    let joined = false,
        welcomedAt = 0;
    first = { ...first,
        houseUI: 2
    };
    ws.onopen = () => send(first);
    if (ws.readyState === WebSocket.OPEN) send(first);
    ws.onmessage = async e => {
        if (ws !== socket) return;
        if (e.data.startsWith('{"t":"dm",')) return;
        const m = JSON.parse(e.data);
        if (m.t === "gardenClimb") {
            enterClimb(m);
            return
        }
        if (m.t === "dialogueTicket") {
            liveChat.ticket(m.token);
            return
        }
        if (m.t === "socialChange") {
            friends.refreshSoon();
            return
        }
        if (m.t === "search" || m.t === "matchLobby" || m.t === "pickDenied") {
            matchmaking.update(m);
            return
        }
        if (m.t === "quickWarning" && quick) {
            seriesUI.warn(() => send({
                t: "quickPresent",
                epoch: m.epoch
            }));
            return
        }
        if (m.t === "quickCeremony" && quick) {
            if (quick.ceremony) return;
            quick.ceremony = true;
            hotSeatScreen.close();
            close2();
            loader.finish();
            if (document.pointerLockElement) document.exitPointerLock();
            game ? .resetInput();
            clearSeriesArena();
            seriesUI.award(m);
            return
        }
        if (m.t === "quickEnd") {
            finishQuick(m.reason);
            return
        }
        if (m.t === "cancelled") {
            cancelSearch();
            return
        }
        if (m.t === "maintenance") {
            if (window.bbGameKeys) window.bbGameKeys.departing = true;
            location.replace("/updating");
            return
        }
        if (m.t === "welcome") {
            supportsGreetings = m.greetings === true;
            supportsKick = m.comboKick === true;
            supportsPeerSpar = m.peerSpar === true
        }
        if (m.t === "greetingNotice") {
            networkGreeting = m.notice;
            return
        }
        if (m.t === "error") {
            notify(m.message);
            if (!joined) {
                if (matchmaking.active) matchmaking.finish();
                ws.onclose = null;
                ws.close();
                if (!session && !adminFormat) presence.show("menu");
                if (m.field && first.quick) matchmaking.open(m.message);
                else if (m.field && !first.resume && !session && !adminFormat) {
                    entryForm(first.create, first.code);
                    if (first.create) {
                        $2("room-name").value = first.roomName || "";
                        const access = $2("entryform").querySelector('[name=access][value="' + first.visibility + '"]');
                        if (access) {
                            access.checked = true;
                            access.onchange()
                        }
                    }
                    $2("entry-error").textContent = m.message;
                    $2("entry-error").hidden = false;
                    $2(m.field) ? .focus()
                }
                if (m.expired) {
                    reconnecting = false;
                    tabStore.removeItem(sessionKey);
                    session = null;
                    setTimeout(() => location.replace(location.pathname), 1200)
                }
            }
            return
        }
        if (m.t === "welcome") {
            joined = true;
            if (matchmaking.active) matchmaking.finish(m.quick ? .actor);
            if (m.quick) {
                quick = { ...quick,
                    ...m.quick
                };
                signalMatchEntry()
            } else if (m.arrival) enterPublicHouse(m);
            else if (quick) {
                finishQuick("timeout");
                return
            }
            firstRoster = true;
            dayVote = m.vote ? ? null;
            ackedHouseReady = false;
            selectedHousemate = null;
            welcomedAt = performance.now();
            if (reconnecting) {
                notify(quick ? "Reconnected to Quick Match." : "Reconnected to your house.");
                reconnecting = false
            }
            self = m.id;
            session = {
                code: m.code,
                token: m.token,
                name: friends.me ? .name ? ? deviceStore.getItem("bb20-name"),
                waiting: first.resume ? session ? .waiting : void 0
            };
            tabStore.setItem(sessionKey, JSON.stringify(session));
            picks = m.picks;
            inviteUrl = m.invite;
            remote = m.remote;
            if (inviteFriend) {
                void friends.invite(inviteFriend, m.code);
                inviteFriend = null
            }
            voice || = makeVoice();
            voice.configure(self, m.ice);
            if (first.create && location.protocol === "https:") fetch("/?invite=" + encodeURIComponent(new URL(m.invite).searchParams.get("invite")), {
                redirect: "manual"
            }).catch(() => {})
        }
        if (m.t === "voteSaved") {
            dayVote = m.target;
            close2();
            notify("Vote saved for " + cname(m.target) + ".");
            return
        }
        if (m.t === "seasonNotice") {
            notify(m.message);
            return
        }
        if (m.t === "gardenSpeech") {
            hotSeatScreen.speech(m);
            return
        }
        if (m.t === "gardenRace") {
            updateGardenRace(m.race);
            return
        }
        if (m.t === "season") {
            if (m.houseGame) m.houseDay = room ? .match ? .day;
            closeReplies();
            const first2 = !seasonUI.state;
            seasonUI.update(m);
            if (first2 && room) redraw()
        }
        if (m.t === "lobby") {
            const previous = room;
            if (m.format === "house" && m.activity ? .key !== previous ? .activity ? .key) {
                close2();
                game ? .resetInput();
                if (!m.activity) {
                    seasonUI.clear();
                    latestFrame = null
                }
            }
            const stageChanged = m.match ? .phase !== previous ? .match ? .phase || m.match ? .day !== previous ? .match ? .day;
            if (stageChanged) {
                close2();
                if (previous && m.match ? .day !== previous.match ? .day) dayVote = null
            }
            if (m.format === "house") showHouseResults(m.activity);
            if (m.match ? .phase === "reveal" && stageChanged) notify(m.match.outcome ? .evicted ? cname(m.match.outcome.evicted) + " was voted out." : "No eviction today.");
            if (m.phase === "lobby" && seasonUI.state) {
                closeReplies();
                retireRenderer();
                loader.finish();
                game ? .dispose();
                game = null;
                gameLoad = null;
                latestFrame = null;
                seasonUI.clear()
            }
            room = m;
            if (previous ? .leaderboard && !previous.leaderboard.final && m.leaderboard ? .final) notify(boardSummary(m.leaderboard));
            updateBuzzerBoard();
            const mine = room.players.find(p => p.id === self);
            if (mine) {
                if (firstRoster && session.waiting === void 0) session.waiting = mine.waiting ? ? room.phase === "draft";
                mine.waiting ? ? = session.waiting;
                if (firstRoster) tabStore.setItem(sessionKey, JSON.stringify(session))
            }
            const checkEntry = firstRoster && checkArenaEntry;
            firstRoster = false;
            if (checkEntry) {
                checkArenaEntry = false;
                const valid = first.resume && !gameLoad && !game && !quick && !room.match && !seasonUI.state && arenaSocket() ? .readyState === 1;
                const recovery = recoverEntry(valid ? arenaSeat(mine ? .actor) : null);
                if (recovery) {
                    houseParked = true;
                    ackedHouseReady = true;
                    send({
                        t: "houseReady"
                    });
                    loader.finish();
                    enterGardenArena(mine.actor, recovery)
                }
            }
            clockSkew = m.now - Date.now();
            redraw();
            updateRoomRoster();
            if (stageChanged && (m.match ? .phase === "end" || m.match ? .phase === "voting" && m.match.roster.some(p => p.id === mine ? .actor && p.status === "active"))) void openHouseBoard();
            if (!mine ? .host && !stageChanged && m.match ? .phase === "gather" && m.match.game !== previous ? .match ? .game && $dialog.open && $dialog.querySelector(".game-picker")) void openHouseBoard();
            updatePickerReadiness()
        }
        if (m.t === "frame") {
            if (seasonUI.state ? .gardenRace && m.gardenCall ? .phase !== "race" || hotSeatScreen.active && (m.gardenCall ? .phase !== "race" || hotSeatScreen.epoch !== m.gardenCall.id)) updateGardenRace(null);
            if (closing) return;
            latestFrame = m;
            game ? .newFrame(m)
        }
        if (m.t === "ranked") {
            picks = m.picks;
            drawPicks()
        }
        if (m.t === "line" && !quick) heard(m.actor, m.line, m.seq, m.audience, m.nextTake);
        if (m.t === "signal") voice ? .signal(m.from, m.data);
        if (m.t === "audio") voice ? .pcm(m.from, m.pcm);
        if (m.t === "speaking" && room) {
            const p = room.players.find(p2 => p2.id === m.id);
            if (p) p.speaking = m.on;
            whoSpeaks()
        }
        if (m.t === "peerLeft") voice ? .drop(m.id);
        if (m.t === "invite") {
            inviteUrl = m.invite;
            remote = m.remote;
            updateRoomShare();
            if (invitePending) {
                invitePending = false;
                inviteDialog()
            }
        }
    };
    ws.onclose = e => {
        if (ws !== socket || closing) return;
        liveChat.reset();
        if (quick && e.code === 1e3 && e.reason.startsWith("Quick Match ")) {
            finishQuick(e.reason.slice("Quick Match ".length));
            return
        }
        networkGreeting = null;
        if (activeCloset) {
            activeCloset = null;
            close2()
        }
        if (e.code === 4001) {
            reconnecting = false;
            notify("This player rejoined in another window.");
            return
        }
        if (!session) {
            if (matchmaking.active) matchmaking.finish();
            if (!adminFormat) presence.show("menu");
            notify("Connection closed. Try joining again.");
            return
        }
        if (!reconnecting) notify(navigator.onLine ? "Reconnecting to your house\u2026" : "Offline. Your house will reconnect when you\u2019re back online.");
        reconnecting = true;
        game ? .resetInput();
        voice ? .release();
        for (const id of voice ? .peers.keys() || []) voice.drop(id);
        if (joined && performance.now() - welcomedAt >= 15e3) delay = 500;
        if (navigator.onLine) {
            reconnectTimer = setTimeout(resumeConnection, delay * (.75 + Math.random() * .5));
            delay = Math.min(15e3, delay * 2)
        }
    }
}

function signalMatchEntry() {
    if (!quick || !arenaReady || !seasonUI.state ? .quick) return;
    send({
        t: "matchReady",
        epoch: seasonUI.state.epoch
    })
}

function enterPublicHouse({
    arrival,
    code
}) {
    const {
        actor,
        previous,
        created
    } = arrival;
    seriesUI.close();
    hotSeatScreen.close();
    quick = null;
    arenaReady = false;
    retireRenderer();
    close2();
    closeReplies();
    voice ? .release();
    for (const id of voice ? .peers.keys() ? ? []) voice.drop(id);
    if (document.pointerLockElement) document.exitPointerLock();
    networkGreeting = null;
    seasonUI.clear();
    latestFrame = null;
    room = null;
    const pending = game ? null : gameLoad;
    game ? .dispose();
    game = null;
    gameLoad = pending;
    if (pending) pending.finally(() => {
        if (gameLoad !== pending) return;
        gameLoad = null;
        if (room ? .code === code) redraw()
    });
    const changed = actor !== previous;
    arrivalNotice = changed ? cname(previous) + " was taken. You\u2019re playing as " + cname(actor) + "." : "";
    loader.begin("Entering the house", (created ? "New public house" : "Public house") + "  /  " + cname(actor))
}

function finishQuick(reason) {
    if (!quick || closing) return;
    seriesUI.close();
    hotSeatScreen.close();
    closing = true;
    reconnecting = false;
    clearTimeout(reconnectTimer);
    const ws = socket;
    socket = null;
    session = null;
    quick = null;
    arenaReady = false;
    retireRenderer();
    try {
        tabStore.removeItem(sessionKey);
        if (reason !== "left") tabStore.setItem("bb20-quick-timeout", reason);
        ws ? .close();
        voice ? .close();
        if (document.pointerLockElement) document.exitPointerLock();
        close2();
        loader.finish();
        seasonUI.clear();
        latestFrame = null;
        game ? .dispose();
        game = null;
        $2("playarea").hidden = true;
        document.body.className = "";
        $2("quick-return").hidden = false
    } finally {
        location.replace("/")
    }
}
var hotSeatScreen = gardenHotSeat(send, () => {
    close2();
    closeReplies();
    game ? .pauseForHotSeat ? .()
}, () => {
    game ? .resumeHouse ? .();
    game ? .resumeFromHotSeat ? .()
});

function clearSeriesArena() {
    retireRenderer();
    arenaReady = false;
    seasonUI.clear();
    if (game) {
        game.dispose();
        game = null;
        gameLoad = null
    } else if (gameLoad) {
        const pending = gameLoad;
        pending.finally(() => {
            if (gameLoad === pending) {
                gameLoad = null;
                if (quick && !quick.ceremony && room) redraw()
            }
        })
    }
}
var gardenAward = null;

function leaveDraw() {
    finishQuick("left")
}

function updateGardenRace(race) {
    seriesUI.draw(loader.failed ? null : race ? .quick, quick ? leaveDraw : null);
    if (race) liveChat.reset();
    if (!quick && race ? .ceremony) {
        if (gardenAward !== race.epoch) {
            gardenAward = race.epoch;
            close2();
            game ? .resetInput();
            seriesUI.award({ ...race.ceremony,
                garden: true
            })
        }
        return
    }
    if (!quick && race ? .quick ? .garden && seasonUI.state ? .epoch !== race.epoch) {
        seriesUI.leg(race.quick, briefs[race.quick.game].name);
        game ? .resetInput()
    }
    if (!quick && !race) {
        gardenAward = null;
        seriesUI.close()
    }
    if (quick) {
        if (!race || quick.ceremony) return;
        if (race.quick && quick.epoch !== race.epoch) {
            if (quick.epoch != null) {
                if (game ? .supportsField ? .(race)) {
                    arenaReady = false;
                    game.resetInput();
                    seasonUI.clear()
                } else clearSeriesArena()
            }
            quick.epoch = race.epoch;
            quick.key = race.quick.game;
            seriesUI.leg(race.quick, briefs[quick.key].name)
        }
        if (race.key === "hot-seat") {
            loader.finish();
            $2("entry").hidden = $2("lobby").hidden = true
        }
    }
    if (race ? .quick) seriesUI.standings(race.quick, briefs[race.quick.game].name, race.spectating);
    if (race ? .key === "hot-seat") {
        hotSeatScreen.update(race);
        return
    }
    hotSeatScreen.close();
    if (race) {
        const entering2 = !seasonUI.state ? .gardenRace;
        if (entering2) {
            close2();
            closeReplies();
            game ? .resetInput()
        }
        seasonUI.update(race);
        if (entering2) redraw();
        if (quick && arenaReady && loader.active) {
            if (race.quick ? .waiting) loader.waiting(race.quick);
            else loader.finish()
        }
    } else if (quick) {
        finishQuick(seasonUI.state ? .kind === "results" ? "complete" : "timeout")
    } else if (seasonUI.state ? .gardenRace) {
        seasonUI.clear();
        game ? .resumeHouse ? .();
        redraw()
    }
}

function redraw() {
    const me = room.players.find(p => p.id === self);
    if (!me) return;
    $2("entry").hidden = true;
    if (quick && (quick.ceremony || !seasonUI.state ? .quick)) return;
    if (room.competitive && room.phase === "live" && !seasonUI.state) return;
    if (room.phase === "live" && (me.actor || room.match || seasonUI.state)) {
        $2("lobby").hidden = true;
        document.body.className = freeRoam ? "in-game solo" : "in-game";
        if (seasonUI.state) document.body.classList.add("in-season");
        if (seasonUI.state ? .show) document.body.classList.add("in-show");
        if (seasonUI.state ? .mode === "circuit") {
            document.body.classList.add("in-circuit");
            document.body.classList.toggle("circuit-play", seasonUI.state.kind !== "house")
        }
        $2("people").hidden = $2("speak").hidden = freeRoam || practiceMode;
        $2("exit-roam").hidden = !freeRoam;
        $2("house-games").hidden = !room.adminOnly || room.format !== "house" || !!room.activity;
        $2("house-games").textContent = freeRoam ? "Minigames" : !room.match ? me.host ? "Start match" : "Minigames" : room.match.phase === "voting" ? "Nominate" : room.match.phase === "gather" ? "Minigames" : "Day board";
        $2("house-clock").hidden = !room.match;
        if (room.match) {
            $2("house-day").textContent = "Day " + room.match.day + " / 5";
            $2("house-phase").textContent = phaseNames[room.match.phase];
            updateClock()
        }
        $2("playarea").hidden = false;
        const benchmark = freeRoam && new URLSearchParams(location.search).get("model") === "lucia";
        const spectator = !!room.match && !room.match.roster.some(p => p.id === me.actor && p.status === "active");
        const mobileHouse = touchDisplay() && !practiceMode && (freeRoam || room.format === "house") && !seasonUI.state;
        $2("who").textContent = mobileHouse && !spectator ? "" : (spectator ? "Spectating \xB7 " : freeRoam ? "Free roam \xB7 " : "") + (benchmark ? "Lucia" : cname(me.actor));
        voice ? .roster(room.players, self);
        whoSpeaks();
        if (practiceMode && seasonUI.state ? .show ? .view === "arcade") {
            if (!gameLoad) {
                const generation = rendererGeneration;
                loader.progress("studio", 0, 1, "Preparing the controls");
                gameLoad = yieldDuringLoad().then(() => {
                    if (generation === rendererGeneration) {
                        loader.progress("studio", 1, 1, "Ready");
                        loader.finish();
                        practice2.ready()
                    }
                })
            }
            return
        }
        if (houseParked) {
            if (!solo && !ackedHouseReady && socket ? .readyState === 1) {
                ackedHouseReady = true;
                send({
                    t: "houseReady"
                })
            }
            return
        }
        if (!gameLoad) {
            const generation = rendererGeneration;
            if (!solo && !practice2 && !quick && room.format === "house" && !ackedHouseReady) send({
                t: "houseLoading"
            });
            if (quick) {
                if (seasonUI.state.quick.preview || seasonUI.state.quick.reveal) loader.begin("The draw", "Preparing the lineup", "summit");
                else {
                    loader.begin(briefs[quick.key].name, "Game " + seasonUI.state.quick.number + " of " + seasonUI.state.quick.count, "summit");
                    loader.brief(quick.key, {
                        actor: cname(quick.actor),
                        map: seasonUI.state.circuit.map
                    })
                }
            } else if (!loader.active) loader.begin("Entering the house", freeRoam ? "Free roam" : "Multiplayer");
            gameLoad = ((practiceMode || quick) && ["summit", "mitti", "village", "nazar", "bombtag", "seek", "hatking", "lava", "royale", "stones", "standoff", "lightsout"].includes(seasonUI.state ? .circuit ? .key) ?
                import ("./shared-WUZFAGNE.js") : import ("./shared-JBFFNOYH.js")).then(async module => {
                if (generation !== rendererGeneration || !room) return;
                const flight = entering = new AbortController;
                const loaded = await module.startPlay($2("viewport"), {
                    signal: flight.signal,
                    notify,
                    takeAudio() {
                        const sound = returnAudio;
                        returnAudio = null;
                        return sound
                    },
                    sharedHouse: room.format === "house",
                    entry: () => {
                        if (solo) return solo.checkpoint();
                        const id = room && viewedActor();
                        const actor = latestFrame ? .actors ? .find(row => row[0] === id);
                        return actor && {
                            id,
                            x: actor[1],
                            z: actor[2],
                            yaw: actor[3],
                            doors: latestFrame.doors
                        }
                    },
                    predictWalk: id => !solo && !practice2 && !reconnecting && socket ? .readyState === WebSocket.OPEN && room ? .format === "house" && !room.match && room.players.some(p => p.id === self && p.actor === id),
                    fieldReady: epoch => {
                        if (seasonUI.state ? .epoch !== epoch || !seasonUI.state.quick ? .waiting) return;
                        if (quick) arenaReady = true;
                        send({
                            t: "matchReady",
                            epoch
                        })
                    },
                    buzzerReply: (id, accept) => send({
                        t: "buzzerReply",
                        id,
                        accept
                    }),
                    houseBall: solo ? () => solo.ball() : null,
                    houseRush: solo ? () => solo.rush() : null,
                    standings: () => solo ? .standings() ? ? room ? .leaderboard,
                    boardView: !!solo && params.get("view") === "garden-board",
                    openMenu: openGameMenu,
                    wardrobe: syncCloset,
                    benchmarkActor: benchmark ? me.actor : null,
                    nearby: id => {
                        if (speakingWith && id !== speakingWith) closeReplies(true)
                    },
                    caption: showCaption,
                    clearCaption: () => {
                        clearTimeout(hideCaption);
                        $2("house-caption").hidden = true
                    },
                    season: () => seasonUI.state,
                    seasonPosition: seasonUI.world,
                    progress: (...args) => {
                        if (generation === rendererGeneration) loader.progress(...args)
                    },
                    firstFrame: () => {
                        if (generation !== rendererGeneration) return;
                        loader.progress("frame", 1, 1, "Ready");
                        if (quick) {
                            arenaReady = true;
                            signalMatchEntry();
                            if (seasonUI.state ? .quick ? .waiting) {
                                loader.waiting(seasonUI.state.quick);
                                return
                            }
                        }
                        loader.finish();
                        practice2 ? .ready();
                        signalHouseReady();
                        if (arrivalNotice) {
                            notify(arrivalNotice);
                            arrivalNotice = ""
                        }
                        if (solo) presence.soloReady()
                    },
                    advance: solo ? (dt, speechDt) => solo.advance(dt, speechDt) : null,
                    move: (x, z, gait) => send({
                        t: "move",
                        axis: [x, z],
                        gait
                    }),
                    expression: chooseExpression,
                    greetingNotice: () => solo ? solo.player.greetingNotice : networkGreeting,
                    dismissReplies: () => closeReplies(false),
                    canControl: id => (solo || supportsGreetings) && room ? .players.find(p => p.id === self) ? .actor === id,
                    comboKick: () => !!solo || supportsKick,
                    peerSpar: () => supportsPeerSpar,
                    act: useAction,
                    liveChat,
                    name: cname,
                    dialogueName,
                    overheadName: id => {
                        const owner = room ? .players.find(p => p.online !== false && p.actor === id);
                        if (freeRoam && owner) return soloNickname || cname(id);
                        return owner ? .name || cname(id)
                    },
                    isPlayer: id => !!room ? .players.some(p => p.actor === id),
                    canWearPack: practiceMode || benchmark ? null : id => (!!solo || room ? .format === "house") && !!room ? .players.some(p => p.actor === id && p.online !== false && !p.bot && !p.waiting),
                    hud: drawHud,
                    phone: !practiceMode && (freeRoam || room.format === "house") ? {
                        menu: openGameMenu,
                        roster: () => sharedRoamRoom() ? {
                            online: room.players.filter(p => p.online).length,
                            capacity: cast.length
                        } : null
                    } : null,
                    spatial: (a, d, race, yaw) => {
                        if (!race) liveChat.spatial(a, yaw, d);
                        speak.dataset.connected = String(!!voice && room ? .phase === "live");
                        voice ? .spatial(room.players, a, self, d, race, latestFrame ? .gardenCall ? .phase === "race" ? latestFrame.gardenCall.joined : [])
                    }
                });
                if (entering === flight) entering = null;
                if (generation !== rendererGeneration) {
                    loaded.dispose();
                    return
                }
                game = loaded;
                game.setActor(viewedActor());
                if (hotSeatScreen.active) game.pauseForHotSeat ? .();
                signalHouseReady();
                if (latestFrame) game.newFrame(latestFrame);
                solo ? .start()
            }).catch(err => {
                if (generation !== rendererGeneration) return;
                seriesUI.draw(null);
                loader.fail(err.message || "The 3D view could not start.", () => location.reload())
            })
        } else {
            game ? .setActor(viewedActor());
            signalHouseReady()
        }
        return
    }
    const lobbyOpening = $2("lobby").hidden;
    document.body.className = sharedRoamRoom() ? "in-lobby casting" : "in-lobby";
    $2("lobby").hidden = false;
    $2("playarea").hidden = true;
    $2("room-code").textContent = room.code;
    $2("room-visibility").textContent = room.adminOnly ? "Admin room" : room.visibility === "public" ? "Public room" : "Private room";
    $2("lobby-room-menu").hidden = !sharedRoamRoom();
    $2("lobby-player-count").textContent = room.players.filter(p => p.online).length + " / " + cast.length;
    $2("lobby-room-menu").setAttribute("aria-label", "Room menu");
    $2("lobby-room-menu").title = $2("lobby-player-count").textContent + " players online";
    $2("lobby").querySelector(".cast-keys").hidden = !sharedRoamRoom();
    $2("copy").hidden = sharedRoamRoom();
    $2("draft-title").textContent = room.phase === "live" ? "Choose your housemate" : room.phase === "draft" ? "Cast selection" : "House lobby";
    $2("draft-help").textContent = room.phase === "live" ? sharedRoamRoom() ? room.available.length + " available" : "Choose your contestant to enter the house." : room.phase === "draft" ? me.waiting ? "A selection is in progress. You can choose any remaining contestant when the clock ends." : "Choose in order of preference. Ties are drawn when the shared clock ends." : room.format === "circuit" ? "Rank your contestants. The host starts a 12-second draft, then everyone enters the house." : "Rank your favourites and invite friends. The host starts the 30-second selection clock.";
    $2("members").replaceChildren(...room.players.map(p => {
        const el = document.createElement("div");
        el.textContent = p.name + (p.id === self ? " (you)" : "");
        const role = document.createElement("small");
        role.textContent = " \xB7 " + (!p.online ? "away" : p.host ? "host" : p.ranked ? "picks ready" : "joined");
        el.append(role);
        return el
    }));
    $2("allow-ai").checked = room.ai !== false;
    $2("allow-ai").disabled = !me.host || room.phase !== "lobby";
    $2("ai-option").hidden = !room.competitive;
    $2("start").hidden = !me.host || room.phase !== "lobby";
    $2("rankwrap").hidden = room.phase === "live";
    if (lobbyOpening && sharedRoamRoom()) selectedHousemate = room.available[0] ? ? null;
    drawPicks();
    if (lobbyOpening && !touchDisplay()) $2("cast-list").querySelector('button[tabindex="0"]:not(:disabled)') ? .focus({
        preventScroll: true
    });
    updateClock()
}

function enterHouseAs(actor) {
    if (room ? .format !== "house" || room.phase !== "live" || !room.available.includes(actor)) return;
    if (socket ? .readyState !== WebSocket.OPEN) {
        notify("Reconnecting to your room\u2026");
        return
    }
    if ($dialog.open) close2();
    enterFromPlayGesture();
    send({
        t: "pick",
        actor
    })
}
$2("enter-cast").onclick = () => enterHouseAs(selectedHousemate);
$2("cast-list").addEventListener("focusin", e => {
    const tile2 = e.target.closest("button[data-actor]");
    if (sharedRoamRoom() && tile2 && !tile2.disabled && room.available.includes(tile2.dataset.actor) && selectedHousemate !== tile2.dataset.actor) {
        selectedHousemate = tile2.dataset.actor;
        drawPicks()
    }
});
$2("cast-list").addEventListener("keydown", e => {
    if (e.key !== "Enter" || !sharedRoamRoom() || e.target.dataset.actor !== selectedHousemate) return;
    e.preventDefault();
    if (!e.repeat) enterHouseAs(selectedHousemate)
});

function drawPicks() {
    if (!room || $2("lobby").hidden) return;
    $2("rank").replaceChildren(...picks.map(id => {
        const li = document.createElement("li");
        li.textContent = cname(id);
        return li
    }));
    if (!picks.length) $2("rank").textContent = "Select favourites from the cast.";
    const list = $2("cast-list");
    const social = room.format === "house" && room.phase === "live";
    $2("lobby").dataset.social = String(social);
    $2("lobby").dataset.roam = String(sharedRoamRoom());
    if (social && !room.available.includes(selectedHousemate)) selectedHousemate = null;
    const selected = social && people.get(selectedHousemate);
    $2("cast-preview").hidden = !selected;
    $2("enter-cast").hidden = !social;
    $2("enter-cast").disabled = !selected;
    if (social) {
        $2("draft-kit").textContent = sharedRoamRoom() ? "" : selected ? signatures[selected.id].detail : "";
        if (selected) {
            $2("cast-portrait").src = selected.portrait;
            $2("cast-name").textContent = selected.name;
            $2("cast-role").textContent = sharedRoamRoom() ? selected.role : signatures[selected.id].name
        }
    }
    if (!list.childElementCount)
        for (const c of cast) {
            const b = document.createElement("button"),
                img = document.createElement("img"),
                label3 = document.createElement("span"),
                n2 = document.createElement("b");
            b.dataset.actor = c.id;
            b.setAttribute("aria-label", c.name);
            img.src = c.portrait;
            img.alt = "";
            img.loading = "lazy";
            label3.textContent = c.name;
            b.title = room.format === "circuit" || room.format === "house" ? signatures[c.id].name + " \xB7 " + signatures[c.id].detail : kits[c.id].name + " \xB7 " + kits[c.id].move + " " + kits[c.id].weak;
            n2.hidden = true;
            b.append(img, label3, n2);
            list.append(b);
            b.onclick = () => {
                $2("draft-kit").textContent = room.format === "circuit" || room.format === "house" ? c.name + " \xB7 " + signatures[c.id].name + ". " + signatures[c.id].detail : c.name + " \xB7 " + kits[c.id].name + ". " + kits[c.id].move + " " + kits[c.id].weak;
                voice ? .unlock().catch(() => {});
                if (room.format === "house" && room.phase === "live") {
                    selectedHousemate = c.id;
                    drawPicks()
                } else if (room.phase === "live") {
                    enterFromPlayGesture();
                    send({
                        t: "pick",
                        actor: c.id
                    })
                } else {
                    picks = picks.includes(c.id) ? picks.filter(id => id !== c.id) : [...picks, c.id];
                    send({
                        t: "rank",
                        picks
                    });
                    drawPicks()
                }
            }
        }
    for (const b of list.children) {
        const id = b.dataset.actor,
            index = picks.indexOf(id);
        const chosen = social ? id === selectedHousemate : index >= 0;
        b.className = "contestant" + (chosen ? " chosen" : "");
        b.setAttribute("aria-pressed", String(chosen));
        b.disabled = room.phase === "live" && !room.available.includes(id) || room.phase === "draft" && room.players.find(p => p.id === self) ? .waiting;
        b.tabIndex = social && id !== (selectedHousemate ? ? room.available[0]) ? -1 : 0;
        if (sharedRoamRoom()) {
            const owner = room.players.find(p => p.actor === id);
            b.lastElementChild.hidden = !owner;
            b.lastElementChild.textContent = owner ? .name ? ? ""
        } else {
            b.lastElementChild.hidden = index < 0 || room.phase === "live";
            b.lastElementChild.textContent = index < 0 ? "" : index + 1
        }
    }
}

function viewedActor() {
    const id = room.players.find(p => p.id === self) ? .actor,
        match = room.match;
    return seasonUI.camera ? ? (!match || match.roster.some(p => p.id === id && p.status === "active") ? id : match.roster.find(p => p.status === "active") ? .id)
}

function signalHouseReady() {
    if (!quick && game && !loader.active && room ? .format === "house" && !ackedHouseReady && socket ? .readyState === 1 && room.players.find(p => p.id === self) ? .actor) {
        ackedHouseReady = true;
        send({
            t: "houseReady"
        })
    }
}

function updateClock() {
    if (room ? .match) {
        const seconds = Math.max(0, Math.ceil((room.match.until - Date.now() - clockSkew) / 1e3));
        $2("house-time").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
    }
    $2("clock").textContent = room ? .phase === "draft" ? Math.max(0, Math.ceil((room.until - Date.now() - clockSkew) / 1e3)) + "s" : ""
}
setInterval(updateClock, 250);
$2("allow-ai").onchange = e => send({
    t: "configure",
    ai: e.target.checked
});
$2("start").onclick = () => {
    enterFromPlayGesture();
    voice ? .unlock().catch(() => {});
    send({
        t: "start"
    })
};

function inviteDialog() {
    modal("<h2>Invite friends</h2><p>" + (remote ? "Friends can use the room code or open the invite link." : "This invite currently opens on this laptop. The internet invitation service is unavailable.") + '</p><label for="share-code">Room code</label><input id="share-code" readonly><button id="copy-code" class="secondary compact">Copy code</button><label for="invite">Invite link</label><input id="invite" readonly><button id="copy-link" class="primary wide">Copy link</button>');
    $2("invite").value = inviteUrl;
    $2("share-code").value = room.code;
    $2("copy-code").onclick = async () => {
        try {
            await navigator.clipboard.writeText(room.code);
            notify("Room code copied.")
        } catch {
            $2("share-code").select()
        }
    };
    $2("copy-link").onclick = async () => {
        try {
            await navigator.clipboard.writeText(inviteUrl);
            notify("Invite link copied.");
            close2()
        } catch {
            $2("invite").select()
        }
    }
}

function requestInvite() {
    invitePending = true;
    send({
        t: "invite"
    })
}
$2("copy").onclick = requestInvite;

function enterClimb(seat) {
    if (closing || !seat.actor || !seat.solo && (!seat.code || !seat.token)) return;
    const key = "ascent.garden";
    try {
        sessionStorage.setItem(key, JSON.stringify({ ...seat,
            expires: Date.now() + 9e4
        }))
    } catch {
        notify("Allow site storage to carry your contestant into the climb.");
        return
    }
    closing = true;
    reconnecting = false;
    clearTimeout(reconnectTimer);
    liveChat.reset();
    releaseKeys();
    voice ? .close();
    if (!solo) send({
        t: "leave"
    });
    tabStore.removeItem(sessionKey);
    if (document.pointerLockElement) document.exitPointerLock();
    if (window.bbGameKeys) window.bbGameKeys.departing = true;
    location.replace("/ascent?garden")
}

function leave() {
    hotSeatScreen.close();
    closing = true;
    reconnecting = false;
    clearTimeout(reconnectTimer);
    send({
        t: "leave"
    });
    tabStore.removeItem(sessionKey);
    voice ? .close();
    game ? .dispose();
    location.replace(room ? .adminOnly ? "/admin" : "/")
}
$2("leave-lobby").onclick = leave;
$2("load-return").addEventListener("click", event => {
    if (!practiceMode && !freeRoam && session) {
        event.preventDefault();
        leave()
    }
});

function playerSettings() {
    modal('<h2>Housemates</h2><div id="p-list"></div><button id="p-invite" class="primary wide">Invite friends</button><button id="p-leave" class="textbtn">Leave house</button>');
    for (const p of room.players) {
        const div = document.createElement("div");
        div.className = "rosterrow";
        const text2 = document.createElement("span");
        text2.textContent = p.name + (p.id === self ? " (you)" : "") + " \xB7 " + cname(p.actor);
        div.append(text2);
        if (p.id !== self) {
            const b = document.createElement("button");
            b.className = "secondary compact";
            const update = () => b.textContent = voice.muted.has(p.id) ? "Unmute" : "Mute";
            update();
            b.onclick = () => {
                if (voice.muted.has(p.id)) voice.muted.delete(p.id);
                else voice.muted.add(p.id);
                update()
            };
            div.append(b)
        }
        $2("p-list").append(div)
    }
    $2("p-invite").onclick = requestInvite;
    $2("p-leave").onclick = confirmLeave
}
$2("people").onclick = () => sharedRoamRoom() ? openGameMenu() : playerSettings();
$2("house-games").onclick = async () => {
    if (!room ? .adminOnly) return;
    await openHouseBoard()
};
async function openHouseBoard() {
    const {
        showHouseBoard
    } = await
    import ("https://bbgame.live/house-games-ui.js");
    if (!room || room.format !== "house" || room.activity) return;
    showHouseBoard(modal, room, room.players.find(p => p.id === self), message => {
        send(message);
        if (message.t === "chooseHouseGame") {
            close2()
        }
    }, dayVote);
    updatePickerReadiness()
}

function updatePickerReadiness() {
    const btn = $2("house-game-start");
    if (!btn || !$dialog.open || room ? .match) return;
    const waiting = room.players.filter(p => p.online && !p.houseReady);
    btn.disabled = waiting.length > 0;
    const status2 = $2("house-ready-status");
    if (status2) status2.textContent = waiting.length ? "Waiting for " + waiting.map(p => p.name).join(", ") + " to enter the house." : ""
}
var resultsDialog = $2("house-results");
resultsDialog.addEventListener("cancel", e => e.preventDefault());

function showHouseResults(activity) {
    if (!activity ? .results) {
        if (resultsDialog.open) resultsDialog.close();
        return
    }
    if (resultsDialog.open) return;
    closeReplies();
    close2();
    game ? .resetInput();
    voice ? .release();
    seasonUI.clear();
    const list = $2("house-result-list");
    list.replaceChildren(...activity.results.map(({
        id,
        score,
        rank
    }, i) => {
        const row = document.createElement("li");
        row.value = rank ? ? i + 1;
        const place = document.createElement("span"),
            name3 = document.createElement("span"),
            amount = document.createElement("strong");
        place.className = "place";
        place.textContent = String(row.value).padStart(2, "0");
        name3.className = "result-name";
        name3.textContent = cname(id);
        amount.textContent = score;
        const player = people.get(id),
            avatar = document.createElement(player ? "img" : "span");
        if (player) {
            avatar.src = player.portrait;
            avatar.alt = ""
        }
        row.append(place, avatar, name3, amount);
        return row
    }));
    resultsDialog.showModal()
}

function updateHudKeys() {
    $2("interact-key").textContent = shortcut("interact");
    $2("spar-key").textContent = shortcut("spar");
    $2("guard-key").textContent = shortcut("guard");
    $2("greet-key").textContent = shortcut("greet");
    for (const el of document.querySelectorAll("#reply-strip [data-choice]")) {
        const id = "choice" + el.dataset.choice;
        el.querySelector("kbd").textContent = shortcut(id);
        el.removeAttribute("aria-keyshortcuts")
    }
    const menu = $2("game-menu");
    menu.querySelector("kbd").textContent = settings.bindings.menu.length ? shortcut("menu") : "Esc"
}
updateHudKeys();

function drawHud(location2, a) {
    if (liveChat.active) a = null;
    if ($2("location").textContent !== location2) $2("location").textContent = location2;
    actionNow = a;
    const el = $2("interact");
    if (el.dataset.kind !== (a ? .kind ? ? "")) el.dataset.kind = a ? .kind ? ? "";
    if (el.hidden !== !a) el.hidden = !a;
    if (a) {
        const label3 = $2("interact-label"),
            context = $2("interact-context"),
            subject = a.context ? ? "";
        if (label3.textContent !== a.label || context.textContent !== subject) {
            label3.textContent = a.label;
            context.textContent = subject;
            el.setAttribute("aria-label", subject ? a.label + " \xB7 " + subject : a.label)
        }
    }
}

function setExpression(id) {
    send({
        t: "act",
        action: "expression",
        target: id
    })
}
window.addEventListener("keydown", e => {
    const face = faceForKey(e.code);
    if (!face || document.body.classList.contains("circuit-play") || !game || !$2("viewport").dataset.rigReady || $2("playarea").hidden || document.querySelector("dialog[open]") || reservedChord(e) || e.target.closest ? .("input,textarea,select,[contenteditable=true]")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) setExpression(face)
}, true);

function chooseExpression(selected) {
    modal('<h2>Expression</h2><div class="expression-grid" data-menu-nav></div>');
    const grid = document.querySelector(".expression-grid");
    for (const {
            id,
            label: label3,
            key
        } of facePresets) {
        const b = document.createElement("button");
        b.className = "secondary";
        b.textContent = label3;
        const hint = document.createElement("kbd");
        hint.textContent = shortcut("face" + key);
        b.append(hint);
        b.setAttribute("aria-pressed", String(id === selected));
        b.onclick = () => {
            setExpression(id);
            close2()
        };
        grid.append(b)
    }
    if (solo && params.get("model") !== "lucia") {
        const label3 = document.createElement("label");
        label3.textContent = "Housemate";
        const select = document.createElement("select");
        select.id = "expression-actor";
        for (const p of cast) select.add(new Option(p.name, p.id));
        select.value = solo.player.actor;
        select.onchange = () => {
            solo.chooseActor(select.value);
            redraw();
            game ? .showPortrait();
            close2()
        };
        label3.append(select);
        grid.before(label3)
    }(grid.querySelector("[aria-pressed=true]") ? ? grid.firstElementChild) ? .focus({
        preventScroll: true
    });
    const views = document.createElement("div");
    views.className = "portrait-angles";
    views.setAttribute("role", "group");
    views.setAttribute("aria-label", "Face camera");
    for (const [name3, angle] of [
            ["Front", 0],
            ["Three-quarter", 42],
            ["Profile", 86]
        ]) {
        const b = document.createElement("button");
        b.className = "textbtn";
        b.textContent = name3;
        b.onclick = () => {
            close2();
            game ? .showPortrait(angle)
        };
        views.append(b)
    }
    const studio = document.createElement("a");
    studio.className = "textbtn";
    studio.textContent = "Open cast studio";
    studio.href = "/cast-studio.html?actor=" + encodeURIComponent(solo ? .player.actor ? ? room ? .players ? .find(p => p.id === self) ? .actor ? ? cast[0].id);
    studio.target = "_blank";
    studio.rel = "noopener";
    grid.after(views);
    if (room ? .adminOnly) views.after(studio)
}
var speakingWith = null;
var replies = $2("reply-strip");
var moreReplies = $2("reply-more");
var returnCapture = false;

function closeReplies(resume = false) {
    if (!speakingWith) return;
    speakingWith = null;
    replies.hidden = true;
    $2("playarea").classList.remove("choosing-reply");
    const relock = returnCapture;
    returnCapture = false;
    if (!resume || document.querySelector("dialog[open]")) return;
    const viewport = $2("viewport");
    viewport.focus({
        preventScroll: true
    });
    if (relock && document.pointerLockElement !== viewport) {
        try {
            viewport.requestPointerLock ? .() ? .catch ? .(() => {})
        } catch {}
    }
}

function replyPage(extra) {
    const focused = replies.contains(document.activeElement) ? document.activeElement : null;
    moreReplies.setAttribute("aria-expanded", String(extra));
    moreReplies.setAttribute("aria-label", extra ? "Back to main replies" : "More replies");
    moreReplies.title = moreReplies.getAttribute("aria-label") + " (" + shortcut("choice4") + ")";
    $2("reply-page-label").textContent = extra ? "Back" : "More";
    for (const b of replies.querySelectorAll("[data-line]")) {
        const secondary = ["help", "quote", "nomination"].includes(b.dataset.line);
        b.hidden = secondary !== extra || b.dataset.line === "nomination" && !["scout", "love"].includes(speakingWith)
    }
    if (focused ? .hidden) moreReplies.focus({
        preventScroll: true
    })
}

function openReplies(id) {
    game ? .closeGreetings ? .();
    if (!id || speakingWith || !game || !settings.dialogue || seasonUI.state || document.querySelector("dialog[open]")) return;
    speakingWith = id;
    returnCapture = document.pointerLockElement === $2("viewport");
    replies.setAttribute("aria-label", "Reply to " + dialogueName(id));
    replyPage(false);
    replies.hidden = false;
    $2("playarea").classList.add("choosing-reply");
    $2("viewport").focus({
        preventScroll: true
    });
    if (returnCapture) game.releaseReplyCursor();
    game.listenTo(id);
    send({
        t: "talk",
        target: id,
        choice: "approach"
    })
}

function chooseReply(choice) {
    if (!speakingWith || !settings.dialogue) return;
    const target = speakingWith;
    closeReplies(true);
    game.listenTo(target, choice === "nomination");
    send({
        t: "talk",
        target,
        choice
    })
}
replies.onclick = e => {
    if (e.target.closest("#reply-more")) {
        replyPage(moreReplies.getAttribute("aria-expanded") !== "true");
        if (e.detail === 0) replies.querySelector("[data-line]:not([hidden])") ? .focus({
            preventScroll: true
        });
        return
    }
    const b = e.target.closest("[data-line]");
    if (b && !b.hidden) chooseReply(b.dataset.line)
};
window.addEventListener("keydown", e => {
    if (!speakingWith || e.repeat || reservedChord(e) || document.querySelector("dialog[open]")) return;
    if (matchesKey("choice4", e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        replyPage(moreReplies.getAttribute("aria-expanded") !== "true");
        return
    }
    const digit = choiceForKey(e.code);
    if (digit < 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const b = replies.querySelectorAll("[data-line]:not([hidden])")[digit];
    if (b) chooseReply(b.dataset.line)
}, true);
var hideCaption;

function showCaption(actor, text2, seconds, tag) {
    if (!settings.dialogue) return;
    const el = $2("house-caption"),
        name3 = dialogueName(actor);
    const selfActor = room ? .players.find(p => p.id === self) ? .actor;
    $2("caption-who").textContent = (actor === selfActor ? "You" : name3) + " \u2014";
    $2("caption-line").textContent = dialogueText(text2);
    $2("caption-line").lang = /[\u0900-\u097f]/.test(text2) ? "hi" : "en";
    const source = $2("caption-reference");
    source.hidden = !room ? .adminOnly || !["Show line", "Exit interview", "Post-show caption"].includes(tag);
    if (!source.hidden) source.href = "/hindi-dialogue-preview.html#" + actor;
    el.hidden = false;
    clearTimeout(hideCaption);
    hideCaption = setTimeout(() => {
        el.hidden = true
    }, Math.max(2e3, 1e3 * seconds + 220))
}

function heard(actor, line2, seq, audience, nextTake) {
    game ? .hear(actor, line2, seq, false, false, audience, nextTake)
}

function useAction(a) {
    if (!a || seasonUI.state) return;
    if (a.kind === "deathmatch") {
        const actor = room ? .players.find(p => p.id === self) ? .actor;
        if (!game || !actor) return;
        liveChat.end();
        closeReplies();
        close2();
        releaseKeys();
        voice ? .spatial(room.players, new Map, self, {});
        enterGardenArena(actor);
        return
    }
    if (a.kind === "climb-buzzer") {
        if (latestFrame ? .gardenCall ? .phase === "idle") send({
            t: "act",
            action: "buzz",
            target: "ascent"
        });
        return
    }
    if (a.kind === "choose-buzzer") {
        if (room ? .players.some(p => p.id === self && p.actor && p.online !== false) && latestFrame ? .gardenCall ? .phase === "idle") send({
            t: "act",
            action: "buzz",
            target: "garden-buzzer"
        });
        return
    }
    if (a.kind === "tv") {
        game ? .toggleTV();
        return
    }
    if (a.kind !== "talk") {
        send({
            t: "act",
            action: a.kind,
            target: a.target
        });
        return
    }
    if (!speakingWith && settings.dialogue) liveChat.interact(a.target, a.player)
}
$2("interact").onclick = () => useAction(actionNow);

function whoSpeaks() {
    if (!room) return;
    const ownLabel = $2("playarea").classList.contains("phone-house") && $2("speak").getAttribute("aria-pressed") === "true";
    $2("talking").textContent = room.players.filter(p => p.speaking && (p.id === self ? !ownLabel : (voice ? .peers.get(p.id) ? .gain || 0) > .01)).map(p => p.name + " speaking").join(" \xB7 ")
}
setInterval(() => {
    if (room ? .phase === "live") whoSpeaks()
}, 400);
var speak = $2("speak");

function updateTalkLabel(on) {
    speak.setAttribute("aria-pressed", String(on));
    speak.dataset.connected = String(!!voice && room ? .phase === "live");
    speak.textContent = on ? "Speaking\u2026" : settings.voiceMode === "toggle" ? "Toggle mic " : settings.voiceMode === "off" ? "Mic off " : "Hold to talk ";
    if (!on) {
        const key = document.createElement("kbd");
        key.textContent = shortcut("voice");
        speak.append(key)
    }
}

function pressTalk() {
    if (settings.voiceMode === "off" || room ? .phase !== "live") return;
    liveChat.pause(true);
    if (settings.voiceMode === "toggle" && voice ? .pressed) voice.release();
    else voice ? .press()
}

function endTalk() {
    liveChat.pause(false);
    if (settings.voiceMode !== "toggle") voice ? .release()
}
window.addEventListener("microphone-change", () => {
    voice ? .resetMicrophone();
    liveChat.end()
});
window.addEventListener("voice-mode-change", () => {
    if (settings.voiceMode === "off") voice ? .resetMicrophone();
    else voice ? .release();
    updateTalkLabel(false)
});
window.addEventListener("race-mic-down", pressTalk);
window.addEventListener("race-mic-up", endTalk);
var voiceKeys = new Set;
var talkHeld = false;

function releaseKeys() {
    releaseTalk();
    voiceKeys.clear();
    liveChat.pause(false);
    voice ? .release()
}
window.addEventListener("bindings-change", () => {
    releaseKeys();
    updateTalkLabel(false)
});
window.addEventListener("game-menu-open", releaseKeys);
updateTalkLabel(false);
var releaseTalk = holdButton(speak, () => {
    if (settings.voiceMode === "off" && $2("playarea").classList.contains("phone-house")) {
        openGameMenu("audio");
        return
    }
    talkHeld = true;
    if (!voiceKeys.size) pressTalk()
}, () => {
    if (!talkHeld) return;
    talkHeld = false;
    if (!voiceKeys.size) endTalk()
});
window.addEventListener("keydown", e => {
    if (matchesKey("voice", e.code) && !e.target.closest ? .("input,textarea,select,[contenteditable=true]") && !e.repeat && !reservedChord(e) && room ? .phase === "live" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        if (!voiceKeys.size && !talkHeld) pressTalk();
        voiceKeys.add(e.code)
    }
});
window.addEventListener("keyup", e => {
    if (voiceKeys.delete(e.code) && !voiceKeys.size && !talkHeld) endTalk()
});
window.addEventListener("blur", releaseKeys);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseKeys()
});
var soloNickname = "";
async function startFreeRoam() {
    if (!adminFormat) presence.show("solo");
    $2("entry").hidden = true;
    $2("playarea").hidden = false;
    loader.begin("Entering the house", "Free roam");
    $2("exit-roam").hidden = false;
    $2("people").hidden = $2("speak").hidden = true;
    document.body.className = "in-game solo";
    try {
        const {
            createFreeRoam
        } = await
        import ("./shared-MA66SNIR.js");
        let spot;
        if (params.get("back") === "game") {
            try {
                spot = JSON.parse(tabStore.getItem("bb20-house-spot"))
            } catch {}
        }
        solo = createFreeRoam(m => {
            latestFrame = m;
            game ? .newFrame(m)
        }, heard, spot, params.get("actor"), params.get("view"), updateGardenRace, enterClimb);
        window.addEventListener("pagehide", () => solo.stop());
        window.addEventListener("pageshow", event => {
            if (event.persisted && game) solo.start()
        });
        self = solo.player.id;
        soloNickname = friends.me ? .name || deviceStore.getItem("bb20-name") || "";
        room = {
            phase: "live",
            players: [solo.player]
        };
        redraw()
    } catch (err) {
        loader.fail(err.message || "The house could not open.", () => location.reload())
    }
}
$2("free-roam").onclick = event => {
    if (!touchDisplay() && !immersiveDisplay() || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || session || socket) return;
    event.preventDefault();
    if (freeRoam) return;
    freeRoam = true;
    history.pushState(null, "", $2("free-roam").href);
    enterFromPlayGesture();
    void startFreeRoam()
};
window.addEventListener("popstate", () => {
    if (new URL(location.href).searchParams.get("mode") === "roam" !== freeRoam) location.reload()
});
async function currentHouseHome() {
    if (location.pathname !== "/" || location.search || session) return null;
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    if (!local && !location.hostname.endsWith(".trycloudflare.com")) return null;
    try {
        const options = {
            cache: "no-store",
            signal: AbortSignal.timeout(2200)
        };
        const health = await fetch("/health", options);
        if (!health.ok || Number(health.headers.get("X-House-Protocol")) >= 33) return null;
        const record = await (await fetch("/house-host.json", options)).json();
        if (record.protocol !== 33) return null;
        const host = new URL(local ? record.local : record.public);
        if (local ? host.protocol !== "http:" || host.hostname !== "127.0.0.1" : host.protocol !== "https:" || !host.hostname.endsWith(".trycloudflare.com")) return null;
        return host.origin !== location.origin ? host.origin : null
    } catch {
        return null
    }
}
try {
    if (tabStore.getItem("bb20-quick-timeout")) {
        const why = tabStore.getItem("bb20-quick-timeout");
        tabStore.removeItem("bb20-quick-timeout");
        notify(why === "idle" ? "You left Quick Match due to inactivity." : why === "load-timeout" ? "Your game took too long to load. You can join another match." : "Quick Match ended. You can search again.")
    }
} catch {}
if (!adminFormat && !practiceMode && params.get("via") !== "admin") observeActivity(currentScreen, freeRoam ? "/updating?mode=roam" : "/updating");
var [latestHome] = await Promise.all([currentHouseHome(), !practiceMode && !adminFormat ? friends.mount() : null]);
if (latestHome) location.replace(latestHome);
else if (!session && !freeRoam && !practiceMode && !adminFormat) presence.show("menu");
$2("quick-play").hidden = !!adminFormat;
for (const id of ["quick-play", "browse", "create", "join"]) $2(id).disabled = false;
if (practiceMode) {
    const {
        openPractice
    } = await
    import ("https://bbgame.live/mini-game/player.js");
    practice2 = openPractice(params, {
        loading(name3, route, back2, key, map, solo2) {
            loader.begin(name3, "Minigame practice", route, back2);
            loader.brief(key, {
                map
            }, solo2)
        },
        init(packet) {
            self = packet.player;
            room = packet.lobby;
            latestFrame = packet.frame;
            seasonUI.update(packet.state);
            redraw()
        },
        state: s => seasonUI.update(s),
        frame(packet) {
            latestFrame = packet;
            game ? .newFrame(packet)
        },
        stop() {
            close2();
            retireRenderer();
            loader.finish();
            seasonUI.clear();
            game ? .dispose();
            game = null;
            gameLoad = null
        }
    })
} else if (freeRoam && !latestHome) {
    await startFreeRoam()
} else if (session) {
    voice = makeVoice();
    connect({
        t: "hello",
        resume: session.token,
        code: session.code,
        name: session.name
    });
    window.addEventListener("pointerdown", () => voice ? .unlock().catch(() => {}), {
        once: true
    })
} else if (params.has("house")) entryForm(false, params.get("house"));
else if (adminFormat || params.get("mode") === "create") void $2("create").onclick();
else if (!touchDisplay()) $2("browse").focus({
    preventScroll: true
});
if (!practiceMode && !freeRoam && !adminFormat) {
    const welcome = !session && !latestHome && !location.hash && !["house", "invite", "mode", "via", "room"].some(k => params.has(k));
    mountTitleScreen({
        modal,
        close: close2,
        browseRooms,
        controls,
        friends,
        welcome
    });
    if (!session && !location.search && location.hash === "#signin") {
        history.replaceState(history.state, "", location.pathname);
        friends.open("profile")
    }
}

function currentScreen() {
    if (room ? .adminOnly) return null;
    const panel = $dialog.open ? $dialog.dataset.screen : "";
    if (panel === "chat" || panel === "leaderboard") return panel;
    if (panel === "friends") return "social";
    if (panel === "game-settings") return "settings";
    if (panel === "closet-picker") return "wardrobe";
    if (panel === "quick" || matchmaking.active) return "queue";
    if (loader.active || freeRoam && !game) return "loading";
    if (hotSeatScreen.active) return seasonUI.state ? .spectating ? "spectate" : "hotseat";
    if (quick ? .ceremony || seasonUI.state ? .kind === "results") return "results";
    if (seasonUI.state ? .kind !== "house" && seasonUI.state ? .circuit) {
        const s = seasonUI.state;
        if (s.spectating || s.roster ? .some(p => p.id === s.me ? .id && !p.playing)) return "spectate";
        return s.circuit.key || "match"
    }
    if (quick ? .key) return quick.key === "hot-seat" ? "hotseat" : quick.key;
    if (liveChat.active || speakingWith) return "dialogue";
    if (freeRoam) return "solo";
    if (room ? .phase === "live" && room.players.some(p => p.id === self && p.actor)) return "house";
    if (room || panel === "room-entry" || panel === "room-from-browser" || $dialog.open && $2("rooms-list")) return "rooms";
    return "home"
}