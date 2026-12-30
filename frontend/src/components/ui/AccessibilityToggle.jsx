import React from 'react';
import { useAccessibility } from '../../context/AccessibilityContext';

export default function AccessibilityToggle() {
  const {
    highContrast,
    setHighContrast,
    textSize,
    setTextSize,
    audioGuidance,
    setAudioGuidance,
    speakText
  } = useAccessibility();

  const handleTextSizeCycle = () => {
    let nextSize = 'normal';
    if (textSize === 'normal') nextSize = 'large';
    else if (textSize === 'large') nextSize = 'extra-large';
    
    setTextSize(nextSize);
    
    // Announce the setting change if audio guidance is on
    const sizeLabels = { normal: 'Normal font size', large: 'Large font size', 'extra-large': 'Extra large font size' };
    setTimeout(() => {
      speakText(`${sizeLabels[nextSize]} selected.`);
    }, 100);
  };

  const toggleContrast = () => {
    setHighContrast(!highContrast);
    setTimeout(() => {
      speakText(!highContrast ? 'High contrast mode turned on.' : 'High contrast mode turned off.');
    }, 100);
  };

  const toggleAudio = () => {
    // If turning on, speak welcome
    if (!audioGuidance) {
      setAudioGuidance(true);
      setTimeout(() => {
        // Force speak even before state updates locally
        const synth = window.speechSynthesis;
        if (synth) {
          synth.cancel();
          const utterance = new SpeechSynthesisUtterance('Audio guidance and voice prompts are now turned on.');
          utterance.rate = 0.85;
          synth.speak(utterance);
        }
      }, 100);
    } else {
      speakText('Voice reminders turned off.');
      setAudioGuidance(false);
    }
  };

  return (
    <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between accessibility-ignore-contrast bg-gradient-to-r from-rose-50/80 via-white to-pink-50/80">
      <div className="flex flex-col gap-1">
        <h4 className="text-sm font-bold text-ink flex items-center gap-2">
          <span>🧠</span> Alzheimer Accessibility Controls
        </h4>
        <p className="text-xs text-ink-muted">Modify visual and audio options for a more readable, guided interface.</p>
      </div>

      <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
        <button
          onClick={handleTextSizeCycle}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-rose-50 text-ink border border-rose-200 transition-all cursor-pointer shadow-sm active:scale-95"
          title="Change text scaling"
        >
          <span>🔍</span> Font Size: <span className="text-rose-600 capitalize">{textSize.replace('-', ' ')}</span>
        </button>

        <button
          onClick={toggleContrast}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-sm active:scale-95 ${
            highContrast
              ? 'bg-amber-400 border-amber-500 text-slate-950 font-bold'
              : 'bg-white hover:bg-rose-50 text-ink border-rose-200'
          }`}
          title="Toggle High Contrast Theme"
        >
          <span>🌓</span> High Contrast: <span className={highContrast ? 'text-slate-950 font-bold' : 'text-amber-600'}>{highContrast ? 'ON' : 'OFF'}</span>
        </button>

        <button
          onClick={toggleAudio}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-sm active:scale-95 ${
            audioGuidance
              ? 'bg-rose-500 border-rose-600 text-white font-bold'
              : 'bg-white hover:bg-rose-50 text-ink border-rose-200'
          }`}
          title="Toggle Screen Speech Prompts"
        >
          <span>🔊</span> Voice Prompts: <span>{audioGuidance ? 'ON' : 'OFF'}</span>
        </button>
      </div>
    </div>
  );
}
