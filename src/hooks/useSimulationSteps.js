import { useState, useEffect, useCallback } from 'react';

export function useSimulationSteps(steps, initialDelay = 1000) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(initialDelay);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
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
    } else if (currentStep >= steps.length - 1) {
      setIsPlaying(false);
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
    isComplete: currentStep === steps.length - 1
  };
}