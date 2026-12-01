const express = require("express");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

const dataFile = path.join(__dirname, "data.json");

const allowedCollections = [
    "products",
    "customers",
    "sales",
    "orders",
    "properties",
    "expenses"
];

function readData() {
    if (!fs.existsSync(dataFile)) {
        fs.writeFileSync(dataFile, "{}");
    }

    return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

function saveData(data) {
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

// BACKEND STATUS
app.get("/api", (req, res) => {
    res.json({
        message: "BizPilot AI Backend is Running!"
    });
});

// SIGN UP
app.post("/api/auth/signup", async (req, res) => {
    try {
        const { name, username, email, password } = req.body;

        if (!name || !username || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const data = readData();
        data.users = data.users || [];

        const existingUser = data.users.find(user =>
            user.username.toLowerCase() === username.toLowerCase() ||
            user.email.toLowerCase() === email.toLowerCase()
        );

        if (existingUser) {
            return res.status(409).json({
                message: "Username or email already exists"
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const newUser = {
            id: Date.now().toString(),
            name,
            username,
            email,
            passwordHash,
            createdAt: new Date().toISOString()
        };

        data.users.push(newUser);
        saveData(data);

        res.status(201).json({
            message: "Account created successfully!",
            user: {
                id: newUser.id,
                name: newUser.name,
                username: newUser.username,
                email: newUser.email
            }
        });

    } catch (error) {
        console.error("Signup error:", error);
        res.status(500).json({
            message: "Signup failed. Please try again."
        });
    }
});

// LOGIN
app.post("/api/auth/login", async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({
                message: "Username/email and password are required"
            });
        }

        const data = readData();
        data.users = data.users || [];

        const user = data.users.find(user =>
            user.username.toLowerCase() === identifier.toLowerCase() ||
            user.email.toLowerCase() === identifier.toLowerCase()
        );

        if (!user) {
            return res.status(401).json({
                message: "Incorrect username/email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Incorrect username/email or password"
            });
        }

        res.json({
            message: "Login successful!",
            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            message: "Login failed. Please try again."
        });
    }
});

// GET SETTINGS
app.get("/api/settings", (req, res) => {
    try {
        const data = readData();

        res.json(data.settings || {
            businessName: "",
            businessEmail: "",
            userName: "",
            notifications: "enabled"
        });

    } catch (error) {
        console.error("Get settings error:", error);
        res.status(500).json({
            message: "Could not load settings"
        });
    }
});

// SAVE SETTINGS
app.put("/api/settings", (req, res) => {
    try {
        const {
            businessName,
            businessEmail,
            userName,
            notifications
        } = req.body;

        if (!businessName || !businessEmail || !userName) {
            return res.status(400).json({
                message: "Please fill in all information"
            });
        }

        const data = readData();

        data.settings = {
            businessName: businessName.trim(),
            businessEmail: businessEmail.trim(),
            userName: userName.trim(),
            notifications: notifications === "disabled"
                ? "disabled"
                : "enabled"
        };

        saveData(data);

        res.json({
            message: "Settings saved successfully!",
            settings: data.settings
        });

    } catch (error) {
        console.error("Save settings error:", error);
        res.status(500).json({
            message: "Could not save settings"
        });
    }
});

// GET COLLECTION
app.get("/api/:collection", (req, res) => {
    const { collection } = req.params;

    if (!allowedCollections.includes(collection)) {
        return res.status(404).json({
            message: "Invalid collection"
        });
    }

    const data = readData();
    res.json(data[collection] || []);
});

// ADD ITEM
app.post("/api/:collection", (req, res) => {
    const { collection } = req.params;

    if (!allowedCollections.includes(collection)) {
        return res.status(404).json({
            message: "Invalid collection"
        });
    }

    const data = readData();
    data[collection] = data[collection] || [];

    const newItem = {
        id: Date.now().toString(),
        ...req.body
    };

    data[collection].push(newItem);
    saveData(data);

    res.status(201).json(newItem);
});

// UPDATE ITEM
app.put("/api/:collection/:id", (req, res) => {
    const { collection, id } = req.params;

    if (!allowedCollections.includes(collection)) {
        return res.status(404).json({
            message: "Invalid collection"
        });
    }

    const data = readData();
    data[collection] = data[collection] || [];

    const index = data[collection].findIndex(
        item => item.id === id
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Item not found"
        });
    }

    data[collection][index] = {
        ...data[collection][index],
        ...req.body,
        id
    };

    saveData(data);
    res.json(data[collection][index]);
});

// DELETE ITEM
app.delete("/api/:collection/:id", (req, res) => {
    const { collection, id } = req.params;

    if (!allowedCollections.includes(collection)) {
        return res.status(404).json({
            message: "Invalid collection"
        });
    }

    const data = readData();
    data[collection] = data[collection] || [];

    const originalLength = data[collection].length;

    data[collection] = data[collection].filter(
        item => item.id !== id
    );

    if (data[collection].length === originalLength) {
        return res.status(404).json({
            message: "Item not found"
        });
    }

    saveData(data);

    res.json({
        message: "Item deleted successfully"
    });
});

// START SERVER
app.listen(PORT, () => {
    console.log(
        `BizPilot AI server running at http://localhost:${PORT}`
    );
});
