import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import './index.css';
import App from './App.jsx';
import MotionProvider from './components/motion/MotionProvider.jsx';
import SmoothScroll from './components/motion/SmoothScroll.jsx';
import { CartProvider } from './context/CartProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <MotionProvider>
        <SmoothScroll>
          <CartProvider>
            <App />
          </CartProvider>
        </SmoothScroll>
      </MotionProvider>
    </BrowserRouter>
  </StrictMode>
);
