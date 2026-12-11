const User = require('../models/User');
const Student = require('../models/Student');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');

/**
 * @desc    Register a new student account + student profile
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerStudent = async (req, res, next) => {
  let createdUser = null;
  try {
    const {
      name,
      email,
      password,
      usn,
      branch,
      cgpa,
      backlogs = 0,
      phone = '',
      graduationYear = 2026,
      skills = [],
      resumeLink = '',
    } = req.body;

    if (!name || !email || !password || !usn || !branch || cgpa === undefined || cgpa === '') {
      return next(
        new ApiError(400, 'Please fill in all required fields: name, email, password, USN, branch, and CGPA')
      );
    }

    if (String(password).length < 6) {
      return next(new ApiError(400, 'Password must be at least 6 characters long'));
    }

    const parsedCgpa = Number(cgpa);
    const parsedBacklogs = Number(backlogs);
    if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
      return next(new ApiError(400, 'CGPA must be a number between 0 and 10'));
    }
    if (!Number.isInteger(parsedBacklogs) || parsedBacklogs < 0) {
      return next(new ApiError(400, 'Backlogs must be a non-negative whole number'));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsn = String(usn).trim().toUpperCase();

    const [existingUser, existingStudentByEmail, existingStudentByUsn] = await Promise.all([
      User.findOne({ email: normalizedEmail }),
      Student.findOne({ email: normalizedEmail }),
      Student.findOne({ usn: normalizedUsn }),
    ]);

    if (existingUser || existingStudentByEmail) {
      return next(new ApiError(409, 'An account with this email already exists'));
    }
    if (existingStudentByUsn) {
      return next(new ApiError(409, 'A student with this USN is already registered'));
    }

    createdUser = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'student',
    });

    const normalizedSkills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : String(skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const student = await Student.create({
      user: createdUser._id,
      name: String(name).trim(),
      usn: normalizedUsn,
      branch,
      cgpa: parsedCgpa,
      email: normalizedEmail,
      backlogs: parsedBacklogs,
      phone: String(phone).trim(),
      graduationYear: Number(graduationYear) || 2026,
      skills: normalizedSkills,
      resumeLink: String(resumeLink).trim(),
    });

    const token = generateToken(createdUser);

    res.status(201).json({
      success: true,
      message: 'Student registered successfully',
      token,
      user: {
        id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        role: createdUser.role,
      },
      student,
    });
  } catch (error) {
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    next(error);
  }
};

/**
 * @desc    Authenticate user (student or admin) and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password, expectedRole } = req.body;

    if (!email || !password) {
      return next(new ApiError(400, 'Please provide both email and password'));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return next(new ApiError(401, 'Invalid email or password'));
    }

    if (expectedRole && user.role !== expectedRole) {
      return next(
        new ApiError(
          403,
          `This account belongs to the ${user.role} portal. Please switch to the ${user.role} login tab.`
        )
      );
    }

    let student = null;
    if (user.role === 'student') {
      student = await Student.findOne({ user: user._id }).populate('placedCompany', 'name industry');
    }

    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      student,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged-in user and profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    let student = null;
    if (req.user.role === 'student') {
      student = await Student.findOne({ user: req.user._id }).populate(
        'placedCompany',
        'name industry location'
      );
    }

    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      student,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerStudent, loginUser, getMe };
