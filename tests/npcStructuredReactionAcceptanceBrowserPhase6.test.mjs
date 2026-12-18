import assert from "node:assert/strict";
import test from "node:test";

import { createPseudoNpcReactionCandidateInvoker } from "../src/npcReactionCandidateUpstream.mjs";
import {
  assertPrivateFailureSource,
  assertPrivateProjectionAbsent,
  assertPrivateProjectionSource,
  assertPrivacySafe,
  browserPublicationOrder,
  createPrivateFailureEvidence,
  createDeferred,
  settleMicrotasks,
  submitBrowserQuestion,
  withBrowserApp
} from "./helpers/npcStructuredReactionAcceptanceHarness.mjs";

for (const [id, consumerEnabled] of [["ACC-013", false], ["ACC-014", true]]) {
  test(`${id} actual Browser preserves two-question Player-before-NPC order with consumer ${consumerEnabled ? "on" : "off"}`, async () => {
    await withBrowserApp(consumerEnabled, async ({ browser, transport }) => {
      await submitBrowserQuestion(browser, "npc1", "Browser question A?");
      assert.equal(browser.elements.questionInput.value, "");
      assert.deepEqual(browserPublicationOrder(browser), ["player", "npc"]);
      assert.equal(browser.elements.askButton.textContent, "質問する");

      await submitBrowserQuestion(browser, "npc2", "Browser question B?");
      assert.equal(browser.elements.questionInput.value, "");
      assert.deepEqual(browserPublicationOrder(browser), ["player", "npc", "player", "npc"]);
      assert.equal(browser.elements.askButton.textContent, "質問する");
      assert.equal(browser.elements.logList.querySelectorAll("[data-publication-id]").length, 2);
      const replies = browser.elements.logList.querySelectorAll("[data-npc-publication-id]");
      assert.deepEqual(replies.map((card) => findNode(card, (node) => node.className === "speaker")?.textContent), ["桐生一馬", "真島吾朗"]);
      assert.deepEqual(replies.map((card) => findNode(card, (node) => node.className === "avatar")?.textContent), ["桐", "真"]);
      assert.equal(transport.candidateCalls, 2);
      assert.match(browser.elements.statusLine.textContent, /1日目・昼の議論/);
      assertPrivacySafe(nodeText(browser.elements.logList));
    });
  });
}

test("ACC-015 actual Browser duplicate submit is rejected by the busy gate without duplicate effects", async () => {
  await withBrowserApp(true, async ({ browser, transport }) => {
    browser.elements.targetSelect.value = "npc1";
    browser.elements.questionInput.value = "Duplicate submit?";
    const submit = browser.elements.askForm.listeners.get("submit");
    const first = submit({ preventDefault() {} });
    const second = submit({ preventDefault() {} });
    const results = await Promise.allSettled([first, second]);
    assert.equal(results.filter((entry) => entry.status === "fulfilled").length, 1);
    assert.equal(results.filter((entry) => entry.status === "rejected").length, 1);
    assert.equal(transport.candidateCalls, 1);
    assert.equal(browser.elements.logList.querySelectorAll("[data-publication-id]").length, 1);
    assert.equal(browser.elements.logList.querySelectorAll("[data-npc-publication-id]").length, 1);
    assert.deepEqual(browserPublicationOrder(browser), ["player", "npc"]);
    assert.equal(browser.elements.askButton.disabled, false);
  });
});

