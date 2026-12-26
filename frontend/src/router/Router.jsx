import React from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
const RouterContext = createContext(null);
export function RouterProvider({ children }) {
  const [location, setLocation] = useState(() => ({ pathname: window.location.pathname, state: window.history.state || null }));
  useEffect(() => {
    const onPopState = () => setLocation({ pathname: window.location.pathname, state: window.history.state || null });
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const navigate = (path, options = {}) => {
    if (options.replace) window.history.replaceState(options.state || null, '', path);
    else window.history.pushState(options.state || null, '', path);
    setLocation({ pathname: path, state: options.state || null });
    window.scrollTo(0, 0);
  };
  const value = useMemo(() => ({ ...location, navigate }), [location]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}
export function useRouter() {
  const value = useContext(RouterContext);
  if (!value) throw new Error('Router hooks need RouterProvider');
  return value;
}
export function Link({ to, children, onClick, ...props }) {
  const { navigate } = useRouter();
  return <a href={to} {...props} onClick={(event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); navigate(to);
  }}>{children}</a>;
}
export function Navigate({ to, replace = false, state }) {
  const { navigate } = useRouter();
  useEffect(() => navigate(to, { replace, state }), [to, replace]);
  return null;
}
export function useLocation() {
  const { pathname, state } = useRouter();
  return { pathname, state };
}
export function useNavigate() { return useRouter().navigate; }
export function useParams() {
  const { pathname } = useRouter();
  const resetMatch = pathname.match(/^\/reset-password\/([^/]+)\/?$/);
  return resetMatch ? { token: decodeURIComponent(resetMatch[1]) } : {};
}
