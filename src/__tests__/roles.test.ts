import {
  canAccessWallet,
  getDefaultRoute,
  getDisplayRole,
  isAdminRole,
  isClientRole,
  isCreativeDirectorRole,
  isMarketingRole,
  isTalentRole,
} from "../utils/roles";

describe("roles utility", () => {
  test("detects each of the 5 roles accurately", () => {
    expect(isAdminRole("Admin")).toBe(true);
    expect(isMarketingRole("marketing")).toBe(true);
    expect(isCreativeDirectorRole("Creative Director")).toBe(true);
    expect(isCreativeDirectorRole("Direktur Kreatif")).toBe(true);
    expect(isClientRole("client")).toBe(true);
    expect(isTalentRole("Video Editor")).toBe(true);
    expect(isTalentRole("Admin")).toBe(false);
    expect(isTalentRole("")).toBe(false);
  });

  test("wallet access is blocked for Creative Director and Client", () => {
    expect(canAccessWallet("Admin")).toBe(true);
    expect(canAccessWallet("Marketing")).toBe(true);
    expect(canAccessWallet("Graphic Designer")).toBe(true);
    expect(canAccessWallet("Creative Director")).toBe(false);
    expect(canAccessWallet("Client")).toBe(false);
  });

  test("maps default route per role", () => {
    expect(getDefaultRoute("Admin")).toBe("/(tabs)/overview");
    expect(getDefaultRoute("Creative Director")).toBe("/(tabs)/overview");
    expect(getDefaultRoute("Client")).toBe("/(tabs)/beranda");
    expect(getDefaultRoute("Graphic Designer")).toBe("/(tabs)/my-dashboard");
    expect(getDefaultRoute("Marketing")).toBe("/(tabs)/clients");
  });

  test("formats display role labels", () => {
    expect(getDisplayRole("admin")).toBe("Administrator");
    expect(getDisplayRole("marketing")).toBe("Marketing");
    expect(getDisplayRole("creative director")).toBe("Creative Director");
    expect(getDisplayRole("client")).toBe("Client");
    expect(getDisplayRole("Motion Designer")).toBe("Motion Designer");
  });
});
