
const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const PORT = 3000;
const USERS_FILE = path.join(__dirname, "users.json");

app.use(express.json());

/**
 * Reads and parses users directly from users.json (no in-memory array state).
 */
async function readUsersFromFile() {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf-8");
    if (!raw.trim()) {
      return [];
    }
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") {
      await fs.writeFile(USERS_FILE, "[]\n", "utf-8");
      return [];
    }
    throw err;
  }
}

/**
 * Persists users directly to users.json.
 */
async function writeUsersToFile(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2) + "\n", "utf-8");
}

// 1. Add User — POST /user (ensure email does not already exist)
app.post("/user", async (req, res) => {
  try {
    const { name, age, email } = req.body || {};

    if (!name || age === undefined || !email) {
      return res
        .status(400)
        .json({ message: "name, age, and email are required." });
    }

    const users = await readUsersFromFile();
    const emailExists = users.some((user) => user.email === email);

    if (emailExists) {
      return res.status(409).json({ message: "Email already exists." });
    }

    const nextId =
      users.length > 0
        ? Math.max(...users.map((user) => Number(user.id) || 0)) + 1
        : 1;

    users.push({ id: nextId, name, age, email });
    await writeUsersToFile(users);

    return res.status(201).json({ message: "User added successfully." });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 2. Update User by ID — PATCH /user/:id
app.patch("/user/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, age, email } = req.body || {};

    const users = await readUsersFromFile();
    const user = users.find((u) => Number(u.id) === id);

    if (!user) {
      return res.status(404).json({ message: "User ID not found." });
    }

    if (
      email !== undefined &&
      users.some((u) => u.email === email && Number(u.id) !== id)
    ) {
      return res.status(409).json({ message: "Email already exists." });
    }

    const updatedFields = [];
    if (name !== undefined) {
      user.name = name;
      updatedFields.push("name");
    }
    if (age !== undefined) {
      user.age = age;
      updatedFields.push("age");
    }
    if (email !== undefined) {
      user.email = email;
      updatedFields.push("email");
    }

    await writeUsersToFile(users);

    const fieldsText =
      updatedFields.length > 0 ? ` ${updatedFields.join(", ")}` : "";
    return res
      .status(200)
      .json({ message: `User${fieldsText} updated successfully.` });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 3. Delete User by ID (from optional params or request body) — DELETE /user{/:id}
app.delete("/user{/:id}", async (req, res) => {
  try {
    const rawId = req.params.id !== undefined ? req.params.id : req.body?.id;
    const id = Number(rawId);

    if (rawId === undefined || Number.isNaN(id)) {
      return res.status(404).json({ message: "User ID not found." });
    }

    const users = await readUsersFromFile();
    const userIndex = users.findIndex((u) => Number(u.id) === id);

    if (userIndex === -1) {
      return res.status(404).json({ message: "User ID not found." });
    }

    users.splice(userIndex, 1);
    await writeUsersToFile(users);

    return res.status(200).json({ message: "User deleted successfully." });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 4. Get User By Name (query param ?name=...) — GET /user/getByName
app.get("/user/getByName", async (req, res) => {
  try {
    const { name } = req.query;

    if (!name) {
      return res.status(404).json({ message: "User name not found." });
    }

    const users = await readUsersFromFile();
    const user =
      users.find((u) => u.name === name) ||
      users.find(
        (u) => String(u.name).toLowerCase() === String(name).toLowerCase()
      );

    if (!user) {
      return res.status(404).json({ message: "User name not found." });
    }

    return res.status(200).json(user);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 5. Get All Users — GET /user
app.get("/user", async (req, res) => {
  try {
    const users = await readUsersFromFile();
    return res.status(200).json(users);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 6. Filter Users by Minimum Age (query param ?minAge=...) — GET /user/filter
app.get("/user/filter", async (req, res) => {
  try {
    const minAge = Number(req.query.minAge);

    if (req.query.minAge === undefined || Number.isNaN(minAge)) {
      return res.status(404).json({ message: "no user found" });
    }

    const users = await readUsersFromFile();
    const filteredUsers = users.filter((u) => Number(u.age) >= minAge);

    if (filteredUsers.length === 0) {
      return res.status(404).json({ message: "no user found" });
    }

    return res.status(200).json(filteredUsers);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// 7. Get User by ID — GET /user/:id
app.get("/user/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const users = await readUsersFromFile();
    const user = users.find((u) => Number(u.id) === id);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(200).json(user);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// Handle malformed JSON bodies cleanly
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload." });
  }
  return next(err);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
