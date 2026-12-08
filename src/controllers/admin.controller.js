
import User from '../models/user.model.js';
import Recipe from '../models/recipe.model.js';
import Comment from '../models/comment.model.js';
import Rating from '../models/rating.model.js';

// GET /api/admin/dashboard/stats
export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      normalUsers,
      recipeCreators,
      totalRecipes,
      publishedRecipes,
      draftRecipes,
      totalComments,
      totalRatings,
      recentUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'USER' }),
      User.countDocuments({ role: 'RECIPE_CREATOR' }),
      Recipe.countDocuments(),
      Recipe.countDocuments({ status: 'Published' }),
      Recipe.countDocuments({ status: 'Draft' }),
      Comment.countDocuments(),
      Rating.countDocuments(),
      User.find()
        .select('name email role profileImage createdAt')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        normalUsers,
        recipeCreators,
        totalRecipes,
        publishedRecipes,
        draftRecipes,
        totalComments,
        totalRatings
      },
      recentUsers
    });
  } catch (error) {
    console.error('Admin dashboard stats error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch dashboard statistics.'
    });
  }
};


// GET /api/admin/users?page=1&limit=10&search=&role=
export const getAllUsers = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      50
    );

    const skip = (page - 1) * limit;
    const { search, role } = req.query;

    const filter = {};

    // Optional role filter
    if (role) {
      const allowedRoles = ['USER', 'RECIPE_CREATOR', 'ADMIN'];

      if (!allowedRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user role filter.'
        });
      }

      filter.role = role;
    }

    // Optional name/email search
    if (search && typeof search === 'string') {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      if (escapedSearch) {
        filter.$or = [
          { name: { $regex: escapedSearch, $options: 'i' } },
          { email: { $regex: escapedSearch, $options: 'i' } }
        ];
      }
    }

    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select('name email role profileImage createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total: totalUsers,
        page,
        limit,
        totalPages: Math.ceil(totalUsers / limit)
      }
    });
  } catch (error) {
    console.error('Admin get users error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch users.'
    });
  }
};
