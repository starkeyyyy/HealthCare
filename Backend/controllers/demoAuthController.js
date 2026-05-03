const jwt = require("jsonwebtoken");
const demoUsers = require("../data/demoUser.json")
const fs = require("fs");
const path = require("path");
const demoUserPath = path.join(__dirname, "../data/demoUser.json");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};
const generateId = () => {
  return Math.floor(100000 + Math.random() * 900000);
}; 
exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const Users = demoUsers.Users;
    const userExists = Users.find(user => user.name == name && user.email == email);
    if (userExists) return res.status(400).json({ message: "User already exists" });
    const userId = generateId();
    const newUser = {userId,  name, email, password };
    Users.push(newUser);
    fs.writeFileSync(demoUserPath , JSON.stringify({Users} , null , 2));
    res.status(201).json({
      _id: newUser.userId,
      name: newUser.name,
      email: newUser.email,
      token: generateToken(userId),
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const Users = demoUsers.Users;
    const user = Users.find(user => user.email == email && user.password == password);
    if (user) {
      res.json({
        _id: user.userId,
        name: user.name,
        email: user.email,
        token: generateToken(user.userId),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
