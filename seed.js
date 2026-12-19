require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Task = require('./models/Task');

const daysFromNow = (offset) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

const runSeed = async () => {
  try {
    await connectDB();

    const demoEmail = 'student@studyflow.edu';
    let user = await User.findOne({ email: demoEmail });

    if (!user) {
      user = await User.create({
        name: 'Aarav Sharma',
        email: demoEmail,
        course: 'B.Tech Computer Science',
        password: 'password123',
      });
      console.log(`Created demo student: ${demoEmail} / password123`);
    } else {
      console.log(`Demo student already exists: ${demoEmail}`);
    }

    const existingCount = await Task.countDocuments({ user: user._id });
    if (existingCount > 0) {
      console.log(`Demo student already has ${existingCount} tasks. Skipping task seed.`);
    } else {
      const sampleTasks = [
        {
          user: user._id,
          title: 'Operating Systems Assignment 3',
          description: 'Implement CPU scheduling algorithms (FCFS, SJF, Round Robin) and compare turnaround times in the lab report.',
          category: 'Assignment',
          dueDate: daysFromNow(1),
          priority: 'High',
          status: 'In Progress',
          progress: 70,
        },
        {
          user: user._id,
          title: 'DBMS Normalization & ER Revision',
          description: 'Revise 1NF, 2NF, 3NF, BCNF examples and practice converting ER diagrams into relational schemas.',
          category: 'Exam',
          dueDate: daysFromNow(4),
          priority: 'High',
          status: 'Pending',
          progress: 0,
        },
        {
          user: user._id,
          title: 'Corizo Minor Project Documentation',
          description: 'Prepare architecture notes, screenshots, and README setup guide for the Student Task Management System.',
          category: 'Project',
          dueDate: daysFromNow(3),
          priority: 'Medium',
          status: 'In Progress',
          progress: 45,
        },
        {
          user: user._id,
          title: 'Computer Networks Lecture Notes',
          description: 'Summarize TCP congestion control and subnetting formulas from Week 5 slides.',
          category: 'Academic',
          dueDate: daysFromNow(6),
          priority: 'Low',
          status: 'Pending',
          progress: 0,
        },
        {
          user: user._id,
          title: 'Gym & Mobility Session',
          description: '45-minute strength workout and stretching routine.',
          category: 'Personal',
          dueDate: daysFromNow(0),
          priority: 'Medium',
          status: 'Pending',
          progress: 0,
        },
        {
          user: user._id,
          title: 'Express.js Middleware Lab',
          description: 'Built custom authentication and logging middleware for class evaluation.',
          category: 'Project',
          dueDate: daysFromNow(-2),
          priority: 'Medium',
          status: 'Completed',
          progress: 100,
          completedAt: daysFromNow(-2),
        },
      ];

      await Task.insertMany(sampleTasks);
      console.log(`Inserted ${sampleTasks.length} sample tasks for ${demoEmail}.`);
    }

    await mongoose.connection.close();
    console.log('Seed completed cleanly.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

runSeed();
