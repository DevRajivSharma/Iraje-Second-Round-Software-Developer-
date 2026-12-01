
const express = require("express");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(express.json());

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// Backend array
let tasks = [];
let nextId = 1;

// Home page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Get all tasks
app.get("/api/tasks", (req, res) => {
    res.json(tasks);
});

// Add task
app.post("/api/tasks", (req, res) => {
    const task = req.body.task;

    if (typeof task !== "string" || !task.trim()) {
        return res.status(400).json({
            message: "Task cannot be empty"
        });
    }

    const trimmedTask = task.trim();

    const exists = tasks.some(
        t => t.task.toLowerCase() === trimmedTask.toLowerCase()
    );

    if (exists) {
        return res.status(409).json({
            message: "Task already exists"
        });
    }

    const newTask = {
        id: nextId++,
        task: trimmedTask,
        done: false
    };

    tasks.push(newTask);
    res.status(201).json(newTask);
});

// Mark done or undone
app.patch("/api/tasks/:id", (req, res) => {
    const task = tasks.find(
        t => t.id === Number(req.params.id)
    );

    if (!task) {
        return res.status(404).json({
            message: "Task not found"
        });
    }

    task.done = Boolean(req.body.done);
    res.json(task);
});

// Delete task
app.delete("/api/tasks/:id", (req, res) => {
    const index = tasks.findIndex(
        t => t.id === Number(req.params.id)
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Task not found"
        });
    }

    tasks.splice(index, 1);
    res.json({ message: "Task deleted" });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
