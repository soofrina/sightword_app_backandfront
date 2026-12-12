import { atom } from "recoil";

export const SIDEBAR_WIDTH_EXPANDED = 216;
export const SIDEBAR_WIDTH_COLLAPSED = 72;

const STORAGE_KEY = "sidebarCollapsed";

const readStoredValue = (): boolean => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    // Start collapsed (icons only) until the user chooses otherwise
    return stored === null ? true : stored === "true";
  } catch {
    return true;
  }
};

// Whether the side navigation bar shows icons only. Remembered between visits.
export const sidebarCollapsedAtom = atom<boolean>({
  key: "sidebarCollapsedAtom",
  default: readStoredValue(),
  effects: [
    ({ onSet }) => {
      onSet((collapsed) => {
        try {
          localStorage.setItem(STORAGE_KEY, String(collapsed));
        } catch {
          // Ignore storage errors, the setting just won't be remembered
        }
      });
    },
  ],
});

export const getSidebarWidth = (collapsed: boolean): number =>
  collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED;
