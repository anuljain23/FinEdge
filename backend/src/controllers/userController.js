import { registerUser, loginUser, getUserById, updateUserPreferences } from '../services/userService.js';

export async function createUser(req, res) {
  const user = await registerUser(req.body);
  res.status(201).json({ data: user });
}

export async function login(req, res) {
  const result = await loginUser(req.body);
  res.json({ data: result });
}

// req.user is set by the authenticate middleware
export async function me(req, res) {
  const user = await getUserById(req.user.id);
  res.json({ data: user });
}

export async function preferences(req, res) {
  const user = await updateUserPreferences(req.user.id, req.body);
  res.json({ data: user });
}
