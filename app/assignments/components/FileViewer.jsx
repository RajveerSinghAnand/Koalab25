'use client';

import { useState, useEffect } from 'react';

export default function FileViewer({ file, isEnlarged = false, onToggleEnlarge }) {
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    // Reset error when file changes
    setLoadError(null);
  }, [file]);

  if (!file) {
    return (
      <div className="w-full h-full bg-white rounded-[20px] border border-[#736EAE] flex items-center justify-center">
        <p className="text-[#6F5C82] text-sm" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
          No file selected
        </p>
      </div>
    );
  }

  // Helper function to get file name from various possible locations
  const getFileName = () => {
    return file.name || file.metadata?.originalName || file.path?.split('/').pop() || 'Untitled';
  };

  // Helper function to check if file is a PDF
  const isPDF = () => {
    const fileName = getFileName().toLowerCase();
    return file.type === 'application/pdf' || 
           file.metadata?.mimeType === 'application/pdf' ||
           fileName.endsWith('.pdf');
  };

  // Helper function to check if file is HTML
  const isHTML = () => {
    const fileName = getFileName().toLowerCase();
    return file.type === 'text/html' || 
           file.metadata?.mimeType === 'text/html' ||
           fileName.endsWith('.html') || fileName.endsWith('.htm');
  };

  // Get the file URL for the iframe
  const getFileUrl = () => {
    if (file.id) {
      return `/api/files/${file.id}/serve`;
    }
    // Fallback to direct path if available
    if (file.path && !file.path.startsWith('http')) {
      // If it's a relative path, try to serve it
      return file.path.startsWith('/') ? file.path : `/${file.path}`;
    }
    return file.url || file.path || '';
  };

  const handleIframeError = () => {
    setLoadError('Failed to load file. Please check if the file exists.');
  };

  return (
    <div className={`w-full h-full min-h-0 bg-white rounded-[20px] border border-[#736EAE] overflow-hidden flex flex-col`}>
      {/* File Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#736EAE] flex-shrink-0">
        <div className="flex items-center gap-3">
          <svg className="w-[18px] h-[18px] text-[#574669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="text-sm text-[#574669] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            {getFileName()}
          </span>
        </div>
        {onToggleEnlarge && (
          <button
            onClick={onToggleEnlarge}
            className="p-2 hover:bg-[#EBEEF5] rounded-lg transition-colors"
            title={isEnlarged ? 'Minimize' : 'Enlarge'}
          >
            {isEnlarged ? (
              <svg className="w-5 h-5 text-[#574669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-[#574669]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* File Content */}
      <div className={`flex-1 min-h-0 ${isPDF() || isHTML() ? 'overflow-hidden' : 'overflow-y-auto p-6'}`}>
        {loadError ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-[#6F5C82] text-sm mb-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                {loadError}
              </p>
              <p className="text-[#6F5C82] text-xs" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                File ID: {file.id || 'N/A'}
              </p>
            </div>
          </div>
        ) : isPDF() ? (
          <iframe
            src={getFileUrl()}
            className="w-full h-full border-0"
            title={getFileName()}
            onError={handleIframeError}
          />
        ) : isHTML() ? (
          <iframe
            src={getFileUrl()}
            className="w-full h-full border-0"
            title={getFileName()}
            sandbox="allow-same-origin allow-scripts"
            onError={handleIframeError}
          />
        ) : (
          <div className="text-[#574669] text-sm leading-relaxed" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            <h3 className="text-lg font-bold mb-4">Introduction</h3>
            <p className="mb-4">
              This document summarizes convolutional neural networks for image colourization and super-resolution. 
              We work with 32x32 pixel CIFAR-10 horse images and compare three main approaches: regression (continuous RGB prediction), 
              classification (24 discrete colours), and skip connections (UNet architecture). Each approach builds on the previous one, 
              demonstrating how architectural choices affect training speed and output quality.
            </p>
            <h4 className="text-base font-bold mb-2">Part A: Regression Approach</h4>
            <p className="mb-4">
              Image colourization predicts RGB colour values for each greyscale pixel. The regression approach treats this as a 
              continuous prediction problem using Mean Squared Error (MSE) loss. While straightforward, this method has significant 
              limitations related to how humans perceive colour differences. The MSE loss function computes the squared distance 
              between predicted and true RGB values, which does not align with human perception. Additionally, MSE encourages 
              averaging multiple valid colourings, resulting in desaturated predictions rather than vibrant colours.
            </p>
            <div className="mt-4 p-4 bg-[#EBEEF5] rounded">
              <p className="text-sm font-medium mb-2">Input: 32x32x1</p>
              <p className="text-sm font-medium mb-2">Conv 5x5, 16 filters</p>
              <p className="text-sm font-medium mb-2">MaxPool 2x2</p>
              <p className="text-sm font-medium">Conv 5x5, 32 filters</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

