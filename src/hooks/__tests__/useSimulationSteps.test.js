import { renderHook, act } from '@testing-library/react';
import { useSimulationSteps } from '../useSimulationSteps';
import { describe, it, expect, vi } from 'vitest';

vi.useFakeTimers();

describe('useSimulationSteps Hook', () => {
  const mockSteps = [
    { title: 'Step 1', desc: 'First step description' },
    { title: 'Step 2', desc: 'Second step description' },
    { title: 'Step 3', desc: 'Third step description' },
  ];

  it('initializes state correctly', () => {
    const { result } = renderHook(() => useSimulationSteps(mockSteps));

    expect(result.current.currentStep).toBe(0);
    expect(result.current.stepData).toEqual(mockSteps[0]);
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.isComplete).toBe(false);
  });

  it('moves to next and previous steps correctly within boundaries', () => {
    const { result } = renderHook(() => useSimulationSteps(mockSteps));

    // Move next
    act(() => {
      result.current.nextStep();
    });
    expect(result.current.currentStep).toBe(1);
    expect(result.current.stepData).toEqual(mockSteps[1]);
    expect(result.current.isComplete).toBe(false);

    // Move next again (boundary check)
    act(() => {
      result.current.nextStep();
    });
    expect(result.current.currentStep).toBe(2);
    expect(result.current.isComplete).toBe(true);

    // Try moving next past boundary
    act(() => {
      result.current.nextStep();
    });
    expect(result.current.currentStep).toBe(2);

    // Move previous
    act(() => {
      result.current.prevStep();
    });
    expect(result.current.currentStep).toBe(1);
    expect(result.current.isComplete).toBe(false);

    // Move previous again
    act(() => {
      result.current.prevStep();
    });
    expect(result.current.currentStep).toBe(0);

    // Try moving previous past boundary
    act(() => {
      result.current.prevStep();
    });
    expect(result.current.currentStep).toBe(0);
  });

  it('resets state correctly', () => {
    const { result } = renderHook(() => useSimulationSteps(mockSteps));

    act(() => {
      result.current.nextStep();
      result.current.setIsPlaying(true);
    });
    expect(result.current.currentStep).toBe(1);
    expect(result.current.isPlaying).toBe(true);

    act(() => {
      result.current.reset();
    });
    expect(result.current.currentStep).toBe(0);
    expect(result.current.isPlaying).toBe(false);
  });

  it('automatically advances steps when playing', () => {
    const { result } = renderHook(() => useSimulationSteps(mockSteps, 1000));

    act(() => {
      result.current.setIsPlaying(true);
    });
    expect(result.current.isPlaying).toBe(true);

    // Fast-forward 1 second
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.currentStep).toBe(1);

    // Fast-forward another second
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.currentStep).toBe(2);
    expect(result.current.isPlaying).toBe(false); // Should stop playing at last step
  });
});
