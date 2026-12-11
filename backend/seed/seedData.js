require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');

const seedDatabase = async () => {
  try {
    const adminEmail = process.env.ADMIN_SEED_EMAIL;
    const adminPassword = process.env.ADMIN_SEED_PASSWORD;
    const studentPassword = process.env.STUDENT_SEED_PASSWORD;

    if (!adminEmail || !adminPassword) {
      throw new Error(
        'Please set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in backend/.env before running the seed script.'
      );
    }

    await connectDB();

    await Promise.all([
      Application.deleteMany({}),
      PlacementDrive.deleteMany({}),
      Company.deleteMany({}),
      Student.deleteMany({}),
      User.deleteMany({}),
    ]);

    const adminUser = await User.create({
      name: 'Placement Officer',
      email: adminEmail.trim().toLowerCase(),
      password: adminPassword,
      role: 'admin',
    });

    const sampleCompanies = await Company.insertMany([
      {
        name: 'TechNova Systems',
        industry: 'Cloud & Enterprise Software',
        location: 'Bengaluru, Karnataka',
        website: 'https://technova.example.com',
        description: 'Enterprise cloud platform and distributed systems engineering company.',
        hrName: 'Ananya Rao',
        hrEmail: 'careers@technova.example.com',
        hrPhone: '+91-9800001001',
        createdBy: adminUser._id,
      },
      {
        name: 'FinPulse Analytics',
        industry: 'FinTech & Data Engineering',
        location: 'Hyderabad, Telangana',
        website: 'https://finpulse.example.com',
        description: 'Real-time financial analytics and risk intelligence solutions.',
        hrName: 'Rohan Mehta',
        hrEmail: 'campus@finpulse.example.com',
        hrPhone: '+91-9800001002',
        createdBy: adminUser._id,
      },
      {
        name: 'Apex Silicon Corp',
        industry: 'Semiconductors & Embedded',
        location: 'Pune, Maharashtra',
        website: 'https://apexsilicon.example.com',
        description: 'Next-generation SoC verification and embedded firmware engineering.',
        hrName: 'Meera Iyer',
        hrEmail: 'talent@apexsilicon.example.com',
        hrPhone: '+91-9800001003',
        createdBy: adminUser._id,
      },
    ]);

    const now = new Date();
    const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const sampleDrives = await PlacementDrive.insertMany([
      {
        company: sampleCompanies[0]._id,
        title: 'TechNova Campus Hiring 2026',
        jobRole: 'Software Development Engineer',
        jobType: 'Full-Time',
        packageLPA: 12.5,
        location: 'Bengaluru',
        description: 'Full-stack and backend microservices development for cloud infrastructure.',
        driveDate: daysFromNow(18),
        applicationDeadline: daysFromNow(12),
        eligibilityCriteria: {
          minCGPA: 7.0,
          maxBacklogs: 0,
          allowedBranches: ['CSE', 'ISE', 'AI&ML', 'DS'],
        },
        status: 'Upcoming',
        createdBy: adminUser._id,
      },
      {
        company: sampleCompanies[1]._id,
        title: 'FinPulse Data & Backend Drive',
        jobRole: 'Associate Data Engineer',
        jobType: 'Internship + Full-Time',
        packageLPA: 9.8,
        location: 'Hyderabad',
        description: 'Build high-throughput ETL pipelines and financial APIs.',
        driveDate: daysFromNow(10),
        applicationDeadline: daysFromNow(7),
        eligibilityCriteria: {
          minCGPA: 6.5,
          maxBacklogs: 1,
          allowedBranches: ['CSE', 'ISE', 'ECE', 'AI&ML', 'DS'],
        },
        status: 'Ongoing',
        createdBy: adminUser._id,
      },
      {
        company: sampleCompanies[2]._id,
        title: 'Apex Embedded Systems Drive',
        jobRole: 'Embedded Firmware Engineer',
        jobType: 'Full-Time',
        packageLPA: 8.5,
        location: 'Pune',
        description: 'Low-level C/C++ firmware and RTOS development for automotive chips.',
        driveDate: daysFromNow(25),
        applicationDeadline: daysFromNow(20),
        eligibilityCriteria: {
          minCGPA: 7.5,
          maxBacklogs: 0,
          allowedBranches: ['ECE', 'EEE', 'CSE'],
        },
        status: 'Upcoming',
        createdBy: adminUser._id,
      },
    ]);

    if (studentPassword) {
      const sampleStudentsData = [
        {
          name: 'Aarav Sharma',
          email: 'aarav.sharma@college.edu',
          usn: '1MS22CS001',
          branch: 'CSE',
          cgpa: 8.75,
          backlogs: 0,
          phone: '+91-9845000001',
          skills: ['React', 'Node.js', 'MongoDB', 'Java'],
        },
        {
          name: 'Priya Nair',
          email: 'priya.nair@college.edu',
          usn: '1MS22IS014',
          branch: 'ISE',
          cgpa: 7.9,
          backlogs: 0,
          phone: '+91-9845000002',
          skills: ['Python', 'SQL', 'Express', 'Data Structures'],
        },
        {
          name: 'Karthik Reddy',
          email: 'karthik.reddy@college.edu',
          usn: '1MS22EC022',
          branch: 'ECE',
          cgpa: 6.8,
          backlogs: 1,
          phone: '+91-9845000003',
          skills: ['C', 'Embedded Systems', 'Verilog'],
        },
      ];

      const createdStudents = [];
      for (const s of sampleStudentsData) {
        const user = await User.create({
          name: s.name,
          email: s.email,
          password: studentPassword,
          role: 'student',
        });
        const student = await Student.create({
          user: user._id,
          name: s.name,
          usn: s.usn,
          branch: s.branch,
          cgpa: s.cgpa,
          email: s.email,
          backlogs: s.backlogs,
          phone: s.phone,
          skills: s.skills,
        });
        createdStudents.push(student);
      }

      await Application.create({
        student: createdStudents[0]._id,
        drive: sampleDrives[0]._id,
        company: sampleCompanies[0]._id,
        status: 'Shortlisted',
        remarks: 'Cleared online coding assessment.',
        updatedBy: adminUser._id,
      });

      await Application.create({
        student: createdStudents[1]._id,
        drive: sampleDrives[1]._id,
        company: sampleCompanies[1]._id,
        status: 'Applied',
      });
    }

    console.log('Database seeded successfully.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seedDatabase();
