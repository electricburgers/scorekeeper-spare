// v23.105 — a team can be marked "No answer" from the name menu on a question row.
"use strict";
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { loadAppWindow, evalIn } = require("./helpers/load-app");

describe("no answer", () => {
  let window;
  before(async () => {
    window = await loadAppWindow();
    evalIn(window, `gameState = migrateState(JSON.parse(SAMPLE_GAME_JSON)); gameState.gameStarted = true; renderAll();`);
  });
  after(() => window.close());

  it("Q1-4: scores 0, counts as a response, and a real score replaces it", () => {
    const out = JSON.parse(evalIn(window, `(function(){
      const q = gameState.rounds[0].questions[0]; delete q[0];
      const total0 = grandTotal(0), n0 = questionResponseCount(0, 0);
      toggleNoAnswer(0, 0, 0);
      const set = { entry: JSON.stringify(q[0]), total: grandTotal(0), n: questionResponseCount(0, 0) };
      const free = roundWagers(0).find((w) => !usedW(0, 0).some((u) => u.wager === w));
      cycleW(0, 0, 0, free);
      const replaced = JSON.stringify(q[0]);
      toggleNoAnswer(0, 0, 0); toggleNoAnswer(0, 0, 0);
      const cleared = q[0] === undefined;
      return JSON.stringify({ total0, n0, set, replaced, cleared, free });})()`));
    assert.equal(out.set.entry, '{"noAnswer":true}');
    assert.equal(out.set.total, out.total0);
    assert.equal(out.set.n, out.n0 + 1);
    assert.equal(out.replaced, JSON.stringify({ wager: out.free, correct: true }));
    assert.ok(out.cleared);
  });

  it("bonus: stored as 0 plus a flag; scoring a number removes the flag", () => {
    const out = JSON.parse(evalIn(window, `(function(){
      const r = gameState.rounds[0]; delete r.bonus[1];
      toggleNoAnswerBonus(0, 1);
      const set = r.bonus[1] === 0 && r.bonusNone[1] === true;
      setB(0, 1, 3);
      return JSON.stringify({ set, after: r.bonus[1], flag: r.bonusNone[1] === undefined });})()`));
    assert.ok(out.set);
    assert.equal(out.after, 3);
    assert.ok(out.flag);
  });

  it("wager question: a no-answer entry scores 0 and counts for the unlock gate", () => {
    const out = JSON.parse(evalIn(window, `(function(){
      const store = wagerStore("halftime"); delete store[2];
      const before = grandTotal(2);
      toggleNoAnswerSpecial("halftime", 2);
      const set = JSON.stringify(store[2]);
      const same = grandTotal(2) === before;
      setHW(2, 4);
      return JSON.stringify({ set, same, wager: store[2].wager, flag: store[2].noAnswer === undefined });})()`));
    assert.equal(out.set, '{"noAnswer":true}');
    assert.ok(out.same);
    assert.equal(out.wager, 4);
    assert.ok(out.flag);
  });

  it("the name button opens a menu with Team Report and No answer", () => {
    const html = evalIn(window, `(function(){ toggleTaMenu("q-0-1-0"); const h = document.getElementById("mainContent").innerHTML; taMenuKey = null; renderAll(); return h; })()`);
    assert.match(html, /class="sr-menu ta-menu"/);
    assert.match(html, /Team Report<\/button>/);
    assert.match(html, />No answer/);
  });
});
