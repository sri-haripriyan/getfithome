import { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

interface AuthenticatedUser {
  id: number;
  email: string;
  username: string;
}

interface ApiResponse<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
  timestamp: string;
}

function getInitialAuthError(): string | null {
  const params = new URLSearchParams(window.location.search);
  const errorParam = params.get("auth_error");
  return errorParam ? `Google sign-in failed: ${errorParam}` : null;
}

async function fetchAuthMe(): Promise<
  | { authenticated: true; user: AuthenticatedUser }
  | { authenticated: false }
> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: "GET",
    credentials: "include",
  });

  if (response.status === 401) {
    return { authenticated: false };
  }

  if (!response.ok) {
    throw new Error(`Unexpected response status: ${response.status}`);
  }

  const payload: ApiResponse<AuthenticatedUser> = await response.json();
  return { authenticated: true, user: payload.data };
}

function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(getInitialAuthError);
  const [sessionExpired, setSessionExpired] = useState(false);

  const handleVerifySession = async () => {
    setLoading(true);
    try {
      const result = await fetchAuthMe();
      if (result.authenticated) {
        setUser(result.user);
        setSessionExpired(false);
        setAuthError(null);
      } else {
        setUser(null);
        setSessionExpired(true);
      }
    } catch (error) {
      console.error("Failed to check authentication state:", error);
      setAuthError("Unable to reach authentication server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("auth_error")) {
      params.delete("auth_error");
      const nextSearch = params.toString();
      const nextUrl =
        window.location.pathname + (nextSearch ? `?${nextSearch}` : "");
      window.history.replaceState({}, "", nextUrl);
    }

    let cancelled = false;
    fetchAuthMe()
      .then((result) => {
        if (cancelled) return;
        if (result.authenticated) {
          setUser(result.user);
          setSessionExpired(false);
          setAuthError(null);
        } else {
          setUser(null);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Failed to check authentication state:", error);
        setAuthError("Unable to reach authentication server.");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleGoogleLogin = () => {
    window.location.href = `${API_BASE_URL}/oauth2/authorization/google`;
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
      setSessionExpired(false);
    }
  };

  return (
    <main style={{ maxWidth: "480px", margin: "4rem auto", padding: "1.5rem" }}>
      <h1>GetFitHome</h1>

      {authError && (
        <p role="alert" style={{ color: "#dc2626", marginBottom: "1rem" }}>
          {authError}
        </p>
      )}

      {sessionExpired && (
        <p role="status" style={{ color: "#d97706", marginBottom: "1rem" }}>
          Your session has expired. Please sign in with Google again.
        </p>
      )}

      {loading ? (
        <p>Checking session...</p>
      ) : user ? (
        <section>
          <p>
            Signed in as <strong>{user.username}</strong> ({user.email})
          </p>
          <p style={{ fontSize: "0.875rem", opacity: 0.8 }}>
            User ID: {user.id}
          </p>
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
            <button type="button" onClick={() => void handleVerifySession()}>
              Verify Session
            </button>
            <button type="button" onClick={() => void handleLogout()}>
              Log out
            </button>
          </div>
        </section>
      ) : (
        <section>
          <p>Sign in with your Google account to continue.</p>
          <button type="button" onClick={handleGoogleLogin}>
            Continue with Google
          </button>
        </section>
      )}
    </main>
  );
}

export default App;
