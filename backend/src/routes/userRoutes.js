import { Router } from 'express';
import { createUser, login, me, preferences } from '../controllers/userController.js';
import { validateRegister, validateLogin } from '../middleware/validator.js';
import { validatePreferences } from '../middleware/validatePreferences.js';
import { authenticate } from '../middleware/auth.js';

export const userRoutes = Router();

// public routes
userRoutes.post('/', validateRegister, createUser);
userRoutes.post('/login', validateLogin, login);

// needs a valid token
userRoutes.get('/me', authenticate, me);
userRoutes.patch('/me/preferences', authenticate, validatePreferences, preferences);
