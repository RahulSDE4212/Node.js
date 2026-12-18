#!/usr/bin/env node

const { readFile, writeFile } = require("node:fs/promises");
const { join } = require("node:path");

const todosFile = join(__dirname, "todos.json");

function showHelp() {
  console.log(`Usage:
  npm start -- add <task>
  npm start -- list
  npm start -- done <id>
  npm start -- delete <id>`);
}

async function loadTodos() {
  let contents;
  try {
    contents = await readFile(todosFile, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const todos = JSON.parse(contents);
  if (
    !Array.isArray(todos) ||
    todos.some(
      (todo) =>
        !todo ||
        !Number.isSafeInteger(todo.id) ||
        todo.id < 1 ||
        typeof todo.title !== "string" ||
        typeof todo.done !== "boolean",
    )
  ) {
    throw new Error(`${todosFile} does not contain a valid todo list`);
  }
  return todos;
}

async function saveTodos(todos) {
  await writeFile(todosFile, `${JSON.stringify(todos, null, 2)}\n`, "utf8");
}

function parseId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error("Todo ID must be a positive integer");
  }
  return Number(value);
}

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (command === "help" || command === "--help" || command === "-h") {
    showHelp();
    return;
  }

  if (command === "add") {
    const title = args.join(" ").trim();
    if (!title) {
      throw new Error("Provide a task to add");
    }

    const todos = await loadTodos();
    const id = todos.reduce((maxId, todo) => Math.max(maxId, todo.id), 0) + 1;
    if (!Number.isSafeInteger(id)) {
      throw new Error("Cannot add another todo: todo IDs are exhausted");
    }

    todos.push({ id, title, done: false });
    await saveTodos(todos);
    console.log(`Added todo ${id}: ${title}`);
    return;
  }

  if (command === "list") {
    const todos = await loadTodos();
    if (todos.length === 0) {
      console.log("No todos yet");
      return;
    }

    for (const todo of todos) {
      console.log(`[${todo.done ? "x" : " "}] ${todo.id} - ${todo.title}`);
    }
    return;
  }

  if (command === "done" || command === "delete") {
    if (args.length !== 1) {
      throw new Error(`Provide one todo ID to ${command}`);
    }

    const id = parseId(args[0]);
    const todos = await loadTodos();
    const index = todos.findIndex((todo) => todo.id === id);
    if (index === -1) {
      throw new Error(`Todo ${id} was not found`);
    }

    if (command === "done") {
      todos[index].done = true;
      await saveTodos(todos);
      console.log(`Marked todo ${id} as done`);
    } else {
      const [deleted] = todos.splice(index, 1);
      await saveTodos(todos);
      console.log(`Deleted todo ${id}: ${deleted.title}`);
    }
    return;
  }

  showHelp();
  throw new Error(`Unknown command: ${command || "(none)"}`);
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
