# Dandy Doers

_Be a Dandy Doer and stay organized with Dandy Doer To-Do Lists!_

Deployed Project: (https://dandy-doers-frontend.vercel.app/)

Sprint Board: [FigJam](https://www.figma.com/board/JvA38iv8Gwq7yqDvcRrC1z/CSC3100?node-id=0-1&t=JVy54PbLG9fA9PVl-1)

## Overview

Dandy Doers is a web-based to-do list application for college students. It brings everyday tasks together in one place, with tools to create lists, find tasks, and manage completed or unwanted items.

## Purpose

College students juggle assignments, deadlines, and study tasks. Dandy Doers offers a convenient, easy-to-update, and visually appealing way to stay organized without relying on paper planners or downloading an app.

## Features

- Create, edit, and delete tasks.
- Open a task details popup to view or edit its name and notes.
- Set a deadline for tasks. An alarm will ring when they are due.
- Choose whether a task should repeat, and if so, daily or weekly.
- View soon-to-be-due tasks in the sidebar, and select the time frame for those tasks to be shown.
- Archive tasks and restore them when needed.
- Move tasks to a deleted section, then restore or permanently delete them.
- Click and drag tasks to reorder them in a list.
- Create, rename, and delete multiple to-do lists.
- Search for tasks by name.
- Alarms and sounds, with customizeable volume.
- Pomodoro timer for focus time.
- Customize website color scheme using preset themes.
- Access the website without downloading an app.
- Log in to your own account with unique lists, tasks, and settings that are private from other users.

## Tech Stack

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: MongoDB
- Deployment: Vercel
- Testing: Vitest (frontend) and Jest (backend)
- Formatting and linting: Prettier and ESLint

## General User Access

1. Go to this link in your browser: [Dandy Doer](https://dandy-doers-frontend.vercel.app/)

2. Login using previously used credentials, or sign up with new ones

3. Start Doing!

## Dev Setup

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Configure `MONGODB_URI` and `TOKEN_SECRET` in `packages/backend/.env`. Set `MONGODB_URI` to your MongoDB connection string and `TOKEN_SECRET` to a long, random secret used to sign authentication tokens.
3. Start the backend from the repository root:

   ```sh
   npm run dev-backend
   ```

4. In a separate terminal, start the frontend:

   ```sh
   npm run dev-frontend
   ```

5. Open the local URL printed by Vite in your browser.

## Dev Commands

Run the test suites:

```sh
npm test
```

Correct and check code style and formatting:

```sh
npm run lint
npm run format
```

Follow the [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html) for code conventions.

## Documentation

Project tasks, progress, ideas, and planning are tracked in our [FigJam board](https://www.figma.com/board/JvA38iv8Gwq7yqDvcRrC1z/CSC3100?node-id=0-1&t=tI2XQA8jwAh9EDha-1).
