// Main App component with routing

import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Overview } from './pages/Overview';
import { Security } from './pages/Security';
import { Cameras } from './pages/Cameras';
import { Announcements } from './pages/Announcements';
import { Admin } from './pages/Admin';

function Navigation() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Overview' },
    { path: '/security', label: 'Security' },
    { path: '/cameras', label: 'Cameras' },
    { path: '/announcements', label: 'Announcements' },
    { path: '/admin', label: 'Admin' },
  ];

  return (
    <nav className="bg-gray-800 border-b border-gray-700">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex space-x-1 md:space-x-4">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-4 py-3 md:py-4 text-sm md:text-base font-medium transition-colors ${
                location.pathname === item.path
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-gray-300 hover:text-gray-100'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-900">
        <Navigation />
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/security" element={<Security />} />
          <Route path="/cameras" element={<Cameras />} />
          <Route path="/announcements" element={<Announcements />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;

