import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { onAuthStateChanged, type User } from "firebase/auth";
import App from "./App";
import Landing from "./landing";
import { auth } from "./firebase";
import "./styles.css";

function Root() {
  const [user, setUser] = useState<User | null | undefined>(auth ? undefined : null);
  useEffect(() => (auth ? onAuthStateChanged(auth, setUser) : undefined), []);

  // Keep the public landing page directly previewable even in an authenticated session.
  const forceLanding = new URLSearchParams(window.location.search).get("landing") === "1";

  if (user === undefined) return null;
  return user && !forceLanding ? <App /> : <Landing />;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><Root /></React.StrictMode>,
);
