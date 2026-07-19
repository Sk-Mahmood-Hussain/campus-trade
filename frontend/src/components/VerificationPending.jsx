import React from 'react';
import { Link } from 'react-router-dom';

const VerificationPending = ({ isProfileIncomplete = false }) => {
  return (
    <div className="glass-card max-w-lg w-full p-8 rounded-3xl text-center border border-white/10 relative overflow-hidden">
      <div className="w-16 h-16 bg-accent-pink/10 border border-accent-pink/20 text-accent-pink rounded-2xl flex items-center justify-center mx-auto mb-6">
        <span className="material-symbols-outlined text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>
          {isProfileIncomplete ? 'assignment_late' : 'hourglass_empty'}
        </span>
      </div>
      <h2 className="text-xl md:text-2xl font-bold mb-4">
        {isProfileIncomplete ? 'Profile Registration Required' : 'Verification Under Review'}
      </h2>
      <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
        {isProfileIncomplete 
          ? 'You must complete your profile registration details and upload a valid student ID card to unlock marketplace listings creation, wishlists, and chats.' 
          : 'Thank you for submitting your profile registration! An admin is currently verifying your Student ID card. This process typically takes under 24 hours. You can still browse listings in the meantime.'}
      </p>
      {isProfileIncomplete ? (
        <Link 
          to="/profile-completion" 
          className="inline-flex items-center gap-2 bg-primary text-on-background text-sm font-bold px-8 py-3.5 rounded-xl neon-glow transition-all active:scale-95 hover:bg-primary-container"
        >
          <span className="material-symbols-outlined">edit_square</span>
          Complete Profile
        </Link>
      ) : (
        <div className="text-xs text-on-surface-variant/60 flex items-center justify-center gap-1.5">
          <span className="w-2 h-2 bg-accent-orange rounded-full animate-ping"></span>
          Pending verification review by administrator...
        </div>
      )}
    </div>
  );
};

export default VerificationPending;
