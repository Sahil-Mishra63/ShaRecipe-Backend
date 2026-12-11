import mongoose from 'mongoose';

const plannedRecipeSchema = new mongoose.Schema(
    {
        recipeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Recipe',
            required: true
        },

        servings: {
            type: Number,
            required: true,
            min: 1,
            default: 1
        }
    },
    { _id: true }
);

const mealSlotSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS'],
            required: true
        },

        recipes: {
            type: [plannedRecipeSchema],
            default:[]
        }
    },
    { _id: false }
);

const daySchema = new mongoose.Schema(
    {
        date: {
            type: String,
            required: true
        },

        meals: {
            type: [mealSlotSchema],
            default: []
        }
    },
    { _id: false }
);

const mealPlanSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        weekStartDate: {
            type: Date,
            required: true
        },

        days: {
            type: [daySchema],
            default: []
        }
    },
    { timestamps: true }
);

mealPlanSchema.index(
    { userId: 1, weekStartDate: 1 },
    { unique: true }
);

const MealPlan = mongoose.model('MealPlan', mealPlanSchema);

export default MealPlan;