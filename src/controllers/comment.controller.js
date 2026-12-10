
import mongoose from 'mongoose';
import Comment from '../models/comment.model.js';
import Recipe from '../models/recipe.model.js';

const validId = (id) => mongoose.isValidObjectId(id);

// Add a comment or reply
export const createComment = async (req, res) => {
    try {
        const { recipeId } = req.params;
        const { text, parentComment } = req.body;

        if (!validId(recipeId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid recipe ID.'
            });
        }

        if (typeof text !== 'string' || !text.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Comment cannot be empty.'
            });
        }

        if (text.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: 'Comment cannot exceed 1000 characters.'
            });
        }

        const recipe = await Recipe.findOne({
            _id: recipeId,
            status: 'Published'
        }).select('_id createdBy');

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: 'Published recipe not found.'
            });
        }

        // Replies must belong to a top-level comment on this recipe.
        if (parentComment) {
            if (!validId(parentComment)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid parent comment ID.'
                });
            }

            const parent = await Comment.findOne({
                _id: parentComment,
                recipeId,
                parentComment: null,
                isHidden: false
            });

            if (!parent) {
                return res.status(404).json({
                    success: false,
                    message: 'Parent comment not found.'
                });
            }
        }

        const comment = await Comment.create({
            userId: req.user.userId,
            recipeId,
            parentComment: parentComment || null,
            text: text.trim()
        });

        await comment.populate('userId', 'name profileImage role');

        return res.status(201).json({
            success: true,
            message: parentComment
                ? 'Reply added successfully.'
                : 'Comment added successfully.',
            comment
        });

    } catch (error) {
        console.error('Create comment error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to add comment.'
        });
    }
};

// Get comments and their replies for a recipe
export const getRecipeComments = async (req, res) => {
    try {
        const { recipeId } = req.params;

        if (!validId(recipeId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid recipe ID.'
            });
        }

        const recipe = await Recipe.findOne({
            _id: recipeId,
            status: 'Published'
        }).select('_id');

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: 'Published recipe not found.'
            });
        }

        const comments = await Comment.find({
            recipeId,
            parentComment: null,
            isHidden: false
        })
            .populate('userId', 'name profileImage role')
            .sort({ createdAt: -1 })
            .lean();

        const commentIds = comments.map(comment => comment._id);

        const replies = commentIds.length
            ? await Comment.find({
                parentComment: { $in: commentIds },
                isHidden: false
            })
                .populate('userId', 'name profileImage role')
                .sort({ createdAt: 1 })
                .lean()
            : [];

        const repliesByParent = {};

        for (const reply of replies) {
            const parentId = reply.parentComment.toString();

            if (!repliesByParent[parentId]) {
                repliesByParent[parentId] = [];
            }

            repliesByParent[parentId].push(reply);
        }

        const commentsWithReplies = comments.map(comment => ({
            ...comment,
            replies: repliesByParent[comment._id.toString()] || []
        }));

        return res.status(200).json({
            success: true,
            count: comments.length,
            comments: commentsWithReplies
        });

    } catch (error) {
        console.error('Get comments error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to fetch comments.'
        });
    }
};

// Edit own comment
export const updateComment = async (req, res) => {
    try {
        const { id } = req.params;
        const { text } = req.body;

        if (!validId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid comment ID.'
            });
        }

        if (typeof text !== 'string' || !text.trim() || text.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: 'Comment must contain between 1 and 1000 characters.'
            });
        }

        const comment = await Comment.findById(id);

        if (!comment || comment.isHidden) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found.'
            });
        }

        if (comment.userId.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: 'You can only edit your own comments.'
            });
        }

        comment.text = text.trim();
        await comment.save();
        await comment.populate('userId', 'name profileImage role');

        return res.status(200).json({
            success: true,
            message: 'Comment updated successfully.',
            comment
        });

    } catch (error) {
        console.error('Update comment error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to update comment.'
        });
    }
};

// Delete own comment (and its replies)
export const deleteComment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid comment ID.'
            });
        }

        const comment = await Comment.findById(id);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found.'
            });
        }

        const isOwner = comment.userId.toString() === req.user.userId;
        const isAdmin = req.user.role === 'ADMIN';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete your own comments.'
            });
        }

        if (comment.parentComment === null) {
            await Comment.deleteMany({
                parentComment: comment._id
            });
        }

        await comment.deleteOne();

        return res.status(200).json({
            success: true,
            message: 'Comment deleted successfully.'
        });

    } catch (error) {
        console.error('Delete comment error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to delete comment.'
        });
    }
};

// Admin hide or restore a comment
export const moderateComment = async (req, res) => {
    try {
        const { id } = req.params;
        const { isHidden } = req.body;

        if (!validId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid comment ID.'
            });
        }

        if (typeof isHidden !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isHidden must be true or false.'
            });
        }

        const comment = await Comment.findById(id);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found.'
            });
        }

        comment.isHidden = isHidden;
        await comment.save();

        // Also hide or restore replies when moderating a parent comment.
        if (comment.parentComment === null) {
            await Comment.updateMany(
                { parentComment: comment._id },
                { $set: { isHidden } }
            );
        }

        return res.status(200).json({
            success: true,
            message: isHidden
                ? 'Comment hidden successfully.'
                : 'Comment restored successfully.',
            comment
        });

    } catch (error) {
        console.error('Moderate comment error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to moderate comment.'
        });
    }
};

// Get all comments for Admin
export const getAllCommentsForAdmin = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const { search = '', status = '' } = req.query;

        const filter = {};

        // Search within comment text
        if (search.trim()) {
            filter.text = {
                $regex: search.trim(),
                $options: 'i'
            };
        }

        // Filter by moderation status
        if (status === 'hidden') {
            filter.isHidden = true;
        } else if (status === 'visible') {
            filter.isHidden = false;
        }

        const [comments, total] = await Promise.all([
            Comment.find(filter)
                .populate('userId', 'name email profileImage role')
                .populate('recipeId', 'name category')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Comment.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            comments,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Get all comments for Admin error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to fetch comments.'
        });
    }
};