import { useState, useEffect, useCallback } from 'react';

export function useSimulationSteps(steps, initialDelay = 1000) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(initialDelay);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => {
      const next = prev + 1;
      if (next >= steps.length - 1) {
        setIsPlaying(false);
        return steps.length - 1;
      }
      return next;
    });
  }, [steps.length]);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  const reset = useCallback(() => {
    setCurrentStep(0);
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    let timer;
    if (isPlaying && currentStep < steps.length - 1) {
      timer = setTimeout(nextStep, speed);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, nextStep, speed, steps.length]);

  return {
    currentStep,
    stepData: steps[currentStep],
    isPlaying,
    setIsPlaying,
    nextStep,
    prevStep,
    reset,
    speed,
    setSpeed,
    isComplete: currentStep === steps.length - 1,
  };
}
