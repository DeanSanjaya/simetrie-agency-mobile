jest.mock("react-native", () => ({
  Platform: { OS: "android", select: (obj) => obj.android ?? obj.default },
  Appearance: { getColorScheme: () => "light" },
  Linking: {
    canOpenURL: jest.fn(async () => true),
    openURL: jest.fn(async () => true),
  },
  StyleSheet: {
    create: (styles) => styles,
    absoluteFill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  },
}));

jest.mock("expo-secure-store", () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (k) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k, v) => {
      store.set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k) => {
      store.delete(k);
    }),
  };
});

jest.mock("@react-native-async-storage/async-storage", () => {
  const store = new Map();
  return {
    getItem: jest.fn(async (k) => store.get(k) ?? null),
    setItem: jest.fn(async (k, v) => {
      store.set(k, v);
    }),
    removeItem: jest.fn(async (k) => {
      store.delete(k);
    }),
  };
});
