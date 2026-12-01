const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

class FakeElement {
  constructor(tag = "div") { this.tagName = tag.toUpperCase(); this.children = []; this.listeners = {}; this.value = ""; this.hidden = false; this.className = ""; this.dataset = {}; this.textContent = ""; }
  append(...nodes) { for (const node of nodes) { this.children.push(node); if (this.tagName === "SELECT" && !this.value && node.value) this.value = node.value; } }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  addEventListener(type, callback) { this.listeners[type] = callback; }
}
function loadApi() {
  const elements = new Map();
  const defaults = { platformOne: "pc", platformTwo: "playstation", crossplayMode: "casual", minecraftEdition: "bedrock" };
  const document = {
    getElementById(id) {
      if (!elements.has(id)) { const el = new FakeElement(id.includes("Game") || id.includes("platform") || id.includes("Mode") || id.includes("Edition") ? "select" : "div"); el.value = defaults[id] || ""; elements.set(id, el); }
      return elements.get(id);
    },
    createElement(tag) { return new FakeElement(tag); }
  };
  const window = {};
  vm.runInNewContext(fs.readFileSync("crossplay.js", "utf8"), { window, document, console, URLSearchParams, URL });
  return window.VizSagaCrossplay;
}
const api = loadApi();
const get = (game, a, b, mode = "casual", edition = "bedrock") => api.getStatus(api.games.find(g => g.id === game), a, b, mode, edition);

test("ten publisher-sourced game records are available", () => {
  assert.equal(api.games.length, 10);
  assert.ok(api.games.every(g => g.source.startsWith("https://")));
  assert.ok(api.games.find(g => g.id === "apex-legends").platforms.includes("switch2"));
  assert.ok(!api.games.find(g => g.id === "apex-legends").platforms.includes("switch"));
});
test("full crossplay titles allow supported platform pairs", () => {
  for (const [game, a, b] of [["fortnite","pc","playstation"],["rocket-league","pc","xbox"],["fall-guys","switch","playstation"],["helldivers-2","pc","xbox"],["sea-of-thieves","pc","playstation"]]) assert.equal(get(game,a,b).ok, true, game);
});
test("VALORANT separates PC and console but links the two console families", () => {
  assert.equal(get("valorant","pc","playstation").ok, false);
  assert.equal(get("valorant","playstation","xbox").ok, true);
});
test("Minecraft Java and Bedrock edition rules are distinguished", () => {
  assert.equal(get("minecraft","pc","mobile","casual","bedrock").ok, true);
  assert.equal(get("minecraft","pc","playstation","casual","java").ok, false);
  assert.equal(get("minecraft","pc","pc","casual","java").ok, true);
});
test("Apex and Destiny disclose mixed PC-console matchmaking behavior", () => {
  assert.match(get("apex-legends","pc","xbox").body, /PC matchmaking/);
  assert.match(get("destiny-2","pc","playstation","ranked").body, /PC matchmaking pool/);
});
test("Marvel Rivals ranked restrictions differ from casual crossplay", () => {
  assert.equal(get("marvel-rivals","pc","playstation","casual").ok, true);
  assert.equal(get("marvel-rivals","pc","playstation","ranked").ok, false);
  assert.equal(get("marvel-rivals","playstation","xbox","ranked").ok, true);
});
test("unsupported platform combinations never return a false positive", () => {
  assert.equal(get("valorant","mobile","xbox").ok, false);
  assert.equal(get("fortnite","pc","pc").ok, true);
  assert.equal(get("apex-legends","pc","switch").ok, false);
  assert.equal(get("apex-legends","pc","switch2").ok, true);
});
