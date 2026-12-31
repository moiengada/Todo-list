const STORAGE_KEY = "todo-list-tasks";

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const taskListHeading = document.querySelector("#taskListHeading");
const emptyState = document.querySelector("#emptyState");
const clearCompletedButton = document.querySelector("#clearCompleted");
const filterButtons = document.querySelectorAll(".filter");

let tasks = loadTasks();
let currentFilter = "all";
let initialRender = true;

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
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    text,
    completed: false,
  };

  tasks.unshift(task);
  taskInput.value = "";
  saveTasks();
  renderTasks(task.id);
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

renderTasks();
