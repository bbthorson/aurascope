
import { render, screen, fireEvent, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import CalibrationPage from './page';

// Mock useRouter
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock useTranslation
vi.mock('@/hooks/use-translation', () => {
    // Hardcoded minimal translations for testing
    const translations = {
        calibration: {
            phase1: {
                title: "The Alignment",
                subtitle: "To know the stars, we must first know you.",
                dateOfArrival: "Date of Arrival",
                moment: "Moment",
                origin: "Origin",
                cityOrZip: "City or Zip",
                beginAlignment: "Begin Alignment"
            },
            phase2: {
                reflectingNature: "Reflecting your {{sign}} nature.",
                elementEnergyPre: "The stars gave you ",
                elementEnergyPost: " energy.",
                elementEnergyFinal: "Now, show us how you wield it.",
                holdToSeal: "Hold to Seal Intention"
            },
            phase3: {
                title: "The Final Threads.",
                subtitle: "Select what calls to you",
                revealPattern: "Reveal The Pattern"
            },
            result: {
                analysisComplete: "Analysis Complete",
                unlockCosmos: "Now, let us use this key to unlock your personal corner of the cosmos.",
                enterTheEther: "[ Enter the Ether ]",
                startOver: "Start Over"
            }
        },
        zodiac: {
             earth: {
                element: "Earth",
                theme: "from-stone-100 to-stone-300",
                accent: "text-stone-800",
                bgAccent: "bg-stone-800",
                sliders: [
                    { id: "s1", label: "How do you view the unknown?", left: "With Caution", right: "With Hunger" },
                    { id: "s2", label: "Your ideal connection is...", left: "Deep & Private", right: "Wide & Open" },
                    { id: "s3", label: "Your gift to the world is...", left: "Structure", right: "Action" }
                ]
             },
             air: {
                element: "Air",
                theme: "from-blue-100 to-blue-300",
                accent: "text-blue-800",
                bgAccent: "bg-blue-800",
                sliders: [
                    { id: "s1", label: "Air Q1", left: "L", right: "R" },
                    { id: "s2", label: "Air Q2", left: "L", right: "R" },
                    { id: "s3", label: "Air Q3", left: "L", right: "R" }
                ]
             }
        },
        mcQuestions: {
            earth: []
        },
        archetypeDictionary: {
            adjectives: { Earth: { inward: "Rooted", balanced: "Grounded", outward: "Unshakable" } },
            nouns: { A: "Sage" },
            descriptions: { A: "Description" }
        }
    };

  return {
    useTranslation: () => ({
      t: (key: string) => {
        const keys = key.split('.');
        let value: any = translations;
        for (const k of keys) {
           if (value && k in value) value = value[k];
           else return key;
        }
        return value;
      },
    }),
  };
});

describe('CalibrationPage Accessibility', () => {

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.clearAllMocks();
    });

  it('should have accessible range inputs and keyboard-accessible hold button', async () => {
    const { container } = render(<CalibrationPage />);

    // --- PHASE 1 ---
    // Fill out the form to proceed
    const dateInputEl = container.querySelector('input[type="date"]');
    if (!dateInputEl) throw new Error('Date input not found');
    fireEvent.change(dateInputEl, { target: { value: '1990-01-01' } }); // Capricorn -> Earth

    const timeInputEl = container.querySelector('input[type="time"]');
    if (!timeInputEl) throw new Error('Time input not found');
    fireEvent.change(timeInputEl, { target: { value: '12:00' } });

    const cityInputEl = screen.getByPlaceholderText(/City or Zip/i); // From translation
    fireEvent.change(cityInputEl, { target: { value: '10001' } });

    // Enable button
    const nextButton = screen.getByText(/Begin Alignment/i).closest('button');
    expect(nextButton?.hasAttribute('disabled')).toBe(false);

    fireEvent.click(nextButton!);

    // --- PHASE 2 ---
    // Wait for transition
    await act(async () => {
       await vi.runAllTimersAsync();
    });

    // Verify Sliders have labels
    // 1990-01-01 is Capricorn -> Earth.
    // Earth sliders: "How do you view the unknown?", "Your ideal connection is...", "Your gift to the world is..."

    const slider1 = screen.getByRole('slider', { name: /How do you view the unknown\?/i });
    expect(slider1).toBeTruthy();

    const slider2 = screen.getByRole('slider', { name: /Your ideal connection is\.\.\./i });
    expect(slider2).toBeTruthy();

    const slider3 = screen.getByRole('slider', { name: /Your gift to the world is\.\.\./i });
    expect(slider3).toBeTruthy();

    // Verify "Hold to Seal" button accessibility
    const holdButton = screen.getByRole('button', { name: /Hold to Seal/i });
    expect(holdButton).toBeTruthy();
    expect(holdButton.getAttribute('tabIndex')).toBe('0');

    // Simulate Keyboard Interaction (Space)
    fireEvent.keyDown(holdButton, { key: ' ' });

    // Fast forward time to simulate holding
    await act(async () => {
        vi.advanceTimersByTime(2000); // 1.5 per 20ms -> 75 per second. 2 seconds -> 150 > 100.
    });

    fireEvent.keyUp(holdButton, { key: ' ' });

    // Should have moved to Phase 3
    await act(async () => {
        await vi.runAllTimersAsync();
    });

    expect(screen.getByText(/The Final Threads/i)).toBeTruthy();
  });
});
