# Todo List Application

A simple, responsive todo list app built with HTML, CSS, and JavaScript.

## Features

- Navbar shortcuts to the task list and add-task form
- Import and export tasks as JSON; imports merge with your current tasks
- Switch between light and dark themes; your preference is saved
- Add tasks
- Mark tasks as active or completed
- Delete individual tasks
- Clear all completed tasks
- Filter tasks by All, Active, or Completed
- Automatically save tasks in browser local storage

## Getting Started

Open `index.html` directly in a web browser, or start a local server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Usage

1. Enter a task in the input field.
2. Click **Add** or press Enter.
3. Use the checkbox to mark a task as completed.
4. Use the **Delete** button to remove a task.
5. Use the filter buttons to show All, Active, or Completed tasks.
6. Click **Clear completed** to remove every completed task.

Tasks remain available after refreshing or reopening the page because they are stored in the browser's local storage.
