import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import './index.css';
import App from './App.jsx';
import MotionProvider from './components/motion/MotionProvider.jsx';
import SmoothScroll from './components/motion/SmoothScroll.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <MotionProvider>
        <SmoothScroll>
          <App />
        </SmoothScroll>
      </MotionProvider>
    </BrowserRouter>
  </StrictMode>
);
