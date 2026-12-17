import { test } from "node:test";
import assert from "node:assert/strict";
import { loadLib } from "./helpers/load.js";

const { shareCard } = loadLib("share-card");

test("shareText pluralises", () => {
  assert.equal(shareCard.shareText({ headline: 1 }), "I hid 1 AI answer from Google this week.");
  assert.equal(shareCard.shareText({ headline: 214 }), "I hid 214 AI answers from Google this week.");
  assert.equal(shareCard.shareText({ headline: 0 }), "I hid 0 AI answers from Google this week.");
});

test("shareText uses headline only", () => {
  assert.equal(
    shareCard.shareText({ aiOverview: 3, aiMode: 2, shorts: 50, headline: 5 }),
    "I hid 5 AI answers from Google this week."
  );
});

test("breakdownText lists the three counts", () => {
  assert.equal(
    shareCard.breakdownText({ aiOverview: 3, aiMode: 2, shorts: 50 }),
    "3 AI Overviews · 2 AI Mode links · 50 Shorts shelves"
  );
});

test("breakdownText uses singular for one", () => {
  assert.equal(
    shareCard.breakdownText({ aiOverview: 1, aiMode: 1, shorts: 1 }),
    "1 AI Overview · 1 AI Mode link · 1 Shorts shelf"
  );
});

test("digits pads to four wheels and grows past them", () => {
  assert.equal(shareCard.digits(7), "0007");
  assert.equal(shareCard.digits(214), "0214");
  assert.equal(shareCard.digits(123456), "123456");
});
