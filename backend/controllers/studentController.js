const User = require('../models/User');
const Student = require('../models/Student');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');

/**
 * @desc    Get logged-in student's profile
 * @route   GET /api/students/me
 * @access  Private (Student)
 */
const getMyProfile = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id }).populate(
      'placedCompany',
      'name industry location'
    );
    if (!student) {
      return next(new ApiError(404, 'Student profile not found'));
    }

    res.json({ success: true, student });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update logged-in student's profile
 * @route   PUT /api/students/me
 * @access  Private (Student)
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return next(new ApiError(404, 'Student profile not found'));
    }

    const {
      name,
      usn,
      branch,
      cgpa,
      email,
      backlogs,
      phone,
      graduationYear,
      skills,
      resumeLink,
    } = req.body;

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== student.email) {
        const existingUser = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: req.user._id },
        });
        const existingStudent = await Student.findOne({
          email: normalizedEmail,
          _id: { $ne: student._id },
        });
        if (existingUser || existingStudent) {
          return next(new ApiError(409, 'Email is already in use by another account'));
        }
      }
      student.email = normalizedEmail;
    }

    if (usn !== undefined) {
      const normalizedUsn = String(usn).trim().toUpperCase();
      if (normalizedUsn !== student.usn) {
        const existingUsn = await Student.findOne({
          usn: normalizedUsn,
          _id: { $ne: student._id },
        });
        if (existingUsn) {
          return next(new ApiError(409, 'USN is already registered to another student'));
        }
      }
      student.usn = normalizedUsn;
    }

    if (name !== undefined) student.name = String(name).trim();
    if (branch !== undefined) student.branch = branch;
    if (cgpa !== undefined) {
      const parsedCgpa = Number(cgpa);
      if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
        return next(new ApiError(400, 'CGPA must be between 0 and 10'));
      }
      student.cgpa = parsedCgpa;
    }
    if (backlogs !== undefined) {
      const parsedBacklogs = Number(backlogs);
      if (!Number.isInteger(parsedBacklogs) || parsedBacklogs < 0) {
        return next(new ApiError(400, 'Backlogs must be a non-negative whole number'));
      }
      student.backlogs = parsedBacklogs;
    }
    if (phone !== undefined) student.phone = String(phone).trim();
    if (graduationYear !== undefined) student.graduationYear = Number(graduationYear);
    if (resumeLink !== undefined) student.resumeLink = String(resumeLink).trim();
    if (skills !== undefined) {
      student.skills = Array.isArray(skills)
        ? skills.map((s) => String(s).trim()).filter(Boolean)
        : String(skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    await student.save();

    await User.findByIdAndUpdate(req.user._id, {
      name: student.name,
      email: student.email,
    });

    const updated = await Student.findById(student._id).populate(
      'placedCompany',
      'name industry location'
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      student: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all students (with search and filters)
 * @route   GET /api/students
 * @access  Private (Admin)
 */
const getAllStudents = async (req, res, next) => {
  try {
    const { search, branch, minCgpa, maxBacklogs, isPlaced } = req.query;
    const filter = {};

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { usn: regex }, { email: regex }];
    }
    if (branch && branch !== 'ALL') {
      filter.branch = branch;
    }
    if (minCgpa !== undefined && minCgpa !== '') {
      filter.cgpa = { $gte: Number(minCgpa) };
    }
    if (maxBacklogs !== undefined && maxBacklogs !== '') {
      filter.backlogs = { $lte: Number(maxBacklogs) };
    }
    if (isPlaced === 'true') {
      filter.isPlaced = true;
    } else if (isPlaced === 'false') {
      filter.isPlaced = false;
    }

    const students = await Student.find(filter)
      .populate('placedCompany', 'name industry')
      .sort({ createdAt: -1 })
      .lean();

    const appCounts = await Application.aggregate([
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(appCounts.map((c) => [c._id.toString(), c.count]));

    const enrichedStudents = students.map((student) => ({
      ...student,
      applicationCount: countMap.get(student._id.toString()) || 0,
    }));

    res.json({
      success: true,
      count: enrichedStudents.length,
      students: enrichedStudents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single student details and applications
 * @route   GET /api/students/:id
 * @access  Private (Admin)
 */
const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id).populate(
      'placedCompany',
      'name industry location'
    );
    if (!student) {
      return next(new ApiError(404, 'Student not found'));
    }

    const applications = await Application.find({ student: student._id })
      .populate('company', 'name industry')
      .populate('drive', 'title jobRole packageLPA driveDate')
      .sort({ appliedAt: -1 });

    res.json({
      success: true,
      student,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin creates a student account & profile
 * @route   POST /api/students
 * @access  Private (Admin)
 */
const createStudent = async (req, res, next) => {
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

    if (!name || !email || !password || !usn || !branch || cgpa === undefined) {
      return next(new ApiError(400, 'Name, email, password, USN, branch, and CGPA are required'));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsn = String(usn).trim().toUpperCase();

    const [existingUser, existingUsn] = await Promise.all([
      User.findOne({ email: normalizedEmail }),
      Student.findOne({ usn: normalizedUsn }),
    ]);

    if (existingUser) {
      return next(new ApiError(409, 'Email is already registered'));
    }
    if (existingUsn) {
      return next(new ApiError(409, 'USN is already registered'));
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
      cgpa: Number(cgpa),
      email: normalizedEmail,
      backlogs: Number(backlogs),
      phone: String(phone).trim(),
      graduationYear: Number(graduationYear) || 2026,
      skills: normalizedSkills,
      resumeLink: String(resumeLink).trim(),
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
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
 * @desc    Admin updates a student record
 * @route   PUT /api/students/:id
 * @access  Private (Admin)
 */
const updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return next(new ApiError(404, 'Student not found'));
    }

    const {
      name,
      usn,
      branch,
      cgpa,
      email,
      backlogs,
      phone,
      graduationYear,
      skills,
      resumeLink,
    } = req.body;

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== student.email) {
        const existingUser = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: student.user },
        });
        const existingStudent = await Student.findOne({
          email: normalizedEmail,
          _id: { $ne: student._id },
        });
        if (existingUser || existingStudent) {
          return next(new ApiError(409, 'Email is already in use'));
        }
      }
      student.email = normalizedEmail;
    }

    if (usn !== undefined) {
      const normalizedUsn = String(usn).trim().toUpperCase();
      if (normalizedUsn !== student.usn) {
        const existingUsn = await Student.findOne({
          usn: normalizedUsn,
          _id: { $ne: student._id },
        });
        if (existingUsn) {
          return next(new ApiError(409, 'USN is already in use'));
        }
      }
      student.usn = normalizedUsn;
    }

    if (name !== undefined) student.name = String(name).trim();
    if (branch !== undefined) student.branch = branch;
    if (cgpa !== undefined) student.cgpa = Number(cgpa);
    if (backlogs !== undefined) student.backlogs = Number(backlogs);
    if (phone !== undefined) student.phone = String(phone).trim();
    if (graduationYear !== undefined) student.graduationYear = Number(graduationYear);
    if (resumeLink !== undefined) student.resumeLink = String(resumeLink).trim();
    if (skills !== undefined) {
      student.skills = Array.isArray(skills)
        ? skills.map((s) => String(s).trim()).filter(Boolean)
        : String(skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    await student.save();

    if (student.user) {
      await User.findByIdAndUpdate(student.user, {
        name: student.name,
        email: student.email,
      });
    }

    const updated = await Student.findById(student._id).populate(
      'placedCompany',
      'name industry'
    );

    res.json({
      success: true,
      message: 'Student updated successfully',
      student: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin deletes a student, their applications, and linked user account
 * @route   DELETE /api/students/:id
 * @access  Private (Admin)
 */
const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return next(new ApiError(404, 'Student not found'));
    }

    await Application.deleteMany({ student: student._id });
    if (student.user) {
      await User.findByIdAndDelete(student.user);
    }
    await student.deleteOne();

    res.json({
      success: true,
      message: 'Student record deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
