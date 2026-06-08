import { useEffect } from "react";
import { useLocation } from "wouter";

// Redirect raiz direto pro login
export default function Index() {
  const [, navigate] = useLocation();
  useEffect(() => {
    navigate("/login", { replace: true });
  }, []);
  return null;
}
