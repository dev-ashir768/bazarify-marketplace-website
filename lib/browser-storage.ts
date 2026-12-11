import type { StateStorage } from "zustand/middleware";

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export function browserStorage(): StateStorage {
  return typeof window === "undefined" ? noopStorage : window.localStorage;
}