test("ACC-016 actual Browser New Game invalidates a pending old Provider and isolates its late result", async () => {
  const started = createDeferred();
  const release = createDeferred();
  const lateReturned = createDeferred();
  const pseudo = createPseudoNpcReactionCandidateInvoker();
  const candidateSessionIds = [];
  let invocations = 0;
  await withBrowserApp(true, async ({ browser, transport }) => {
    const pending = submitBrowserQuestion(browser, "npc1", "Old pending session?");
    await started.promise;
    assert.equal(transport.candidateCalls, 1);

    browser.elements.newGameButton.listeners.get("click")();
    await settleMicrotasks();
    assert.equal(browser.elements.logList.querySelectorAll("[data-publication-id]").length, 0);
    assert.equal(browser.elements.logList.querySelectorAll("[data-npc-publication-id]").length, 0);
    assert.equal(browser.elements.developerPanel.children.length, 0);

    release.resolve();
    await lateReturned.promise;
    await Promise.allSettled([pending]);
    await settleMicrotasks();
    assert.equal(browser.elements.logList.querySelectorAll("[data-publication-id]").length, 0);
    assert.equal(browser.elements.logList.querySelectorAll("[data-npc-publication-id]").length, 0);
    assert.equal(nodeText(browser.elements.developerPanel).includes("Old pending session?"), false);
    assert.equal(browser.elements.askButton.textContent, "質問する");

    await submitBrowserQuestion(browser, "npc1", "Fresh session?");
    assert.equal(browser.elements.logList.querySelectorAll("[data-publication-id]").length, 1);
    assert.equal(browser.elements.logList.querySelectorAll("[data-npc-publication-id]").length, 1);
    assert.equal(transport.candidateCalls, 2);
    assert.equal(candidateSessionIds.length, 2);
    assert.equal(typeof candidateSessionIds[0], "string");
    assert.equal(typeof candidateSessionIds[1], "string");
    assert.notEqual(candidateSessionIds[0], candidateSessionIds[1]);
    assert.deepEqual(browserPublicationOrder(browser), ["player", "npc"]);
  }, {
    invokeProvider: async (request, options) => {
      invocations += 1;
      candidateSessionIds.push(request.gameSessionId);
      if (invocations === 1) {
        started.resolve();
        await release.promise;
        lateReturned.resolve();
      }
      return pseudo(request, options);
    }
  });
});

test("ACC-017 actual Browser keeps normal output clean and exposes only redacted structured observations", async () => {
  const failureEvidence = createPrivateFailureEvidence("BROWSER");
  let privateProjectionEvidence;
  assertPrivateFailureSource(failureEvidence);

  await withBrowserApp(true, async ({ browser, transport }) => {
    await submitBrowserQuestion(browser, "npc1", "Observation question?" );
    assert.equal(transport.candidateCalls, 1);
    assert.ok(privateProjectionEvidence);
    assert.equal(browser.elements.developerPanel.children.length, 0);
    assert.equal(nodeText(browser.elements.logList).includes("登場人物の構造化応答記録"), false);
    const normalOutput = nodeText(browser.elements.logList);
    assertPrivacySafe(normalOutput, Object.values(failureEvidence.markers));
    assertPrivateProjectionAbsent(normalOutput, privateProjectionEvidence);

    browser.elements.devModeToggle.listeners.get("click")();
    assert.equal(browser.elements.developerPanel.hidden, false);
    const observationTitle = findNode(browser.elements.developerPanel, (node) => node.textContent === "登場人物の構造化応答記録");
    assert.ok(observationTitle);
    const observationSection = observationTitle.parentNode;
    const observationText = nodeText(observationSection);
    assert.match(observationText, /登場人物の構造化応答記録/);
    assert.match(observationText, /(route|delivery|status=)/i);
    assertPrivacySafe(observationText, Object.values(failureEvidence.markers));
    assertPrivateProjectionAbsent(observationText, privateProjectionEvidence);
    for (const forbidden of ["knownInformation", "ownRole", "ownTeam", "raw prompt", "retryToken", "receiptId"]) {
      assert.equal(observationText.includes(forbidden), false);
    }
  }, {
    invokeProvider: async (request) => {
      privateProjectionEvidence = assertPrivateProjectionSource(request);
      throw failureEvidence.error;
    }
  });
});

function nodeText(node) {
  return [node.textContent, ...node.children.flatMap((child) => nodeText(child))]
    .filter((value) => value !== "")
    .join("\n");
}

function findNode(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = findNode(child, predicate);
    if (found) return found;
  }
  return null;
}
