
const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const message = document.getElementById("message");

const API = "/api/tasks";

// Display all tasks
async function loadTasks() {
    const response = await fetch(API);
    const tasks = await response.json();

    taskList.innerHTML = "";

    tasks.forEach(task => {
        const li = document.createElement("li");

        if (task.done) {
            li.classList.add("done");
        }

        const span = document.createElement("span");
        span.textContent = task.task;

        // Mark Done / Undo button
        const doneBtn = document.createElement("button");

        doneBtn.textContent = task.done ? "Undo" : "Mark Done";
        doneBtn.className = "done-btn";

        doneBtn.addEventListener("click", async () => {
            const response = await fetch(`${API}/${task.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    done: !task.done
                })
            });

            if (response.ok) {
                loadTasks();
            }
        });

        // Delete button
        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";

        deleteBtn.addEventListener("click", async () => {
            const response = await fetch(`${API}/${task.id}`, {
                method: "DELETE"
            });

            if (response.ok) {
                loadTasks();
            }
        });

        li.appendChild(span);
        li.appendChild(doneBtn);
        li.appendChild(deleteBtn);

        taskList.appendChild(li);
    });
}

// Add task
async function addTask() {
    message.textContent = "";

    const task = taskInput.value;

    const response = await fetch(API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ task })
    });

    const data = await response.json();

    if (!response.ok) {
        message.textContent = data.message;
        return;
    }

    taskInput.value = "";
    loadTasks();
}

// Add button
addBtn.addEventListener("click", addTask);

// Enter key
taskInput.addEventListener("keypress", event => {
    if (event.key === "Enter") {
        addTask();
    }
});

// Load tasks on page refresh
loadTasks();
