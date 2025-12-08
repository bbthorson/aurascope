# Aurascopes

**The Stars to Filter the Chaos.**

Aurascopes is an experimental web application that reframes your digital content experience as a mindful, curated ritual. Instead of an infinite, algorithm-driven feed, it offers a focused "reading" of content from the decentralized social network, BlueSky, tailored to your unique energetic profile.

## How It Works

The experience is built around a two-part journey: The Alignment and The Reading.

### 1. The Alignment

The journey begins with a multi-step onboarding process called **"The Alignment."** This is a deterministic persona generator that uses a "Three Layers of Self" model to create a unique psychographic profile for the user, called a "vibe vector."

*   **Layer 1: The Essence (Zodiac Element):** Based on your birth date, we determine your core element (Fire, Earth, Air, or Water).
*   **Layer 2: The Polarity (Psychographic Sliders):** Through a series of questions, we measure your energetic polarity (Inward, Balanced, or Outward).
*   **Layer 3: The Role (Abstract Questions):** Through a set of multiple-choice questions, we determine your dominant role (e.g., Sage, Weaver, Alchemist).

The result is a unique archetype title like "The Smoldering Alchemist" and a corresponding "vibe vector" that represents your digital aura, which is then used to find resonant content.

### 2. The Reading

Once your vibe vector is calculated, you "enter the ether." The application uses this vector to perform a targeted search on the BlueSky network and classifies the results using AI.

Instead of a feed, you are presented with a focused **Reading** of just three posts that resonate most strongly with your profile. This transforms content consumption from a passive scroll into an act of focused reflection.

The dashboard also includes an **Atmosphere** feed, which provides a broader stream of content based on your energetic profile.

## Features

*   **Persistent Navigation:** A sidebar provides easy access to the dashboard, settings, and grimoire.
*   **Populated "Atmosphere" Feed:** The social feed on the dashboard now shows the posts that are fetched from Bluesky.
*   **Settings Page:** The settings page allows users to recalibrate their `vibeVector`.
*   **Enhanced "Empty State" for Readings:** When no reading is found, the user is presented with more options, including "Try Again", "Broaden Search", and "Recalibrate".

## Tech Stack

This project is built with a modern, component-based architecture.

*   **Framework:** [Next.js](https://nextjs.org/) (with App Router)
*   **Language:** [TypeScript](https://www.typescriptlang.org/)
*   **Styling:** [Tailwind CSS](https://tailwindcss.com/)
*   **UI Components:** [ShadCN UI](https://ui.shadcn.com/)
*   **Animations:** [Framer Motion](https://www.framer.com/motion/)
*   **BlueSky Integration:** [@atproto/api](https://www.npmjs.com/package/@atproto/api)
*   **AI/Matching Logic:** [Genkit](https://firebase.google.com/docs/genkit)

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
