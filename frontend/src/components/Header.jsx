import React from 'react';

const Header = () => {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex-shrink-0 flex flex-col justify-center">
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
              Retail Shelf Intelligence – AI Pipeline Demo
            </h1>
            <p className="text-xs text-gray-500 mt-0.5 font-medium tracking-wide">
              PRODUCT DETECTION & BRAND GROUPING SYSTEM
            </p>
          </div>
          <div className="flex items-center space-x-2 bg-green-50 px-3 py-1.5 rounded-full border border-green-100">
            <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-medium text-green-700">Server Online</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
