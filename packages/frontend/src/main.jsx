import ReactDOMClient from 'react-dom/client';
import './main.css';
import MyApp from './MyApp';
import { applyThemeCSS } from './Themes';

//Apply themes! :0
const themeStyles = document.createElement('style');
themeStyles.textContent = applyThemeCSS();
document.head.appendChild(themeStyles);

// Create the container
const container = document.getElementById('root');

// Create a root
const root = ReactDOMClient.createRoot(container);

// Initial render: Render an element to the Root
root.render(<MyApp />);
