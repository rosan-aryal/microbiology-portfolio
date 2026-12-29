"use client";

import { useState } from "react";
import { Button } from "./button";
import { useReady } from "./use-ready";

export function CopyEmail({ email }: { email: string }) {
  const [said, setSaid] = useState("");
  const ready = useReady();

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setSaid("Copied.");
    } catch {
      // Some browsers refuse. Select the address so a normal copy works.
      const address = document.getElementById("email-address");
      if (address) window.getSelection()?.selectAllChildren(address);
      setSaid("Your browser blocked copying. The address is selected, so copy it from there.");
    }
  }

  return (
    <>
      <Button kind="line" onClick={copy} className={ready ? "" : "invisible"}>
        Copy the address
      </Button>
      <p role="status" className="label self-center">
        {said}
      </p>
    </>
  );
}
