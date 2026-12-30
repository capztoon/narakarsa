import assert from "node:assert/strict";
import test from "node:test";
import { detectImageType } from "./image-validation";

test("detects supported profile image formats from their file signatures", () => {
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0x00])), "image/jpeg");
  assert.equal(
    detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/png",
  );
  assert.equal(
    detectImageType(Buffer.from("RIFF0000WEBP", "ascii")),
    "image/webp",
  );
});

test("rejects unsupported and incomplete image signatures", () => {
  assert.equal(detectImageType(Buffer.from("not an image")), null);
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8])), null);
});
