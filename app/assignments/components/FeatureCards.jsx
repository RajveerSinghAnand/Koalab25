'use client';

import Image from 'next/image';

export default function FeatureCards({ onFeatureClick }) {
  const features = [
    {
      id: 'study-guide',
      title: 'Study Guide',
      icon: (
        <Image 
          src="/pixel-art/book.png" 
          alt="Study Guide" 
          width={80} 
          height={80} 
          className="pixel-art"
          style={{ imageRendering: 'pixelated' }}
        />
      ),
    },
    {
      id: 'extra-practice',
      title: 'Extra Practice',
      icon: (
        <Image 
          src="/pixel-art/pencil.png" 
          alt="Extra Practice" 
          width={80} 
          height={80} 
          className="pixel-art"
          style={{ imageRendering: 'pixelated' }}
        />
      ),
    },
    {
      id: 'study-planner',
      title: 'Study Planner',
      icon: (
        <Image 
          src="/pixel-art/file.png" 
          alt="Study Planner" 
          width={80} 
          height={80} 
          className="pixel-art"
          style={{ imageRendering: 'pixelated' }}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col justify-between h-full gap-4">
      {features.map((feature, index) => (
        <button
          key={feature.id}
          onClick={() => onFeatureClick(feature.id)}
          className={`w-[140px] flex-1 bg-white rounded-[20px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] border flex flex-col items-center justify-center hover:shadow-lg transition-all min-h-[140px] ${
            index === 2 ? 'border-[#736EAE]' : 'border-[#8E9ACB]'
          }`}
        >
          <div className="mb-3">{feature.icon}</div>
          <span className="text-sm text-[#736EAE] font-bold" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            {feature.title}
          </span>
        </button>
      ))}
    </div>
  );
}

