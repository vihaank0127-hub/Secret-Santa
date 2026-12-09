/**
 * End-to-end API check for the whole Secret Santa journey.
 *
 *   npm run build && npm run start -- -p 3111   (then, in another shell)
 *   BASE=http://127.0.0.1:3111 node scripts/e2e-check.mjs
 *
 * It asserts the product rules: secure tokens, duplicate-name guard, draw
 * invariants (nobody draws themselves, everyone gives once, everyone receives
 * once, draw happens once), list locking, and the privacy walls around
 * assignments and wishlists.
 */
const BASE = process.env.BASE ?? "http://127.0.0.1:3111";
const results = [];
const assert = (label, condition, extra = "") => {
  results.push(`${condition ? "PASS" : "FAIL"} :: ${label}${extra ? ` :: ${extra}` : ""}`);
  if (!condition) process.exitCode = 1;
};

async function call(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

const health = await call("/api/health");
assert("health reports ok", health.json?.ok === true && health.json.data.status === "ok");
assert("health reports storage honestly", health.json?.data?.storage?.persistent === false, JSON.stringify(health.json?.data?.storage));

// ---------- create ----------
const created = await call("/api/groups", {
  method: "POST",
  body: JSON.stringify({
    organiserName: "Amara Okafor",
    groupName: "The Office Secret Santa",
    eventLocal: "2027-12-24T19:00",
    timezone: "Europe/Berlin",
    location: "Marta's kitchen",
  }),
});
assert("create group 201", created.status === 201, JSON.stringify(created.json?.error ?? ""));
const g = created.json?.data;
const organiserToken = g?.organiserToken;
const code = g?.group?.code;
assert("group code + tokens generated", Boolean(code && organiserToken && g.organiserUrl.startsWith("/organiser/")));
assert("event instant converted from Europe/Berlin (19:00 -> 18:00Z)", g?.group?.eventAt === "2027-12-24T18:00:00.000Z", g?.group?.eventAt);
assert("invite url derived from code", g?.inviteUrl === `/join/${code}`);

const bad = await call("/api/groups", {
  method: "POST",
  body: JSON.stringify({ organiserName: "A", groupName: "", eventLocal: "nope", timezone: "Mars/Olympus" }),
});
assert("invalid create rejected", bad.status === 422, JSON.stringify(bad.json?.error));

// ---------- public group + join ----------
const pub = await call(`/api/groups/${code}`);
assert("public group readable", pub.status === 200 && pub.json.data.name === "The Office Secret Santa");
assert("public group leaks no organiser token", JSON.stringify(pub.json.data).indexOf(organiserToken) === -1);

const names = ["Marta", "Jonas", "Priya", "Tomás", "Elin"];
const tokens = [];
for (const name of names) {
  const joined = await call(`/api/groups/${code}/participants`, { method: "POST", body: JSON.stringify({ name }) });
  assert(`join as ${name}`, joined.status === 201 && Boolean(joined.json?.data?.participantToken));
  tokens.push(joined.json?.data?.participantToken);
}

const dup = await call(`/api/groups/${code}/participants`, { method: "POST", body: JSON.stringify({ name: "  MARTA " }) });
assert("duplicate name blocked", dup.status === 409 && dup.json?.error?.code === "duplicate_name", JSON.stringify(dup.json?.error));
assert("join unknown group 404", (await call("/api/groups/NOPE-00000/participants", { method: "POST", body: JSON.stringify({ name: "Ghost" }) })).status === 404);

// ---------- organiser view before draw ----------
const orgBefore = await call(`/api/organiser/${organiserToken}`);
assert("organiser view 200", orgBefore.status === 200);
assert("organiser sees 5 guests", orgBefore.json?.data?.participants?.length === 5);
assert("host-only organiser has no player entry", orgBefore.json?.data?.player === null && orgBefore.json?.data?.group?.organiserPlays === false);
assert(
  "organiser view carries no assignment/wishlist data",
  !JSON.stringify(orgBefore.json.data).match(/receiv|giver|assignment|wishlist/i),
);

// draw blocked with a single guest
const solo = await call("/api/groups", {
  method: "POST",
  body: JSON.stringify({ organiserName: "Solo", groupName: "Tiny", eventLocal: "2027-12-20T18:00", timezone: "UTC" }),
});
const soloToken = solo.json.data.organiserToken;
await call(`/api/groups/${solo.json.data.group.code}/participants`, { method: "POST", body: JSON.stringify({ name: "Only Me" }) });
const tooFew = await call(`/api/organiser/${soloToken}/draw`, { method: "POST" });
assert("draw blocked below two guests", tooFew.status === 409 && tooFew.json?.error?.code === "not_enough_participants");

const beforeDraw = await call(`/api/participant/${tokens[0]}`);
assert("no reveal before the draw", beforeDraw.status === 200 && beforeDraw.json.data.reveal === null && beforeDraw.json.data.drawn === false);
const earlyReveal = await call(`/api/participant/${tokens[0]}/reveal`, { method: "POST" });
assert("reveal blocked before the draw", earlyReveal.status === 409 && earlyReveal.json?.error?.code === "not_drawn_yet");

// ---------- remove before draw ----------
const victim = orgBefore.json.data.participants[4];
const removed = await call(`/api/organiser/${organiserToken}/participants/${victim.id}`, { method: "DELETE" });
assert("remove participant before draw", removed.status === 200 && removed.json.data.participants.length === 4);

// ---------- draw ----------
const draw = await call(`/api/organiser/${organiserToken}/draw`, { method: "POST" });
assert("draw succeeds", draw.status === 200, JSON.stringify(draw.json?.error ?? ""));
assert("draw response hides assignments", !JSON.stringify(draw.json.data).match(/receiverId|giverId|recipientName/i));
assert("draw returns names only for the animation", Array.isArray(draw.json.data.shuffle) && draw.json.data.shuffle.every((n) => typeof n === "string"));
assert("group marked drawn", draw.json.data.view.drawn === true);
assert("draw happens only once", (await call(`/api/organiser/${organiserToken}/draw`, { method: "POST" })).json?.error?.code === "already_drawn");
const joinAfter = await call(`/api/groups/${code}/participants`, { method: "POST", body: JSON.stringify({ name: "Latecomer" }) });
assert("joining closes after the draw", joinAfter.status === 409 && joinAfter.json?.error?.code === "draw_started");
const removeAfter = await call(`/api/organiser/${organiserToken}/participants/${orgBefore.json.data.participants[0].id}`, { method: "DELETE" });
assert("guest list locked after the draw", removeAfter.status === 409 && removeAfter.json?.error?.code === "draw_locked");

// ---------- reveals ----------
const pairs = [];
for (let i = 0; i < 4; i += 1) {
  const r = await call(`/api/participant/${tokens[i]}/reveal`, { method: "POST" });
  assert(`reveal #${i + 1}`, r.status === 200 && Boolean(r.json.data.reveal?.recipientName));
  pairs.push([names[i], r.json.data.reveal.recipientName]);
}
assert("every giver unique", new Set(pairs.map((p) => p[0])).size === pairs.length, JSON.stringify(pairs));
assert("every receiver unique", new Set(pairs.map((p) => p[1])).size === pairs.length, JSON.stringify(pairs));
assert("nobody drew themselves", pairs.every(([a, b]) => a !== b), JSON.stringify(pairs));
assert("removed guest excluded from the draw", !pairs.flat().includes("Elin"), JSON.stringify(pairs));
assert("removed participant token is dead", (await call(`/api/participant/${tokens[4]}`)).status === 404);

const revisit = await call(`/api/participant/${tokens[0]}`);
assert("reveal persists on revisit", revisit.json.data.reveal?.recipientName === pairs[0][1] && revisit.json.data.revealed === true);
const other = await call(`/api/participant/${tokens[1]}`);
assert("each participant sees only their own match", other.json.data.reveal.recipientName === pairs[1][1] && other.json.data.you.name === names[1]);

// ---------- wishlists ----------
const wish = await call(`/api/participant/${tokens[2]}/wishlist`, {
  method: "POST",
  body: JSON.stringify({ title: "A good pepper mill", note: "Brass or wood", url: "https://example.com/mill" }),
});
assert("add wishlist item", wish.status === 201 && wish.json.data.wishlist.length === 1);
const itemId = wish.json.data.wishlist[0].id;
const badWish = await call(`/api/participant/${tokens[2]}/wishlist`, {
  method: "POST",
  body: JSON.stringify({ title: "x", url: "javascript:alert(1)" }),
});
assert("invalid wishlist item rejected", badWish.status === 422, JSON.stringify(badWish.json?.error));
const updated = await call(`/api/participant/${tokens[2]}/wishlist/${itemId}`, {
  method: "PATCH",
  body: JSON.stringify({ title: "A great pepper mill", note: "", url: "" }),
});
assert("edit wishlist item", updated.status === 200 && updated.json.data.wishlist[0].title === "A great pepper mill");
assert("cannot edit someone else's item", (await call(`/api/participant/${tokens[0]}/wishlist/${itemId}`, { method: "PATCH", body: JSON.stringify({ title: "hacked" }) })).status === 404);

const santaOfPriya = pairs.find(([, receiver]) => receiver === names[2])?.[0];
const santaIndex = names.indexOf(santaOfPriya);
const santaView = await call(`/api/participant/${tokens[santaIndex]}`);
assert("assigned santa sees the wishlist", santaView.json.data.reveal?.recipientName === names[2] && santaView.json.data.reveal.wishlist.length === 1, santaOfPriya);
const bystander = [0, 1, 3].find((i) => i !== santaIndex);
const bystanderView = await call(`/api/participant/${tokens[bystander]}`);
assert("nobody else sees that wishlist", bystanderView.json.data.reveal.wishlist.length === 0);
assert("organiser cannot see wishlists", !JSON.stringify((await call(`/api/organiser/${organiserToken}`)).json.data).match(/pepper mill/i));
assert("delete wishlist item", (await call(`/api/participant/${tokens[2]}/wishlist/${itemId}`, { method: "DELETE" })).json.data.wishlist.length === 0);

// ---------- organiser plays too ----------
const playGroup = await call("/api/groups", {
  method: "POST",
  body: JSON.stringify({
    organiserName: "Organiser Amy",
    groupName: "Amy's Family Draw",
    eventLocal: "2027-12-25T12:00",
    timezone: "Europe/London",
    organiserPlays: true,
  }),
});
assert("organiser-play group created with a player link", playGroup.status === 201 && Boolean(playGroup.json.data.player?.token), JSON.stringify(playGroup.json?.error ?? ""));
assert("organiser counts as the first guest", playGroup.json.data.group.participantCount === 1 && playGroup.json.data.group.organiserPlays === true);
const playCode = playGroup.json.data.group.code;
const amyToken = playGroup.json.data.organiserToken;
const amyPlayerToken = playGroup.json.data.player.token;

const ben = await call(`/api/groups/${playCode}/participants`, { method: "POST", body: JSON.stringify({ name: "Ben" }) });
assert("guest joins an organiser-play group", ben.status === 201);
const dupAmy = await call(`/api/groups/${playCode}/participants`, { method: "POST", body: JSON.stringify({ name: "organiser amy" }) });
assert("cannot join with the organiser's name", dupAmy.status === 409 && dupAmy.json?.error?.code === "duplicate_name");

const orgPlay = await call(`/api/organiser/${amyToken}`);
assert("organiser view carries their player entry", orgPlay.json.data.player?.name === "Organiser Amy" && orgPlay.json.data.player?.token === amyPlayerToken);
assert("organiser listed among guests", orgPlay.json.data.participants.some((p) => p.name === "Organiser Amy") && orgPlay.json.data.participants.length === 2);
const amyRow = orgPlay.json.data.participants.find((p) => p.name === "Organiser Amy");
const removeAmy = await call(`/api/organiser/${amyToken}/participants/${amyRow.id}`, { method: "DELETE" });
assert("organiser cannot be removed from their own group", removeAmy.status === 409 && removeAmy.json?.error?.code === "organiser_is_player");

const playDraw = await call(`/api/organiser/${amyToken}/draw`, { method: "POST" });
assert("two-person draw (organiser + guest) works", playDraw.status === 200, JSON.stringify(playDraw.json?.error ?? ""));
const amyReveal = await call(`/api/participant/${amyPlayerToken}/reveal`, { method: "POST" });
assert("organiser reveals via player link only", amyReveal.status === 200 && amyReveal.json.data.reveal.recipientName === "Ben");
const benReveal = await call(`/api/participant/${ben.json.data.participantToken}/reveal`, { method: "POST" });
assert("guest draws the organiser in return", benReveal.json.data.reveal.recipientName === "Organiser Amy");
const orgAfter = await call(`/api/organiser/${amyToken}`);
assert("organiser view still hides every pairing", !JSON.stringify(orgAfter.json.data).match(/recipientName/));

// ---------- auth ----------
assert("unknown organiser token 404", (await call("/api/organiser/not-a-token")).status === 404);
assert("unknown participant token 404", (await call("/api/participant/not-a-token")).status === 404);

// ---------- pages ----------
for (const path of ["/", "/create", "/join", `/join/${code}`, `/organiser/${organiserToken}`, `/s/${tokens[0]}`, "/definitely-missing"]) {
  const res = await fetch(`${BASE}${path}`);
  assert(`page ${path} responds`, res.status === 200 || res.status === 404, `status ${res.status}`);
}

const homeHtml = await (await fetch(`${BASE}/`)).text();
assert("landing headline + subtitle present", homeHtml.includes("Secret") && homeHtml.includes("A little mystery. A lot of Christmas magic."));
const orgHtml = await (await fetch(`${BASE}/organiser/${organiserToken}`)).text();
// The organiser does see guest *names* (that's the guest list) — what must never
// appear is any pairing data or wishlist content.
assert(
  "organiser page carries no pairing or wishlist data",
  !/receiverId|giverId|recipientName|assignments|pepper mill/i.test(orgHtml),
);
assert("organiser page never claims who bought for whom", !orgHtml.includes("buying for"));
const partHtml = await (await fetch(`${BASE}/s/${tokens[0]}`)).text();
assert("participant page shows only their own match", partHtml.includes(pairs[0][1]) && !partHtml.includes(pairs[1][1]));
const joinHtml = await (await fetch(`${BASE}/join/${code}`)).text();
assert("join page closes after the draw", joinHtml.includes("already drawn"));

console.log(results.join("\n"));
console.log(`\n${results.filter((r) => r.startsWith("PASS")).length}/${results.length} checks passed`);
