// src/layouts/MainLayout.tsx
import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import ChristmasOverlay from '@/components/common/ChristmasOverlay';

const MainLayout: React.FC = () => {
  return (
    <div className="layout-wrapper landing-theme">
      <ChristmasOverlay />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
