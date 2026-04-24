import React, { useState } from 'react';
import LandingPage from './components/LandingPage';
import ServicesPage from './components/ServicesPage';
import './index.css';

function App() {
  const [page, setPage] = useState('landing'); // 'landing' | 'services'

  return page === 'landing'
    ? <LandingPage onEnter={() => setPage('services')} />
    : <ServicesPage onBack={() => setPage('landing')} />;
}

export default App;
