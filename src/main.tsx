import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Home from "./App";
import ChristmasCard from "./ChristmasCard";
import "../app/globals.css";

function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

function Root() {
  const hash = useHashRoute();
  if (hash === "#christmas-card") {
    return (
      <StrictMode>
        <ChristmasCard />
      </StrictMode>
    );
  }
  return (
    <StrictMode>
      <Home />
    </StrictMode>
  );
}

createRoot(document.getElementById("root")!).render(<Root />);
