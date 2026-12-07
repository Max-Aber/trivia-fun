// useHashRoute.ts
// Reads the screen address from the part of the URL after "#" (for example "#/solo").
// Hash addresses work on any static host because the server never sees them.

import { useEffect, useState } from "react";

// Every screen address the app knows about.
export const ROUTES = ["/", "/solo", "/daily", "/host", "/tv", "/settings"] as const;

// One of the known screen addresses.
export type Route = (typeof ROUTES)[number];

// Turns the current location.hash into a known route; anything unknown goes to Home.
function readRoute(): Route {
  const path = window.location.hash.replace(/^#/, "") || "/";
  for (const route of ROUTES) {
    if (route === path) {
      return route;
    }
  }
  return "/";
}

// Returns the current route and re-renders whenever the address changes.
export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    function handleHashChange() {
      setRoute(readRoute());
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return route;
}

// Moves to another screen by changing the address.
export function goTo(route: Route): void {
  window.location.hash = route;
}
