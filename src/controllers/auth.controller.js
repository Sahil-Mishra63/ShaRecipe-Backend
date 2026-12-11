import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import crypto from 'node:crypto';
import { sendEmail } from '../config/mail.js';
import { passwordResetEmail } from '../utils/emailTemplate.js';

// Generates a JWT containing the user's ID and role.
const generateToken = (user) => {
    if(!process.env.JWT_SECRET){
        throw new Error('JWT_SECRET is not configured.');
    }

    return jwt.sign(
        {
            userId: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d'
        }
    );
};

// Registers a new user after validating details and hashing the password.
export const registerUser = async(req, res) => {
    try{
        const {name, email, password, role} = req.body;

        if(!name || !email || !password || !role){
            return res.status(400).json({
                success: false,
                message: 'Please provide name, email, password and role'
            });
        }

        const allowedRoles = ['USER', 'RECIPE_CREATOR'];
        if(!allowedRoles.includes(role)){
            return res.status(400).json({
                success: false,
                message: 'Invalid role, Choose "USER" or "RECIPE_CREATOR"'
            });
        }

        if(password.length < 8){
            return res.status(400).json({
                success: false,
                message: 'Password must contain atleast 8 characters'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if(existingUser){
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: 'Account registered successfully',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch(error){
        console.error("Registration Error ", error);

        if(error.code === 11000){
            return res.status(409).json({
                success: false,
                message: "An account with this email already exist"
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Registration failed, please try again'
        });
    }
};

// Authenticates an existing user and returns a JWT for authorized access.
export const loginUser = async (req, res) => {
    try{
        const {email, password} = req.body;

        if(!email || !password){
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
        }).select('+password');

        if(!user){
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if(!isPasswordValid){
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        if (user.isBlocked) {
            return res.status(403).json({
                success: false,
                message: 'Your account has been blocked. Please contact the administrator.'
            });
        }

        const token = generateToken(user);
        return res.status(200).json({
            success: true,
            message: 'Login successfull',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch(error){
        console.error('Login error', error);

        return res.status(500).json({
            success: false,
            message: "Login failed, please try again"
        });
    }
};

// Generates a password reset token and emails the reset link.
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email address.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });


    const genericResponse = {
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent.'
    };

    if (!user) {
      return res.status(200).json(genericResponse);
    }


    const resetToken = crypto.randomBytes(32).toString('hex');

 
    const tokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);

    await user.save();

    const resetUrl =
      `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Reset your SHARECIPE password',
        html: passwordResetEmail(user.name, resetUrl)
      });
    } catch (emailError) {
      
      user.resetPasswordTokenHash = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      console.error('Password reset email error:', emailError.message);

      return res.status(503).json({
        success: false,
        message: 'Unable to send the reset email right now. Please try again later.'
      });
    }

    return res.status(200).json(genericResponse);

  } catch (error) {
    console.error('Forgot password error:', error);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.'
    });
  }
};

// Verifies the reset token and securely updates the user's password.
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Reset token and new password are required.'
      });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters.'
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    }).select('+resetPasswordTokenHash +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid or has expired.'
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. Please log in.'
    });

  } catch (error) {
    console.error('Reset password error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to reset your password. Please try again.'
    });
  }
};
