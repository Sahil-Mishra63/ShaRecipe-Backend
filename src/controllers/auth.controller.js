import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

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