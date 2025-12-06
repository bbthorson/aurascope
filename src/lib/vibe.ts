import type { CalibrationForm, VibeVector } from '@/types';

export function calculateVibeVector(formData: CalibrationForm): VibeVector {
  const vector: VibeVector = { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 };

  // Ring 2: Emotional Body
  if (formData.instinct === 'Fight') vector.mars += 0.3;
  if (formData.instinct === 'Withdraw') vector.moon += 0.3;
  if (formData.instinct === 'Meme') vector.mercury += 0.3;

  if (formData.socialBattery) {
    const batteryLevel = formData.socialBattery[0] / 100; // 0 to 1
    vector.moon += (1 - batteryLevel) * 0.15; // lower battery = more moon
    vector.mars += batteryLevel * 0.15; // higher battery = more mars
  }

  if (formData.toxicTrait === 'Obsessive') vector.venus += 0.2;
  if (formData.toxicTrait === 'Distant') vector.saturn += 0.2;
  if (formData.toxicTrait === 'Loud') vector.mars += 0.2;
  if (formData.toxicTrait === 'Delusional') vector.mercury += 0.2;

  // Ring 3: Mental Body
  if (formData.desire === 'Love') vector.venus += 0.4;
  if (formData.desire === 'Money') vector.saturn += 0.4;
  if (formData.desire === 'Chaos') vector.mercury += 0.4;
  if (formData.desire === 'Truth') vector.saturn += 0.2; vector.moon += 0.2;

  if (formData.blocker === 'Fear') vector.moon += 0.2;
  if (formData.blocker === 'Exes') vector.venus -= 0.1;
  if (formData.blocker === 'Burnout') vector.saturn -= 0.1; vector.mars -= 0.1;
  if (formData.blocker === 'Bad Timing') vector.saturn += 0.1;

  if (formData.request === 'A Sign') vector.mercury += 0.2;
  if (formData.request === 'A Check') vector.saturn += 0.2;
  if (formData.request === 'A Miracle') vector.venus += 0.1; vector.moon += 0.1;
  if (formData.request === 'A Nap') vector.moon += 0.2;

  // Normalize the vector so values are between 0 and 1
  const total = Object.values(vector).reduce((sum, val) => sum + val, 0);
  if (total > 0) {
      for (const key in vector) {
          const planet = key as keyof VibeVector;
          vector[planet] = Math.max(0, Math.min(1, vector[planet] / total));
          // Round to 2 decimal places
          vector[planet] = Math.round(vector[planet] * 100) / 100;
      }
  }

  return vector;
}
