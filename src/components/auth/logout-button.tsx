"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { logoutUser } from "@/lib/api-client";

export function LogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    await logoutUser();
    window.location.href = "/login";
  }

  return (
    <button className="icon-button" type="button" title="Sign out" aria-label="Sign out" onClick={handleLogout} disabled={isLoggingOut}>
      <LogOut size={16} />
    </button>
  );
}
