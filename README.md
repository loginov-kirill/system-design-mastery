# System Design Mastery

An interactive learning platform and mastery course for system design concepts. This project features interactive labs and whiteboards to visualize and understand complex system design architectures.

## Technologies Used

- **React 19**: Modern component-based UI.
- **Vite 8**: Extremely fast development server and bundler.
- **Tailwind CSS 4**: Utility-first CSS framework for rapid UI styling.
- **Framer Motion**: Smooth animations and transitions.
- **React Flow**: Node-based UI for interactive graphs and whiteboards.
- **React Router 7**: Declarative routing for React.

## Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed (version 18+ recommended).

### Installation

1. Clone the repository or open the project folder.
2. Install the dependencies:

```bash
npm install
```

### Running the App Locally

To start the development server:

```bash
npm run dev
```


Navigate to `http://localhost:5173` in your browser.

## Available Scripts

- `npm run dev`: Starts the Vite development server.
- `npm run build`: Builds the app for production into the `dist` folder.
- `npm run preview`: Locally previews the production build.
- `npm run test`: Runs unit tests using Vitest.

## Project Structure

- `src/components/`: Reusable UI components.
- `src/pages/`: Main application pages (Home, Whiteboard).
- `src/labs/`: Individual interactive system design labs.
- `src/data/`: Data constants like `labsData` for rendering UI elements.
- `src/context/`: React context providers for global state.
- `src/hooks/`: Custom React hooks.
