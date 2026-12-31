const STORAGE_KEY = "todo-list-tasks";
const THEME_STORAGE_KEY = "todo-list-theme";

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const taskListHeading = document.querySelector("#taskListHeading");
const emptyState = document.querySelector("#emptyState");
const clearCompletedButton = document.querySelector("#clearCompleted");
const filterButtons = document.querySelectorAll(".filter");
const importTasksButton = document.querySelector("#importTasks");
const exportTasksButton = document.querySelector("#exportTasks");
const importFileInput = document.querySelector("#importFile");
const dataStatus = document.querySelector("#dataStatus");
const themeToggleButton = document.querySelector("#themeToggle");

let tasks = loadTasks();
let currentFilter = "all";
let initialRender = true;
let currentTheme = "light";

function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(savedTasks)
      ? savedTasks.map((task) => ({ ...task, completed: task.completed === true }))
      : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createTaskId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

function showDataStatus(message, isError = false) {
  dataStatus.textContent = message;
  dataStatus.classList.toggle("error", isError);
  dataStatus.hidden = !message;
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    showDataStatus(error.message || "Could not load the saved theme.", true);
    return "light";
  }
}

function applyTheme(theme, persist = true) {
  document.documentElement.dataset.theme = theme;
  const nextTheme = theme === "dark" ? "light" : "dark";
  themeToggleButton.textContent = `${nextTheme === "dark" ? "Dark" : "Light"} mode`;
  themeToggleButton.setAttribute("aria-label", `Switch to ${nextTheme} mode`);

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      showDataStatus(error.message || "Could not save the theme preference.", true);
    }
  }
}

function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }

  if (currentFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }

  return tasks;
}

function updateFilterCounts() {
  const activeCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.filter((task) => task.completed).length;

  filterButtons.forEach((button) => {
    if (button.dataset.filter === "all") {
      button.textContent = `All (${tasks.length})`;
    } else if (button.dataset.filter === "active") {
      button.textContent = `Active (${activeCount})`;
    } else {
      button.textContent = `Completed (${completedCount})`;
    }
  });
}

function renderTasks(enteringTaskId = null, animateVisible = false) {
  const visibleTasks = getVisibleTasks();
  const filterLabels = {
    all: "All tasks",
    active: "Active tasks",
    completed: "Completed tasks",
  };
  taskListHeading.textContent = filterLabels[currentFilter];
  taskList.replaceChildren();

  visibleTasks.forEach((task, index) => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " completed" : ""}`;
    if (initialRender || animateVisible || task.id === enteringTaskId) {
      item.classList.add("task-item-entering");
      item.style.animationDelay = `${Math.min(index, 6) * 55}ms`;
    }
    item.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.text} as ${task.completed ? "active" : "completed"}`);

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const status = document.createElement("span");
    status.className = `task-status${task.completed ? " completed" : ""}`;
    status.textContent = task.completed ? "Completed" : "Active";

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${task.text}`);

    item.append(checkbox, text, status, deleteButton);
    taskList.append(item);
  });

  emptyState.classList.toggle("hidden", visibleTasks.length > 0);
  if (visibleTasks.length === 0) {
    emptyState.textContent = `No ${currentFilter === "all" ? "" : `${currentFilter} `}tasks here yet.`;
  }
  updateFilterCounts();
  initialRender = false;
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    taskInput.focus();
    return;
  }

  const task = {
    id: createTaskId(),
    text,
    completed: false,
  };

  tasks.unshift(task);
  taskInput.value = "";
  saveTasks();
  renderTasks(task.id);
});

exportTasksButton.addEventListener("click", () => {
  const file = new Blob([JSON.stringify(tasks, null, 2)], {
    type: "application/json",
  });
  const downloadUrl = URL.createObjectURL(file);
  const downloadLink = document.createElement("a");
  downloadLink.href = downloadUrl;
  downloadLink.download = `todo-tasks-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  showDataStatus(`Exported ${tasks.length} task${tasks.length === 1 ? "" : "s"}.`);
});

importTasksButton.addEventListener("click", () => {
  importFileInput.click();
});

importFileInput.addEventListener("change", async () => {
  const file = importFileInput.files[0];
  if (!file) {
    return;
  }

  try {
    const importedData = JSON.parse(await file.text());
    if (!Array.isArray(importedData)) {
      throw new Error("The file must contain a JSON array of tasks.");
    }

    const importedTasks = importedData.map((task, index) => {
      if (
        !task ||
        typeof task !== "object" ||
        Array.isArray(task) ||
        typeof task.text !== "string" ||
        task.text.trim().length === 0 ||
        task.text.trim().length > 120
      ) {
        throw new Error(`Task ${index + 1} must have text between 1 and 120 characters.`);
      }
      if (task.id !== undefined && typeof task.id !== "string") {
        throw new Error(`Task ${index + 1} has an invalid ID.`);
      }
      if (task.completed !== undefined && typeof task.completed !== "boolean") {
        throw new Error(`Task ${index + 1} has an invalid completion status.`);
      }

      return {
        id: task.id || createTaskId(),
        text: task.text.trim(),
        completed: task.completed === true,
      };
    });

    const knownIds = new Set(tasks.map((task) => task.id));
    const tasksToAdd = importedTasks.filter((task) => {
      if (knownIds.has(task.id)) {
        return false;
      }
      knownIds.add(task.id);
      return true;
    });

    tasks = [...tasksToAdd, ...tasks];
    saveTasks();
    renderTasks(tasksToAdd[0]?.id ?? null);

    const skippedCount = importedTasks.length - tasksToAdd.length;
    showDataStatus(
      tasksToAdd.length
        ? `Imported ${tasksToAdd.length} task${tasksToAdd.length === 1 ? "" : "s"}${skippedCount ? `; skipped ${skippedCount} duplicate${skippedCount === 1 ? "" : "s"}` : ""}.`
        : importedTasks.length
          ? "Those tasks are already in your list."
          : "No tasks found in that file.",
    );
  } catch (error) {
    showDataStatus(error.message || "Could not import this file.", true);
  } finally {
    importFileInput.value = "";
  }
});

themeToggleButton.addEventListener("click", () => {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(currentTheme);
});

taskList.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement) || !event.target.matches(".task-check")) {
    return;
  }

  const item = event.target.closest(".task-item");
  const task = tasks.find((candidate) => candidate.id === item.dataset.id);
  if (task) {
    task.completed = event.target.checked;
    saveTasks();
    renderTasks(null, true);
  }
});

taskList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-button");
  if (!deleteButton) {
    return;
  }

  const item = deleteButton.closest(".task-item");
  if (item.classList.contains("task-item-removing")) {
    return;
  }

  deleteButton.disabled = true;
  item.classList.add("task-item-removing");
  item.addEventListener(
    "animationend",
    () => {
      tasks = tasks.filter((task) => task.id !== item.dataset.id);
      saveTasks();
      renderTasks(null, true);
    },
    { once: true },
  );
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks(null, true);
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((candidate) => {
      candidate.classList.toggle("active", candidate === button);
    });
    renderTasks(null, true);
  });
});

currentTheme = loadTheme();
applyTheme(currentTheme, false);
renderTasks();
