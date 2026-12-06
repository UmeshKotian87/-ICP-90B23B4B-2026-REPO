# TaskFlow: Task Management App

A task manager built with React and Vite for the InternCareerPath Full Stack Web Development internship (Project 2).

**Live demo:** _add your deployed URL here_

## Features
- Create, read, update and delete tasks (CRUD)
- Priority (high, medium, low) and optional due date, with overdue highlighting
- Filter by status and priority, search by title, sort by newest, due date or priority
- Progress bar showing completed tasks
- Data persists in the browser with localStorage
- Responsive layout, keyboard focus styles and screen-reader labels

## Tech and approach
- **React 18 + Vite**
- **State management:** `useReducer` (`src/taskReducer.js`) holds all task changes in one place; `useMemo` derives the filtered and sorted list
- **Persistence:** custom hook `src/hooks/useLocalStorage.js`
- **Styling:** plain CSS, no UI library

## Run locally
```bash
npm install
npm run dev
```
Build for production with `npm run build` (output in `dist/`).

## Deploy
Netlify: build command `npm run build`, publish directory `dist`.
GitHub Pages: upload the contents of `dist/`, or use any Pages deploy action.

## What I learned
_Add 3 to 4 lines on challenges and decisions, for example why useReducer over many useState calls._

## Project structure
```
src/
  App.jsx             UI, filters, form, list
  taskReducer.js      add / update / toggle / delete / clearDone
  hooks/useLocalStorage.js
  App.css
```
