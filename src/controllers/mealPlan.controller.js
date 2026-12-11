import mongoose from "mongoose";
import MealPlan from '../models/mealPlan.model.js';
import Recipe from '../models/recipe.model.js';

// It normalizes any given date to the Monday of its week.
const getWeekStart = (dateValue) => {
    const date = new Date(dateValue);

    if(Number.isNaN(date.getTime())){
        return null;
    }

    const utcDate = new Date(Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate()
    ));

    const day = utcDate.getUTCDay();
    const difference = day === 0 ? -6 : 1 - day;

    utcDate.setUTCDate(utcDate.getUTCDate() + difference);

    return utcDate;
};

const formatDate = (date) => {
  return date.toISOString().split('T')[0];
};

// Populates recipe details inside the saved meal plan.
const populateMealPlan = (query) => {
  return query.populate({
    path: 'days.meals.recipes.recipeId',
    select: 'name image category cuisine cookingTime servings nutrition ingredients status'
  });
};

// GET /api/meal-plans - Fetches the authenticated user's meal plan for a selected week.
export const getWeeklyMealPlan = async (req, res) => {
  try {
    const { weekStartDate } = req.query;

    if (!weekStartDate) {
      return res.status(400).json({
        success: false,
        message: 'Week start date is required.'
      });
    }

    const weekStart = getWeekStart(weekStartDate);

    if (!weekStart) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date.'
      });
    }

    const mealPlan = await populateMealPlan(
      MealPlan.findOne({
        userId: req.user.userId,
        weekStartDate: weekStart
      })
    );

    return res.status(200).json({
      success: true,
      mealPlan
    });

  } catch (error) {
    console.error('Get weekly meal plan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your meal plan.'
    });
  }
};

// PUT /api/meal-plans/week - Saves the authenticated user's weekly meal plan.
export const saveWeeklyMealPlan = async (req, res) => {
  try {
    const { weekStartDate, days } = req.body;

    if (!weekStartDate || !Array.isArray(days) || days.length !== 7) {
      return res.status(400).json({
        success: false,
        message: 'A valid week start date and seven days are required.'
      });
    }

    const weekStart = getWeekStart(weekStartDate);

    if (!weekStart) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid week start date.'
      });
    }

    const mealTypes = [
      'BREAKFAST',
      'LUNCH',
      'DINNER',
      'SNACKS'
    ];

    const expectedDates = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setUTCDate(date.getUTCDate() + index);
      return formatDate(date);
    });

    const receivedDates = new Set();
    const recipeIds = [];

    // Validate all seven days and their meal slots.
    for (const day of days) {
      if (!day.date || !Array.isArray(day.meals)) {
        return res.status(400).json({
          success: false,
          message: 'Each day must contain a date and meals array.'
        });
      }

      if (
        !expectedDates.includes(day.date) ||
        receivedDates.has(day.date)
      ) {
        return res.status(400).json({
          success: false,
          message: 'The meal plan contains an invalid or duplicate date.'
        });
      }

      receivedDates.add(day.date);

      const receivedMealTypes = new Set();

      for (const meal of day.meals) {
        if (
          !mealTypes.includes(meal.type) ||
          receivedMealTypes.has(meal.type) ||
          !Array.isArray(meal.recipes)
        ) {
          return res.status(400).json({
            success: false,
            message: 'Invalid or duplicate meal slot.'
          });
        }

        receivedMealTypes.add(meal.type);

        for (const item of meal.recipes) {
          if (
            !item.recipeId ||
            !mongoose.isValidObjectId(item.recipeId)
          ) {
            return res.status(400).json({
              success: false,
              message: 'One or more recipe IDs are invalid.'
            });
          }

          const servings = Number(item.servings);

          if (
            !Number.isInteger(servings) ||
            servings < 1 ||
            servings > 100
          ) {
            return res.status(400).json({
              success: false,
              message: 'Recipe servings must be between 1 and 100.'
            });
          }

          recipeIds.push(item.recipeId);
        }
      }

      // Ensure all four meal slots are present.
      if (receivedMealTypes.size !== 4) {
        return res.status(400).json({
          success: false,
          message: 'Each day must contain all four meal slots.'
        });
      }
    }

    if (receivedDates.size !== 7) {
      return res.status(400).json({
        success: false,
        message: 'All seven dates must be included.'
      });
    }

    // Ensure every selected recipe exists and is published.
    const uniqueRecipeIds = [...new Set(recipeIds.map(String))];

    if (uniqueRecipeIds.length > 0) {
      const publishedRecipes = await Recipe.find({
        _id: { $in: uniqueRecipeIds },
        status: 'Published'
      }).select('_id');

      if (publishedRecipes.length !== uniqueRecipeIds.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more selected recipes are unavailable.'
        });
      }
    }

    // Create a new plan or replace the existing week's plan.
    const mealPlan = await MealPlan.findOneAndUpdate(
      {
        userId: req.user.userId,
        weekStartDate: weekStart
      },
      {
        $set: {
          days,
          weekStartDate: weekStart
        },
        $setOnInsert: {
          userId: req.user.userId
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    const populatedMealPlan = await populateMealPlan(
      MealPlan.findById(mealPlan._id)
    );

    return res.status(200).json({
      success: true,
      message: 'Weekly meal plan saved successfully.',
      mealPlan: populatedMealPlan
    });

  } catch (error) {
    console.error('Save weekly meal plan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to save your meal plan.'
    });
  }
};

// DELETE /api/meal-plans - Deletes the authenticated user's meal plan for the selected week.
export const deleteWeeklyMealPlan = async (req, res) => {
  try {
    const { weekStartDate } = req.query;

    if (!weekStartDate) {
      return res.status(400).json({
        success: false,
        message: 'Week start date is required.'
      });
    }

    const weekStart = getWeekStart(weekStartDate);

    if (!weekStart) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date.'
      });
    }

    const deletedPlan = await MealPlan.findOneAndDelete({
      userId: req.user.userId,
      weekStartDate: weekStart
    });

    if (!deletedPlan) {
      return res.status(404).json({
        success: false,
        message: 'No meal plan found for this week.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Weekly meal plan deleted successfully.'
    });

  } catch (error) {
    console.error('Delete weekly meal plan error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to delete your meal plan.'
    });
  }
};