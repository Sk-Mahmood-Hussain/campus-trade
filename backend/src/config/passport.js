import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import pool from './db.js';
import dotenv from 'dotenv';

dotenv.config();

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: '/api/auth/google/callback',
      proxy: true
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;
        const googleId = profile.id;
        const name = profile.displayName;
        const profilePhoto = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

        // 1. Check if user already exists with this googleId
        const [existingGoogleUser] = await pool.query('SELECT * FROM users WHERE google_id = ?', [googleId]);
        if (existingGoogleUser.length > 0) {
          return done(null, existingGoogleUser[0]);
        }

        // 2. Check if user already exists with this email
        const [existingEmailUser] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existingEmailUser.length > 0) {
          // Link google_id and photo
          await pool.query(
            'UPDATE users SET google_id = ?, profile_photo = COALESCE(profile_photo, ?) WHERE email = ?',
            [googleId, profilePhoto, email]
          );
          const [updatedUser] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
          return done(null, updatedUser[0]);
        }

        // 3. Create new user
        // Default role is 'student', is_verified is FALSE
        await pool.query(
          `INSERT INTO users (google_id, name, email, profile_photo, role, is_verified, is_banned) 
           VALUES (?, ?, ?, ?, 'student', FALSE, FALSE)`,
          [googleId, name, email, profilePhoto]
        );

        const [newUser] = await pool.query('SELECT * FROM users WHERE google_id = ?', [googleId]);
        return done(null, newUser[0]);
      } catch (error) {
        return done(error, null);
      }
    }
  )
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
    done(null, rows[0]);
  } catch (error) {
    done(error, null);
  }
});

export default passport;
