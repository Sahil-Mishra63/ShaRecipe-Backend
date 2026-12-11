
import Recipe from '../models/recipe.model.js';
import User from '../models/user.model.js';

export const getPersonalizedRecommendations = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select(
      'dietaryPreferences allergies'
    );

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    const preferences = (user.dietaryPreferences || []).map(value =>
      value.trim().toLowerCase()
    );

    const allergies = (user.allergies || []).map(value =>
      value.trim().toLowerCase()
    );

    // Only consider published recipes.
    const recipes = await Recipe.find({ status: 'Published' })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    const recommendations = recipes
      .map(recipe => {
        const ingredientNames = (recipe.ingredients || []).map(
          ingredient => ingredient.name.toLowerCase()
        );

        // Exclude recipes containing an ingredient matching a saved allergy.
        const hasAllergen = allergies.some(allergy =>
          ingredientNames.some(ingredient =>
            ingredient.includes(allergy)
          )
        );

        if (hasAllergen) {
          return null;
        }

        const recipeTags = (recipe.dietaryTags || []).map(tag =>
          tag.trim().toLowerCase()
        );

        const matchedPreferences = preferences.filter(preference =>
          recipeTags.includes(preference)
        );

        return {
          ...recipe.toObject(),
          matchReasons: matchedPreferences,
          recommendationScore: matchedPreferences.length
        };
      })
      .filter(Boolean)
      .sort((a, b) =>
        b.recommendationScore - a.recommendationScore
      )
      .slice(0, 10);

    return res.status(200).json({
      message: 'Personalized recommendations fetched successfully.',
      recommendations
    });

  } catch (error) {
    console.error('Recommendation error:', error);

    return res.status(500).json({
      message: 'Unable to fetch recommendations.'
    });
  }
};
