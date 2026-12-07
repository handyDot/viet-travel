import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

// Cuộn về đầu trang khi đổi route (bỏ qua route mở dạng modal nền).
function ScrollToTop() {
  const { pathname, state } = useLocation();
  React.useEffect(() => {
    if (state?.backgroundLocation) return;
    window.scrollTo(0, 0);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
