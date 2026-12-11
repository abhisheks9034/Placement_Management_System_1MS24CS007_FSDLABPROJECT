const mongoose = require('mongoose');
const { BRANCHES } = require('./Student');

const DRIVE_STATUSES = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'];
const JOB_TYPES = ['Full-Time', 'Internship', 'Internship + Full-Time'];

const placementDriveSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company is required'],
    },
    title: {
      type: String,
      required: [true, 'Drive title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: [120, 'Job role cannot exceed 120 characters'],
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: 'Full-Time',
    },
    packageLPA: {
      type: Number,
      required: [true, 'Package (LPA) is required'],
      min: [0, 'Package cannot be negative'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    driveDate: {
      type: Date,
      required: [true, 'Drive date is required'],
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    eligibilityCriteria: {
      minCGPA: {
        type: Number,
        required: [true, 'Minimum CGPA is required'],
        min: [0, 'Minimum CGPA cannot be negative'],
        max: [10, 'Minimum CGPA cannot exceed 10'],
        default: 6.0,
      },
      maxBacklogs: {
        type: Number,
        required: [true, 'Maximum allowed backlogs is required'],
        min: [0, 'Maximum backlogs cannot be negative'],
        default: 0,
        validate: {
          validator: Number.isInteger,
          message: 'Maximum backlogs must be a whole number',
        },
      },
      allowedBranches: {
        type: [String],
        enum: BRANCHES,
        default: [],
      },
    },
    status: {
      type: String,
      enum: DRIVE_STATUSES,
      default: 'Upcoming',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('PlacementDrive', placementDriveSchema);
module.exports.DRIVE_STATUSES = DRIVE_STATUSES;
module.exports.JOB_TYPES = JOB_TYPES;
