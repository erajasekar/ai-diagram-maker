"use client";

import { useState, useEffect } from 'react';

interface UseTypingAnimationOptions {
  text: string;
  speed?: number;
  delay?: number;
  onComplete?: () => void;
}

export const useTypingAnimation = ({
  text,
  speed = 50,
  delay = 0,
  onComplete
}: UseTypingAnimationOptions) => {
  const [displayText, setDisplayText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  useEffect(() => {
    if (!text) return;

    let timeoutId: NodeJS.Timeout;
    
    // Initial delay before starting
    timeoutId = setTimeout(() => {
      setIsStarted(true);
      setDisplayText('');
      setIsComplete(false);

      let currentIndex = 0;
      
      const typeCharacter = () => {
        if (currentIndex < text.length) {
          setDisplayText(text.slice(0, currentIndex + 1));
          currentIndex++;
          timeoutId = setTimeout(typeCharacter, speed);
        } else {
          setIsComplete(true);
          onComplete?.();
        }
      };

      typeCharacter();
    }, delay);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [text, speed, delay, onComplete]);

  const reset = () => {
    setDisplayText('');
    setIsComplete(false);
    setIsStarted(false);
  };

  return {
    displayText,
    isComplete,
    isStarted,
    reset
  };
};
