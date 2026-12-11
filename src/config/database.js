import mongoose from 'mongoose';

// Establishes a connection to the MongoDB Atlas database.
const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB atlas connected successfully");
    } catch(error){
        console.error("MongoDB atlas connection failed: ", error.message);
        process.exit(1);
    }
};

export default connectDB;