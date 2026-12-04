import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

import connectDB from '../config/database.js'
import User from '../models/user.model.js'

dotenv.config();

const seedAdmin = async () => {
    try{
        const adminName = process.env.ADMIN_NAME;
        const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
        const adminPassword = process.env.ADMIN_PASSWORD;

        if(!adminName || !adminEmail || !adminPassword){
            throw new Error(
                'Please configure ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD in .env'
            );
        }

        if(adminPassword.length < 12){
            throw new Error(
                'Admin password must contain at least 12 characters'
            );
        }

        await connectDB();
        await User.init();

        const existingAdmin = await User.findOne({role: 'ADMIN'});

        if(existingAdmin){
            console.log("An admin account already exist");
            console.log('Admin Email: ', existingAdmin.email);
            return;
        }

        const existingUser = await User.findOne({
            email: adminEmail
        });

        if(existingUser){
            throw new Error('This email already belongs to another account. Choose a different ADMIN_EMAIL.');
        }

        const hashedPassword = await bcrypt.hash(adminPassword, 12);

        const admin = await User.create({
            name: adminName,
            email: adminEmail,
            password: hashedPassword,
            role: 'ADMIN'
        });

        console.log('ADMIN ACCOUNT CREATED SUCCESSFULLY');
        console.log('Admin ID:', admin._id);
        console.log('Admin Email:', admin.email);
        console.log('Admin Role:', admin.role);
    } catch(error){
        console.error('Admin seeding failed', error.message);
        process.exitCode = 1;
    } finally{
        const mongoose = await import('mongoose');
        await mongoose.default.connection.close();
    }
};

seedAdmin();