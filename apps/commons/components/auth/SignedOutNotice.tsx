"use client";

import { useEffect, useState } from "react";

// Shown on the sign-in page when this device's session was ended elsewhere
// (live updates FR-13).
export function SignedOutNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL once after mount, avoiding a hydration mismatch
    setShow(new URLSearchParams(window.location.search).get("signedOut") === "1");
  }, []);
  if (!show) return null;
  return <p role="status" className="mb-5 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-3 text-sm text-text-primary">You were signed out on this device.</p>;
}
