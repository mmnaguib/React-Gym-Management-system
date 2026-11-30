import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './assets/css/layout.css';
import './assets/css/responsive.css';
import { SettingsProvider } from './context/SettingsContext';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <BrowserRouter>
  <SettingsProvider>
    <App />
    </SettingsProvider>
  </BrowserRouter>
);