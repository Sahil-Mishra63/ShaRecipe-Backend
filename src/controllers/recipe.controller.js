import mongoose from 'mongoose';
import Recipe from '../models/recipe.model.js';
import cloudinary from '../config/cloudinary.js';

const getRecipePayload = (body) => {
  const allowedFields = [
    'name',
    'image',
    'category',
    'cuisine',
    'cookingTime',
    'preparationTime',
    'difficulty',
    'description',
    'servings',
    'ingredients',
    'instructions',
    'nutrition',
    'dietaryTags',
    'keywords',
    'status'
  ];

  const payload = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }

  return payload;
};

const validId = (id) => mongoose.isValidObjectId(id);

// Used to create a new recipe.
export const createRecipe = async (req, res) => {
  try {
    const recipeData = getRecipePayload(req.body);

    if (!recipeData.name || !recipeData.category) {
      return res.status(400).json({
        success: false,
        message: 'Recipe name and category are required.'
      });
    }

    if (!recipeData.ingredients?.length) {
      return res.status(400).json({
        success: false,
        message: 'Please add at least one ingredient.'
      });
    }

    if (!recipeData.instructions?.length) {
      return res.status(400).json({
        success: false,
        message: 'Please add at least one instruction.'
      });
    }

    const recipe = await Recipe.create({
      ...recipeData,
      createdBy: req.user.userId
    });

    return res.status(201).json({
      success: true,
      message: recipe.status === 'Published'
        ? 'Recipe published successfully.'
        : 'Recipe saved as draft successfully.',
      recipe
    });

  } catch (error) {
    console.error('Create recipe error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to create recipe.'
    });
  }
};

// Used to get the published recipes.
export const getPublishedRecipes = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
    );

    const { category, cuisine, search } = req.query;

    const filter = { status: 'Published' };

    if (category) {
      filter.category = category;
    }

    if (cuisine) {
      filter.cuisine = cuisine;
    }

    if (search) {
      const escapedSearch = String(search).replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } },
        { cuisine: { $regex: escapedSearch, $options: 'i' } },
        { keywords: { $regex: escapedSearch, $options: 'i' } },
        { 'ingredients.name': { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    const [recipes, total] = await Promise.all([
      Recipe.find(filter)
        .populate('createdBy', 'name profileImage')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Recipe.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      recipes,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get recipes error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch recipes.'
    });
  }
};

// Used to fetch the published recipes by their ids.
export const getRecipeById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recipe ID.'
      });
    }

    const recipe = await Recipe.findById(id)
      .populate('createdBy', 'name profileImage');

    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: 'Recipe not found.'
      });
    }

    const isOwner =
      req.user && recipe.createdBy._id.toString() === req.user.userId;

    const isAdmin = req.user?.role === 'ADMIN';

    if (
      recipe.status !== 'Published' &&
      !isOwner &&
      !isAdmin
    ) {
      return res.status(404).json({
        success: false,
        message: 'Recipe not found.'
      });
    }

    return res.status(200).json({
      success: true,
      recipe
    });

  } catch (error) {
    console.error('Get recipe error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch recipe.'
    });
  }
};

// Used to fetch the recipes created by the perticular creator.
export const getMyRecipes = async (req, res) => {
  try {
    const recipes = await Recipe.find({
      createdBy: req.user.userId
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: recipes.length,
      recipes
    });

  } catch (error) {
    console.error('Get my recipes error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your recipes.'
    });
  }
};

// Used to modify and update the existing recipe.
export const updateRecipe = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recipe ID.'
      });
    }

    const recipe = await Recipe.findById(id);

    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: 'Recipe not found.'
      });
    }

    const isOwner =
      recipe.createdBy.toString() === req.user.userId;

    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You cannot edit another creator’s recipe.'
      });
    }

    const updates = getRecipePayload(req.body);

    if (updates.name !== undefined && !updates.name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Recipe name cannot be empty.'
      });
    }

    if (updates.category !== undefined && !updates.category) {
      return res.status(400).json({
        success: false,
        message: 'Recipe category is required.'
      });
    }

    Object.assign(recipe, updates);

    await recipe.save();

    return res.status(200).json({
      success: true,
      message: 'Recipe updated successfully.',
      recipe
    });

  } catch (error) {
    console.error('Update recipe error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to update recipe.'
    });
  }
};

// Used to delete an existing recipe.
export const deleteRecipe = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recipe ID.'
      });
    }

    const recipe = await Recipe.findById(id);

    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: 'Recipe not found.'
      });
    }

    const isOwner =
      recipe.createdBy.toString() === req.user.userId;

    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You cannot delete another creator’s recipe.'
      });
    }

    await recipe.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Recipe deleted successfully.'
    });

  } catch (error) {
    console.error('Delete recipe error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to delete recipe.'
    });
  }
};


export const getAllRecipesForAdmin = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 12)
    );

    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [recipes, total] = await Promise.all([
      Recipe.find(filter)
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      Recipe.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      recipes,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Admin get recipes error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch platform recipes.'
    });
  }
};

// Used to upload a image for the recipe.
export const uploadRecipeImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select an image to upload.'
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'sharecipe/recipes',
          resource_type: 'image'
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );

      stream.end(req.file.buffer);
    });

    return res.status(200).json({
      success: true,
      message: 'Recipe image uploaded successfully.',
      imageUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id
    });

  } catch (error) {
    console.error('Cloudinary upload error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to upload recipe image.'
    });
  }
};
