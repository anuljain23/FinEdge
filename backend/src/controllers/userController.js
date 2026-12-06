import { registerUser } from '../services/userService.js';
export async function createUser(req, res) { res.status(201).json({ data: await registerUser(req.body) }); }
