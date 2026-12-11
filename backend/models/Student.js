const mongoose = require('mongoose');

const BRANCHES = ['CSE', 'ISE', 'ECE', 'EEE', 'ME', 'CE', 'AI&ML', 'DS'];

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    usn: {
      type: String,
      required: [true, 'USN is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [4, 'USN must be at least 4 characters'],
      maxlength: [30, 'USN cannot exceed 30 characters'],
    },
    branch: {
      type: String,
      required: [true, 'Branch is required'],
      enum: {
        values: BRANCHES,
        message: `Branch must be one of: ${BRANCHES.join(', ')}`,
      },
    },
    cgpa: {
      type: Number,
      required: [true, 'CGPA is required'],
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    backlogs: {
      type: Number,
      required: [true, 'Backlogs count is required'],
      min: [0, 'Backlogs cannot be negative'],
      max: [50, 'Backlogs count seems invalid'],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Backlogs must be a whole number',
      },
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    graduationYear: {
      type: Number,
      min: [2020, 'Invalid graduation year'],
      max: [2035, 'Invalid graduation year'],
      default: 2026,
    },
    skills: {
      type: [String],
      default: [],
    },
    resumeLink: {
      type: String,
      trim: true,
      default: '',
    },
    isPlaced: {
      type: Boolean,
      default: false,
    },
    placedCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Student', studentSchema);
module.exports.BRANCHES = BRANCHES;
