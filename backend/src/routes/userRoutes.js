import { Router } from 'express';
import { createUser } from '../controllers/userController.js';
export const userRoutes = Router();
userRoutes.post('/', createUser);
