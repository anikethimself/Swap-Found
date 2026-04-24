const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const path = require("path");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    console.error("CRITICAL: MONGODB_URI is not defined in environment variables.");
} else {
    mongoose.connect(MONGODB_URI)
        .then(() => console.log("Connected to MongoDB Atlas"))
        .catch(err => console.error("MongoDB connection error:", err));
}

// Schemas & Models
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String },
    password: { type: String, required: true }
}, { timestamps: true });

const itemSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, enum: ["lost", "found", "exchange"], required: true },
    image: { type: String }, 
    date: { type: Date, required: true },
    owner: {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String }
    }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);
const Item = mongoose.model("Item", itemSchema);

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Serve static files from the 'frontend' directory
app.use(express.static(path.join(__dirname, "..", "frontend")));

// Handle the root route
app.get("/", (_req, res) => {
    res.sendFile(path.join(__dirname, "..", "frontend", "index.html"));
});

app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.post("/api/signup", async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;
        
        const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ error: "Error creating user. Email might already exist." });
        }

        const newUser = new User({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: typeof phone === "string" ? phone.trim() : "",
            password: password
        });

        await newUser.save();
        res.status(201).json({ message: "User created successfully!" });
    } catch (error) {
        res.status(500).json({ error: "Server error during signup" });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: String(email || "").trim().toLowerCase() });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (user.password !== password) {
            return res.status(401).json({ error: "Invalid password" });
        }

        res.status(200).json({
            message: "Login successful",
            user: { name: user.name, email: user.email, phone: user.phone || "" }
        });
    } catch (error) {
        res.status(500).json({ error: "Server error during login" });
    }
});

app.get("/api/items", async (req, res) => {
    try {
        const { category, search } = req.query;
        let query = {};

        if (category && category !== "all") {
            query.category = category.toLowerCase();
        }

        if (search) {
            const searchRegex = new RegExp(String(search).trim(), "i");
            query.$or = [
                { title: searchRegex },
                { description: searchRegex },
                { "owner.name": searchRegex }
            ];
        }

        const items = await Item.find(query).sort({ createdAt: -1 });
        res.status(200).json(items);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch items." });
    }
});

app.get("/api/items/:id", async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ error: "Item not found." });
        }
        res.status(200).json(item);
    } catch (error) {
        res.status(400).json({ error: "Invalid item id." });
    }
});

app.post("/api/items", async (req, res) => {
    try {
        const { title, description, category, image, date, owner } = req.body;

        const newItem = new Item({
            title: title.trim(),
            description: description.trim(),
            category: category.toLowerCase(),
            image: image || "",
            date: new Date(date),
            owner: {
                name: owner.name.trim(),
                email: owner.email.trim().toLowerCase(),
                phone: owner.phone ? owner.phone.trim() : ""
            }
        });

        await newItem.save();
        res.status(201).json(newItem);
    } catch (error) {
        res.status(500).json({ error: "Failed to create item." });
    }
});

app.put("/api/items/:id", async (req, res) => {
    try {
        const { title, description, category, image, date, owner } = req.body;
        const item = await Item.findById(req.params.id);
        
        if (!item) {
            return res.status(404).json({ error: "Item not found." });
        }

        if (item.owner.email !== owner.email.trim().toLowerCase()) {
            return res.status(403).json({ error: "You can only update your own items." });
        }

        item.title = title.trim();
        item.description = description.trim();
        item.category = category.toLowerCase();
        item.image = image || "";
        item.date = new Date(date);
        item.owner.phone = owner.phone ? owner.phone.trim() : "";

        await item.save();
        res.status(200).json(item);
    } catch (error) {
        res.status(400).json({ error: "Failed to update item." });
    }
});

app.delete("/api/items/:id", async (req, res) => {
    try {
        const requesterEmail = String(req.query.requesterEmail || "").trim().toLowerCase();
        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({ error: "Item not found." });
        }

        if (!requesterEmail || item.owner.email !== requesterEmail) {
            return res.status(403).json({ error: "You can only delete your own items." });
        }

        await Item.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Item deleted successfully." });
    } catch (error) {
        res.status(400).json({ error: "Failed to delete item." });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT} (Connected to MongoDB)`);
});
