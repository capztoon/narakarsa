import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  registerProfileSchema,
  vendorRegisterProfileSchema,
} from "./auth.schemas";

const customerProfile = {
  authUserId: "3a2f9bf8-4c0f-4d94-9f63-2ed51dd93900",
  name: " Ada Lovelace ",
  username: "Ada_Art",
  gender: "FEMALE",
  birthDate: "1990-12-10",
  phoneNumber: "+6281234567890",
  address: {
    fullAddress: "Jl. Contoh No. 10",
    city: "Bandung",
    postalCode: "40123",
  },
  email: " ADA@EXAMPLE.COM ",
};

const vendorProfile = {
  authUserId: "3a2f9bf8-4c0f-4d94-9f63-2ed51dd93900",
  name: "Ada Lovelace",
  username: "ada_events",
  phoneNumber: "+6281234567890",
  email: "ada@example.com",
  businessName: "Ada Event Studio",
  category: "Wedding organizer",
  businessPhone: "+6281234567891",
  businessEmail: " HALO@ADAEVENTS.ID ",
  businessAddress: "Jl. Contoh No. 10",
  businessCity: "Bandung",
};

describe("Neon-linked profile schemas", () => {
  it("normalizes customer identity fields and parses birth date", () => {
    const result = registerProfileSchema.safeParse(customerProfile);

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.name, "Ada Lovelace");
      assert.equal(result.data.email, "ada@example.com");
      assert.equal(result.data.username, "ada_art");
      assert.equal(result.data.birthDate.toISOString(), "1990-12-10T00:00:00.000Z");
    }
  });

  it("requires a Neon identity and the customer's domicile fields", () => {
    const missingIdentity = registerProfileSchema.safeParse({
      ...customerProfile,
      authUserId: "",
    });
    const { address: _address, ...missingAddress } = customerProfile;
    const missingProfile = registerProfileSchema.safeParse(missingAddress);

    assert.equal(missingIdentity.success, false);
    assert.equal(missingProfile.success, false);
  });

  it("rejects a username that is the user's real name", () => {
    const result = registerProfileSchema.safeParse({
      ...customerProfile,
      username: "ada.lovelace",
    });

    assert.equal(result.success, false);
  });

  it("requires latitude and longitude together and validates their ranges", () => {
    const incompleteCoordinates = registerProfileSchema.safeParse({
      ...customerProfile,
      address: { ...customerProfile.address, latitude: -6 },
    });
    const invalidLatitude = registerProfileSchema.safeParse({
      ...customerProfile,
      address: {
        ...customerProfile.address,
        latitude: -91,
        longitude: 106,
      },
    });

    assert.equal(incompleteCoordinates.success, false);
    assert.equal(invalidLatitude.success, false);
  });

  it("normalizes vendor contact emails and rejects invalid websites", () => {
    const valid = vendorRegisterProfileSchema.safeParse(vendorProfile);
    const invalidWebsite = vendorRegisterProfileSchema.safeParse({
      ...vendorProfile,
      websiteUrl: "not a url",
    });

    assert.equal(valid.success, true);
    if (valid.success) assert.equal(valid.data.businessEmail, "halo@adaevents.id");
    assert.equal(invalidWebsite.success, false);
  });
});
