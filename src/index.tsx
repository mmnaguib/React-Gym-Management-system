import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './assets/css/layout.css';
import './assets/css/responsive.css';
import './assets/css/theme.css';
import { applyTheme, getTheme } from './utils/theme';
import { SettingsProvider } from './context/SettingsContext';

applyTheme(getTheme());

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