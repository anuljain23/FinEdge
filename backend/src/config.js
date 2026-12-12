import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 3000),
  dataDir: process.env.DATA_DIR || './src/data',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h'
};

// a missing, placeholder or short secret makes tokens easy to fake
export function isWeakSecret(secret) {
  if (typeof secret !== 'string') {
    return true;
  }

  if (secret === 'change-me') {
    return true;
  }

  return secret.length < 16;
}
