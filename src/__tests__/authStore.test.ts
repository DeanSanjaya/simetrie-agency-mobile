import * as SecureStore from "expo-secure-store";
import { useAuthStore } from "../store/authStore";
import { TOKEN_STORAGE_KEY } from "../api/client";
import { queryClient } from "../api/queryClient";

describe("authStore security", () => {
  test("login stores JWT in SecureStore and logout clears SecureStore and queryClient", async () => {
    const clearSpy = jest.spyOn(queryClient, "clear");

    await useAuthStore.getState().login(
      {
        id: "u-1",
        name: "Admin User",
        email: "admin@agency.com",
        role: "Admin",
      },
      "jwt-secret-token",
    );

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      TOKEN_STORAGE_KEY,
      "jwt-secret-token",
    );
    expect(useAuthStore.getState().user?.email).toBe("admin@agency.com");

    await useAuthStore.getState().logout();

    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(TOKEN_STORAGE_KEY);
    expect(clearSpy).toHaveBeenCalled();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
