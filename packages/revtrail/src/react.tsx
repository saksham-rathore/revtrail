"use client";

import { useEffect } from "react";
import { identify, init, track, visitorId } from "./index";

export type RevtrailProps = {
  site: string;
  endpoint?: string;
  proxy?: boolean;
  allowLocalhost?: boolean;
};

/** Add to a client-rendered React tree to initialize Revtrail. */
export function Revtrail({ site, endpoint, proxy, allowLocalhost }: RevtrailProps) {
  useEffect(() => {
    init({
      site,
      ...(endpoint === undefined ? {} : { endpoint }),
      ...(proxy === undefined ? {} : { proxy }),
      ...(allowLocalhost === undefined ? {} : { allowLocalhost }),
    });
  }, [site, endpoint, proxy, allowLocalhost]);

  return null;
}

export function useRevtrail() {
  return { track, identify, visitorId };
}
