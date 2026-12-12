import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { userModel } from '../models/userModel.js';
import { AppError } from '../utils/errors.js';

// never send the password hash back to the client
export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    preferences: { currency: user.preferences?.currency ?? 'INR' },
    createdAt: user.createdAt
  };
}

export async function registerUser({ name, email, password }) {
  const cleanEmail = email.trim().toLowerCase();

  // hash before taking the file lock, hashing is slow
  const passwordHash = await bcrypt.hash(password, 10);

  return userModel.update((users) => {
    const alreadyExists = users.some(u => u.email === cleanEmail);
    if (alreadyExists) {
      throw new AppError('Email already registered', 409);
    }

    const user = {
      id: randomUUID(),
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      preferences: { currency: 'INR' },
      createdAt: new Date().toISOString()
    };
    users.push(user);

    return toPublicUser(user);
  });
}

export async function getUserById(id) {
  const users = await userModel.list();
  const user = users.find(u => u.id === id);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return toPublicUser(user);
}

export async function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  const users = await userModel.list();
  const user = users.find(u => u.email === cleanEmail);

  // same message for both cases so nobody can guess which emails exist
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  // "sub" holds the user id, the auth middleware reads it back from here
  // nothing else goes in, anyone holding the token can read what's inside
  const token = jwt.sign({}, config.jwtSecret, {
    subject: user.id,
    expiresIn: config.jwtExpiresIn
  });

  return { token, user: toPublicUser(user) };
}

// Update only the authenticated user's preferences inside the serialized write.
export async function updateUserPreferences(userId, preferences) {
  return userModel.update((users) => {
    const user = users.find((item) => item.id === userId);

    if (!user) {
      throw new AppError('User not found', 404);
    }

    user.preferences = { currency: preferences.currency };
    return toPublicUser(user);
  });
}
