import { describe, it, expect } from "vitest";
import { overlaps } from "../src/utils/overlap.js";

describe("overlaps", () => {
  it.each([
    ["cas réalisable (séparées)", 480, 600, 660, 780, false],
    ["cas impossible (même horaire)", 480, 600, 480, 600, true],
    ["cas impossible (chevauchement)", 480, 600, 540, 660, true],
    ["cas limite (l'une finit quand l'autre commence)", 480, 600, 600, 720, false],
  ])("%s", (_nom, startA, endA, startB, endB, attendu) => {
    expect(overlaps(startA, endA, startB, endB)).toBe(attendu);
  });
});