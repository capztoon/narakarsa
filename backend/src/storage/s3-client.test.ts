import assert from "node:assert/strict";
import { test } from "node:test";
import { createAssetReadUrl } from "./s3-client";

test("builds a public asset URL from the configured base URL", async () => {
  const previousPublicBaseUrl = process.env.AWS_PUBLIC_BASE_URL;
  process.env.AWS_PUBLIC_BASE_URL = "https://cdn.example.test/assets/";

  try {
    assert.equal(
      await createAssetReadUrl("users/123/avatar image.png"),
      "https://cdn.example.test/assets/users/123/avatar%20image.png",
    );
  } finally {
    if (previousPublicBaseUrl === undefined) {
      delete process.env.AWS_PUBLIC_BASE_URL;
    } else {
      process.env.AWS_PUBLIC_BASE_URL = previousPublicBaseUrl;
    }
  }
});
