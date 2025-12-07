# Aurascopes

**The Stars to Filter the Chaos.**

Aurascopes is an experimental web application that reframes your digital content experience as a mindful, curated ritual. Instead of an infinite, algorithm-driven feed, it offers a focused "reading" of content from the decentralized social network, BlueSky, tailored to your unique energetic profile.

## How It Works

The experience is built around a two-part journey: The Calibration and The Reading.

### 1. The Calibration

The journey begins with a multi-step onboarding process called **"The Sacred Mirror."** This is a deterministic persona generator that uses a "Three Layers of Self" model to create a unique psychographic profile for the user, called a "vibe vector."

*   **Layer 1: The Essence (Zodiac Element):** Based on your birth date, we determine your core element (Fire, Earth, Air, or Water), which sets the aesthetic theme.
*   **Layer 2: The Polarity (Psychographic Sliders):** Through a series of questions, we measure your energetic polarity (Inward, Balanced, or Outward). This determines the *adjective* of your archetype.
*   **Layer 3: The Role (Abstract Questions):** Through a set of multiple-choice questions, we determine your dominant role (e.g., Sage, Weaver, Alchemist). This determines the *noun* of your archetype.

The result is a unique title like "The Smoldering Alchemist" or "The Breezy Weaver" and a corresponding "vibe vector" that represents your digital aura.

### 2. The Reading

Once your vibe vector is calculated, you "enter the ether." The application uses this vector to match you with relevant content from a mock feed of BlueSky posts.

Instead of a feed, you are presented with a focused **Reading** of just three posts that resonate most strongly with your profile. This transforms content consumption from a passive scroll into an act of focused reflection.

## Tech Stack

This project is built with a modern, component-based architecture.

*   **Framework:** [Next.js](https://nextjs.org/) (with App Router)
*   **Language:** [TypeScript](https://www.typescriptlang.org/)
*   **Styling:** [Tailwind CSS](https://tailwindcss.com/)
*   **UI Components:** [ShadCN UI](https://ui.shadcn.com/)
*   **Animations:** [Framer Motion](https://www.framer.com/motion/)
*   **AI/Matching Logic:** [Genkit](https://firebase.google.com/docs/genkit) (used for the `matchUserProfilesWithPosts` flow)

## Getting Started

To run the project locally, follow these steps:

1.  **Install Dependencies:**
    ```bash
    npm install
    ```

2.  **Run the Development Server:**
    ```bash
    npm run dev
    ```

This will start the Next.js development server. Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

### Genkit Flows

The AI-powered matching logic is handled by Genkit flows located in `src/ai/flows`. To run the Genkit development server and inspect the flows, you can use:

```bash
npm run genkit:watch
```

This will start the Genkit development UI, typically available at [http://localhost:4000](http://localhost:4000).
