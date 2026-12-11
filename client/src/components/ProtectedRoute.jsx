import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import axios from 'axios';
import API_ENDPOINT from './config/config';
import { clearAuthSession, getStoredSession } from '../utils/setupAxiosAuth';

export function ProtectedRoute({ children }) {
  const location = useLocation();
  const session = getStoredSession();
  const sessionToken = session?.token || null;

  const [authResult, setAuthResult] = useState({
    token: null,
    valid: false,
  });

  useEffect(() => {
    if (!sessionToken) return;

    let active = true;

    axios
      .get(`${API_ENDPOINT}/users/me`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      })
      .then((res) => {
        if (!active) return;
        if (res?.data?.user) {
          localStorage.setItem('paradox-user', JSON.stringify(res.data.user));
        }
        setAuthResult({ token: sessionToken, valid: true });
      })
      .catch(() => {
        if (!active) return;
        clearAuthSession();
        setAuthResult({ token: sessionToken, valid: false });
      });

    return () => {
      active = false;
    };
  }, [sessionToken, location.pathname]);

  if (!sessionToken) {
    return (
      <Navigate
        to="/"
        replace
        state={{
          from: location.pathname,
          authMessage: 'Please sign in to access PARADOX.',
        }}
      />
    );
  }

  if (authResult.token !== sessionToken) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#0b0b0b',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Montserrat, sans-serif',
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
        }}
      >
        VERIFYING SESSION...
      </div>
    );
  }

  if (!authResult.valid) {
    return (
      <Navigate
        to="/"
        replace
        state={{
          from: location.pathname,
          authMessage: 'Please sign in to access PARADOX.',
        }}
      />
    );
  }

  return children ? children : <Outlet />;
}

export function PublicOnlyRoute({ children }) {
  const session = getStoredSession();

  if (session) {
    return <Navigate to="/home" replace />;
  }

  return children ? children : <Outlet />;
}