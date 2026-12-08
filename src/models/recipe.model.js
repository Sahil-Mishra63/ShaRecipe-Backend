import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: String,
            required: true,
            trim: true
        }
    },
    { _id: false}
);

const nutritionSchema = new mongoose.Schema(
    {
        calories: {type: Number, default:0, min: 0},
        protein: {type: Number, default:0, min: 0},
        carbohydrates: {type: Number, default:0, min: 0},
        fat: {type: Number, default:0, min: 0},
    },
    {_id: false}
);

const recipeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    image: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Breakfast',
        'Lunch',
        'Dinner',
        'Snacks',
        'Desserts',
        'Beverages'
      ]
    },
    cuisine: {
      type: String,
      trim: true,
      default: ''
    },
    cookingTime: {
      type: Number,
      required: true,
      min: 0
    },
    preparationTime: {
      type: Number,
      default: 0,
      min: 0
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy'
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    ratingCount: {
        type: Number,
        default: 0,
        min: 0
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ''
    },
    servings: {
      type: Number,
      default: 1,
      min: 1
    },
    ingredients: {
      type: [ingredientSchema],
      validate: {
        validator: value => value.length > 0,
        message: 'At least one ingredient is required.'
      }
    },
    instructions: {
      type: [String],
      validate: {
        validator: value =>
          value.length > 0 && value.every(step => step.trim().length > 0),
        message: 'At least one valid instruction is required.'
      }
    },
    nutrition: {
      type: nutritionSchema,
      default: () => ({})
    },
    dietaryTags: {
      type: [String],
      default: []
    },
    keywords: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['Draft', 'Published'],
      default: 'Draft'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Useful for public recipe browsing
recipeSchema.index({ status: 1, createdAt: -1 });
recipeSchema.index({ category: 1, status: 1 });
recipeSchema.index({ name: 'text', description: 'text', cuisine: 'text' });

const Recipe = mongoose.model('Recipe', recipeSchema);

export default Recipe;