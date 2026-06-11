You are a senior Full Stack Engineer, Mobile Developer, Computer Vision Engineer, and UI/UX Designer.

Build a production-ready Rubik's Cube Solver web application similar to popular Rubik's Cube solver mobile apps.

## Tech Stack

Frontend:

* Next.js 15 (App Router)
* TypeScript
* Tailwind CSS
* shadcn/ui
* React Three Fiber (3D cube visualization)
* Framer Motion

Computer Vision:

* OpenCV.js
* Browser Camera API
* Color detection algorithms

Cube Solving:

* Kociemba Two-Phase Algorithm
* Efficient move generation
* Optimal solution calculation

State Management:

* Zustand

## Core Features

### 1. Camera Cube Scanner

* Access device camera
* Scan all 6 faces of a Rubik's Cube
* Real-time color detection
* Overlay grid on camera preview
* Auto-detect cube stickers
* Manual correction option
* Validation before proceeding

### 2. Manual Cube Input

* Interactive 3x3 cube editor
* Click stickers to assign colors
* Color picker
* Face navigation
* Cube state validation
* Error handling for impossible cube states

### 3. Cube Solver Engine

* Implement Kociemba algorithm
* Generate shortest possible solution
* Display move notation:

  * R
  * R'
  * R2
  * L
  * U
  * D
  * F
  * B
* Show total move count
* Show estimated solve time

### 4. 3D Cube Visualization

* Fully interactive 3D cube
* Rotate cube using mouse/touch
* Animate solving moves
* Play/Pause controls
* Next step
* Previous step
* Speed controls
* Reset animation

### 5. Solution Tutorial Mode

* Step-by-step instructions
* Highlight affected faces
* Explain current move
* Progress indicator
* Current move display
* Remaining moves counter

### 6. Cube Validation

* Detect invalid color counts
* Detect impossible cube configurations
* Display meaningful error messages
* Suggest corrections

### 7. Responsive Design

* Mobile-first
* Tablet support
* Desktop support
* Touch-friendly controls

## Pages

### Home Page

* Hero section
* Start Solving button
* Manual Input button
* Features section
* How It Works section

### Scan Page

* Camera feed
* Face scanning progress
* Detection overlay
* Retake button

### Manual Entry Page

* Cube editor
* Color palette
* Validation status

### Solution Page

* 3D cube viewer
* Solution moves
* Playback controls
* Statistics

## UI Requirements

* Modern design
* Dark mode support
* Glassmorphism effects
* Smooth animations
* Professional appearance
* Accessible components
* Loading states
* Error states
* Toast notifications

## Project Structure

Create a scalable architecture:

/app
/components
/features
/lib
/hooks
/store
/types
/utils
/algorithms
/opencv
/public

## Deliverables

1. Complete source code
2. TypeScript types
3. Reusable components
4. Kociemba solver implementation
5. OpenCV integration
6. 3D cube renderer
7. Responsive layouts
8. Documentation
9. Environment configuration
10. Production deployment guide

## Additional Requirements

* Follow clean architecture principles.
* Use best coding practices.
* Add comments for complex logic.
* Implement proper error handling.
* Optimize performance.
* Use lazy loading where appropriate.
* Ensure TypeScript strict mode passes.
* Ensure ESLint passes with zero errors.
* Ensure the application is production-ready.

Generate the implementation step-by-step, starting with project architecture, folder structure, dependencies, and then build each feature completely.

