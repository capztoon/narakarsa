import assert from "node:assert/strict";
import test from "node:test";
import { canViewCustomerInfo } from "./profile-access";

test("customer profile owner can view private info", () => {
  assert.equal(canViewCustomerInfo("CUSTOMER", "user-1", "user-1", "CUSTOMER"), true);
});

test("vendors can view customer info", () => {
  assert.equal(canViewCustomerInfo("CUSTOMER", "user-1", "vendor-1", "VENDOR"), true);
});

test("other customers cannot view customer info", () => {
  assert.equal(canViewCustomerInfo("CUSTOMER", "user-1", "user-2", "CUSTOMER"), false);
});

test("anonymous visitors cannot view customer info", () => {
  assert.equal(canViewCustomerInfo("CUSTOMER", "user-1", null, ""), false);
});

test("vendor profile details do not use customer info access", () => {
  assert.equal(canViewCustomerInfo("VENDOR", "user-1", "vendor-1", "VENDOR"), false);
});
