import assert from "node:assert/strict";
import test from "node:test";
import { profileUpdateSchema } from "./profile.schemas";

test("profile updates normalize identity and validate customer details", () => {
  const result = profileUpdateSchema.safeParse({
    name: "  Nanda Ahmad  ",
    username: "Nanda.Zidan",
    phoneNumber: "+6281234567890",
    customer: {
      gender: "UNDISCLOSED",
      birthDate: "",
      city: "Jakarta",
      fullAddress: "Jalan Melati nomor 1",
    },
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.name, "Nanda Ahmad");
    assert.equal(result.data.username, "nanda.zidan");
  }
});

test("profile updates reject invalid usernames and future birth dates", () => {
  const invalidUsername = profileUpdateSchema.safeParse({ username: "user name" });
  const futureBirthDate = profileUpdateSchema.safeParse({
    customer: {
      gender: "FEMALE",
      birthDate: "2999-01-01",
      city: "Jakarta",
      fullAddress: "Jalan Melati nomor 1",
    },
  });

  assert.equal(invalidUsername.success, false);
  assert.equal(futureBirthDate.success, false);
});

test("profile updates validate vendor contact and address fields", () => {
  const result = profileUpdateSchema.safeParse({
    bio: "Dekorasi acara",
    business: {
      businessName: "Nanda Decor",
      category: "Dekorasi",
      businessPhone: "+6281234567890",
      businessEmail: "halo@example.com",
      city: "Bandung",
      fullAddress: "Jalan Anggrek nomor 2",
      postalCode: "40123",
      websiteUrl: "",
    },
  });

  assert.equal(result.success, true);
});
