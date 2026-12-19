require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const helmet = require('helmet');

const connectDB = require('./config/db');
const attachLocals = require('./middleware/locals');

const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const taskRoutes = require('./routes/tasks');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'", 'data:'],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
  })
);

// Static files & body parsing
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));

// Session middleware factory (allows passing an active mongoUrl for testing)
const configureSession = (mongoUrl) => {
  const sessionSecret = process.env.SESSION_SECRET || 'dev_secret_change_in_production';
  if (isProduction && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET must be set in production.');
  }

  if (isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(
    session({
      name: 'stms.sid',
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        mongoUrl,
        collectionName: 'sessions',
        ttl: 60 * 60 * 24 * 7, // 7 days
      }),
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      },
    })
  );

  app.use(flash());
  app.use(attachLocals);

  // Routes
  app.use('/', indexRoutes);
  app.use('/auth', authRoutes);
  app.use('/dashboard', dashboardRoutes);
  app.use('/tasks', taskRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).render('errors/404', {
      title: 'Page Not Found',
      path: req.originalUrl,
    });
  });

  // Central error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    const statusCode = err.status || 500;
    res.status(statusCode).render('errors/500', {
      title: 'Server Error',
      message: isProduction
        ? 'Something went wrong on our end. Please try again shortly.'
        : err.message || 'Internal Server Error',
    });
  });
};

const startServer = async () => {
  try {
    const conn = await connectDB();
    configureSession(process.env.MONGODB_URI);

    app.listen(PORT, () => {
      console.log(`Student Task Management System running at http://localhost:${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      await conn.connection.close();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, configureSession };
