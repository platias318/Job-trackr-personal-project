// jsdom does not implement matchMedia, and the appearance provider relies on
// it for "system" mode. This is a small, stateful stand-in so tests can both
// set the initial OS preference and simulate the user changing it.
type MediaListener = (event: MediaQueryListEvent) => void;

let prefersDark = false;
let listeners: MediaListener[] = [];

const createMediaQueryList = (query: string) =>
  ({
    get matches() {
      return prefersDark;
    },
    media: query,
    onchange: null,
    addEventListener: (type: string, listener: MediaListener) => {
      if (type === "change") listeners.push(listener);
    },
    removeEventListener: (_type: string, listener: MediaListener) => {
      listeners = listeners.filter((registered) => registered !== listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList;

export const installMatchMedia = (matches = false) => {
  prefersDark = matches;
  listeners = [];
  window.matchMedia = ((query: string) =>
    createMediaQueryList(query)) as typeof window.matchMedia;
};

export const setSystemPrefersDark = (matches: boolean) => {
  prefersDark = matches;
  listeners.forEach((listener) =>
    listener({ matches } as MediaQueryListEvent),
  );
};
