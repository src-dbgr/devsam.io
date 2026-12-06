import React, { useEffect } from "react";
import Cookies from "js-cookie";
import { hasLaunchSeenClass, paintedTheme } from "../lib/bootFlags";

export const GlobalStateContext = React.createContext();
export const GlobalDispatchContext = React.createContext();

const initialState = {
  theme: "dark",
  themeReady: false,
  animation: true,
  navopen: false,
  navlogoscale: false,
  navanimation: true,
  cookieconsentopen: false,
  navcircanim: true,
};

function reducer(state, action) {
  switch (action.type) {
    case "TOGGLE_THEME": {
      const newTheme = state.theme === "light" ? "dark" : "light";
      if (typeof window !== "undefined") {
        localStorage.setItem("theme", newTheme);
      }
      return {
        ...state,
        theme: newTheme,
      };
    }
    case "SET_THEME": {
      const newTheme = action.theme === "light" ? "light" : "dark";
      if (typeof window !== "undefined") {
        localStorage.setItem("theme", newTheme);
      }
      return {
        ...state,
        theme: newTheme,
        themeReady: true,
      };
    }
    case "LAUNCH_ANIMATION": {
      return {
        ...state,
        animation: false,
      };
    }
    case "NAV_TOGGLE_LOGO": {
      return {
        ...state,
        navopen: !state.navopen,
      };
    }
    case "NAV_ANIMATION": {
      return {
        ...state,
        navanimation: false,
      };
    }
    case "NAV_CIRC": {
      return {
        ...state,
        navcircanim: false,
      };
    }
    case "COOKIE_CONSENT": {
      return {
        ...state,
        cookieconsentopen: false,
      };
    }
    default:
      throw new Error("Bad Action Type");
  }
}

const GlobalContextProvider = ({ children }) => {
  const [state, dispatch] = React.useReducer(reducer, initialState);

  useEffect(() => {
    if (hasLaunchSeenClass() || Cookies.get("launch_seen")) {
      dispatch({ type: "LAUNCH_ANIMATION" });
    }
    dispatch({ type: "SET_THEME", theme: paintedTheme() });
  }, []);

  // Before SET_THEME the theme is only the server default; do not apply it.
  useEffect(() => {
    if (!state.themeReady) return;
    const isDark = state.theme === "dark";
    document.body.classList.toggle("dark-theme", isDark);
    document.documentElement.classList.toggle("htmlScrollbarDarkMode", isDark);
    let themeColor = document.querySelector('meta[name="theme-color"]');
    if (!themeColor) {
      themeColor = document.createElement("meta");
      themeColor.setAttribute("name", "theme-color");
      document.head.appendChild(themeColor);
    }
    themeColor.setAttribute("content", isDark ? "#2e2e2e" : "#b5b2a6");
  }, [state.themeReady, state.theme]);

  return (
    <GlobalStateContext.Provider value={state}>
      <GlobalDispatchContext.Provider value={dispatch}>
        {children}
      </GlobalDispatchContext.Provider>
    </GlobalStateContext.Provider>
  );
};

export default GlobalContextProvider;
